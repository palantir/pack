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

import { findUp } from "find-up";
import fs from "fs-extra";
import yaml from "js-yaml";
import path from "path";
import { fileURLToPath } from "url";
import type { PreferenceField } from "./types.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));

let cached: Map<string, PreferenceField> | undefined;

/**
 * Loads the bundled snapshot of Backpack's cross-app preferences and returns a map from
 * cross-app preference id to its field (used to resolve and type `overrides` fields). Backpack
 * remains the source of truth; this is a build-time copy so validation works offline.
 */
export async function loadCrossAppPreferences(): Promise<ReadonlyMap<string, PreferenceField>> {
  if (cached !== undefined) {
    return cached;
  }
  const packageJson = await findUp("package.json", { cwd: dirname });
  if (packageJson === undefined) {
    throw new Error("Could not locate the pref-gen package root to read the cross-app snapshot.");
  }
  const resourcePath = path.join(
    path.dirname(packageJson),
    "resources",
    "default-cross-app-preferences.yaml",
  );
  const raw = yaml.load(await fs.readFile(resourcePath, "utf8")) as unknown;

  const map = new Map<string, PreferenceField>();
  const categories = isRecord(raw) && Array.isArray(raw.categories) ? raw.categories : [];
  for (const category of categories) {
    const contains = isRecord(category) && Array.isArray(category.contains)
      ? category.contains
      : [];
    for (const preference of contains) {
      if (!isRecord(preference) || typeof preference.id !== "string") {
        continue;
      }
      // Register every id so `overrides` targeting a cross-app preference of a type we don't model
      // yet isn't falsely flagged unknown; such types resolve to a string value.
      map.set(preference.id, toField(preference.field) ?? { type: "rid" });
    }
  }
  cached = map;
  return map;
}

function toField(value: unknown): PreferenceField | undefined {
  if (!isRecord(value) || typeof value.type !== "string") {
    return undefined;
  }
  if (value.type === "timezone") {
    return { type: "timezone" };
  }
  if (value.type === "enumeration" && Array.isArray(value.enumerations)) {
    return {
      type: "enumeration",
      enumerations: value.enumerations.filter((e): e is string => typeof e === "string"),
    };
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}
