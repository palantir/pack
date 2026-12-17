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

/**
 * Source of the `_runtime.ts` file emitted into every generated preferences
 * SDK. It is schema-independent: descriptor types, the Backpack
 * `PreferenceValue` wire codec, and the transport interface the generated
 * client calls. It has no imports, so generated SDKs take no new dependency.
 */
export const PREFERENCES_RUNTIME_SOURCE =
  `export type PreferenceLevel = "USER" | "ORGANIZATION" | "ENROLLMENT";
export type PreferenceMode = "read-write" | "write-only";

export interface NestedFieldEntry {
  readonly id: string;
  readonly field: PreferenceField;
}

export type PreferenceField =
  | { readonly type: "enumeration"; readonly enumerations: readonly string[]; readonly subfields: readonly NestedFieldEntry[] }
  | { readonly type: "timezone" | "rid" | "ontology" | "object"; readonly subfields: readonly NestedFieldEntry[] }
  | { readonly type: "text"; readonly maxLength: number; readonly subfields: readonly NestedFieldEntry[] }
  | { readonly type: "number"; readonly min?: number; readonly max?: number; readonly subfields: readonly NestedFieldEntry[] }
  | { readonly type: "object-type"; readonly interface: string; readonly subfields: readonly NestedFieldEntry[] }
  | { readonly type: "list"; readonly maxItems: number; readonly item: PreferenceField }
  | { readonly type: "struct"; readonly fields: readonly NestedFieldEntry[] };

/**
 * A typed handle on one preference. \`TValue\` is the value type; \`TDefault\` is
 * \`TValue\` when the schema declares a default, so reads never resolve to
 * \`undefined\`, and \`undefined\` otherwise.
 */
export interface PreferenceDescriptor<
  TId extends string = string,
  TValue = unknown,
  TDefault extends TValue | undefined = TValue | undefined,
> {
  readonly id: TId;
  readonly categoryId: string;
  readonly displayName?: string;
  readonly description?: string;
  readonly mode: PreferenceMode;
  readonly levels: readonly PreferenceLevel[];
  readonly field: PreferenceField;
  readonly defaultValue: TDefault;
  /** Type-only brand carrying the value type; always undefined at runtime. */
  readonly __value?: TValue;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyPreferenceDescriptor = PreferenceDescriptor<string, any, any>;

export type PreferenceValueOf<P> = P extends PreferenceDescriptor<string, infer V, infer _D> ? V : never;

/** The value a read resolves to: never undefined when the schema declares a default. */
export type ResolvedPreferenceValue<P> = P extends PreferenceDescriptor<string, infer V, infer D>
  ? undefined extends D ? V | undefined : V
  : never;

/** The Backpack \`PreferenceValue\` conjure union, as JSON on the wire. */
export type PreferenceValueWire =
  | { readonly type: "string"; readonly string: string }
  | { readonly type: "stringV2"; readonly stringV2: ScalarWire<string> }
  | { readonly type: "number"; readonly number: ScalarWire<number> }
  | { readonly type: "rid"; readonly rid: ScalarWire<string> }
  | { readonly type: "ontology"; readonly ontology: ScalarWire<string> }
  | { readonly type: "objectType"; readonly objectType: ScalarWire<string> }
  | { readonly type: "object"; readonly object: ScalarWire<string> }
  | { readonly type: "list"; readonly list: { readonly values: readonly PreferenceValueWire[] } }
  | { readonly type: "struct"; readonly struct: { readonly values: Readonly<Record<string, PreferenceValueWire>> } };

interface ScalarWire<T> {
  readonly value: T;
  readonly subfields?: Readonly<Record<string, PreferenceValueWire>>;
}

export interface UserOverrideUpdateWire {
  readonly preferenceId: string;
  /** Absent clears the override. */
  readonly value?: PreferenceValueWire;
}

/**
 * The calls the generated client makes. Bind it to the PACK preferences
 * runtime (or any HTTP client for the preference endpoints). Values are in
 * Backpack wire form; the generated client does the typed conversion.
 */
export interface PreferencesTransport {
  /** Effective values for the caller. A missing key means "no value". */
  evaluate(
    preferenceIds: readonly string[],
  ): Promise<Readonly<Record<string, PreferenceValueWire | undefined>>>;
  updateUserOverrides(updates: readonly UserOverrideUpdateWire[]): Promise<void>;
}

export class PreferenceValueError extends Error {
  constructor(readonly path: string, message: string) {
    super(\`\${path}: \${message}\`);
    this.name = "PreferenceValueError";
  }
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

/** Convert a typed value to Backpack wire form, checking it against the field. */
export function encodePreferenceValue(
  field: PreferenceField,
  value: unknown,
  path = "value",
): PreferenceValueWire {
  if (field.type === "list") {
    if (!Array.isArray(value)) throw new PreferenceValueError(path, "expected an array");
    if (value.length > field.maxItems) {
      throw new PreferenceValueError(path, \`at most \${field.maxItems} items are allowed\`);
    }
    return {
      type: "list",
      list: { values: value.map((v, i) => encodePreferenceValue(field.item, v, \`\${path}[\${i}]\`)) },
    };
  }
  if (field.type === "struct") {
    return { type: "struct", struct: { values: encodeEntries(field.fields, value, path) } };
  }
  let scalar = value;
  let subfields: Record<string, PreferenceValueWire> | undefined;
  if (field.subfields.length > 0) {
    if (!isRecord(value)) throw new PreferenceValueError(path, "expected { value, subfields }");
    scalar = value["value"];
    subfields = encodeEntries(field.subfields, value["subfields"], \`\${path}.subfields\`);
  }
  checkScalar(field, scalar, path);
  const wireType = SCALAR_WIRE_TYPE[field.type];
  const payload = subfields == null ? { value: scalar } : { value: scalar, subfields };
  return { type: wireType, [wireType]: payload } as PreferenceValueWire;
}

/** Convert a Backpack wire value to its typed form. */
export function decodePreferenceValue(
  field: PreferenceField,
  wire: PreferenceValueWire,
  path = "value",
): unknown {
  if (field.type === "list") {
    if (wire.type !== "list") throw unexpectedVariant(path, "list", wire);
    return wire.list.values.map((v, i) => decodePreferenceValue(field.item, v, \`\${path}[\${i}]\`));
  }
  if (field.type === "struct") {
    if (wire.type !== "struct") throw unexpectedVariant(path, "struct", wire);
    return decodeEntries(field.fields, wire.struct.values, path);
  }
  const expected = SCALAR_WIRE_TYPE[field.type];
  let scalar: ScalarWire<unknown>;
  if (wire.type === "string" && expected === "stringV2") {
    // Legacy variant: equivalent to stringV2 with no subfields.
    scalar = { value: wire.string };
  } else if (wire.type === expected) {
    scalar = (wire as unknown as Record<string, ScalarWire<unknown>>)[expected]!;
  } else {
    throw unexpectedVariant(path, expected, wire);
  }
  if (field.subfields.length === 0) {
    return scalar.value;
  }
  return {
    value: scalar.value,
    subfields: decodeEntries(field.subfields, scalar.subfields ?? {}, \`\${path}.subfields\`),
  };
}

/**
 * Whether \`value\` is a valid typed value for \`field\`: the right shape, and
 * within the constraints types can't express (enumeration values, text
 * max-length, number bounds, list max-items).
 */
export function isPreferenceValue(field: PreferenceField, value: unknown): boolean {
  try {
    encodePreferenceValue(field, value);
    return true;
  } catch (e) {
    if (e instanceof PreferenceValueError) return false;
    throw e;
  }
}

/** Type guard narrowing \`value\` to \`pref\`'s value type. */
export function isValueOf<P extends AnyPreferenceDescriptor>(
  pref: P,
  value: unknown,
): value is PreferenceValueOf<P> {
  return isPreferenceValue(pref.field, value);
}

function encodeEntries(
  entries: readonly NestedFieldEntry[],
  value: unknown,
  path: string,
): Record<string, PreferenceValueWire> {
  if (!isRecord(value)) throw new PreferenceValueError(path, "expected an object");
  const result: Record<string, PreferenceValueWire> = {};
  for (const entry of entries) {
    if (!(entry.id in value)) throw new PreferenceValueError(path, \`missing '\${entry.id}'\`);
    result[entry.id] = encodePreferenceValue(entry.field, value[entry.id], \`\${path}.\${entry.id}\`);
  }
  for (const key of Object.keys(value)) {
    if (!entries.some(e => e.id === key)) {
      throw new PreferenceValueError(path, \`unknown key '\${key}'\`);
    }
  }
  return result;
}

function decodeEntries(
  entries: readonly NestedFieldEntry[],
  wire: Readonly<Record<string, PreferenceValueWire>>,
  path: string,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const entry of entries) {
    const v = wire[entry.id];
    if (v == null) throw new PreferenceValueError(path, \`missing '\${entry.id}'\`);
    result[entry.id] = decodePreferenceValue(entry.field, v, \`\${path}.\${entry.id}\`);
  }
  return result;
}

function checkScalar(field: PreferenceField, value: unknown, path: string): void {
  switch (field.type) {
    case "enumeration":
      if (typeof value !== "string" || !field.enumerations.includes(value)) {
        throw new PreferenceValueError(path, \`expected one of \${field.enumerations.join(", ")}\`);
      }
      return;
    case "text":
      if (typeof value !== "string" || value.length > field.maxLength) {
        throw new PreferenceValueError(path, \`expected a string of at most \${field.maxLength} characters\`);
      }
      return;
    case "number":
      if (
        typeof value !== "number" || !Number.isFinite(value)
        || (field.min != null && value < field.min) || (field.max != null && value > field.max)
      ) {
        throw new PreferenceValueError(path, "expected a finite number within the field's bounds");
      }
      return;
    default:
      if (typeof value !== "string") throw new PreferenceValueError(path, "expected a string");
  }
}

function unexpectedVariant(path: string, expected: string, wire: PreferenceValueWire): PreferenceValueError {
  return new PreferenceValueError(path, \`expected a '\${expected}' value, got '\${wire.type}'\`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

/** Read one preference through the transport, applying the schema default. */
export async function readPreference<P extends AnyPreferenceDescriptor>(
  transport: PreferencesTransport,
  pref: P,
): Promise<ResolvedPreferenceValue<P>> {
  const values = await readPreferences(transport, [pref]);
  return values[pref.id] as ResolvedPreferenceValue<P>;
}

/** Read several preferences in one call, applying schema defaults. Keyed by preference id. */
export async function readPreferences(
  transport: PreferencesTransport,
  prefs: readonly AnyPreferenceDescriptor[],
): Promise<Record<string, unknown>> {
  for (const pref of prefs) {
    if (pref.mode === "write-only") {
      throw new PreferenceValueError(pref.id, "write-only preferences can't be read");
    }
  }
  const wire = await transport.evaluate(prefs.map(p => p.id));
  const result: Record<string, unknown> = {};
  for (const pref of prefs) {
    const v = wire[pref.id];
    result[pref.id] = v == null ? pref.defaultValue : decodePreferenceValue(pref.field, v, pref.id);
  }
  return result;
}

/** Set (or, with \`undefined\`, clear) the caller's override for one preference. */
export async function writeUserOverride<P extends AnyPreferenceDescriptor>(
  transport: PreferencesTransport,
  pref: P,
  value: PreferenceValueOf<P> | undefined,
): Promise<void> {
  if (!pref.levels.includes("USER")) {
    throw new PreferenceValueError(pref.id, "this preference can't be set at the USER level");
  }
  await transport.updateUserOverrides([
    value === undefined
      ? { preferenceId: pref.id }
      : { preferenceId: pref.id, value: encodePreferenceValue(pref.field, value, pref.id) },
  ]);
}
`;
