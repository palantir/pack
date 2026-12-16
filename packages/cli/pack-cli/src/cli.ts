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

import { registerDocumentsCommands } from "@palantir/pack.document-schema.type-gen";
import { Command } from "commander";

/**
 * The `pack` CLI is a composition root: it owns no schema logic, only mounts each domain's
 * command registrar. Documents today (type-gen's third-party DocumentTypes.create path).
 */
export async function cli(args: string[]): Promise<void> {
  const program = new Command();

  program
    .name("pack")
    .description("Palantir PACK CLI: author and create PACK document types")
    .version("0.0.1");

  const documents = program
    .command("documents")
    .description("Work with PACK document types");
  registerDocumentsCommands(documents);

  await program.parseAsync(args);
}
