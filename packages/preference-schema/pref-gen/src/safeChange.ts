/*
 * Copyright 2026 Palantir Technologies, Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { SCHEMA_RELATIVE_PATH } from "./config.js";
import { parsePreferences } from "./parse.js";
import type {
  Diagnostic,
  DiagnosticCode,
  Preference,
  PreferenceField,
  PreferenceSchema,
} from "./types.js";

const run = promisify(execFile);

export interface SafeChangeOptions {
  readonly cwd: string;
  readonly schema: PreferenceSchema;
}

/**
 * Compares the current schema against the version on the repo's base branch and flags changes that
 * would invalidate values already stored against a released schema (ported from Backpack's
 * PreferenceSchemaCompatibility). When no base branch can be found the check can't run, so it warns
 * rather than passing silently; when the base branch exists but has no prior schema it stays quiet,
 * since a brand-new schema has nothing to be incompatible with.
 */
export async function checkSafeChanges(options: SafeChangeOptions): Promise<Diagnostic[]> {
  const ref = await resolveBaseRef(options.cwd);
  if (ref === undefined) {
    return [{
      code: "safe-change-skipped",
      severity: "warning",
      path: "",
      message:
        "Safe-change checks did not run: no base branch (origin/HEAD, main, or master) was found to compare against.",
      fix: "Fetch the base branch so compatibility can be checked before publishing.",
    }];
  }
  const base = await loadBaseSchemaAt(options.cwd, ref);
  if (base === undefined) {
    return [];
  }
  return compareSchemas(base, options.schema);
}

async function loadBaseSchemaAt(cwd: string, ref: string): Promise<PreferenceSchema | undefined> {
  try {
    const prefix = (await run("git", ["-C", cwd, "rev-parse", "--show-prefix"])).stdout.trim();
    const repoRelativePath = `${prefix}${SCHEMA_RELATIVE_PATH}`.split("\\").join("/");
    const { stdout } = await run("git", ["-C", cwd, "show", `${ref}:${repoRelativePath}`]);
    return parsePreferences(stdout).schema;
  } catch {
    return undefined;
  }
}

async function resolveBaseRef(cwd: string): Promise<string | undefined> {
  const detected = await detectDefaultBranch(cwd);
  const candidates = detected === undefined
    ? ["origin/main", "main", "origin/master", "master"]
    : [detected, "origin/main", "main", "origin/master", "master"];
  for (const base of candidates) {
    try {
      const { stdout } = await run("git", ["-C", cwd, "merge-base", "HEAD", base]);
      return stdout.trim();
    } catch {
      // Try the next candidate base branch.
    }
  }
  return undefined;
}

/** Resolves the remote's default branch (e.g. "origin/main") so non-main checkouts still compare correctly. */
async function detectDefaultBranch(cwd: string): Promise<string | undefined> {
  try {
    const { stdout } = await run("git", [
      "-C",
      cwd,
      "symbolic-ref",
      "--short",
      "refs/remotes/origin/HEAD",
    ]);
    return stdout.trim();
  } catch {
    return undefined;
  }
}

function compareSchemas(base: PreferenceSchema, current: PreferenceSchema): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  const currentCategoryIds = new Set(current.categories.map(c => c.id));
  for (const category of base.categories) {
    if (!currentCategoryIds.has(category.id)) {
      emit(
        diagnostics,
        "safe-deleted-category",
        category.id,
        `Category "${category.id}" was removed; categories may be emptied but not deleted.`,
      );
    }
  }

  const currentPreferences = new Map(indexPreferences(current).map(p => [p.id, p]));
  for (const previous of indexPreferences(base)) {
    const now = currentPreferences.get(previous.id);
    if (now === undefined) {
      emit(
        diagnostics,
        "safe-deleted-preference",
        previous.id,
        `Preference "${previous.id}" was removed. Stored values would be orphaned; keep it (narrow its use) instead of deleting.`,
      );
      continue;
    }
    compareField(diagnostics, previous.field, now.field, previous.id);
  }

  return diagnostics;
}

function indexPreferences(schema: PreferenceSchema): Preference[] {
  return schema.categories.flatMap(category => category.preferences);
}

function compareField(
  diagnostics: Diagnostic[],
  base: PreferenceField,
  current: PreferenceField,
  path: string,
): void {
  if (base.type !== current.type) {
    emit(
      diagnostics,
      "safe-changed-type",
      path,
      `Field type changed from "${base.type}" to "${current.type}"; a preference's type is fixed once released.`,
    );
    return;
  }

  switch (base.type) {
    case "text":
      if (current.type === "text" && current.maxLength < base.maxLength) {
        emit(
          diagnostics,
          "safe-narrowed-text",
          path,
          `max-length decreased from ${base.maxLength} to ${current.maxLength}; it may only grow.`,
        );
      }
      return;
    case "number":
      if (current.type === "number") {
        if (isTightenedMin(base.min, current.min) || isTightenedMax(base.max, current.max)) {
          emit(
            diagnostics,
            "safe-tightened-number",
            path,
            "Number bounds were tightened; min may only decrease or be removed, max may only increase or be removed.",
          );
        }
      }
      return;
    case "enumeration":
      if (current.type === "enumeration") {
        const kept = new Set(current.enumerations);
        const removed = base.enumerations.filter(option => !kept.has(option));
        if (removed.length > 0) {
          emit(
            diagnostics,
            "safe-removed-enumeration",
            path,
            `Enumeration option(s) removed: ${
              removed.join(", ")
            }. Options may be added but not removed.`,
          );
        }
      }
      return;
    case "list":
      if (current.type === "list") {
        if (current.maxItems < base.maxItems) {
          emit(
            diagnostics,
            "safe-narrowed-list",
            path,
            `max-items decreased from ${base.maxItems} to ${current.maxItems}; it may only grow.`,
          );
        }
        compareField(diagnostics, base.item, current.item, `${path}.item`);
      }
      return;
    case "struct":
      if (current.type === "struct") {
        const currentMembers = new Map(current.fields.map(m => [m.id, m]));
        for (const member of base.fields) {
          const now = currentMembers.get(member.id);
          if (now === undefined) {
            emit(
              diagnostics,
              "safe-changed-type",
              `${path}.${member.id}`,
              `Struct field "${member.id}" was removed; struct fields are fixed once released.`,
            );
            continue;
          }
          compareField(diagnostics, member.field, now.field, `${path}.${member.id}`);
        }
      }
      return;
    case "overrides":
      if (
        current.type === "overrides" && current.crossAppPreferenceId !== base.crossAppPreferenceId
      ) {
        emit(
          diagnostics,
          "safe-changed-type",
          path,
          `Cross-app target changed from "${base.crossAppPreferenceId}" to "${current.crossAppPreferenceId}"; it is fixed once released.`,
        );
      }
      return;
    case "timezone":
    case "rid":
      return;
  }
}

function isTightenedMin(base: number | undefined, current: number | undefined): boolean {
  // min may only decrease or be removed; adding one or raising it is tightening.
  return current !== undefined && (base === undefined || current > base);
}

function isTightenedMax(base: number | undefined, current: number | undefined): boolean {
  // max may only increase or be removed; adding one or lowering it is tightening.
  return current !== undefined && (base === undefined || current < base);
}

function emit(
  diagnostics: Diagnostic[],
  code: DiagnosticCode,
  path: string,
  message: string,
): void {
  diagnostics.push({ code, severity: "error", path, message });
}
