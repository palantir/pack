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

import type { Command } from "commander";
import { addCommand } from "./commands/add.js";
import { generateCommand } from "./commands/generate.js";
import { validateCommand } from "./commands/validate.js";

/**
 * Mounts the preferences `add` / `validate` / `generate` verbs onto a parent command. The
 * verbs are a deep interface: each hides the parse → check → render pipeline behind one word.
 * `pack.cli` calls this to expose `pack preferences …`; the documents domain exposes a sibling
 * `registerDocumentsCommands` with the same verb shape over its own generators.
 */
export function registerPreferencesCommands(parent: Command): void {
  parent
    .command("add")
    .description("Scaffold pack/preferences.yml and preferences-config.json")
    .option("--dry-run", "preview without writing files")
    .option("--overwrite", "overwrite existing files")
    .option("--verbose", "enable verbose logging")
    .action(addCommand);

  parent
    .command("validate")
    .description("Parse and check the preferences schema")
    .option("--json", "output diagnostics as JSON")
    .option("--no-safe-change", "skip the released-schema compatibility checks")
    .action(validateCommand);

  parent
    .command("generate")
    .description("Validate, then generate the typed preferences SDK")
    .option("--verbose", "enable verbose logging")
    .action(generateCommand);
}
