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
import { hasErrors } from "../types.js";
import { runValidate } from "../validate.js";

export interface ValidateOptions {
  readonly json?: boolean;
  /** commander sets this false when `--no-safe-change` is passed. */
  readonly safeChange?: boolean;
}

export async function validateCommand(options: ValidateOptions): Promise<void> {
  const { diagnostics } = await runValidate({
    cwd: process.cwd(),
    safeChange: options.safeChange !== false,
  });
  reportDiagnostics(diagnostics, { json: options.json });
  if (hasErrors(diagnostics)) {
    process.exitCode = 1;
  }
}
