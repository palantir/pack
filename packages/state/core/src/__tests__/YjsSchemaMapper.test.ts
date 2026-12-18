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

import type { RecordId } from "@palantir/pack.document-schema.model-types";
import { describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { getRecordSnapshot, setRecord, updateRecord } from "../service/YjsSchemaMapper.js";
import { createTwoPeers } from "./twoPeers.js";

const shapeId = "shape-1" as RecordId;

describe("setRecord on an existing record", () => {
  it("writes nothing when the data hasn't changed", () => {
    const yDoc = new Y.Doc();
    const shape = { name: "Box", points: [1, 2], style: { stroke: "black" } };
    setRecord(yDoc, "Shape", shapeId, shape);
    const onUpdate = vi.fn();
    yDoc.on("update", onUpdate);

    setRecord(yDoc, "Shape", shapeId, structuredClone(shape));

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("deletes fields left out or set to undefined, nested ones too", () => {
    const yDoc = new Y.Doc();
    setRecord(yDoc, "Shape", shapeId, {
      color: "red",
      name: "Box",
      points: [1, 2],
      style: { stroke: "black", width: 1 },
    });

    setRecord(yDoc, "Shape", shapeId, {
      color: undefined,
      name: "Box",
      points: [1, 2, 3],
      style: { stroke: "black" },
    });

    expect(getRecordSnapshot(yDoc, "Shape", shapeId)).toEqual({
      name: "Box",
      points: [1, 2, 3],
      style: { stroke: "black" },
    });
  });

  // In both tests below B replaces the record. B wins ties, so rewriting a field it didn't change
  // would overwrite A's concurrent edit to that field.
  it("keeps a concurrent edit to a field it doesn't change", () => {
    const peers = createTwoPeers();
    setRecord(peers.a, "Shape", shapeId, { color: "red", name: "Box" });
    peers.syncAToB();

    updateRecord(peers.a, "Shape", shapeId, { color: "blue" });
    setRecord(peers.b, "Shape", shapeId, { color: "red", name: "Big box" });
    peers.syncBoth();

    expect(getRecordSnapshot(peers.a, "Shape", shapeId)).toEqual({
      color: "blue",
      name: "Big box",
    });
    expect(getRecordSnapshot(peers.b, "Shape", shapeId)).toEqual(
      getRecordSnapshot(peers.a, "Shape", shapeId),
    );
  });

  it("keeps a concurrent edit inside a nested object", () => {
    const peers = createTwoPeers();
    setRecord(peers.a, "Shape", shapeId, { name: "Box", style: { stroke: "black", width: 1 } });
    peers.syncAToB();

    updateRecord(peers.a, "Shape", shapeId, { style: { width: 2 } });
    setRecord(peers.b, "Shape", shapeId, { name: "Box", style: { stroke: "red", width: 1 } });
    peers.syncBoth();

    expect(getRecordSnapshot(peers.a, "Shape", shapeId)).toEqual({
      name: "Box",
      style: { stroke: "red", width: 2 },
    });
    expect(getRecordSnapshot(peers.b, "Shape", shapeId)).toEqual(
      getRecordSnapshot(peers.a, "Shape", shapeId),
    );
  });

  it("sends a change made to an array item from a snapshot", () => {
    const peers = createTwoPeers();
    setRecord(peers.a, "Shape", shapeId, { points: [{ x: 1 }] });
    peers.syncAToB();

    const shape = getRecordSnapshot(peers.a, "Shape", shapeId) as { points: Array<{ x: number }> };
    shape.points[0]!.x = 2;
    setRecord(peers.a, "Shape", shapeId, shape);
    peers.syncAToB();

    expect(getRecordSnapshot(peers.b, "Shape", shapeId)).toEqual({ points: [{ x: 2 }] });
  });

  it("sends a change made to an array item passed in earlier", () => {
    const peers = createTwoPeers();
    const shape = { points: [{ x: 1 }] };
    setRecord(peers.a, "Shape", shapeId, shape);
    peers.syncAToB();

    shape.points[0]!.x = 2;
    setRecord(peers.a, "Shape", shapeId, shape);
    peers.syncAToB();

    expect(getRecordSnapshot(peers.b, "Shape", shapeId)).toEqual({ points: [{ x: 2 }] });
  });
});
