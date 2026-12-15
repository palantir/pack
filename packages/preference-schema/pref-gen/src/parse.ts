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

import yaml from "js-yaml";
import type {
  AppMetadata,
  Diagnostic,
  DiagnosticCode,
  Preference,
  PreferenceCategory,
  PreferenceField,
  PreferenceSchema,
  Severity,
  StructMember,
} from "./types.js";

/**
 * The per-field-type allowed property keys, in the hyphenated asset DSL. Mirrors
 * `PreferenceAssetParser.validateField`; any property outside a type's set is rejected. `subfields`
 * is listed where Backpack accepts it so it reads as a known-but-unsupported feature rather than an
 * unknown property.
 */
const FIELD_ALLOWED_KEYS: Readonly<Record<string, readonly string[]>> = {
  text: ["type", "max-length", "subfields"],
  number: ["type", "min", "max", "subfields"],
  enumeration: ["type", "enumerations", "subfields"],
  timezone: ["type", "subfields"],
  rid: ["type", "subfields"],
  overrides: ["type", "cross-app-preference-id"],
  list: ["type", "max-items", "item"],
  struct: ["type", "fields"],
};

/** Valid Backpack field types the CLI does not generate for yet. */
const UNSUPPORTED_FIELD_TYPES = new Set(["ontology", "object-type", "object"]);

interface Ctx {
  readonly diagnostics: Diagnostic[];
}

function add(
  ctx: Ctx,
  code: DiagnosticCode,
  path: string,
  message: string,
  fix?: string,
  severity: Severity = "error",
): void {
  ctx.diagnostics.push({ code, severity, path, message, ...(fix === undefined ? {} : { fix }) });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

function checkAllowedKeys(
  ctx: Ctx,
  obj: Record<string, unknown>,
  allowed: readonly string[],
  path: string,
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      add(
        ctx,
        "schema-unknown-property",
        path === "" ? key : `${path}.${key}`,
        `Unknown property "${key}".`,
        `Allowed here: ${allowed.join(", ")}.`,
      );
    }
  }
}

/** Parses the Backpack app preference asset DSL into the normalized model, collecting all issues. */
export function parsePreferences(
  text: string,
): { schema?: PreferenceSchema; diagnostics: Diagnostic[] } {
  const ctx: Ctx = { diagnostics: [] };

  let raw: unknown;
  try {
    raw = yaml.load(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const duplicate = /duplicate/i.test(message);
    add(
      ctx,
      duplicate ? "schema-duplicate-key" : "schema-yaml-syntax",
      "",
      duplicate ? `Duplicate key: ${message}` : `YAML syntax error: ${message}`,
      "Fix the YAML before re-running validate.",
    );
    return { diagnostics: ctx.diagnostics };
  }

  if (!isRecord(raw)) {
    add(
      ctx,
      "schema-wrong-type",
      "",
      "The schema root must be a mapping with `app` and `categories`.",
      "Start the file with an `app:` block and a `categories:` list.",
    );
    return { diagnostics: ctx.diagnostics };
  }

  checkAllowedKeys(ctx, raw, ["app", "categories"], "");
  const app = parseApp(ctx, raw.app);
  const categories = parseCategories(ctx, raw.categories);

  if (app === undefined) {
    return { diagnostics: ctx.diagnostics };
  }
  return { schema: { app, categories }, diagnostics: ctx.diagnostics };
}

function parseApp(ctx: Ctx, value: unknown): AppMetadata | undefined {
  if (value === undefined) {
    add(
      ctx,
      "schema-missing-property",
      "app",
      "Missing required `app` block.",
      "Add `app:` with an `id`, e.g. `app:\\n  id: my-app`.",
    );
    return undefined;
  }
  if (!isRecord(value)) {
    add(ctx, "schema-wrong-type", "app", "`app` must be a mapping with an `id`.");
    return undefined;
  }
  checkAllowedKeys(ctx, value, ["id", "disable-app-enablement-check"], "app");

  const id = value.id;
  if (typeof id !== "string" || id.length === 0) {
    add(
      ctx,
      "schema-missing-property",
      "app.id",
      "`app.id` is required and must be a non-empty string.",
      "Set `app.id` to the application id (the WorkspaceAppId).",
    );
    return undefined;
  }

  const disable = value["disable-app-enablement-check"];
  const app: AppMetadata = { id };
  if (typeof disable === "boolean") {
    return { ...app, disableAppEnablementCheck: disable };
  }
  return app;
}

function parseCategories(ctx: Ctx, value: unknown): PreferenceCategory[] {
  if (value === undefined) {
    add(ctx, "schema-missing-property", "categories", "Missing required `categories` list.");
    return [];
  }
  if (!Array.isArray(value)) {
    add(ctx, "schema-wrong-type", "categories", "`categories` must be a list.");
    return [];
  }
  const categories: PreferenceCategory[] = [];
  value.forEach((entry, index) => {
    const category = parseCategory(ctx, entry, `categories[${index}]`);
    if (category !== undefined) {
      categories.push(category);
    }
  });
  return categories;
}

function parseCategory(ctx: Ctx, value: unknown, path: string): PreferenceCategory | undefined {
  if (!isRecord(value)) {
    add(ctx, "schema-wrong-type", path, "Each category must be a mapping.");
    return undefined;
  }
  checkAllowedKeys(ctx, value, ["type", "id", "contains"], path);
  checkTag(ctx, value.type, "category", `${path}.type`);

  const id = requireId(ctx, value.id, `${path}.id`, "category");
  const preferences = parseContains(ctx, value.contains, `${path}.contains`);
  if (id === undefined) {
    return undefined;
  }
  return { id, preferences };
}

function parseContains(ctx: Ctx, value: unknown, path: string): Preference[] {
  if (value === undefined) {
    add(
      ctx,
      "schema-missing-property",
      path,
      "A category must have a `contains` list of preferences.",
    );
    return [];
  }
  if (!Array.isArray(value)) {
    add(ctx, "schema-wrong-type", path, "`contains` must be a list of preferences.");
    return [];
  }
  const preferences: Preference[] = [];
  value.forEach((entry, index) => {
    const preference = parsePreference(ctx, entry, `${path}[${index}]`);
    if (preference !== undefined) {
      preferences.push(preference);
    }
  });
  return preferences;
}

function parsePreference(ctx: Ctx, value: unknown, path: string): Preference | undefined {
  if (!isRecord(value)) {
    add(ctx, "schema-wrong-type", path, "Each preference must be a mapping.");
    return undefined;
  }
  // `mode` and `levels` are valid Backpack keys but not supported by pack.cli yet, so they fall
  // through checkAllowedKeys as unknown properties rather than being parsed.
  checkAllowedKeys(ctx, value, ["type", "id", "field"], path);
  checkTag(ctx, value.type, "preference", `${path}.type`);

  const id = requireId(ctx, value.id, `${path}.id`, "preference");
  const field = parseField(ctx, value.field, `${path}.field`, false);
  if (id === undefined || field === undefined) {
    return undefined;
  }
  return { id, field };
}

function parseField(
  ctx: Ctx,
  value: unknown,
  path: string,
  nested: boolean,
): PreferenceField | undefined {
  if (value === undefined) {
    add(ctx, "schema-missing-property", path, "A preference must declare a `field`.");
    return undefined;
  }
  if (!isRecord(value)) {
    add(ctx, "schema-wrong-type", path, "`field` must be a mapping with a `type`.");
    return undefined;
  }
  const type = value.type;
  if (typeof type !== "string") {
    add(ctx, "schema-missing-property", `${path}.type`, "A field must declare a `type`.");
    return undefined;
  }
  if (UNSUPPORTED_FIELD_TYPES.has(type)) {
    add(
      ctx,
      "schema-unsupported-field-type",
      `${path}.type`,
      `Field type "${type}" is valid in Backpack but not yet supported by pack.cli.`,
      "Use text, number, enumeration, list, struct, overrides, timezone, or rid for now.",
    );
    return undefined;
  }
  const allowed = FIELD_ALLOWED_KEYS[type];
  if (allowed === undefined) {
    add(
      ctx,
      "schema-unknown-field-type",
      `${path}.type`,
      `Unknown field type "${type}".`,
      `Known types: ${Object.keys(FIELD_ALLOWED_KEYS).join(", ")}.`,
    );
    return undefined;
  }
  checkFieldKeys(ctx, value, allowed, type, path);

  switch (type) {
    case "text": {
      const maxLength = requireNumber(ctx, value["max-length"], `${path}.max-length`, true);
      if (maxLength === undefined) {
        return undefined;
      }
      return { type: "text", maxLength };
    }
    case "number": {
      const min = optionalNumber(ctx, value.min, `${path}.min`);
      const max = optionalNumber(ctx, value.max, `${path}.max`);
      return {
        type: "number",
        ...(min === undefined ? {} : { min }),
        ...(max === undefined ? {} : { max }),
      };
    }
    case "enumeration": {
      if (!Array.isArray(value.enumerations)) {
        add(
          ctx,
          "schema-missing-property",
          `${path}.enumerations`,
          "An enumeration must list string `enumerations`.",
        );
        return undefined;
      }
      if (!value.enumerations.every(e => typeof e === "string")) {
        add(
          ctx,
          "schema-wrong-type",
          `${path}.enumerations`,
          "Enumeration options must be strings (quote values like \"1\" or \"true\").",
        );
        return undefined;
      }
      return { type: "enumeration", enumerations: value.enumerations as string[] };
    }
    case "timezone":
      return { type: "timezone" };
    case "rid":
      return { type: "rid" };
    case "overrides": {
      if (nested) {
        add(
          ctx,
          "schema-overrides-nested",
          `${path}.type`,
          "An `overrides` field is only allowed at the top level of a preference, not nested in a list or struct.",
          "Move the overrides preference to a category, or use a concrete field type here.",
        );
        return undefined;
      }
      const crossAppPreferenceId = requireString(
        ctx,
        value["cross-app-preference-id"],
        `${path}.cross-app-preference-id`,
      );
      if (crossAppPreferenceId === undefined) {
        return undefined;
      }
      return { type: "overrides", crossAppPreferenceId };
    }
    case "list": {
      const maxItems = requireNumber(ctx, value["max-items"], `${path}.max-items`, true);
      const item = parseItem(ctx, value.item, `${path}.item`);
      if (maxItems === undefined || item === undefined) {
        return undefined;
      }
      return { type: "list", maxItems, item };
    }
    case "struct": {
      const fields = parseStructFields(ctx, value.fields, `${path}.fields`);
      if (fields === undefined) {
        return undefined;
      }
      return { type: "struct", fields };
    }
    default:
      return undefined;
  }
}

function parseItem(ctx: Ctx, value: unknown, path: string): PreferenceField | undefined {
  if (!isRecord(value)) {
    add(ctx, "schema-wrong-type", path, "A list `item` must be a mapping with a single `field`.");
    return undefined;
  }
  checkAllowedKeys(ctx, value, ["field"], path);
  return parseField(ctx, value.field, `${path}.field`, true);
}

function parseStructFields(ctx: Ctx, value: unknown, path: string): StructMember[] | undefined {
  if (!Array.isArray(value)) {
    add(ctx, "schema-missing-property", path, "A struct must have a `fields` list.");
    return undefined;
  }
  const members: StructMember[] = [];
  value.forEach((entry, index) => {
    const memberPath = `${path}[${index}]`;
    if (!isRecord(entry)) {
      add(
        ctx,
        "schema-wrong-type",
        memberPath,
        "Each struct field must be a mapping of `id` and `field`.",
      );
      return;
    }
    checkAllowedKeys(ctx, entry, ["id", "field"], memberPath);
    const id = requireId(ctx, entry.id, `${memberPath}.id`, "struct field");
    const field = parseField(ctx, entry.field, `${memberPath}.field`, true);
    if (id !== undefined && field !== undefined) {
      members.push({ id, field });
    }
  });
  return members;
}

function checkFieldKeys(
  ctx: Ctx,
  obj: Record<string, unknown>,
  allowed: readonly string[],
  type: string,
  path: string,
): void {
  for (const key of Object.keys(obj)) {
    if (key === "subfields") {
      add(
        ctx,
        "schema-unsupported-field-type",
        `${path}.subfields`,
        "`subfields` are valid in Backpack but not yet supported by pack.cli.",
        "Model the data without subfields for now.",
      );
      continue;
    }
    if (!allowed.includes(key)) {
      add(
        ctx,
        "schema-field-property-not-allowed",
        `${path}.${key}`,
        `Property "${key}" is not allowed on a ${type} field.`,
        `A ${type} field allows: ${allowed.join(", ")}.`,
      );
    }
  }
}

function checkTag(ctx: Ctx, value: unknown, expected: string, path: string): void {
  if (value !== undefined && value !== expected) {
    add(
      ctx,
      "schema-wrong-type",
      path,
      `Expected \`type: ${expected}\` here, found ${JSON.stringify(value)}.`,
      `Use \`type: ${expected}\` or omit it.`,
    );
  }
}

function requireId(ctx: Ctx, value: unknown, path: string, what: string): string | undefined {
  if (typeof value !== "string" || value.length === 0) {
    add(ctx, "schema-missing-property", path, `A ${what} must have a non-empty \`id\`.`);
    return undefined;
  }
  return value;
}

function requireString(ctx: Ctx, value: unknown, path: string): string | undefined {
  if (typeof value !== "string" || value.length === 0) {
    add(
      ctx,
      "schema-missing-property",
      path,
      `\`${path}\` is required and must be a non-empty string.`,
    );
    return undefined;
  }
  return value;
}

function requireNumber(
  ctx: Ctx,
  value: unknown,
  path: string,
  required: boolean,
): number | undefined {
  if (value === undefined) {
    if (required) {
      add(ctx, "schema-missing-property", path, `\`${path}\` is required.`);
    }
    return undefined;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    add(ctx, "schema-wrong-type", path, `\`${path}\` must be a finite number.`);
    return undefined;
  }
  return value;
}

function optionalNumber(ctx: Ctx, value: unknown, path: string): number | undefined {
  return requireNumber(ctx, value, path, false);
}
