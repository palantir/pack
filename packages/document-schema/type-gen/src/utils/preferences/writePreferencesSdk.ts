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

import { consola } from "consola";
import fs from "fs-extra";
import path from "path";
import type { GetPreferenceSchemaResponseWire } from "./backpackPreferenceSchemaWire.js";
import { generatePreferencesSdk } from "./generatePreferencesSdk.js";
import type { PreferenceSchemaKey, PreferenceSchemaSource } from "./loadPreferenceSchema.js";
import { createMockPreferenceSchemaSource, loadPreferenceSchema } from "./loadPreferenceSchema.js";

/**
 * Load an app's preference schema from `source` and write the generated
 * preferences SDK into `outputDir`.
 *
 * Files the generator no longer emits are not removed; callers that own the
 * output directory should clear it first.
 */
export async function writePreferencesSdk(
  source: PreferenceSchemaSource,
  key: PreferenceSchemaKey,
  outputDir: string,
): Promise<void> {
  const files = generatePreferencesSdk(await loadPreferenceSchema(source, key));

  const resolvedOutput = path.resolve(outputDir);
  await fs.ensureDir(resolvedOutput);
  for (const [name, content] of files) {
    const filePath = path.join(resolvedOutput, name);
    await fs.writeFile(filePath, content, "utf8");
    consola.success(`Generated preferences SDK file: ${filePath}`);
  }
}

/**
 * Read a mock Backpack `getSchema` response (JSON) from disk as a
 * {@link PreferenceSchemaSource}.
 *
 * MOCK: stands in for the Backpack client until the TPA `getSchema` endpoint
 * exists. Makes no network calls.
 */
export async function readMockPreferenceSchemaSource(
  responsePath: string,
): Promise<PreferenceSchemaSource> {
  const resolved = path.resolve(responsePath);
  if (!(await fs.pathExists(resolved))) {
    throw new Error(`Mock preference schema response not found: ${resolved}`);
  }
  const response = (await fs.readJson(resolved)) as GetPreferenceSchemaResponseWire;
  return createMockPreferenceSchemaSource(response);
}
