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
 * The generator's model of a third-party app's preference schema, as loaded
 * from Backpack (see `loadPreferenceSchema`). Only the parts that matter for
 * SDK generation are kept: categories in display order, each holding its
 * preferences in display order, with defaults already in the typed (SDK) shape.
 */
export interface PreferenceSchema {
  readonly categories: readonly PreferenceCategoryDef[];
}

export interface PreferenceCategoryDef {
  readonly id: string;
  readonly displayName?: string;
  readonly description?: string;
  readonly preferences: readonly PreferenceDef[];
}

export const PREFERENCE_LEVELS = ["USER", "ORGANIZATION", "ENROLLMENT"] as const;
export type PreferenceLevel = (typeof PREFERENCE_LEVELS)[number];

export type PreferenceMode = "read-write" | "write-only";

export interface PreferenceDef {
  readonly id: string;
  readonly displayName?: string;
  readonly description?: string;
  readonly mode: PreferenceMode;
  readonly levels: readonly PreferenceLevel[];
  readonly field: PreferenceFieldDef;
  /** The default value, in the typed (SDK) shape. */
  readonly defaultValue?: unknown;
}

export interface NestedFieldEntryDef {
  readonly id: string;
  readonly field: PreferenceFieldDef;
}

interface WithSubfields {
  readonly subfields: readonly NestedFieldEntryDef[];
}

export type PreferenceFieldDef =
  | ({ readonly type: "enumeration"; readonly enumerations: readonly string[] } & WithSubfields)
  | ({ readonly type: "timezone" } & WithSubfields)
  | ({ readonly type: "text"; readonly maxLength: number } & WithSubfields)
  | ({ readonly type: "number"; readonly min?: number; readonly max?: number } & WithSubfields)
  | ({ readonly type: "rid" } & WithSubfields)
  | ({ readonly type: "ontology" } & WithSubfields)
  | ({ readonly type: "object-type"; readonly interface: string } & WithSubfields)
  | ({ readonly type: "object" } & WithSubfields)
  | { readonly type: "list"; readonly maxItems: number; readonly item: PreferenceFieldDef }
  | { readonly type: "struct"; readonly fields: readonly NestedFieldEntryDef[] };

export type PreferenceFieldType = PreferenceFieldDef["type"];

/**
 * A schema the generator can't produce an SDK for. Backpack's `validateAndSave`
 * is the source of truth for schema validity, so this only covers shapes the
 * generator can't type (e.g. cross-app `overrides` fields) or names that
 * collide once converted to identifiers.
 */
export class PreferenceSchemaError extends Error {
  constructor(readonly errors: readonly string[]) {
    super(`Unsupported preference schema:\n${errors.map(e => `  - ${e}`).join("\n")}`);
    this.name = "PreferenceSchemaError";
  }
}
