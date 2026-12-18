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
import { findUp } from "find-up";
import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";
import { DEFAULT_OUT_DIR, preferencesPaths } from "./config.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export interface ScaffoldOptions {
  readonly cwd: string;
  readonly dryRun?: boolean;
  readonly overwrite?: boolean;
  readonly verbose?: boolean;
}

/**
 * Writes the starter `pack/preferences.yml` and `pack/preferences-config.json`. Idempotent: an
 * existing file is left untouched unless `--overwrite` is passed, so re-running `add` is safe and
 * never clobbers edits. Does not touch the document-type `schema/pack-config.json`.
 */
export async function scaffoldPreferences(options: ScaffoldOptions): Promise<void> {
  const { schemaPath, configPath } = preferencesPaths(options.cwd);
  const starter = await readStarterTemplate();
  const config = `${JSON.stringify({ outDir: DEFAULT_OUT_DIR }, null, 2)}\n`;

  await writeIfAllowed(schemaPath, starter, options);
  await writeIfAllowed(configPath, config, options);
}

async function writeIfAllowed(
  filePath: string,
  contents: string,
  options: ScaffoldOptions,
): Promise<void> {
  const exists = await fs.pathExists(filePath);
  if (exists && options.overwrite !== true) {
    consola.info(`Exists, leaving as-is: ${filePath} (pass --overwrite to replace)`);
    return;
  }
  if (options.dryRun === true) {
    consola.info(`Would ${exists ? "overwrite" : "write"}: ${filePath}`);
    return;
  }
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, contents, "utf8");
  consola.success(`${exists ? "Overwrote" : "Wrote"}: ${filePath}`);
}

async function readStarterTemplate(): Promise<string> {
  const packageJson = await findUp("package.json", { cwd: dirname });
  if (packageJson === undefined) {
    throw new Error("Could not locate the pref-gen package root to read the starter template.");
  }
  const starterPath = path.join(
    path.dirname(packageJson),
    "templates",
    "starter",
    "preferences.yml",
  );
  return fs.readFile(starterPath, "utf8");
}
