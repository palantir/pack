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
import os from "os";
import path from "path";
import { describe, expect, it } from "vitest";
import { generatePreferencesSdk } from "../generate.js";
import { parsePreferences } from "../parse.js";
import { validatePreferences } from "../validate.js";

const CROSS_APP = new Set(["ca-dark-mode-id", "ca-time-zone-id", "ca-hour-format-id"]);

const VALID = `
app:
  id: my-app
categories:
  - type: category
    id: appearance
    contains:
      - type: preference
        id: dark-mode
        field: { type: overrides, cross-app-preference-id: ca-dark-mode-id }
      - type: preference
        id: grid
        field: { type: enumeration, enumerations: [enabled, disabled] }
      - type: preference
        id: default-stroke-width
        field: { type: number, min: 1, max: 20 }
      - type: preference
        id: presets
        field:
          type: list
          max-items: 5
          item:
            field:
              type: struct
              fields:
                - { id: tool, field: { type: text, max-length: 32 } }
`;

/** Parses, then runs the meaning checks, returning every diagnostic code produced. */
function diagnose(yaml: string): string[] {
  const { schema, diagnostics } = parsePreferences(yaml);
  const all = [...diagnostics];
  if (schema !== undefined) {
    all.push(...validatePreferences(schema, CROSS_APP));
  }
  return all.map(d => d.code);
}

function oneField(field: string): string {
  return `app: { id: a }\ncategories: [{ id: c, contains: [{ id: p, field: ${field} }] }]`;
}

describe("parse + validate", () => {
  it("accepts a valid schema", () => {
    expect(diagnose(VALID)).toEqual([]);
  });

  it("rejects duplicate keys", () => {
    expect(diagnose("app:\n  id: a\n  id: b\ncategories: []")).toContain("schema-duplicate-key");
  });

  it("rejects unknown properties such as name", () => {
    const withName = VALID.replace("id: grid", "id: grid\n        name: Grid");
    expect(diagnose(withName)).toContain("schema-unknown-property");
  });

  it("rejects a nested overrides field", () => {
    const yaml =
      "app: { id: a }\ncategories: [{ id: c, contains: [{ id: p, field: { type: list, max-items: 2, item: { field: { type: overrides, cross-app-preference-id: ca-dark-mode-id } } } }] }]";
    expect(diagnose(yaml)).toContain("schema-overrides-nested");
  });

  it("requires text max-length", () => {
    expect(diagnose(oneField("{ type: text }"))).toContain("schema-missing-property");
  });

  it("flags an empty enumeration", () => {
    expect(diagnose(oneField("{ type: enumeration, enumerations: [] }"))).toContain(
      "pref-enumeration-empty",
    );
  });

  it("flags max-length of 0", () => {
    expect(diagnose(oneField("{ type: text, max-length: 0 }"))).toContain("pref-text-max-length");
  });

  it("flags min not less than max", () => {
    expect(diagnose(oneField("{ type: number, min: 5, max: 5 }"))).toContain("pref-number-bounds");
  });

  it("flags list max-items of 1", () => {
    expect(
      diagnose(
        oneField("{ type: list, max-items: 1, item: { field: { type: text, max-length: 4 } } }"),
      ),
    ).toContain("pref-list-max-items");
  });

  it("flags an unknown cross-app target", () => {
    expect(diagnose(oneField("{ type: overrides, cross-app-preference-id: nope }"))).toContain(
      "pref-unknown-cross-app-preference",
    );
  });

  it("flags duplicate preference ids", () => {
    const yaml =
      "app: { id: a }\ncategories: [{ id: c, contains: [{ id: dup, field: { type: text, max-length: 4 } }, { id: dup, field: { type: text, max-length: 4 } }] }]";
    expect(diagnose(yaml)).toContain("pref-duplicate-preference-id");
  });

  it("flags duplicate nested field ids across the app", () => {
    const yaml =
      "app: { id: a }\ncategories: [{ id: c, contains: [{ id: p, field: { type: struct, fields: [{ id: x, field: { type: text, max-length: 4 } }, { id: x, field: { type: text, max-length: 4 } }] } }] }]";
    expect(diagnose(yaml)).toContain("pref-duplicate-field-id");
  });

  it("flags ids that collide after camelCasing", () => {
    const yaml =
      "app: { id: a }\ncategories: [{ id: c, contains: [{ id: dark-mode, field: { type: text, max-length: 4 } }, { id: dark_mode, field: { type: text, max-length: 4 } }] }]";
    expect(diagnose(yaml)).toContain("pref-id-collision");
  });

  it("flags an id whose generated key is not a valid identifier", () => {
    const yaml =
      "app: { id: a }\ncategories: [{ id: c, contains: [{ id: \"1st\", field: { type: text, max-length: 4 } }] }]";
    expect(diagnose(yaml)).toContain("pref-invalid-id");
  });

  it("flags an empty struct", () => {
    expect(diagnose(oneField("{ type: struct, fields: [] }"))).toContain("pref-struct-empty");
  });

  it("rejects the unsupported mode key as an unknown property", () => {
    const withMode = VALID.replace("id: grid", "id: grid\n        mode: LIVE");
    expect(diagnose(withMode)).toContain("schema-unknown-property");
  });

  it("flags a non-integer max-length", () => {
    expect(diagnose(oneField("{ type: text, max-length: 1.5 }"))).toContain("pref-text-max-length");
  });
});

describe("generate", () => {
  it("emits a typed Preferences surface", async () => {
    const { schema } = parsePreferences(VALID);
    expect(schema).toBeDefined();
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pref-gen-"));
    try {
      await generatePreferencesSdk({ cwd: dir, schema: schema!, config: { outDir: "out" } });
      const out = await fs.readFile(path.join(dir, "out", "index.ts"), "utf8");
      expect(out).toContain("export const APP_ID = \"my-app\";");
      expect(out).toContain("darkMode: \"light\" | \"dark\" | \"system\"");
      expect(out).toContain("defaultStrokeWidth: number");
      expect(out).toContain("export async function getPreferences");
      expect(out).toContain("export async function setPreferences");
      // Decoding is bounded by the app's defaults: malformed numbers/JSON fall back instead of throwing.
      expect(out).toContain(
        "readNumber(values[\"default-stroke-width\"], defaults.defaultStrokeWidth)",
      );
      expect(out).toContain(
        "readJson<Preferences[\"presets\"]>(values[\"presets\"], defaults.presets)",
      );
    } finally {
      await fs.remove(dir);
    }
  });
});
