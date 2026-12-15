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

import { loadConfig, loadSchemaText } from "./config.js";
import { loadCrossAppPreferences } from "./crossAppPreferences.js";
import { generatedKey, isLegalKey } from "./identifiers.js";
import { parsePreferences } from "./parse.js";
import { checkSafeChanges } from "./safeChange.js";
import type {
  Diagnostic,
  DiagnosticCode,
  PreferenceField,
  PreferenceSchema,
  PreferencesConfig,
} from "./types.js";

export interface RunValidateOptions {
  readonly cwd: string;
  /** When true, also run the git-merge-base safe-change checks. */
  readonly safeChange: boolean;
}

export interface ValidateResult {
  readonly schema?: PreferenceSchema;
  readonly config?: PreferencesConfig;
  readonly diagnostics: Diagnostic[];
}

/** Loads the schema + config from the repo, parses, and runs structure, meaning, and safe-change checks. */
export async function runValidate(options: RunValidateOptions): Promise<ValidateResult> {
  const diagnostics: Diagnostic[] = [];

  const { config, diagnostics: configDiagnostics } = await loadConfig(options.cwd);
  diagnostics.push(...configDiagnostics);

  const { text, diagnostics: fileDiagnostics } = await loadSchemaText(options.cwd);
  diagnostics.push(...fileDiagnostics);
  if (text === undefined) {
    return { config, diagnostics };
  }

  const { schema, diagnostics: parseDiagnostics } = parsePreferences(text);
  diagnostics.push(...parseDiagnostics);
  if (schema === undefined) {
    return { config, diagnostics };
  }

  const crossApp = await loadCrossAppPreferences();
  diagnostics.push(...validatePreferences(schema, new Set(crossApp.keys())));

  if (options.safeChange) {
    diagnostics.push(...(await checkSafeChanges({ cwd: options.cwd, schema })));
  }

  return { schema, config, diagnostics };
}

/**
 * The meaning checks (uniqueness, bounds, non-empty, known cross-app targets) over an already
 * structurally-parsed schema. Pure and exhaustive — it reports every violation at once, mirroring
 * Backpack's PreferenceSchemaCompatibility.
 */
export function validatePreferences(
  schema: PreferenceSchema,
  crossAppIds: ReadonlySet<string>,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const categoryIds = new Set<string>();
  const preferenceIds = new Set<string>();
  const preferenceKeys = new Map<string, string>();
  const fieldIds = new Set<string>();

  checkId(diagnostics, schema.app.id, "app.id");

  schema.categories.forEach((category, ci) => {
    const categoryPath = `categories[${ci}]`;
    checkId(diagnostics, category.id, `${categoryPath}.id`);
    addUnique(
      diagnostics,
      categoryIds,
      category.id,
      "pref-duplicate-category-id",
      `${categoryPath}.id`,
      `Duplicate category id "${category.id}".`,
    );

    category.preferences.forEach((preference, pi) => {
      const prefPath = `${categoryPath}.contains[${pi}]`;
      checkId(diagnostics, preference.id, `${prefPath}.id`);
      addUnique(
        diagnostics,
        preferenceIds,
        preference.id,
        "pref-duplicate-preference-id",
        `${prefPath}.id`,
        `Duplicate preference id "${preference.id}" (ids are unique across the whole app).`,
      );
      checkKey(diagnostics, preferenceKeys, preference.id, `${prefPath}.id`);
      validateField(diagnostics, preference.field, `${prefPath}.field`, fieldIds, crossAppIds);
    });
  });

  return diagnostics;
}

function validateField(
  diagnostics: Diagnostic[],
  field: PreferenceField,
  path: string,
  fieldIds: Set<string>,
  crossAppIds: ReadonlySet<string>,
): void {
  switch (field.type) {
    case "text":
      if (!(Number.isInteger(field.maxLength) && field.maxLength > 0)) {
        push(
          diagnostics,
          "pref-text-max-length",
          `${path}.max-length`,
          "max-length must be a positive integer.",
          "Set max-length to a positive whole number.",
        );
      }
      return;
    case "number":
      if (field.min !== undefined && field.max !== undefined && !(field.min < field.max)) {
        push(
          diagnostics,
          "pref-number-bounds",
          path,
          `min (${field.min}) must be less than max (${field.max}).`,
          "Widen the range so min < max.",
        );
      }
      return;
    case "enumeration":
      if (field.enumerations.length === 0) {
        push(
          diagnostics,
          "pref-enumeration-empty",
          `${path}.enumerations`,
          "An enumeration must have at least one option.",
        );
        return;
      }
      {
        const seen = new Set<string>();
        for (const option of field.enumerations) {
          if (seen.has(option)) {
            push(
              diagnostics,
              "pref-enumeration-duplicate",
              `${path}.enumerations`,
              `Duplicate enumeration option "${option}".`,
              "Remove the duplicate option.",
            );
          }
          seen.add(option);
        }
      }
      return;
    case "list":
      if (!(Number.isInteger(field.maxItems) && field.maxItems > 1)) {
        push(
          diagnostics,
          "pref-list-max-items",
          `${path}.max-items`,
          "max-items must be an integer greater than 1.",
          "Set max-items to a whole number of 2 or more.",
        );
      }
      validateField(diagnostics, field.item, `${path}.item.field`, fieldIds, crossAppIds);
      return;
    case "struct": {
      if (field.fields.length === 0) {
        push(
          diagnostics,
          "pref-struct-empty",
          `${path}.fields`,
          "A struct must declare at least one field.",
          "Add a field, or use a different field type.",
        );
      }
      const memberKeys = new Map<string, string>();
      field.fields.forEach((member, i) => {
        const memberPath = `${path}.fields[${i}]`;
        checkId(diagnostics, member.id, `${memberPath}.id`);
        addUnique(
          diagnostics,
          fieldIds,
          member.id,
          "pref-duplicate-field-id",
          `${memberPath}.id`,
          `Nested field id "${member.id}" must be unique across the whole app.`,
        );
        checkKey(diagnostics, memberKeys, member.id, `${memberPath}.id`);
        validateField(diagnostics, member.field, `${memberPath}.field`, fieldIds, crossAppIds);
      });
      return;
    }
    case "overrides":
      if (!crossAppIds.has(field.crossAppPreferenceId)) {
        push(
          diagnostics,
          "pref-unknown-cross-app-preference",
          `${path}.cross-app-preference-id`,
          `"${field.crossAppPreferenceId}" is not a known cross-app preference.`,
          `Known cross-app preferences: ${[...crossAppIds].join(", ")}.`,
        );
      }
      return;
    case "timezone":
    case "rid":
      return;
  }
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    // C0 controls (0x00-0x1f), DEL (0x7f), and C1 controls (0x80-0x9f) — matches Java isISOControl.
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks that an id produces a legal, unique generated key. The generator keys the emitted SDK by
 * `generatedKey(id)`, so two ids that camelCase to the same key, or an id whose key isn't a valid
 * identifier, would break the output; catching it here keeps the generator simple.
 */
function checkKey(
  diagnostics: Diagnostic[],
  seen: Map<string, string>,
  id: string,
  path: string,
): void {
  const key = generatedKey(id);
  if (!isLegalKey(key)) {
    push(
      diagnostics,
      "pref-invalid-id",
      path,
      `id "${id}" generates the key "${key}", which is not a valid identifier.`,
      "Use letters, digits, hyphens, and underscores, starting with a letter.",
    );
    return;
  }
  const existing = seen.get(key);
  if (existing !== undefined && existing !== id) {
    push(
      diagnostics,
      "pref-id-collision",
      path,
      `id "${id}" and "${existing}" both generate the key "${key}".`,
      "Rename one so their generated keys differ.",
    );
    return;
  }
  seen.set(key, id);
}

function checkId(diagnostics: Diagnostic[], id: string, path: string): void {
  if (id.trim().length === 0) {
    push(diagnostics, "pref-blank-id", path, "An id must not be blank.");
    return;
  }
  if (id.trim() !== id || hasControlChars(id)) {
    push(
      diagnostics,
      "pref-blank-id",
      path,
      `id "${id}" must not have surrounding whitespace or control characters.`,
      "Trim the id.",
    );
  }
}

function addUnique(
  diagnostics: Diagnostic[],
  seen: Set<string>,
  id: string,
  code: DiagnosticCode,
  path: string,
  message: string,
): void {
  if (seen.has(id)) {
    push(diagnostics, code, path, message);
  }
  seen.add(id);
}

function push(
  diagnostics: Diagnostic[],
  code: DiagnosticCode,
  path: string,
  message: string,
  fix?: string,
): void {
  diagnostics.push({
    code,
    severity: "error",
    path,
    message,
    ...(fix === undefined ? {} : { fix }),
  });
}
