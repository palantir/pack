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
  createPreferencesClient,
  isHourFormatValue,
  isValueOf,
  PREFERENCE_CATEGORIES,
  prefs,
  type PreferenceId,
  type PreferenceValues,
  type PreferencesTransport,
} from "./index.js";

declare const transport: PreferencesTransport;
const client = createPreferencesClient(transport);

export async function usage(): Promise<void> {
  // A declared default means reads never resolve to undefined.
  const tz: string = await client.getTimeZone();
  const zoom: number = await client.get(prefs.zoomLevel);
  // No default: reads may be undefined.
  const hour: "12h" | "24h" | undefined = await client.getHourFormat();
  // @ts-expect-error -- may be undefined
  const hourStrict: "12h" | "24h" = await client.getHourFormat();

  await client.setTimeZone("America/New_York");
  // @ts-expect-error -- a timezone preference only takes a string
  await client.setTimeZone(42);
  await client.setZoomLevel(150);
  // @ts-expect-error -- a number preference only takes a number
  await client.setZoomLevel("150");

  // Type guards narrow unknown input (e.g. from a form or storage) to the value type.
  const input: unknown = JSON.parse("\\"24h\\"");
  if (isHourFormatValue(input)) {
    const narrowed: "12h" | "24h" = input;
    await client.setHourFormat(narrowed);
  }
  if (isValueOf(prefs.zoomLevel, input)) {
    await client.setZoomLevel(input);
  }
  // @ts-expect-error -- unknown input must be narrowed first
  await client.setHourFormat(input);

  await client.setHourFormat("24h");
  // @ts-expect-error -- not an allowed value
  await client.setHourFormat("25h");
  await client.setUserOverride(prefs.shapePresets, [
    { tool: { value: "box", subfields: { size: "small" } }, label: "a" },
  ]);
  await client.clearUserOverride(prefs.timeZone);

  // @ts-expect-error -- org-banner has no USER level
  await client.setOrgBanner("hi");
  // @ts-expect-error -- org-banner has no USER level
  await client.setUserOverride(prefs.orgBanner, "hi");
  // @ts-expect-error -- next-layout is write-only
  await client.getNextLayout();
  // @ts-expect-error -- next-layout is write-only
  await client.get(prefs.nextLayout);
  await client.setNextLayout("grid");

  const all = await client.getAll();
  const allTz: string = all.timeZone;
  // @ts-expect-error -- write-only preferences are not read
  all.nextLayout;

  const id: PreferenceId = PREFERENCE_CATEGORIES[0]!.preferenceIds[0]!;
  const v: PreferenceValues["hour-format"] = "12h";
  void [tz, zoom, hour, hourStrict, allTz, id, v];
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

  describe("generated client", () => {
    // The generated module is outside rootDir, so it's typed loosely here;
    // its own types are covered by the compile test above.
    interface Client {
      getAll(): Promise<unknown>;
      getZoomLevel(): Promise<unknown>;
      setZoomLevel(value: unknown): Promise<void>;
      setHourFormat(value: unknown): Promise<void>;
      clearTimeZone(): Promise<void>;
      setUserOverride(pref: unknown, value: unknown): Promise<void>;
    }
    interface Sdk {
      createPreferencesClient: (transport: unknown) => Client;
      prefs: { shapePresets: unknown };
      isTimeZoneValue: (value: unknown) => boolean;
      isZoomLevelValue: (value: unknown) => boolean;
      isHourFormatValue: (value: unknown) => boolean;
      isOrgBannerValue: (value: unknown) => boolean;
      isShapePresetsValue: (value: unknown) => boolean;
    }
    let sdk: Sdk;
    beforeAll(async () => {
      sdk = (await import(/* @vite-ignore */ path.join(outputDir, "index.ts"))) as Sdk;
    });

    function fakeTransport(values: Record<string, unknown>) {
      const evaluated: string[][] = [];
      const updates: unknown[] = [];
      const transport = {
        evaluate: (ids: readonly string[]) => {
          evaluated.push([...ids]);
          return Promise.resolve(values as never);
        },
        updateUserOverrides: (u: readonly unknown[]) => {
          updates.push(...u);
          return Promise.resolve();
        },
      };
      return { transport, evaluated, updates };
    }

    it("decodes wire values and applies defaults", async () => {
      const { transport, evaluated } = fakeTransport({
        "hour-format": { type: "string", string: "24h" },
        "shape-presets": {
          type: "list",
          list: {
            values: [{
              type: "struct",
              struct: {
                values: {
                  tool: {
                    type: "stringV2",
                    stringV2: {
                      value: "circle",
                      subfields: { size: { type: "stringV2", stringV2: { value: "large" } } },
                    },
                  },
                  label: { type: "stringV2", stringV2: { value: "c" } },
                },
              },
            }],
          },
        },
      });
      const client = sdk.createPreferencesClient(transport);
      expect(await client.getAll()).toEqual({
        timeZone: "UTC",
        hourFormat: "24h",
        zoomLevel: 100,
        orgBanner: undefined,
        shapePresets: [{ tool: { value: "circle", subfields: { size: "large" } }, label: "c" }],
      });
      expect(evaluated).toEqual([[
        "time-zone",
        "hour-format",
        "zoom-level",
        "org-banner",
        "shape-presets",
      ]]);
    });

    it("encodes typed values and clears overrides", async () => {
      const { transport, updates } = fakeTransport({});
      const client = sdk.createPreferencesClient(transport);
      await client.setZoomLevel(150);
      await client.setUserOverride(sdk.prefs.shapePresets, [
        { tool: { value: "box", subfields: { size: "small" } }, label: "b" },
      ]);
      await client.clearTimeZone();
      expect(updates).toEqual([
        { preferenceId: "zoom-level", value: { type: "number", number: { value: 150 } } },
        {
          preferenceId: "shape-presets",
          value: {
            type: "list",
            list: {
              values: [{
                type: "struct",
                struct: {
                  values: {
                    tool: {
                      type: "stringV2",
                      stringV2: {
                        value: "box",
                        subfields: { size: { type: "stringV2", stringV2: { value: "small" } } },
                      },
                    },
                    label: { type: "stringV2", stringV2: { value: "b" } },
                  },
                },
              }],
            },
          },
        },
        { preferenceId: "time-zone" },
      ]);
    });

    it("rejects values outside the schema before calling the transport", async () => {
      const { transport, updates } = fakeTransport({});
      const client = sdk.createPreferencesClient(transport);
      await expect(client.setZoomLevel(1000)).rejects.toThrow(
        "zoom-level: expected a finite number within the field's bounds",
      );
      await expect(client.setHourFormat("25h")).rejects.toThrow(
        "hour-format: expected one of 12h, 24h",
      );
      expect(updates).toEqual([]);
    });

    it("type guards check type and schema constraints", () => {
      expect(sdk.isTimeZoneValue("UTC")).toBe(true);
      expect(sdk.isTimeZoneValue(42)).toBe(false);
      expect(sdk.isZoomLevelValue(100)).toBe(true);
      expect(sdk.isZoomLevelValue(1000)).toBe(false); // above max
      expect(sdk.isZoomLevelValue(Number.NaN)).toBe(false);
      expect(sdk.isHourFormatValue("12h")).toBe(true);
      expect(sdk.isHourFormatValue("25h")).toBe(false);
      expect(sdk.isOrgBannerValue("x".repeat(200))).toBe(true);
      expect(sdk.isOrgBannerValue("x".repeat(201))).toBe(false); // above max-length
      expect(sdk.isShapePresetsValue([
        { tool: { value: "box", subfields: { size: "small" } }, label: "a" },
      ])).toBe(true);
      expect(sdk.isShapePresetsValue([{ tool: "box", label: "a" }])).toBe(false); // missing subfields
      expect(sdk.isShapePresetsValue([
        { tool: { value: "box", subfields: { size: "small" } }, label: "a", extra: 1 },
      ])).toBe(false);
    });

    it("rejects wire values of the wrong variant", async () => {
      const { transport } = fakeTransport({
        "zoom-level": { type: "stringV2", stringV2: { value: "x" } },
      });
      await expect(sdk.createPreferencesClient(transport).getZoomLevel()).rejects.toThrow(
        "zoom-level: expected a 'number' value, got 'stringV2'",
      );
    });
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
