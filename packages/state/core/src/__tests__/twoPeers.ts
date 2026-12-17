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

import * as Y from "yjs";

/**
 * Two copies of one document that exchange edits only when a test says so, so the edits made
 * between syncs are concurrent. A sync delivers a peer's edits in the order they were made, and
 * a peer never passes on edits it received.
 *
 * Client ids are fixed (A is 1, B is 2), so concurrent writes resolve the same way on every run:
 * when both peers set the same key, B's value wins.
 */
export interface TwoPeers {
  readonly a: Y.Doc;
  readonly b: Y.Doc;
  /** Delivers A's waiting edits to B. */
  readonly syncAToB: () => void;
  /** Delivers B's waiting edits to A. */
  readonly syncBToA: () => void;
  /** Delivers each peer's waiting edits to the other. */
  readonly syncBoth: () => void;
}

interface Peer {
  readonly doc: Y.Doc;
  readonly waiting: Uint8Array[];
}

const RECEIVED = Symbol("received");

export function createTwoPeers(): TwoPeers {
  const a = createPeer(1);
  const b = createPeer(2);
  return {
    a: a.doc,
    b: b.doc,
    syncAToB: () => deliver(a, b),
    syncBToA: () => deliver(b, a),
    syncBoth: () => {
      deliver(a, b);
      deliver(b, a);
    },
  };
}

function createPeer(clientId: number): Peer {
  const doc = new Y.Doc();
  doc.clientID = clientId;
  const waiting: Uint8Array[] = [];
  doc.on("update", (update: Uint8Array, origin: unknown) => {
    if (origin !== RECEIVED) {
      waiting.push(update);
    }
  });
  return { doc, waiting };
}

function deliver(from: Peer, to: Peer): void {
  for (const update of from.waiting.splice(0)) {
    Y.applyUpdate(to.doc, update, RECEIVED);
  }
}
