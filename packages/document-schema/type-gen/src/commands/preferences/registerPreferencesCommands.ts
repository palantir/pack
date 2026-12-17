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
import { preferencesGenSdkHandler } from "./preferencesGenSdkHandler.js";

export function registerPreferencesCommands(program: Command): void {
  const preferencesCmd = program
    .command("preferences")
    .description("Generation commands for user preference schemas");

  preferencesCmd
    .command("gen-sdk")
    .description(
      "Generate a typed preferences SDK (value types, preference descriptors, and a typed client) from a third-party app's preference schema in Backpack.",
    )
    .requiredOption("-a, --app-rid <rid>", "Third-party application RID that owns the schema")
    .option("-n, --schema-name <name>", "Name of the preference schema", "default")
    .requiredOption(
      "-m, --mock-response <file>",
      "Path to a mock Backpack getSchema response (JSON), used until the endpoint exists",
    )
    .requiredOption("-o, --output <dir>", "Output directory for the generated preferences SDK")
    .action(preferencesGenSdkHandler);
}
