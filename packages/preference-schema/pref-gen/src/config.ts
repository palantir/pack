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

import fs from "fs-extra";
import path from "path";
import type { Diagnostic, PreferencesConfig } from "./types.js";

export const DEFAULT_OUT_DIR = "src/generated/pack-preferences";
export const SCHEMA_RELATIVE_PATH: string = path.join("pack", "preferences.yml");
export const CONFIG_RELATIVE_PATH: string = path.join("pack", "preferences-config.json");

export interface PreferencesPaths {
  readonly schemaPath: string;
  readonly configPath: string;
}

export function preferencesPaths(cwd: string): PreferencesPaths {
  return {
    schemaPath: path.join(cwd, SCHEMA_RELATIVE_PATH),
    configPath: path.join(cwd, CONFIG_RELATIVE_PATH),
  };
}

/** Reads preferences-config.json if present; a missing file is fine and yields the default outDir. */
export async function loadConfig(
  cwd: string,
): Promise<{ config: PreferencesConfig; diagnostics: Diagnostic[] }> {
  const { configPath } = preferencesPaths(cwd);
  if (!(await fs.pathExists(configPath))) {
    return { config: { outDir: DEFAULT_OUT_DIR }, diagnostics: [] };
  }

  let parsed: unknown;
  try {
    parsed = await fs.readJson(configPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      config: { outDir: DEFAULT_OUT_DIR },
      diagnostics: [
        configError(
          `Could not parse preferences-config.json: ${message}`,
          "Fix the JSON, or delete it to use defaults.",
        ),
      ],
    };
  }
  if (!isRecord(parsed)) {
    return {
      config: { outDir: DEFAULT_OUT_DIR },
      diagnostics: [
        configError(
          "preferences-config.json must be a JSON object.",
          "Use an object like { \"outDir\": \"src/generated/pack-preferences\" }.",
        ),
      ],
    };
  }

  const outDir = typeof parsed.outDir === "string" && parsed.outDir.length > 0
    ? parsed.outDir
    : DEFAULT_OUT_DIR;
  const escape = outDirEscape(cwd, outDir);
  if (escape !== undefined) {
    return { config: { outDir: DEFAULT_OUT_DIR }, diagnostics: [escape] };
  }
  return { config: { outDir }, diagnostics: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

/** Rejects an outDir that resolves outside the repo (absolute or `..`-escaping). */
function outDirEscape(cwd: string, outDir: string): Diagnostic | undefined {
  const root = path.resolve(cwd);
  const resolved = path.resolve(root, outDir);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return configError(
      `outDir "${outDir}" must stay inside the repo.`,
      "Use a relative path within the project, e.g. src/generated/pack-preferences.",
    );
  }
  return undefined;
}

function configError(message: string, fix: string): Diagnostic {
  return { code: "config-invalid", severity: "error", path: CONFIG_RELATIVE_PATH, message, fix };
}

/** Reads pack/preferences.yml. A missing schema is an error telling the user to run `pack preferences add`. */
export async function loadSchemaText(
  cwd: string,
): Promise<{ text?: string; diagnostics: Diagnostic[] }> {
  const { schemaPath } = preferencesPaths(cwd);
  if (!(await fs.pathExists(schemaPath))) {
    return {
      diagnostics: [{
        code: "schema-missing-property",
        severity: "error",
        path: SCHEMA_RELATIVE_PATH,
        message: "No preferences schema found.",
        fix: "Run `pack preferences add` to scaffold pack/preferences.yml.",
      }],
    };
  }
  return { text: await fs.readFile(schemaPath, "utf8"), diagnostics: [] };
}
