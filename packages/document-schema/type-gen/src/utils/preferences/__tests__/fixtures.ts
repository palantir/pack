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

import type {
  GetPreferenceSchemaResponseWire,
  PreferenceSchemaWire,
} from "../backpackPreferenceSchemaWire.js";

const ALL_LEVELS = ["USER", "ORGANIZATION", "ENROLLMENT"] as const;

export const PREFERENCE_SCHEMA_KEY = {
  thirdPartyApplicationRid: "ri.third-party-applications.main.application.fixture",
  schemaName: "default",
} as const;

/** Wraps a schema in a mock Backpack `getSchema` response for {@link PREFERENCE_SCHEMA_KEY}. */
export function mockResponse(schema: PreferenceSchemaWire): GetPreferenceSchemaResponseWire {
  return {
    schemaRid: "ri.backpack.main.preference-schema.fixture",
    ...PREFERENCE_SCHEMA_KEY,
    version: 1,
    schema,
  };
}

/** A mock Backpack response covering every field shape the generator emits. */
export const PREFERENCE_SCHEMA_RESPONSE: GetPreferenceSchemaResponseWire = mockResponse({
  categories: [
    {
      id: "date-time",
      displayName: "Date and time",
      description: "How dates and times are shown.",
      preferences: ["time-zone", "hour-format"],
    },
    {
      id: "canvas",
      preferences: ["zoom-level", "org-banner", "shape-presets", "next-layout"],
    },
  ],
  preferences: {
    "time-zone": {
      displayName: "Time zone",
      mode: "READ_WRITE",
      levels: ["USER", "ORGANIZATION"],
      defaultValue: { type: "stringV2", stringV2: { value: "UTC" } },
      field: { type: "timezone", timezone: { subfields: [] } },
    },
    "hour-format": {
      displayName: "Hour format",
      mode: "READ_WRITE",
      levels: ALL_LEVELS,
      field: { type: "enumeration", enumeration: { enumerations: ["12h", "24h"], subfields: [] } },
    },
    "zoom-level": {
      description: "Default zoom, as a percentage.",
      mode: "READ_WRITE",
      levels: ["USER"],
      defaultValue: { type: "number", number: { value: 100 } },
      field: { type: "number", number: { min: 10, max: 400, subfields: [] } },
    },
    "org-banner": {
      mode: "READ_WRITE",
      levels: ["ENROLLMENT", "ORGANIZATION"],
      field: { type: "text", text: { maxLength: 200, subfields: [] } },
    },
    "shape-presets": {
      mode: "READ_WRITE",
      levels: ALL_LEVELS,
      field: {
        type: "list",
        list: {
          maxItems: 5,
          item: {
            type: "struct",
            struct: {
              fields: [
                {
                  fieldId: "tool",
                  field: {
                    type: "enumeration",
                    enumeration: {
                      enumerations: ["box", "circle"],
                      subfields: [{
                        fieldId: "size",
                        field: {
                          type: "enumeration",
                          enumeration: { enumerations: ["small", "large"], subfields: [] },
                        },
                      }],
                    },
                  },
                },
                {
                  fieldId: "label",
                  field: { type: "text", text: { maxLength: 20, subfields: [] } },
                },
              ],
            },
          },
        },
      },
    },
    "next-layout": {
      mode: "WRITE_ONLY",
      levels: ALL_LEVELS,
      field: {
        type: "enumeration",
        enumeration: { enumerations: ["grid", "free"], subfields: [] },
      },
    },
  },
});
