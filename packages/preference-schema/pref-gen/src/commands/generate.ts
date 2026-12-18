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

import { reportDiagnostics } from "../diagnostics.js";
import { generatePreferencesSdk } from "../generate.js";
import { hasErrors } from "../types.js";
import { runValidate } from "../validate.js";

export interface GenerateOptions {
  readonly verbose?: boolean;
}

export async function generateCommand(options: GenerateOptions): Promise<void> {
  const cwd = process.cwd();
  const { schema, config, diagnostics } = await runValidate({ cwd, safeChange: true });
  if (hasErrors(diagnostics) || schema === undefined || config === undefined) {
    reportDiagnostics(diagnostics, {});
    process.exitCode = 1;
    return;
  }
  await generatePreferencesSdk({ cwd, schema, config, verbose: options.verbose });
}
