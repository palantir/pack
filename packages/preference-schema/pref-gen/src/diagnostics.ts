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
import type { Diagnostic } from "./types.js";

export function formatDiagnostics(diagnostics: readonly Diagnostic[]): string {
  return diagnostics
    .map(d => {
      const where = d.path === "" ? "(root)" : d.path;
      const fix = d.fix === undefined ? "" : ` — fix: ${d.fix}`;
      return `[${d.code}] ${where}: ${d.message}${fix}`;
    })
    .join("\n");
}

export interface ReportOptions {
  readonly json?: boolean;
}

/** Prints diagnostics for a CLI run: JSON when asked, otherwise one labelled line each. */
export function reportDiagnostics(
  diagnostics: readonly Diagnostic[],
  options: ReportOptions,
): void {
  if (options.json === true) {
    process.stdout.write(`${JSON.stringify(diagnostics, null, 2)}\n`);
    return;
  }
  if (diagnostics.length === 0) {
    consola.success("Preferences schema is valid.");
    return;
  }
  for (const d of diagnostics) {
    const where = d.path === "" ? "(root)" : d.path;
    const fix = d.fix === undefined ? "" : ` — fix: ${d.fix}`;
    const line = `[${d.code}] ${where}: ${d.message}${fix}`;
    if (d.severity === "error") {
      consola.error(line);
    } else {
      consola.warn(line);
    }
  }
}
