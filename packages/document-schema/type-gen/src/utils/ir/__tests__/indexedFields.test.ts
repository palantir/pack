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

import type { RecordDef } from "@palantir/pack.core/generatedPlatformSdk";
import * as P from "@palantir/pack.schema";
import { defineRecord, defineSchema, defineSchemaUpdate, nextSchema } from "@palantir/pack.schema";
import { describe, expect, it } from "vitest";
import type { IFieldDef } from "../../../lib/pack-docschema-api/pack-docschema-ir/index.js";
import { resolveSchemaChain, type VersionedIrEntry } from "../../schema/resolveSchemaChain.js";
import { convertSchemaToIr } from "../../steps/convertStepsToIr.js";
import { convertIrToWireSchema } from "../convertIrToWireSchema.js";

type WireField = RecordDef["fields"][number];

function wireFieldsByKey(
  wire: ReturnType<typeof convertIrToWireSchema>,
  modelKey: string,
): Record<string, WireField> {
  const model = wire.models[modelKey] as { type: "record" } & RecordDef;
  return Object.fromEntries(model.fields.map(f => [f.key, f]));
}

function irFieldsByKey(entry: VersionedIrEntry, modelKey: string): Record<string, IFieldDef> {
  const model = entry.ir.models[modelKey]!;
  if (model.type !== "record") throw new Error(`${modelKey} is not a record`);
  return Object.fromEntries(model.record.fields.map(f => [f.key, f]));
}

describe("indexed fields end to end", () => {
  // One schema exercising the whole chain: an indexed string, an optional indexed reference, and
  // plain (non-indexed) controls of each value type.
  const schema = defineSchema({
    Doc: defineRecord("Doc", {
      docs: "A document",
      fields: {
        title: P.Indexed(P.String),
        assignee: P.Optional(P.Indexed(P.ResourceIdentifierRef)),
        plainText: P.String,
        plainRef: P.ResourceIdentifierRef,
      },
    }),
  });
  const fields = wireFieldsByKey(convertIrToWireSchema(convertSchemaToIr(schema.models)), "Doc");

  it("marks a required indexed field and strips the Indexed wrapper from its value type", () => {
    expect(fields.title!.indexed).toBe(true);
    expect(fields.title!.isOptional).toBeUndefined();
    // Same value type as the plain string field: the Indexed wrapper is fully unwrapped.
    expect(fields.title!.fieldType).toEqual(fields.plainText!.fieldType);
  });

  it("marks an optional indexed reference field and keeps it optional", () => {
    expect(fields.assignee!.indexed).toBe(true);
    expect(fields.assignee!.isOptional).toBe(true);
    expect(fields.assignee!.fieldType).toEqual(fields.plainRef!.fieldType);
  });

  it("leaves non-indexed fields unmarked", () => {
    expect(fields.plainText!.indexed).toBeUndefined();
    expect(fields.plainRef!.indexed).toBeUndefined();
  });

  it("allows adding an optional indexed field in a minor version", () => {
    const v1 = defineSchema({
      Doc: defineRecord("Doc", { docs: "A document", fields: { title: P.String } }),
    });
    const addTag = defineSchemaUpdate("addTag", (s: P.SchemaBuilder<typeof v1.models>) => ({
      Doc: s.Doc.addField("tag", P.Optional(P.Indexed(P.String))).build(),
    }));
    // Building the minor version at all proves an optional indexed field is a legal minor-version
    // add (a required or derived field would throw here).
    const v1_1 = nextSchema(v1, { bump: "minor" }).addSchemaUpdate(addTag).build();

    const { chain } = resolveSchemaChain(v1_1);
    const tag = irFieldsByKey(chain[chain.length - 1]!, "Doc").tag!;
    expect(tag.indexed).toBe(true);
    expect(tag.isOptional).toBe(true);
    expect(tag.metadata.addedInMinorVersion).toBe(1);
  });

  it("rejects Indexed nested inside an array rather than dropping the flag", () => {
    const bad = defineSchema({
      Doc: defineRecord("Doc", {
        docs: "A document",
        fields: { tags: P.Array(P.Indexed(P.String)) },
      }),
    });
    expect(() => convertSchemaToIr(bad.models)).toThrow(/top-level type/);
  });
});
