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
  NestedPreferenceFieldEntryWire,
  PreferenceConfigurationWire,
  PreferenceFieldWire,
  PreferenceValueWire,
  ScalarValueWire,
} from "./backpackPreferenceSchemaWire.js";
import type {
  NestedFieldEntryDef,
  PreferenceCategoryDef,
  PreferenceDef,
  PreferenceFieldDef,
  PreferenceSchema,
} from "./preferenceSchemaModel.js";
import { PREFERENCE_LEVELS, PreferenceSchemaError } from "./preferenceSchemaModel.js";

/** Identifies one preference schema: schemas are keyed by TPA RID and a unique name. */
export interface PreferenceSchemaKey {
  readonly thirdPartyApplicationRid: string;
  readonly schemaName: string;
}

/** Where the generator gets a schema from. */
export interface PreferenceSchemaSource {
  getPreferenceSchema(key: PreferenceSchemaKey): Promise<GetPreferenceSchemaResponseWire>;
}

/**
 * A {@link PreferenceSchemaSource} that returns a canned Backpack response.
 *
 * MOCK: stands in for the Backpack client until the TPA `getSchema` endpoint
 * exists. It checks the key against the response so a mismatched mock fails
 * loudly instead of generating the wrong app's SDK.
 */
export function createMockPreferenceSchemaSource(
  response: GetPreferenceSchemaResponseWire,
): PreferenceSchemaSource {
  return {
    getPreferenceSchema: key => {
      if (
        key.thirdPartyApplicationRid !== response.thirdPartyApplicationRid
        || key.schemaName !== response.schemaName
      ) {
        return Promise.reject(
          new Error(
            `Mock preference schema response is for '${response.thirdPartyApplicationRid}' / `
              + `'${response.schemaName}', not '${key.thirdPartyApplicationRid}' / '${key.schemaName}'`,
          ),
        );
      }
      return Promise.resolve(response);
    },
  };
}

/** Fetch an app's preference schema and convert it to the generator's model. */
export async function loadPreferenceSchema(
  source: PreferenceSchemaSource,
  key: PreferenceSchemaKey,
): Promise<PreferenceSchema> {
  return convertPreferenceSchemaResponse(await source.getPreferenceSchema(key));
}

/**
 * Convert Backpack's schema response to the generator's model. Doesn't
 * re-validate the schema (Backpack's `validateAndSave` already has); it only
 * rejects what the generator can't type, collecting every problem before
 * throwing a {@link PreferenceSchemaError}.
 */
export function convertPreferenceSchemaResponse(
  response: GetPreferenceSchemaResponseWire,
): PreferenceSchema {
  const errors: string[] = [];
  const { categories, preferences } = response.schema;

  const placed = new Set<string>();
  const result: PreferenceCategoryDef[] = categories.map(category => {
    const defs: PreferenceDef[] = [];
    for (const id of category.preferences) {
      const path = `preferences.${id}`;
      const config = preferences[id];
      if (config == null) {
        errors.push(`categories.${category.id}: preference '${id}' has no configuration`);
        continue;
      }
      if (placed.has(id)) {
        errors.push(`${path}: listed in more than one category`);
        continue;
      }
      placed.add(id);
      const def = convertPreference(id, config, path, errors);
      if (def != null) defs.push(def);
    }
    return {
      id: category.id,
      ...(category.displayName != null ? { displayName: category.displayName } : {}),
      ...(category.description != null ? { description: category.description } : {}),
      preferences: defs,
    };
  });

  for (const id of Object.keys(preferences)) {
    if (!placed.has(id)) {
      errors.push(`preferences.${id}: not listed in any category`);
    }
  }

  if (errors.length > 0) {
    throw new PreferenceSchemaError(errors);
  }
  return { categories: result };
}

function convertPreference(
  id: string,
  config: PreferenceConfigurationWire,
  path: string,
  errors: string[],
): PreferenceDef | undefined {
  const field = convertField(config.field, `${path}.field`, errors);
  if (field == null) return undefined;

  let defaultValue: unknown;
  if (config.defaultValue != null) {
    try {
      defaultValue = decodeValue(field, config.defaultValue, `${path}.defaultValue`);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }

  return {
    id,
    ...(config.displayName != null ? { displayName: config.displayName } : {}),
    ...(config.description != null ? { description: config.description } : {}),
    mode: config.mode === "WRITE_ONLY" ? "write-only" : "read-write",
    // Levels are a conjure set; keep canonical order so output is stable.
    levels: PREFERENCE_LEVELS.filter(l => config.levels.includes(l)),
    field,
    ...(defaultValue !== undefined ? { defaultValue } : {}),
  };
}

function convertField(
  wire: PreferenceFieldWire,
  path: string,
  errors: string[],
): PreferenceFieldDef | undefined {
  const subfields = (entries: readonly NestedPreferenceFieldEntryWire[] | undefined) =>
    convertEntries(entries ?? [], `${path}.subfields`, errors);
  switch (wire.type) {
    case "enumeration":
      return {
        type: "enumeration",
        enumerations: wire.enumeration.enumerations,
        subfields: subfields(wire.enumeration.subfields),
      };
    case "timezone":
      return { type: "timezone", subfields: subfields(wire.timezone.subfields) };
    case "rid":
      return { type: "rid", subfields: subfields(wire.rid.subfields) };
    case "ontology":
      return { type: "ontology", subfields: subfields(wire.ontology.subfields) };
    case "object":
      // The object type constraint is enforced by Backpack on write; the SDK only needs the rid.
      return { type: "object", subfields: subfields(wire.object.subfields) };
    case "text":
      return {
        type: "text",
        maxLength: wire.text.maxLength,
        subfields: subfields(wire.text.subfields),
      };
    case "number":
      return {
        type: "number",
        ...(wire.number.min != null ? { min: wire.number.min } : {}),
        ...(wire.number.max != null ? { max: wire.number.max } : {}),
        subfields: subfields(wire.number.subfields),
      };
    case "objectType":
      return {
        type: "object-type",
        interface: wire.objectType.interfaceApiName,
        subfields: subfields(wire.objectType.subfields),
      };
    case "list": {
      const item = convertField(wire.list.item, `${path}.item`, errors);
      return item == null ? undefined : { type: "list", maxItems: wire.list.maxItems, item };
    }
    case "struct":
      return {
        type: "struct",
        fields: convertEntries(wire.struct.fields ?? [], `${path}.fields`, errors),
      };
    case "overrides":
      errors.push(
        `${path}: 'overrides' fields delegate to first-party cross-app preferences and are not supported in generated SDKs`,
      );
      return undefined;
    default:
      errors.push(`${path}: unknown preference field type '${(wire as { type: string }).type}'`);
      return undefined;
  }
}

function convertEntries(
  entries: readonly NestedPreferenceFieldEntryWire[],
  path: string,
  errors: string[],
): NestedFieldEntryDef[] {
  const result: NestedFieldEntryDef[] = [];
  for (const entry of entries) {
    const field = convertField(entry.field, `${path}.${entry.fieldId}`, errors);
    if (field != null) result.push({ id: entry.fieldId, field });
  }
  return result;
}

const SCALAR_WIRE_TYPE = {
  enumeration: "stringV2",
  timezone: "stringV2",
  text: "stringV2",
  number: "number",
  rid: "rid",
  ontology: "ontology",
  "object-type": "objectType",
  object: "object",
} as const;

/**
 * Convert a wire default to the typed (SDK) shape the generated descriptors
 * embed. Mirrors `decodePreferenceValue` in the generated `_runtime.ts`.
 */
function decodeValue(field: PreferenceFieldDef, wire: PreferenceValueWire, path: string): unknown {
  if (field.type === "list") {
    if (wire.type !== "list") throw unexpectedVariant(path, "list", wire);
    return wire.list.values.map((v, i) => decodeValue(field.item, v, `${path}[${i}]`));
  }
  if (field.type === "struct") {
    if (wire.type !== "struct") throw unexpectedVariant(path, "struct", wire);
    return decodeEntries(field.fields, wire.struct.values, path);
  }
  const expected = SCALAR_WIRE_TYPE[field.type];
  let scalar: ScalarValueWire<unknown>;
  if (wire.type === "string" && expected === "stringV2") {
    // Legacy variant: equivalent to stringV2 with no subfields.
    scalar = { value: wire.string };
  } else if (wire.type === expected) {
    scalar = (wire as unknown as Record<string, ScalarValueWire<unknown>>)[expected]!;
  } else {
    throw unexpectedVariant(path, expected, wire);
  }
  if (field.subfields.length === 0) {
    return scalar.value;
  }
  return {
    value: scalar.value,
    subfields: decodeEntries(field.subfields, scalar.subfields ?? {}, `${path}.subfields`),
  };
}

function decodeEntries(
  entries: readonly NestedFieldEntryDef[],
  values: Readonly<Record<string, PreferenceValueWire>>,
  path: string,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const entry of entries) {
    const value = values[entry.id];
    if (value == null) {
      throw new Error(`${path}: missing '${entry.id}'`);
    }
    result[entry.id] = decodeValue(entry.field, value, `${path}.${entry.id}`);
  }
  return result;
}

function unexpectedVariant(path: string, expected: string, wire: PreferenceValueWire): Error {
  return new Error(`${path}: expected a '${expected}' value, got '${wire.type}'`);
}
