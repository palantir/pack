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

import { describe, expect, it } from "vitest";
import type { PreferenceSchemaWire } from "../backpackPreferenceSchemaWire.js";
import {
  convertPreferenceSchemaResponse,
  createMockPreferenceSchemaSource,
  loadPreferenceSchema,
} from "../loadPreferenceSchema.js";
import { PreferenceSchemaError } from "../preferenceSchemaModel.js";
import { mockResponse, PREFERENCE_SCHEMA_KEY, PREFERENCE_SCHEMA_RESPONSE } from "./fixtures.js";

function errorsOf(schema: PreferenceSchemaWire): readonly string[] {
  try {
    convertPreferenceSchemaResponse(mockResponse(schema));
  } catch (e) {
    if (e instanceof PreferenceSchemaError) return e.errors;
    throw e;
  }
  throw new Error("expected a PreferenceSchemaError");
}

describe("loadPreferenceSchema", () => {
  it("loads through the source and converts categories, levels, modes and defaults", async () => {
    const source = createMockPreferenceSchemaSource(PREFERENCE_SCHEMA_RESPONSE);
    const schema = await loadPreferenceSchema(source, PREFERENCE_SCHEMA_KEY);

    expect(schema.categories.map(c => [c.id, c.preferences.map(p => p.id)])).toEqual([
      ["date-time", ["time-zone", "hour-format"]],
      ["canvas", ["zoom-level", "org-banner", "shape-presets", "next-layout"]],
    ]);
    expect(schema.categories[0]).toMatchObject({
      displayName: "Date and time",
      description: "How dates and times are shown.",
    });

    const byId = new Map(schema.categories.flatMap(c => c.preferences).map(p => [p.id, p]));
    expect(byId.get("time-zone")).toEqual({
      id: "time-zone",
      displayName: "Time zone",
      mode: "read-write",
      levels: ["USER", "ORGANIZATION"],
      field: { type: "timezone", subfields: [] },
      defaultValue: "UTC",
    });
    // Levels are a conjure set, so they come back in canonical order.
    expect(byId.get("org-banner")!.levels).toEqual(["ORGANIZATION", "ENROLLMENT"]);
    expect(byId.get("next-layout")!.mode).toBe("write-only");
    expect(byId.get("hour-format")!.defaultValue).toBeUndefined();
    expect(byId.get("zoom-level")!.field).toEqual({
      type: "number",
      min: 10,
      max: 400,
      subfields: [],
    });
    expect(byId.get("shape-presets")!.field).toEqual({
      type: "list",
      maxItems: 5,
      item: {
        type: "struct",
        fields: [
          {
            id: "tool",
            field: {
              type: "enumeration",
              enumerations: ["box", "circle"],
              subfields: [{
                id: "size",
                field: { type: "enumeration", enumerations: ["small", "large"], subfields: [] },
              }],
            },
          },
          { id: "label", field: { type: "text", maxLength: 20, subfields: [] } },
        ],
      },
    });
  });

  it("decodes nested wire defaults to the typed shape", () => {
    const schema = convertPreferenceSchemaResponse(mockResponse({
      categories: [{ id: "c", preferences: ["presets", "legacy"] }],
      preferences: {
        presets: {
          mode: "READ_WRITE",
          levels: ["USER"],
          defaultValue: {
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
                  },
                },
              }],
            },
          },
          field: {
            type: "list",
            list: {
              maxItems: 2,
              item: {
                type: "struct",
                struct: {
                  fields: [{
                    fieldId: "tool",
                    field: {
                      type: "enumeration",
                      enumeration: {
                        enumerations: ["box"],
                        subfields: [{
                          fieldId: "size",
                          field: { type: "enumeration", enumeration: { enumerations: ["small"] } },
                        }],
                      },
                    },
                  }],
                },
              },
            },
          },
        },
        // Omitted conjure lists and the legacy `string` value variant are accepted.
        legacy: {
          mode: "READ_WRITE",
          levels: ["USER"],
          defaultValue: { type: "string", string: "UTC" },
          field: { type: "timezone", timezone: {} },
        },
      },
    }));
    const [presets, legacy] = schema.categories[0]!.preferences;
    expect(presets!.defaultValue).toEqual([{
      tool: { value: "box", subfields: { size: "small" } },
    }]);
    expect(legacy).toMatchObject({
      defaultValue: "UTC",
      field: { type: "timezone", subfields: [] },
    });
  });

  it("maps object-type and object fields", () => {
    const schema = convertPreferenceSchemaResponse(mockResponse({
      categories: [{ id: "c", preferences: ["ontology"] }],
      preferences: {
        ontology: {
          mode: "READ_WRITE",
          levels: ["USER"],
          field: {
            type: "ontology",
            ontology: {
              subfields: [{
                fieldId: "object-type",
                field: {
                  type: "objectType",
                  objectType: {
                    interfaceApiName: "Task",
                    ontologyFieldRef: { type: "preferenceId", preferenceId: "ontology" },
                    subfields: [{
                      fieldId: "object",
                      field: {
                        type: "object",
                        object: { objectTypeFieldRef: { type: "fieldId", fieldId: "object-type" } },
                      },
                    }],
                  },
                },
              }],
            },
          },
        },
      },
    }));
    expect(schema.categories[0]!.preferences[0]!.field).toEqual({
      type: "ontology",
      subfields: [{
        id: "object-type",
        field: {
          type: "object-type",
          interface: "Task",
          subfields: [{ id: "object", field: { type: "object", subfields: [] } }],
        },
      }],
    });
  });

  it("collects every unsupported shape in one pass", () => {
    expect(errorsOf({
      categories: [
        { id: "a", preferences: ["dark-mode", "missing", "zoom"] },
        { id: "b", preferences: ["zoom"] },
      ],
      preferences: {
        "dark-mode": {
          mode: "READ_WRITE",
          levels: ["USER"],
          field: { type: "overrides", overrides: { crossAppPreferenceId: "ca-dark-mode-id" } },
        },
        zoom: {
          mode: "READ_WRITE",
          levels: ["USER"],
          defaultValue: { type: "stringV2", stringV2: { value: "100" } },
          field: { type: "number", number: {} },
        },
        orphan: {
          mode: "READ_WRITE",
          levels: ["USER"],
          field: { type: "rid", rid: {} },
        },
      },
    })).toEqual([
      "preferences.dark-mode.field: 'overrides' fields delegate to first-party cross-app preferences and are not supported in generated SDKs",
      "categories.a: preference 'missing' has no configuration",
      "preferences.zoom.defaultValue: expected a 'number' value, got 'stringV2'",
      "preferences.zoom: listed in more than one category",
      "preferences.orphan: not listed in any category",
    ]);
  });

  it("rejects a mock response for a different schema", async () => {
    const source = createMockPreferenceSchemaSource(PREFERENCE_SCHEMA_RESPONSE);
    await expect(
      loadPreferenceSchema(source, { ...PREFERENCE_SCHEMA_KEY, schemaName: "other" }),
    ).rejects.toThrow(/Mock preference schema response is for/);
  });
});
