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
import { describe, expect, it } from "vitest";
import { getRecordSnapshot, setRecord, updateRecord } from "../service/YjsSchemaMapper.js";
import { createTwoPeers } from "./twoPeers.js";

const folderId = "folder-1" as RecordId;

describe("createTwoPeers", () => {
  it("keeps each peer's edits to itself until it syncs", () => {
    const peers = createTwoPeers();

    setRecord(peers.a, "Folder", folderId, { name: "Layers" });
    expect(getRecordSnapshot(peers.b, "Folder", folderId)).toBeUndefined();

    peers.syncAToB();
    expect(getRecordSnapshot(peers.b, "Folder", folderId)).toEqual({ name: "Layers" });
  });

  it("merges concurrent edits to different fields once both peers sync", () => {
    const peers = createTwoPeers();
    setRecord(peers.a, "Folder", folderId, { name: "Layers", visible: true });
    peers.syncAToB();

    updateRecord(peers.a, "Folder", folderId, { name: "Shapes" });
    updateRecord(peers.b, "Folder", folderId, { visible: false });
    peers.syncBoth();

    expect(getRecordSnapshot(peers.a, "Folder", folderId)).toEqual({
      name: "Shapes",
      visible: false,
    });
    expect(getRecordSnapshot(peers.b, "Folder", folderId)).toEqual(
      getRecordSnapshot(peers.a, "Folder", folderId),
    );
  });

  it("resolves concurrent writes to one field the same way on both peers, B winning", () => {
    const peers = createTwoPeers();
    setRecord(peers.a, "Folder", folderId, { name: "Layers" });
    peers.syncAToB();

    // A writes last, so B winning comes from the client-id tie-break, not from write order.
    updateRecord(peers.b, "Folder", folderId, { name: "From B" });
    updateRecord(peers.a, "Folder", folderId, { name: "From A" });
    peers.syncBoth();

    expect(getRecordSnapshot(peers.a, "Folder", folderId)).toEqual({ name: "From B" });
    expect(getRecordSnapshot(peers.b, "Folder", folderId)).toEqual({ name: "From B" });
  });
});
