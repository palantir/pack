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
 * Hand-written JSON wire types for Backpack's third-party (TPA) preference
 * schema response. Backpack's generated conjure client lives in an internal
 * registry this public package can't depend on, so these mirror its conjure
 * definitions (`preferences-model.yml`) directly.
 *
 * MOCK: the TPA `getSchema` endpoint isn't defined yet. Field, value, mode and
 * level shapes match Backpack's existing first-party conjure types
 * (`PreferenceField`, `PreferenceValue`, `PreferenceMode`, `PreferenceLevel`);
 * the response envelope and the per-preference `displayName`, `description`
 * and `defaultValue` are our best guess at what `getSchema` will return.
 * Update this file once the endpoint lands.
 */

/** Response of Backpack's `getSchema(schemaRid)` for a third-party app. */
export interface GetPreferenceSchemaResponseWire {
  readonly schemaRid: string;
  readonly thirdPartyApplicationRid: string;
  readonly schemaName: string;
  readonly version: number;
  readonly schema: PreferenceSchemaWire;
}

export interface PreferenceSchemaWire {
  /** Categories in display order. */
  readonly categories: readonly PreferenceCategoryWire[];
  readonly preferences: Readonly<Record<string, PreferenceConfigurationWire>>;
}

export interface PreferenceCategoryWire {
  readonly id: string;
  readonly displayName?: string;
  readonly description?: string;
  /** Ids of the preferences in this category, in display order. */
  readonly preferences: readonly string[];
}

export type PreferenceModeWire = "READ_WRITE" | "WRITE_ONLY";
export type PreferenceLevelWire = "USER" | "ORGANIZATION" | "ENROLLMENT";

export interface PreferenceConfigurationWire {
  readonly field: PreferenceFieldWire;
  readonly mode: PreferenceModeWire;
  /** A conjure `set`; order is not meaningful. */
  readonly levels: readonly PreferenceLevelWire[];
  readonly displayName?: string;
  readonly description?: string;
  readonly defaultValue?: PreferenceValueWire;
}

/** Conjure lists may be omitted from JSON when empty. */
type Subfields = { readonly subfields?: readonly NestedPreferenceFieldEntryWire[] };

export interface NestedPreferenceFieldEntryWire {
  readonly fieldId: string;
  readonly field: NestedPreferenceFieldWire;
}

export type PreferenceFieldReferenceWire =
  | { readonly type: "preferenceId"; readonly preferenceId: string }
  | { readonly type: "fieldId"; readonly fieldId: string };

/** Backpack's `NestedPreferenceField` union: every field type except `overrides`. */
export type NestedPreferenceFieldWire =
  | {
    readonly type: "enumeration";
    readonly enumeration: { readonly enumerations: readonly string[] } & Subfields;
  }
  | { readonly type: "timezone"; readonly timezone: Subfields }
  | { readonly type: "rid"; readonly rid: Subfields }
  | { readonly type: "text"; readonly text: { readonly maxLength: number } & Subfields }
  | {
    readonly type: "number";
    readonly number: { readonly min?: number; readonly max?: number } & Subfields;
  }
  | { readonly type: "ontology"; readonly ontology: Subfields }
  | {
    readonly type: "objectType";
    readonly objectType: {
      readonly interfaceApiName: string;
      readonly ontologyFieldRef: PreferenceFieldReferenceWire;
    } & Subfields;
  }
  | {
    readonly type: "object";
    readonly object: { readonly objectTypeFieldRef: PreferenceFieldReferenceWire } & Subfields;
  }
  | {
    readonly type: "list";
    readonly list: { readonly maxItems: number; readonly item: NestedPreferenceFieldWire };
  }
  | {
    readonly type: "struct";
    readonly struct: { readonly fields?: readonly NestedPreferenceFieldEntryWire[] };
  };

/** Backpack's `PreferenceField` union. */
export type PreferenceFieldWire =
  | NestedPreferenceFieldWire
  | { readonly type: "overrides"; readonly overrides: { readonly crossAppPreferenceId: string } };

/** Backpack's `PreferenceValue` union. */
export type PreferenceValueWire =
  | { readonly type: "string"; readonly string: string }
  | { readonly type: "stringV2"; readonly stringV2: ScalarValueWire<string> }
  | { readonly type: "number"; readonly number: ScalarValueWire<number> }
  | { readonly type: "rid"; readonly rid: ScalarValueWire<string> }
  | { readonly type: "ontology"; readonly ontology: ScalarValueWire<string> }
  | { readonly type: "objectType"; readonly objectType: ScalarValueWire<string> }
  | { readonly type: "object"; readonly object: ScalarValueWire<string> }
  | { readonly type: "list"; readonly list: { readonly values: readonly PreferenceValueWire[] } }
  | {
    readonly type: "struct";
    readonly struct: { readonly values: Readonly<Record<string, PreferenceValueWire>> };
  };

export interface ScalarValueWire<T> {
  readonly value: T;
  readonly subfields?: Readonly<Record<string, PreferenceValueWire>>;
}
