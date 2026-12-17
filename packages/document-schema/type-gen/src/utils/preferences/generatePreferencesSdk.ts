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

import { GENERATED_FILE_HEADER } from "../generatedFileHeader.js";
import type {
  NestedFieldEntryDef,
  PreferenceDef,
  PreferenceFieldDef,
  PreferenceSchema,
} from "./preferenceSchemaModel.js";
import { PreferenceSchemaError } from "./preferenceSchemaModel.js";
import { PREFERENCES_RUNTIME_SOURCE } from "./preferencesRuntimeSource.js";

/** Generated file contents, keyed by path relative to the output directory. */
export type PreferencesSdkFiles = ReadonlyMap<string, string>;

interface NamedPreference {
  readonly def: PreferenceDef;
  readonly categoryId: string;
  /** camelCase key in `prefs`, e.g. `timeZone`. */
  readonly key: string;
  /** PascalCase stem for types and methods, e.g. `TimeZone`. */
  readonly pascal: string;
}

/**
 * Generate a local, typed preferences SDK from a loaded preference schema.
 *
 * Output files:
 * - `_runtime.ts`: schema-independent descriptor types, wire codec and transport interface
 * - `values.ts`: a value type per preference, plus `PreferenceValues` keyed by id
 * - `preferences.ts`: a typed descriptor per preference (id, levels, mode, field, default),
 *   the `prefs` map, and category metadata
 * - `index.ts`: barrel export
 */
export function generatePreferencesSdk(schema: PreferenceSchema): PreferencesSdkFiles {
  const named = nameAll(schema);
  return new Map([
    ["_runtime.ts", GENERATED_FILE_HEADER + PREFERENCES_RUNTIME_SOURCE],
    ["values.ts", generateValues(named)],
    ["preferences.ts", generateDescriptors(schema, named)],
    ["index.ts", generateIndex()],
  ]);
}

function nameAll(schema: PreferenceSchema): NamedPreference[] {
  const result: NamedPreference[] = [];
  const byKey = new Map<string, string>();
  const errors: string[] = [];
  for (const category of schema.categories) {
    for (const def of category.preferences) {
      const pascal = toPascalCase(def.id);
      const key = pascal.charAt(0).toLowerCase() + pascal.slice(1);
      const existing = byKey.get(key);
      if (existing != null) {
        errors.push(
          `preference ids '${existing}' and '${def.id}' both map to the generated name '${key}'`,
        );
        continue;
      }
      byKey.set(key, def.id);
      result.push({ def, categoryId: category.id, key, pascal });
    }
  }
  if (errors.length > 0) {
    throw new PreferenceSchemaError(errors);
  }
  return result;
}

/** `pack-demo-time-zone-id` → `PackDemoTimeZoneId`; a leading digit gets a `P` prefix. */
export function toPascalCase(id: string): string {
  const pascal = id
    .split(/[^A-Za-z0-9]+/)
    .filter(part => part.length > 0)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  if (pascal.length === 0) return "Preference";
  return /^[0-9]/.test(pascal) ? `P${pascal}` : pascal;
}

// ---------------------------------------------------------------------------
// values.ts
// ---------------------------------------------------------------------------

function generateValues(named: readonly NamedPreference[]): string {
  let out = GENERATED_FILE_HEADER;
  for (const p of named) {
    out += jsDoc(p.def.displayName, p.def.description, `Preference \`${p.def.id}\`.`);
    out += `export type ${p.pascal}Value = ${valueType(p.def.field, "")};\n\n`;
  }
  out += `/** Value types keyed by preference id. */\n`;
  out += `export interface PreferenceValues {\n`;
  for (const p of named) {
    out += `  readonly ${JSON.stringify(p.def.id)}: ${p.pascal}Value;\n`;
  }
  out += `}\n`;
  return out;
}

function valueType(field: PreferenceFieldDef, indent: string): string {
  switch (field.type) {
    case "list":
      return `ReadonlyArray<${valueType(field.item, indent)}>`;
    case "struct":
      return entriesType(field.fields, indent);
    default: {
      const scalar = scalarType(field);
      if (field.subfields.length === 0) return scalar;
      const inner = indent + "  ";
      return `{\n${inner}readonly value: ${scalar};\n${inner}readonly subfields: ${
        entriesType(field.subfields, inner)
      };\n${indent}}`;
    }
  }
}

function scalarType(field: Exclude<PreferenceFieldDef, { type: "list" | "struct" }>): string {
  switch (field.type) {
    case "enumeration":
      return field.enumerations.map(e => JSON.stringify(e)).join(" | ");
    case "number":
      return "number";
    default:
      // timezone (IANA id), text, and rid-valued fields
      return "string";
  }
}

function entriesType(entries: readonly NestedFieldEntryDef[], indent: string): string {
  const inner = indent + "  ";
  const lines = entries.map(e =>
    `${inner}readonly ${JSON.stringify(e.id)}: ${valueType(e.field, inner)};`
  );
  return `{\n${lines.join("\n")}\n${indent}}`;
}

// ---------------------------------------------------------------------------
// preferences.ts
// ---------------------------------------------------------------------------

function generateDescriptors(schema: PreferenceSchema, named: readonly NamedPreference[]): string {
  let out = GENERATED_FILE_HEADER;
  out += `import type { PreferenceDescriptor } from "./_runtime.js";\n`;
  if (named.length > 0) {
    out += `import type {\n${
      named.map(p => `  ${p.pascal}Value,\n`).join("")
    }} from "./values.js";\n`;
  }
  out += "\n";

  for (const p of named) {
    const { def } = p;
    const hasDefault = def.defaultValue !== undefined;
    const valueTypeName = `${p.pascal}Value`;
    out += jsDoc(def.displayName, def.description, `Preference \`${def.id}\`.`);
    out += `export const ${p.key}Preference: PreferenceDescriptor<${
      JSON.stringify(def.id)
    }, ${valueTypeName}, ${hasDefault ? valueTypeName : "undefined"}> = {\n`;
    out += `  id: ${JSON.stringify(def.id)},\n`;
    out += `  categoryId: ${JSON.stringify(p.categoryId)},\n`;
    if (def.displayName != null) out += `  displayName: ${JSON.stringify(def.displayName)},\n`;
    if (def.description != null) out += `  description: ${JSON.stringify(def.description)},\n`;
    out += `  mode: ${JSON.stringify(def.mode)},\n`;
    out += `  levels: ${JSON.stringify(def.levels)},\n`;
    out += `  field: ${JSON.stringify(def.field)},\n`;
    out += `  defaultValue: ${hasDefault ? JSON.stringify(def.defaultValue) : "undefined"},\n`;
    out += `};\n\n`;
  }

  // Explicitly typed so the output satisfies `isolatedDeclarations`.
  out += `/** Every preference in the schema, keyed by its generated name. */\n`;
  out += `export const prefs: {\n`;
  for (const p of named) {
    out += `  readonly ${p.key}: typeof ${p.key}Preference;\n`;
  }
  out += `} = {\n`;
  for (const p of named) {
    out += `  ${p.key}: ${p.key}Preference,\n`;
  }
  out += `};\n\n`;

  out += `export type PreferenceId = ${
    named.length === 0 ? "never" : named.map(p => JSON.stringify(p.def.id)).join(" | ")
  };\n\n`;

  out += `export interface PreferenceCategory {\n`;
  out += `  readonly id: string;\n`;
  out += `  readonly displayName?: string;\n`;
  out += `  readonly description?: string;\n`;
  out += `  readonly preferenceIds: readonly PreferenceId[];\n`;
  out += `}\n\n`;
  out += `/** Categories in display order, each listing its preferences in display order. */\n`;
  out += `export const PREFERENCE_CATEGORIES: readonly PreferenceCategory[] = [\n`;
  for (const c of schema.categories) {
    out += `  {\n`;
    out += `    id: ${JSON.stringify(c.id)},\n`;
    if (c.displayName != null) out += `    displayName: ${JSON.stringify(c.displayName)},\n`;
    if (c.description != null) out += `    description: ${JSON.stringify(c.description)},\n`;
    out += `    preferenceIds: ${JSON.stringify(c.preferences.map(p => p.id))},\n`;
    out += `  },\n`;
  }
  out += `];\n`;
  return out;
}

// ---------------------------------------------------------------------------
// index.ts
// ---------------------------------------------------------------------------

function generateIndex(): string {
  let out = GENERATED_FILE_HEADER;
  out += `export * from "./_runtime.js";\n`;
  out += `export * from "./preferences.js";\n`;
  out += `export type * from "./values.js";\n`;
  return out;
}

// ---------------------------------------------------------------------------

function jsDoc(displayName: string | undefined, description: string | undefined, fallback: string) {
  const lines = [displayName, description].filter((l): l is string => l != null && l.length > 0);
  if (lines.length === 0) lines.push(fallback);
  const body = lines.flatMap(l => escapeDoc(l).split("\n")).map(l => ` * ${l}`.trimEnd());
  return `/**\n${body.join("\n")}\n */\n`;
}

function escapeDoc(text: string): string {
  return text.replace(/\*\//g, "*\\/");
}
