# @palantir/pack.state.foundry-event

## 0.38.0

### Minor Changes

- 08f4f19: Regenerate the platform SDK from api-gateway 1.1977.0, which adds indexed fields and document search filters, `Documents.getBatch`, document content download, the `orderedSet` field type, and optional schema versions when creating a document type. `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1977.0 or newer, and gotham-objects-gateway 2.1001.0 or newer on stacks that run it.

### Patch Changes

- Updated dependencies [1ff7fe3]
- Updated dependencies [08f4f19]
- Updated dependencies [0eefbca]
- Updated dependencies [266112a]
  - @palantir/pack.state.core@0.38.0
  - @palantir/pack.core@0.38.0
  - @palantir/pack.document-schema.model-types@0.38.0
  - @palantir/pack.auth@0.38.0

## 0.37.0

### Minor Changes

- 1503704: Ack sent document edits by `editId` alone, instead of only when the server's update carries this tab's `clientId`. Edits that come back in a gap fill under another tab's `clientId` are now acked right away instead of being resent. This also lets the backend later save edits from several tabs in one batch.

### Patch Changes

- @palantir/pack.auth@0.37.0
- @palantir/pack.core@0.37.0
- @palantir/pack.document-schema.model-types@0.37.0
- @palantir/pack.state.core@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [214fed5]
  - @palantir/pack.document-schema.model-types@0.36.0
  - @palantir/pack.state.core@0.36.0
  - @palantir/pack.auth@0.36.0
  - @palantir/pack.core@0.36.0

## 0.35.0

### Minor Changes

- f5c100e: Regenerate the platform SDK from api-gateway 1.1895.0, which adds the `resourceIdentifierRef` field value type (`FieldValueResourceIdentifierRef`). `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1895.0 or newer, and gotham-objects-gateway 2.959.0 or newer on stacks that run it.

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.document-schema.model-types@0.35.0
  - @palantir/pack.state.core@0.35.0
  - @palantir/pack.auth@0.35.0

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.
- 8810d4c: Use the generated platform SDK instead of npm `@osdk/foundry.pack`. PACK now generates the Pack API client itself into `@palantir/pack.core` (imported as `@palantir/pack.core/generatedPlatformSdk`), and `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` use it. It is generated from api-gateway 1.1885.0, which adds union variant metadata (`variantMetadata`) and `Documents.recordView`. These packages now require api-gateway 1.1885.0 or newer, and gotham-objects-gateway 2.955.0 or newer on stacks that run it.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
- Updated dependencies [9e646b9]
  - @palantir/pack.auth@0.34.0
  - @palantir/pack.core@0.34.0
  - @palantir/pack.document-schema.model-types@0.34.0
  - @palantir/pack.state.core@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
  - @palantir/pack.document-schema.model-types@0.33.0
  - @palantir/pack.state.core@0.33.0
  - @palantir/pack.auth@0.33.0
  - @palantir/pack.core@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [45c19fe]
  - @palantir/pack.document-schema.model-types@0.32.0
  - @palantir/pack.state.core@0.32.0
  - @palantir/pack.auth@0.32.0
  - @palantir/pack.core@0.32.0

## 0.31.0

### Minor Changes

- 5e7c9b9: `createPublishedVersion` now rejects while this client still has edits the server hasn't saved. Before, those edits were left out of the version without warning. Try again once they're saved.

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.document-schema.model-types@0.31.0
  - @palantir/pack.state.core@0.31.0
  - @palantir/pack.auth@0.31.0
  - @palantir/pack.core@0.31.0

## 0.30.0

### Minor Changes

- 08633a3: Expose a persistent refresh-required document error when updates remain unacknowledged after the retry limit. Stop outgoing updates and block local record writes until a fresh document is loaded, while continuing to receive remote changes. The retry limit is only spent while the transport is connected, so a network outage no longer counts against it.
- 81c2fb0: Increase the outgoing CometD message limit from 64 KiB to 1 MiB so larger document updates can sync.

### Patch Changes

- Updated dependencies [08633a3]
  - @palantir/pack.document-schema.model-types@0.30.0
  - @palantir/pack.state.core@0.30.0
  - @palantir/pack.auth@0.30.0
  - @palantir/pack.core@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.auth@0.29.0
- @palantir/pack.core@0.29.0
- @palantir/pack.document-schema.model-types@0.29.0
- @palantir/pack.state.core@0.29.0

## 0.28.0

### Minor Changes

- 50d8b43: Stop discarding local writes made while a document's initial load is in flight. Between the Yjs `update` listener being attached in `startDocumentSync` and the server's first revision arriving, local updates hit a `lastRevisionId == null` check and were dropped with only a log line. The publish payload carries no revision of its own — the server resolves a publish against the revision the client last acknowledged on its update subscription — so there was nothing to publish against yet. Nothing surfaced the loss: the writing client read its own value back correctly, while the update never reached the server and peers never saw it. Those updates are now held and flushed in order once the first revision establishes `lastRevisionId`.

  Two cases that were previously silent now say so. Held updates that are still queued when sync stops are discarded with a warning rather than quietly, since a load that never completes leaves them with nothing to publish against. A queue that grows past a threshold warns that the load looks stuck instead of accumulating unnoticed.

  Two windows remain, both of them earlier than the one this fixes, and both still silent.

  Writes made before any data subscription opens are still lost: the `update` listener is only attached when the first data subscription registers, so those transactions produce no event to publish.

  Writes made _during_ the open are also still lost. `FoundryDocumentService.onDataSubscriptionOpened` reports `load: LOADING` and `live: CONNECTING`, then awaits `waitForMetadataLoad` — an HTTP round-trip — before calling `startDocumentSync`, which is where the publish-side listener is attached. Across that window the document already reports itself as loading, but a write produces no publish event at all, so it is dropped with neither a queue entry nor a log line. That window is plausibly longer than the one the queue covers. Closing it means hoisting the hold into `FoundryDocumentService`, which owns the `Y.Doc` for the whole open, rather than `FoundryEventService`, which does not exist until `startDocumentSync` runs.

### Patch Changes

- @palantir/pack.auth@0.28.0
- @palantir/pack.core@0.28.0
- @palantir/pack.document-schema.model-types@0.28.0
- @palantir/pack.state.core@0.28.0

## 0.27.0

### Minor Changes

- 399dd27: Maintain `live` status for the data and metadata channels. `DocumentStatus` exposes a `live: DocumentLiveStatus` per channel, but the Foundry implementation only ever set it for activity and presence — so `data.live` read `disconnected` permanently against a real stack while data synced perfectly, and `metadata.live` was never set by either implementation. A connection indicator bound to `data.live` therefore worked throughout development against `DemoDocumentService` and then read "disconnected" forever in production.

  The data channel now reports `CONNECTING` while its subscription is being established, `CONNECTED` once it is, and `ERROR` if it cannot be established or the server sends a channel error. Data-integrity failures that leave the socket healthy — a revision gap, or an update that will not apply — continue to affect `load` only. The metadata channel reports liveness for its updates subscription in both the Foundry and Demo implementations, including `ERROR` — with the causing error attached — when the subscription fails while the metadata itself remains loaded over HTTP, which is precisely the distinction `live` exists to express.

- 90464a3: Track published document updates until the server acks them (via the echoed `editId`), resending any that go unacked, so client→server delivery is resilient to dropped publishes. Resends re-publish the same message verbatim so the server can dedupe by `editId`.

### Patch Changes

- Updated dependencies [064eee7]
- Updated dependencies [aa09906]
  - @palantir/pack.state.core@0.27.0
  - @palantir/pack.auth@0.27.0
  - @palantir/pack.core@0.27.0
  - @palantir/pack.document-schema.model-types@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.auth@0.26.0
- @palantir/pack.core@0.26.0
- @palantir/pack.document-schema.model-types@0.26.0
- @palantir/pack.state.core@0.26.0

## 0.25.0

### Patch Changes

- @palantir/pack.auth@0.25.0
- @palantir/pack.core@0.25.0
- @palantir/pack.document-schema.model-types@0.25.0
- @palantir/pack.state.core@0.25.0

## 0.24.0

### Minor Changes

- f1a4f80: Surface the underlying reason for CometD publish/subscribe/handshake failures. Client-side transport errors (e.g. `maxSendBayeuxMessageSize exceeded`) live in `message.failure.exception`/`.reason` rather than `message.error`, so they previously surfaced as a bare "Failed to publish" with no detail. Failures now include the real cause in the error message and attach the raw failure as the error `cause`.
- e2108bd: Surface previously-silent event and metadata failures as errors instead of leaving documents in a stale state. Revision gaps and failed remote Y.js updates now set the document load status to `ERROR` with a descriptive cause rather than silently returning while `lastRevisionId` was already advanced — so callers see the stale state instead of acting on it. CometD handshake failures caused by a missing auth token now reject the handshake promise with the underlying cause instead of hanging. Metadata load/subscription/refetch failures that occur after a subscription is closed or a document is replaced are now logged at `warn` level for observability instead of being dropped entirely.

### Patch Changes

- Updated dependencies [baadfd9]
- Updated dependencies [276b1ae]
- Updated dependencies [ef44c87]
- Updated dependencies [eae6a45]
- Updated dependencies [767b541]
  - @palantir/pack.state.core@0.24.0
  - @palantir/pack.document-schema.model-types@0.24.0
  - @palantir/pack.auth@0.24.0
  - @palantir/pack.core@0.24.0

## 0.22.0

### Minor Changes

- 1c9e1f2: Fix document subscription ownership so activity, presence, metadata, and data channels are shared and cleaned up according to their own subscribers. Preserve client identity across data restarts, safely discard canceled asynchronous opens, and apply presence self-update filtering per subscriber.
- a5a8c7f: increase cometd max message size

### Patch Changes

- Updated dependencies [1c9e1f2]
  - @palantir/pack.state.core@0.20.0

## 0.21.0

### Minor Changes

- 9d0c61a: Bump `@osdk/foundry.pack` to `^2.68.0`, surface `owningApplicationId` on document types, and add document-to-application resolution.

  The SDK adds `owningApplicationId` to the wire `DocumentType`, populated from the type's
  metadata. `DocumentType` (state.core) now carries `owningApplicationId?: string` and
  `FoundryDocumentService` maps it through, so it rides along on every
  `loadDocumentTypeByName` / `getDocumentType` call.

  Adds `resolveDocumentApplication(docRef)` to `DocumentService` (and `app.state`), backed by
  the new `GET /v2/pack/documents/{documentId}/resolveApplication` endpoint. Given a document,
  it resolves the owning application id from the document's type metadata, returning `undefined`
  when none is configured. Unsupported on the in-memory and demo services.

  `createDocumentEditDescription` no longer sends the deprecated `eventData.version` or top-level
  `eventType` fields (both are now optional in the SDK/API and superseded by `eventData.schemaVersion`
  and `eventData.eventType`).

  `searchDocuments` accepts an optional `ontologyRid` in its options, forwarded to the search
  request to scope results to a specific ontology. Not defaulted — omitted when unset, in which
  case the document type name is searched across all ontologies.

### Patch Changes

- Updated dependencies [9d0c61a]
  - @palantir/pack.state.core@0.19.0

## 0.20.0

### Minor Changes

- 6e3062b: Bump `@osdk/foundry.pack` to `^2.66.0` and surface document channel subscription errors as typed status.

  The SDK now exports `DocumentTypeAsset` (with an optional `comment` field), so the
  generator sources it from `@osdk/foundry.pack` instead of a hand-rolled interface
  (`irGenAssetHandler` / `irDeployHandler` import it directly; local `commands/types.ts`
  removed). Generated asset JSON is unchanged.

  Surface document channel subscription errors as typed status.

  Channel subscriptions (data, presence, activity) can fail — e.g. the client's
  schema version is below the document's operational version. Previously only the
  data channel reported this, via an untyped `DocumentStatus.dataError`, and
  presence/activity errors were dropped.

  `DocumentStatus` now reports per-channel health for all four channels
  (`data`, `metadata`, `presence`, `activity`), each carrying a typed
  `error?: ChannelError` with a `ChannelErrorCode` the UI can branch on
  (`clientVersionTooLow`, `revisionTooOld`, `operationalVersionBumped`,
  `internalError`, `unknown`). Use the new `useDocumentStatus` hook to observe it.

### Patch Changes

- Updated dependencies [6e3062b]
  - @palantir/pack.document-schema.model-types@0.15.0
  - @palantir/pack.state.core@0.18.0

## 0.19.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.document-schema.model-types@0.14.0
  - @palantir/pack.state.core@0.17.0
  - @palantir/pack.auth@0.5.0
  - @palantir/pack.core@0.6.0

## 0.18.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events
- aac4760: calculate document maximum write version
- c872dde: Use backend-calculated document operational versions for schema version gating.

  Foundry document loads now provide the document's operational version, which Pack stores on document metadata and uses as the fallback version for writes that do not have a lower calculated update schema version.

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [d86ec14]
- Updated dependencies [aac4760]
- Updated dependencies [2026c0a]
- Updated dependencies [c872dde]
  - @palantir/pack.document-schema.model-types@0.13.0
  - @palantir/pack.state.core@0.16.0
  - @palantir/pack.auth@0.4.0
  - @palantir/pack.core@0.5.0

## 0.17.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef

### Patch Changes

- Updated dependencies [98803f7]
- Updated dependencies [e49616d]
  - @palantir/pack.document-schema.model-types@0.12.0
  - @palantir/pack.state.core@0.15.0
  - @palantir/pack.auth@0.3.0
  - @palantir/pack.core@0.4.0

## 0.16.0

### Minor Changes

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [d44fe3f]
- Updated dependencies [e540eba]
  - @palantir/pack.state.core@0.14.0
  - @palantir/pack.document-schema.model-types@0.11.0

## 0.15.0

### Minor Changes

- 597bb0c: rewrite websocket url

### Patch Changes

- Updated dependencies [597bb0c]
  - @palantir/pack.core@0.3.0
  - @palantir/pack.auth@0.2.0
  - @palantir/pack.document-schema.model-types@0.10.0
  - @palantir/pack.state.core@0.13.0

## 0.14.0

### Minor Changes

- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

### Patch Changes

- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.document-schema.model-types@0.9.0
  - @palantir/pack.state.core@0.12.0

## 0.13.0

### Patch Changes

- Updated dependencies [2b00422]
- Updated dependencies [222e157]
- Updated dependencies [ad7a355]
- Updated dependencies [792a1b0]
  - @palantir/pack.document-schema.model-types@0.8.0
  - @palantir/pack.state.core@0.11.0

## 0.12.0

### Minor Changes

- 71255f9: Switch to use client supported version range instead of single client version

## 0.11.0

### Minor Changes

- 646de2f: Bundle cometd directly into pack.state.foundry-event to avoid issues with different loaders needing to understand its module packaging
- 45f9caf: add client version to subscriptions
- 2a2b839: fix cometd dev mode resolution

## 0.10.0

### Minor Changes

- cd09e6f: Add metadata update channel

## 0.9.0

### Minor Changes

- 2ccb561: Update activity event types and add document operations to metadata

### Patch Changes

- Updated dependencies [2ccb561]
  - @palantir/pack.document-schema.model-types@0.7.0
  - @palantir/pack.state.core@0.10.0

## 0.8.0

### Patch Changes

- Updated dependencies [2b912f2]
  - @palantir/pack.document-schema.model-types@0.6.0
  - @palantir/pack.state.core@0.9.0

## 0.7.0

### Patch Changes

- Updated dependencies [8117bbe]
  - @palantir/pack.state.core@0.8.0

## 0.6.0

### Patch Changes

- Updated dependencies [09e51b1]
- Updated dependencies [63409f4]
  - @palantir/pack.document-schema.model-types@0.5.0
  - @palantir/pack.state.core@0.7.0

## 0.5.0

### Patch Changes

- Updated dependencies [5c7e2a2]
  - @palantir/pack.state.core@0.6.0

## 0.4.0

### Minor Changes

- 72c058b: remove hardcoded metadata response values
- ceb06a9: make filesystem type required option for doc type deploy
- 8109bd7: add compass filesystem option for document type and doc creation

### Patch Changes

- Updated dependencies [72c058b]
- Updated dependencies [ceb06a9]
- Updated dependencies [8109bd7]
  - @palantir/pack.state.core@0.5.0

## 0.3.0

### Minor Changes

- bb1ba4e: update ephemeral events and custom presence event types and search request query

### Patch Changes

- Updated dependencies [bb1ba4e]
  - @palantir/pack.document-schema.model-types@0.4.0
  - @palantir/pack.state.core@0.4.0

## 0.2.1

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.document-schema.model-types@0.3.1
  - @palantir/pack.state.core@0.3.1
  - @palantir/pack.auth@0.1.2
  - @palantir/pack.core@0.2.2

## 0.2.0

### Minor Changes

- 83e4a85: Replace local presence types with @osdk/foundry.pack types. Update presence events to use new type format.

### Patch Changes

- b02d9b7: Lazy load cometd dep and declare side-effects
- 571578c: Add Booleans to pack.schema
- fcf8655: Fix AckExtension side-effect not referencing the proper cometD module
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- Updated dependencies [9f45b8e]
- Updated dependencies [571578c]
- Updated dependencies [862daf6]
- Updated dependencies [87f1e63]
- Updated dependencies [e6e40f7]
- Updated dependencies [15f7f90]
- Updated dependencies [7ee55de]
- Updated dependencies [4a44875]
- Updated dependencies [8057223]
- Updated dependencies [19b8f5b]
  - @palantir/pack.document-schema.model-types@0.3.0
  - @palantir/pack.state.core@0.3.0
  - @palantir/pack.core@0.2.1
  - @palantir/pack.auth@0.1.1

## 0.1.2

### Patch Changes

- 0954a30: Relax validation on transaction editDescription for build environments that have duplicated @palantir/pack.document-schema.model-types. Adds a warning when this is detected
- Updated dependencies [0954a30]
  - @palantir/pack.document-schema.model-types@0.2.2
  - @palantir/pack.state.core@0.2.2

## 0.1.1

### Patch Changes

- Updated dependencies [c2012a1]
  - @palantir/pack.document-schema.model-types@0.2.1
  - @palantir/pack.state.core@0.2.1

## 0.1.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.document-schema.model-types@0.2.0
  - @palantir/pack.state.core@0.2.0
  - @palantir/pack.auth@0.1.0
  - @palantir/pack.core@0.2.0

## 0.0.2

### Patch Changes

- 4ab9c98: Update @osdk/foundry.pack dependency, add searchDocuments to FoundryEventService
- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- 67df6e4: Documented public apis
- Updated dependencies [eba27ae]
- Updated dependencies [67df6e4]
  - @palantir/pack.document-schema.model-types@0.1.1
  - @palantir/pack.core@0.1.1
  - @palantir/pack.state.core@0.1.1
  - @palantir/pack.auth@0.0.2

## 0.0.1

### Patch Changes

- 09f7acd: Add activity & presence custom event subscriptions
- 99d9186: Add doc transactions for grouping multiple edits, and include an optional edit description for activity/history
- fe9891e: Add new state packages
- Updated dependencies [8ed48e6]
- Updated dependencies [8698373]
- Updated dependencies [09f7acd]
- Updated dependencies [99d9186]
- Updated dependencies [77c07c4]
- Updated dependencies [27a3b33]
- Updated dependencies [511ee0c]
- Updated dependencies [3ebc927]
- Updated dependencies [fe9891e]
  - @palantir/pack.auth@0.0.1
  - @palantir/pack.core@0.1.0
  - @palantir/pack.document-schema.model-types@0.1.0
  - @palantir/pack.state.core@0.1.0
