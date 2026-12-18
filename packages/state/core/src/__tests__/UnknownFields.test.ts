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
  DocumentMetadata,
  DocumentSchema,
  FieldDef,
  Model,
  ModelData,
  RecordId,
  UpgradeRegistryMap,
} from "@palantir/pack.document-schema.model-types";
import { Metadata } from "@palantir/pack.document-schema.model-types";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { z } from "zod";
import { getRecordSnapshot, setRecord } from "../service/YjsSchemaMapper.js";
import { getStateModule } from "../types/StateModule.js";
import { createTestApp } from "./testUtils.js";

const primitive: FieldDef = { type: { kind: "primitive" } };

// This app's schema. A newer minor version adds `label` to boxes, which this app doesn't have.
const upgrades: UpgradeRegistryMap = {
  Box: { modelName: "Box", allFields: { color: primitive, left: primitive }, steps: [] },
  Circle: { modelName: "Circle", allFields: { radius: primitive }, steps: [] },
  Shape: {
    modelName: "Shape",
    discriminant: "shapeType",
    variants: { box: "Box", circle: "Circle" },
  },
};
const shapeId = "shape-1" as RecordId;

/** Save a record as this app. The first save for an ID creates it, as a newer app would. */
function save(yDoc: Y.Doc, storageName: string, data: object): void {
  setRecord(yDoc, storageName, shapeId, data as ModelData<Model>, undefined, upgrades);
}

describe("setRecord on a record with fields this app doesn't have", () => {
  it("keeps those fields and deletes known fields left out", () => {
    const yDoc = new Y.Doc();
    save(yDoc, "Box", { color: "red", left: 0, label: "Hi" });

    save(yDoc, "Box", { left: 5 });

    expect(getRecordSnapshot(yDoc, "Box", shapeId)).toEqual({ left: 5, label: "Hi" });
  });

  it("keeps them on a union record that stays the same variant", () => {
    const yDoc = new Y.Doc();
    save(yDoc, "Shape", { shapeType: "box", color: "red", left: 0, label: "Hi" });

    save(yDoc, "Shape", { shapeType: "box", left: 5 });

    expect(getRecordSnapshot(yDoc, "Shape", shapeId)).toEqual({
      shapeType: "box",
      left: 5,
      label: "Hi",
    });
  });

  it("deletes them when a union record changes variant", () => {
    const yDoc = new Y.Doc();
    save(yDoc, "Shape", { shapeType: "box", color: "red", left: 0, label: "Hi" });

    save(yDoc, "Shape", { shapeType: "circle", radius: 3 });

    expect(getRecordSnapshot(yDoc, "Shape", shapeId)).toEqual({ shapeType: "circle", radius: 3 });
  });

  it("keeps them when the app calls setRecord through the state module", async () => {
    const boxSchema = z.object({ color: z.string().optional(), left: z.number() });
    const BoxModel: Model<z.infer<typeof boxSchema>, typeof boxSchema> = {
      __type: {} as z.infer<typeof boxSchema>,
      zodSchema: boxSchema,
      [Metadata]: { name: "Box" },
    };
    const schema = {
      Box: BoxModel,
      [Metadata]: { version: 1, upgrades },
    } as const satisfies DocumentSchema;
    const metadata: DocumentMetadata = {
      name: "Unknown fields",
      documentTypeName: "TestType",
      ontologyRid: "test-ontology-rid",
      security: {
        mandatory: { classification: ["MU"], markings: [] },
        discretionary: { owners: [], editors: [], viewers: [] },
      },
    };
    const stateModule = getStateModule(createTestApp());
    const docRef = await stateModule.createDocument(metadata, schema);
    const boxes = docRef.getRecords(schema.Box);
    // As saved by a newer app, which knows `label`.
    await stateModule.setCollectionRecord(boxes, shapeId, { left: 0, label: "Hi" } as never);

    await stateModule.setCollectionRecord(boxes, shapeId, { left: 5 });

    expect(await boxes.get(shapeId)!.getSnapshot()).toEqual({ left: 5, label: "Hi" });
  });
});
