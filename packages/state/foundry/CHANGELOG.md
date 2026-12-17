# @palantir/pack.state.foundry

## 0.38.0

### Minor Changes

- 08f4f19: Regenerate the platform SDK from api-gateway 1.1977.0, which adds indexed fields and document search filters, `Documents.getBatch`, document content download, the `orderedSet` field type, and optional schema versions when creating a document type. `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1977.0 or newer, and gotham-objects-gateway 2.1001.0 or newer on stacks that run it.
- 0eefbca: Add `recordDocumentView` to the document service and state module. It records that the current user just viewed a document, updating their per-user last-view time, and returns the new and previous view times. It is backed by the Backpack `recordView` endpoint. Only artifact-backed documents track per-user views, so a Compass-backed document rejects with `RecordViewNotSupportedForFileSystem`.
- 60233ca: Record a view automatically the first time a client opens a document, updating the user's last-view time for Recent-style sorting. It records once per open (a reconnect or rerender doesn't re-record, reopening does) and is best-effort, so a document whose backend doesn't track per-user views (Compass-backed) silently no-ops.

### Patch Changes

- Updated dependencies [1ff7fe3]
- Updated dependencies [08f4f19]
- Updated dependencies [0eefbca]
- Updated dependencies [266112a]
  - @palantir/pack.state.core@0.38.0
  - @palantir/pack.core@0.38.0
  - @palantir/pack.state.foundry-event@0.38.0
  - @palantir/pack.document-schema.model-types@0.38.0
  - @palantir/pack.auth@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [1503704]
  - @palantir/pack.state.foundry-event@0.37.0
  - @palantir/pack.auth@0.37.0
  - @palantir/pack.core@0.37.0
  - @palantir/pack.document-schema.model-types@0.37.0
  - @palantir/pack.state.core@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [214fed5]
  - @palantir/pack.document-schema.model-types@0.36.0
  - @palantir/pack.state.core@0.36.0
  - @palantir/pack.state.foundry-event@0.36.0
  - @palantir/pack.auth@0.36.0
  - @palantir/pack.core@0.36.0

## 0.35.0

### Minor Changes

- f5c100e: Regenerate the platform SDK from api-gateway 1.1895.0, which adds the `resourceIdentifierRef` field value type (`FieldValueResourceIdentifierRef`). `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1895.0 or newer, and gotham-objects-gateway 2.959.0 or newer on stacks that run it.

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.state.foundry-event@0.35.0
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
  - @palantir/pack.state.foundry-event@0.34.0

## 0.33.0

### Minor Changes

- 78774fb: Map `publishedVersionCreate` and `publishedVersionDelete` activity events to typed `ActivityEventDataType.PUBLISHED_VERSION_CREATE` and `PUBLISHED_VERSION_DELETE` events with `publishedVersionId`, `name`, and `description`. They were previously delivered as `UNKNOWN`.

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
  - @palantir/pack.document-schema.model-types@0.33.0
  - @palantir/pack.state.core@0.33.0
  - @palantir/pack.state.foundry-event@0.33.0
  - @palantir/pack.auth@0.33.0
  - @palantir/pack.core@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [45c19fe]
  - @palantir/pack.document-schema.model-types@0.32.0
  - @palantir/pack.state.core@0.32.0
  - @palantir/pack.state.foundry-event@0.32.0
  - @palantir/pack.auth@0.32.0
  - @palantir/pack.core@0.32.0

## 0.31.0

### Minor Changes

- 8a8aff7: Support documents without an ontology and read document types through the V2 APIs. `ontologyRid` is now optional on document metadata (never fabricated), `presenceSupported` is read from the document and gates presence, and document types load via `loadV2`/`loadByNameV2` with the RID exposed only when the type is RID-backed. `loadDocumentTypeByName` resolves ontology-scoped types and falls back to a name reference for types with a globally unique name.
- 5e7c9b9: `createPublishedVersion` now rejects while this client still has edits the server hasn't saved. Before, those edits were left out of the version without warning. Try again once they're saved.
- 33a4189: Load published document versions as read-only document refs. `app.state.loadPublishedVersionDocRef(docRef, ref)` and `app.state.loadLatestPublishedVersionDocRef(docRef)` return a `PublishedVersionDocumentRef` that reads the frozen version through the same records, collections, and hooks as the live draft. Writes are rejected, presence and activity are no-ops, and metadata comes from the live draft. It has the same `id` as the live draft, so use `isPublishedVersionDocRef` or `publishedVersion.ref` to tell them apart.

  Fix live sync not restarting when a document is opened again after its last `useRecord` (or `onInvalid`) subscriber closed. Its data status stayed loaded, so sync never reconnected.

- 0c64d5e: Expose PACK published document versions through `DocumentService`/`app.state`. Documents can now be published as immutable, named snapshots and their versions listed, loaded by ref, resolved to the latest, and deleted, with frozen content read back as a merged binary Yjs update (`Uint8Array`). Published versions are not supported by the demo or in-memory document services.
- 34439f4: Rename `PublishedVersionRef` to `PublishedVersionId` and `PublishedVersion.ref` to `PublishedVersion.id`, so a published version's id isn't mistaken for a ref object like `DocumentRef`. Methods that took a `ref` now take a `publishedVersionId`, and the `usePublishedVersionDocRef` selection is now `{ type: "specific", publishedVersionId }`. The server API still calls it `ref`; the value is unchanged.

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [5e7c9b9]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.document-schema.model-types@0.31.0
  - @palantir/pack.state.core@0.31.0
  - @palantir/pack.state.foundry-event@0.31.0
  - @palantir/pack.auth@0.31.0
  - @palantir/pack.core@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [08633a3]
- Updated dependencies [81c2fb0]
  - @palantir/pack.document-schema.model-types@0.30.0
  - @palantir/pack.state.core@0.30.0
  - @palantir/pack.state.foundry-event@0.30.0
  - @palantir/pack.auth@0.30.0
  - @palantir/pack.core@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.auth@0.29.0
- @palantir/pack.core@0.29.0
- @palantir/pack.document-schema.model-types@0.29.0
- @palantir/pack.state.core@0.29.0
- @palantir/pack.state.foundry-event@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [50d8b43]
  - @palantir/pack.state.foundry-event@0.28.0
  - @palantir/pack.auth@0.28.0
  - @palantir/pack.core@0.28.0
  - @palantir/pack.document-schema.model-types@0.28.0
  - @palantir/pack.state.core@0.28.0

## 0.27.0

### Minor Changes

- 064eee7: Allow `app.state.createDocument` callers to set an optional description. Foundry forwards the
  description through both the legacy and V2 create endpoints, and the demo service preserves it in
  document metadata.
- 399dd27: Maintain `live` status for the data and metadata channels. `DocumentStatus` exposes a `live: DocumentLiveStatus` per channel, but the Foundry implementation only ever set it for activity and presence — so `data.live` read `disconnected` permanently against a real stack while data synced perfectly, and `metadata.live` was never set by either implementation. A connection indicator bound to `data.live` therefore worked throughout development against `DemoDocumentService` and then read "disconnected" forever in production.

  The data channel now reports `CONNECTING` while its subscription is being established, `CONNECTED` once it is, and `ERROR` if it cannot be established or the server sends a channel error. Data-integrity failures that leave the socket healthy — a revision gap, or an update that will not apply — continue to affect `load` only. The metadata channel reports liveness for its updates subscription in both the Foundry and Demo implementations, including `ERROR` — with the causing error attached — when the subscription fails while the metadata itself remains loaded over HTTP, which is precisely the distinction `live` exists to express.

- aa09906: Add document search ordering by name, creation time, last-modified time, or last-view time.
  Foundry-backed searches forward the ordering to the server, and `useSearchDocuments` accepts
  ordering as an optional sixth argument.

### Patch Changes

- Updated dependencies [064eee7]
- Updated dependencies [399dd27]
- Updated dependencies [aa09906]
- Updated dependencies [90464a3]
  - @palantir/pack.state.core@0.27.0
  - @palantir/pack.state.foundry-event@0.27.0
  - @palantir/pack.auth@0.27.0
  - @palantir/pack.core@0.27.0
  - @palantir/pack.document-schema.model-types@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.auth@0.26.0
- @palantir/pack.core@0.26.0
- @palantir/pack.document-schema.model-types@0.26.0
- @palantir/pack.state.core@0.26.0
- @palantir/pack.state.foundry-event@0.26.0

## 0.25.0

### Patch Changes

- @palantir/pack.auth@0.25.0
- @palantir/pack.core@0.25.0
- @palantir/pack.document-schema.model-types@0.25.0
- @palantir/pack.state.core@0.25.0
- @palantir/pack.state.foundry-event@0.25.0

## 0.24.0

### Minor Changes

- baadfd9: Add backward-compatible support for the PACK `createV2` document endpoint. Existing
  `createDocument` calls continue to use the legacy endpoint, while providing a namespace or folder
  through `CreateDocumentMetadata.parent` opts into V2. Legacy and V2 routing fields cannot be
  combined.
- 276b1ae: Fix stale data-load status blocking document reopen. `waitForDataLoad` resolved off `dataStatus.load === LOADED`, which on reopen of a previously-loaded document could still read `LOADED` from the prior open — resolving against a torn-down subscription and leaving callers acting on stale state. The reset to `UNLOADED` on subscription close now lives in the base class (`closeDataSubscription`) and runs unconditionally on every close path, so subclasses can no longer skip it and a reopen re-runs the load. `waitForDataLoad` also now rejects (instead of hanging forever) when no data subscription is registered or when an in-flight load is canceled.
- e2108bd: Surface previously-silent event and metadata failures as errors instead of leaving documents in a stale state. Revision gaps and failed remote Y.js updates now set the document load status to `ERROR` with a descriptive cause rather than silently returning while `lastRevisionId` was already advanced — so callers see the stale state instead of acting on it. CometD handshake failures caused by a missing auth token now reject the handshake promise with the underlying cause instead of hanging. Metadata load/subscription/refetch failures that occur after a subscription is closed or a document is replaced are now logged at `warn` level for observability instead of being dropped entirely.

### Patch Changes

- Updated dependencies [f1a4f80]
- Updated dependencies [baadfd9]
- Updated dependencies [276b1ae]
- Updated dependencies [ef44c87]
- Updated dependencies [eae6a45]
- Updated dependencies [e2108bd]
- Updated dependencies [767b541]
  - @palantir/pack.state.foundry-event@0.24.0
  - @palantir/pack.state.core@0.24.0
  - @palantir/pack.document-schema.model-types@0.24.0
  - @palantir/pack.auth@0.24.0
  - @palantir/pack.core@0.24.0

## 0.23.0

### Minor Changes

- 1c9e1f2: Fix document subscription ownership so activity, presence, metadata, and data channels are shared and cleaned up according to their own subscribers. Preserve client identity across data restarts, safely discard canceled asynchronous opens, and apply presence self-update filtering per subscriber.

### Patch Changes

- Updated dependencies [1c9e1f2]
- Updated dependencies [a5a8c7f]
  - @palantir/pack.state.core@0.20.0
  - @palantir/pack.state.foundry-event@0.22.0

## 0.22.0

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
  - @palantir/pack.state.foundry-event@0.21.0

## 0.21.0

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
  - @palantir/pack.state.foundry-event@0.20.0

## 0.20.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.document-schema.model-types@0.14.0
  - @palantir/pack.state.foundry-event@0.19.0
  - @palantir/pack.state.core@0.17.0
  - @palantir/pack.auth@0.5.0
  - @palantir/pack.core@0.6.0

## 0.19.0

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
  - @palantir/pack.state.foundry-event@0.18.0
  - @palantir/pack.state.core@0.16.0
  - @palantir/pack.auth@0.4.0
  - @palantir/pack.core@0.5.0

## 0.18.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef
- e49616d: add endpoints for document type metadata, including operational version

### Patch Changes

- Updated dependencies [98803f7]
- Updated dependencies [e49616d]
  - @palantir/pack.document-schema.model-types@0.12.0
  - @palantir/pack.state.foundry-event@0.17.0
  - @palantir/pack.state.core@0.15.0
  - @palantir/pack.auth@0.3.0
  - @palantir/pack.core@0.4.0

## 0.17.0

### Minor Changes

- d44fe3f: Allow `createDocument` to target a specific ontology via `CreateDocumentMetadata.ontologyRid`.

  When provided, the document is created in that ontology (the target ontology travels in the create
  request body); when omitted, the app's default ontology is used. This lets multi-tenant hosts create
  documents in different ontologies without a separate OSDK client per ontology — the app's single
  client is used regardless, since its bound ontology does not affect document creation.

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [d44fe3f]
- Updated dependencies [e540eba]
  - @palantir/pack.state.core@0.14.0
  - @palantir/pack.document-schema.model-types@0.11.0
  - @palantir/pack.state.foundry-event@0.16.0

## 0.16.0

### Patch Changes

- Updated dependencies [597bb0c]
  - @palantir/pack.state.foundry-event@0.15.0
  - @palantir/pack.core@0.3.0
  - @palantir/pack.auth@0.2.0
  - @palantir/pack.document-schema.model-types@0.10.0
  - @palantir/pack.state.core@0.13.0

## 0.15.0

### Minor Changes

- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

### Patch Changes

- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.document-schema.model-types@0.9.0
  - @palantir/pack.state.foundry-event@0.14.0
  - @palantir/pack.state.core@0.12.0

## 0.14.0

### Patch Changes

- Updated dependencies [2b00422]
- Updated dependencies [222e157]
- Updated dependencies [ad7a355]
- Updated dependencies [792a1b0]
  - @palantir/pack.document-schema.model-types@0.8.0
  - @palantir/pack.state.core@0.11.0
  - @palantir/pack.state.foundry-event@0.13.0

## 0.13.0

### Minor Changes

- 71255f9: Switch to use client supported version range instead of single client version

### Patch Changes

- Updated dependencies [71255f9]
  - @palantir/pack.state.foundry-event@0.12.0

## 0.12.0

### Minor Changes

- 646de2f: Bundle cometd directly into pack.state.foundry-event to avoid issues with different loaders needing to understand its module packaging
- 45f9caf: add client version to subscriptions
- 2a2b839: fix cometd dev mode resolution

### Patch Changes

- Updated dependencies [646de2f]
- Updated dependencies [45f9caf]
- Updated dependencies [2a2b839]
  - @palantir/pack.state.foundry-event@0.11.0

## 0.11.0

### Minor Changes

- cd09e6f: Add metadata update channel

### Patch Changes

- Updated dependencies [cd09e6f]
  - @palantir/pack.state.foundry-event@0.10.0

## 0.10.0

### Minor Changes

- 2ccb561: Update activity event types and add document operations to metadata

### Patch Changes

- Updated dependencies [2ccb561]
  - @palantir/pack.document-schema.model-types@0.7.0
  - @palantir/pack.state.foundry-event@0.9.0
  - @palantir/pack.state.core@0.10.0

## 0.9.0

### Minor Changes

- 2b912f2: add discretionary security activity event

### Patch Changes

- Updated dependencies [2b912f2]
  - @palantir/pack.document-schema.model-types@0.6.0
  - @palantir/pack.state.core@0.9.0
  - @palantir/pack.state.foundry-event@0.8.0

## 0.8.0

### Minor Changes

- 8117bbe: add soft deletion api

### Patch Changes

- Updated dependencies [8117bbe]
  - @palantir/pack.state.core@0.8.0
  - @palantir/pack.state.foundry-event@0.7.0

## 0.7.0

### Minor Changes

- d0bdb16: add security activity event

## 0.6.0

### Minor Changes

- 09e51b1: add update metadata api and demo canvas metadata
- 63409f4: add security field to metadata to enable editing

### Patch Changes

- Updated dependencies [09e51b1]
- Updated dependencies [63409f4]
  - @palantir/pack.document-schema.model-types@0.5.0
  - @palantir/pack.state.core@0.7.0
  - @palantir/pack.state.foundry-event@0.6.0

## 0.5.0

### Minor Changes

- 5fa10ca: Convert wire security types for foundry backed documents

### Patch Changes

- Updated dependencies [5c7e2a2]
  - @palantir/pack.state.core@0.6.0
  - @palantir/pack.state.foundry-event@0.5.0

## 0.4.0

### Minor Changes

- 72c058b: remove hardcoded metadata response values
- 8109bd7: add compass filesystem option for document type and doc creation

### Patch Changes

- Updated dependencies [72c058b]
- Updated dependencies [ceb06a9]
- Updated dependencies [8109bd7]
  - @palantir/pack.state.foundry-event@0.4.0
  - @palantir/pack.state.core@0.5.0

## 0.3.0

### Minor Changes

- bb1ba4e: update ephemeral events and custom presence event types and search request query

### Patch Changes

- Updated dependencies [bb1ba4e]
  - @palantir/pack.document-schema.model-types@0.4.0
  - @palantir/pack.state.foundry-event@0.3.0
  - @palantir/pack.state.core@0.4.0

## 0.2.1

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.document-schema.model-types@0.3.1
  - @palantir/pack.state.foundry-event@0.2.1
  - @palantir/pack.state.core@0.3.1
  - @palantir/pack.auth@0.1.2
  - @palantir/pack.core@0.2.2

## 0.2.0

### Minor Changes

- 15f7f90: fix search api to match required types and add search pagination
- 83e4a85: Replace local presence types with @osdk/foundry.pack types. Update presence events to use new type format.
- 8057223: Add metadata event types (platform events) and refactor demo app.

### Patch Changes

- 9f45b8e: Improve document creation API to separate create request from raw API types
- 571578c: Add Booleans to pack.schema
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- Updated dependencies [b02d9b7]
- Updated dependencies [9f45b8e]
- Updated dependencies [571578c]
- Updated dependencies [862daf6]
- Updated dependencies [87f1e63]
- Updated dependencies [fcf8655]
- Updated dependencies [e6e40f7]
- Updated dependencies [15f7f90]
- Updated dependencies [7ee55de]
- Updated dependencies [83e4a85]
- Updated dependencies [4a44875]
- Updated dependencies [8057223]
- Updated dependencies [19b8f5b]
  - @palantir/pack.state.foundry-event@0.2.0
  - @palantir/pack.document-schema.model-types@0.3.0
  - @palantir/pack.state.core@0.3.0
  - @palantir/pack.core@0.2.1
  - @palantir/pack.auth@0.1.1

## 0.1.2

### Patch Changes

- Updated dependencies [0954a30]
  - @palantir/pack.document-schema.model-types@0.2.2
  - @palantir/pack.state.foundry-event@0.1.2
  - @palantir/pack.state.core@0.2.2

## 0.1.1

### Patch Changes

- Updated dependencies [c2012a1]
  - @palantir/pack.document-schema.model-types@0.2.1
  - @palantir/pack.state.core@0.2.1
  - @palantir/pack.state.foundry-event@0.1.1

## 0.1.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.document-schema.model-types@0.2.0
  - @palantir/pack.state.foundry-event@0.1.0
  - @palantir/pack.state.core@0.2.0
  - @palantir/pack.auth@0.1.0
  - @palantir/pack.core@0.2.0

## 0.0.2

### Patch Changes

- 4ab9c98: Update @osdk/foundry.pack dependency, add searchDocuments to FoundryEventService
- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- Updated dependencies [4ab9c98]
- Updated dependencies [eba27ae]
- Updated dependencies [67df6e4]
  - @palantir/pack.state.foundry-event@0.0.2
  - @palantir/pack.document-schema.model-types@0.1.1
  - @palantir/pack.core@0.1.1
  - @palantir/pack.state.core@0.1.1
  - @palantir/pack.auth@0.0.2

## 0.0.1

### Patch Changes

- 09f7acd: Add activity & presence custom event subscriptions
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
  - @palantir/pack.state.foundry-event@0.0.1
  - @palantir/pack.state.core@0.1.0
