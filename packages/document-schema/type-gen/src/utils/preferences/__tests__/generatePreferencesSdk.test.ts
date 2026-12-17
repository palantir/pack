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
import { format } from "prettier";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";
import { generatePreferencesSdk, toPascalCase } from "../generatePreferencesSdk.js";
import { convertPreferenceSchemaResponse } from "../loadPreferenceSchema.js";
import { PreferenceSchemaError } from "../preferenceSchemaModel.js";
import { mockResponse, PREFERENCE_SCHEMA_RESPONSE } from "./fixtures.js";

const snapshotDir = path.join(__dirname, "__snapshots__", "generatePreferencesSdk");
const outputDir = path.resolve(__dirname, "../../../../test-output/preferences-sdk");

/** Exercises the generated API; compiled with the SDK so type errors fail the test. */
const USAGE_SOURCE = `
import {
  isValueOf,
  PREFERENCE_CATEGORIES,
  prefs,
  type PreferenceId,
  type PreferenceValues,
  type ResolvedPreferenceValue,
  type ShapePresetsValue,
} from "./index.js";

export function usage(): void {
  // A declared default types the descriptor's default as the value type.
  const tzDefault: string = prefs.timeZone.defaultValue;
  const zoomDefault: number = prefs.zoomLevel.defaultValue;
  // No default: the descriptor's default is undefined.
  const hourDefault: undefined = prefs.hourFormat.defaultValue;
  // @ts-expect-error -- org-banner has no default
  const bannerDefault: string = prefs.orgBanner.defaultValue;

  // Reads resolve to the value type when there is a default, else may be undefined.
  const tz: ResolvedPreferenceValue<typeof prefs.timeZone> = "UTC";
  const hour: ResolvedPreferenceValue<typeof prefs.hourFormat> = undefined;

  const v: PreferenceValues["hour-format"] = "12h";
  // @ts-expect-error -- not an allowed value
  const bad: PreferenceValues["hour-format"] = "25h";
  const presets: ShapePresetsValue = [
    { tool: { value: "box", subfields: { size: "small" } }, label: "a" },
  ];

  const input: unknown = JSON.parse("100");
  if (isValueOf(prefs.zoomLevel, input)) {
    const narrowed: number = input;
    void narrowed;
  }

  const id: PreferenceId = PREFERENCE_CATEGORIES[0]!.preferenceIds[0]!;
  void [tzDefault, zoomDefault, hourDefault, bannerDefault, tz, hour, v, bad, presets, id];
}
`;

describe("generatePreferencesSdk", () => {
  const files = generatePreferencesSdk(convertPreferenceSchemaResponse(PREFERENCE_SCHEMA_RESPONSE));

  beforeAll(async () => {
    await fs.emptyDir(outputDir);
    for (const [name, content] of files) {
      await fs.writeFile(path.join(outputDir, name), content, "utf8");
    }
    await fs.writeFile(path.join(outputDir, "usage.ts"), USAGE_SOURCE, "utf8");
  });

  it("matches snapshots", async () => {
    for (const [name, content] of files) {
      if (name === "_runtime.ts") continue; // static source, covered by the compile and runtime tests
      const formatted = await format(content, { parser: "typescript" });
      await expect(formatted).toMatchFileSnapshot(path.join(snapshotDir, name));
    }
  });

  it("emits code that type-checks under strict settings", () => {
    const program = ts.createProgram({
      rootNames: [...files.keys(), "usage.ts"].map(f => path.join(outputDir, f)),
      options: {
        // Mirrors the monorepo base tsconfig that generated SDKs build with.
        strict: true,
        declaration: true,
        emitDeclarationOnly: true,
        noEmit: true,
        isolatedDeclarations: true,
        isolatedModules: true,
        noUncheckedIndexedAccess: true,
        exactOptionalPropertyTypes: true,
        noUnusedLocals: true,
        verbatimModuleSyntax: true,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ES2022,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        lib: ["lib.es2022.d.ts"],
        types: [],
      },
    });
    const diagnostics = ts.getPreEmitDiagnostics(program).map(d =>
      `${d.file ? path.basename(d.file.fileName) : ""}: ${
        ts.flattenDiagnosticMessageText(d.messageText, "\n")
      }`
    );
    expect(diagnostics).toEqual([]);
  });

  it("fails when two ids map to the same generated name", () => {
    const timezone = {
      mode: "READ_WRITE",
      levels: ["USER"],
      field: { type: "timezone", timezone: {} },
    } as const;
    const schema = convertPreferenceSchemaResponse(mockResponse({
      categories: [{ id: "c", preferences: ["time-zone", "time_zone"] }],
      preferences: { "time-zone": timezone, "time_zone": timezone },
    }));
    expect(() => generatePreferencesSdk(schema)).toThrow(PreferenceSchemaError);
  });

  it("derives identifier-safe names", () => {
    expect(toPascalCase("pack-demo-time-zone-id")).toBe("PackDemoTimeZoneId");
    expect(toPascalCase("24h.format")).toBe("P24hFormat");
  });
});
