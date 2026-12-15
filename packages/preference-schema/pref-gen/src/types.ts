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
 * The normalized, camelCase model the CLI works with internally. It is parsed from the
 * hyphenated Backpack asset DSL (max-length -> maxLength, etc.) so the schema the agent edits
 * stays a valid Backpack preference asset while the generator reads a conventional TS shape.
 */
export interface PreferenceSchema {
  readonly app: AppMetadata;
  readonly categories: readonly PreferenceCategory[];
}

export interface AppMetadata {
  /** Written to the asset as `app.id`; becomes the Backpack WorkspaceAppId at publish time. */
  readonly id: string;
  readonly disableAppEnablementCheck?: boolean;
}

export interface PreferenceCategory {
  readonly id: string;
  readonly preferences: readonly Preference[];
}

export interface Preference {
  readonly id: string;
  readonly field: PreferenceField;
}

/**
 * The field types pack.cli supports today: the common Backpack `PreferenceField` members. The
 * ontology/object/object-type types and `subfields` are valid Backpack but not yet handled here;
 * the parser flags them rather than silently dropping them.
 */
export type PreferenceField =
  | TextField
  | NumberField
  | EnumerationField
  | ListField
  | StructField
  | OverridesField
  | TimezoneField
  | RidField;

export interface TextField {
  readonly type: "text";
  readonly maxLength: number;
}

export interface NumberField {
  readonly type: "number";
  readonly min?: number;
  readonly max?: number;
}

export interface EnumerationField {
  readonly type: "enumeration";
  readonly enumerations: readonly string[];
}

export interface ListField {
  readonly type: "list";
  readonly maxItems: number;
  readonly item: PreferenceField;
}

export interface StructField {
  readonly type: "struct";
  readonly fields: readonly StructMember[];
}

export interface OverridesField {
  readonly type: "overrides";
  readonly crossAppPreferenceId: string;
}

export interface TimezoneField {
  readonly type: "timezone";
}

export interface RidField {
  readonly type: "rid";
}

export interface StructMember {
  readonly id: string;
  readonly field: PreferenceField;
}

/** The CLI's own config (not part of the Backpack asset). appId is read from the asset's app.id. */
export interface PreferencesConfig {
  readonly outDir: string;
}

export type Severity = "error" | "warning";

/** A single finding. `path` is a dotted/bracketed location into the schema; `fix` is advice. */
export interface Diagnostic {
  readonly code: DiagnosticCode;
  readonly severity: Severity;
  readonly path: string;
  readonly message: string;
  readonly fix?: string;
}

/**
 * Stable codes shared by the parser, the validator, and errors.md. Grouped: `schema-*` are
 * structural (shape/unknown/required/type), `pref-*` are meaning, `safe-*` are compatibility.
 */
export type DiagnosticCode =
  | "schema-yaml-syntax"
  | "schema-duplicate-key"
  | "schema-unknown-property"
  | "schema-missing-property"
  | "schema-wrong-type"
  | "schema-unknown-field-type"
  | "schema-unsupported-field-type"
  | "schema-field-property-not-allowed"
  | "schema-overrides-nested"
  | "pref-duplicate-category-id"
  | "pref-duplicate-preference-id"
  | "pref-duplicate-field-id"
  | "pref-invalid-id"
  | "pref-id-collision"
  | "pref-blank-id"
  | "pref-text-max-length"
  | "pref-number-bounds"
  | "pref-enumeration-empty"
  | "pref-enumeration-duplicate"
  | "pref-list-max-items"
  | "pref-struct-empty"
  | "pref-unknown-cross-app-preference"
  | "config-invalid"
  | "safe-change-skipped"
  | "safe-deleted-preference"
  | "safe-deleted-category"
  | "safe-changed-type"
  | "safe-narrowed-text"
  | "safe-narrowed-list"
  | "safe-tightened-number"
  | "safe-removed-enumeration";

export function hasErrors(diagnostics: readonly Diagnostic[]): boolean {
  return diagnostics.some(d => d.severity === "error");
}
