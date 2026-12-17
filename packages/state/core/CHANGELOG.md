# @palantir/pack.state.core

## 0.38.0

### Minor Changes

- 1ff7fe3: Add `loadDocument` and `loadDocuments` to `app.state` for loading document metadata by id. `loadDocument(documentId)` returns a single document's metadata and rejects if it doesn't exist or isn't viewable. `loadDocuments(documentIds)` loads up to 100 documents in one request, returning a map keyed by document id with unknown or non-viewable ids omitted.
- 0eefbca: Add `recordDocumentView` to the document service and state module. It records that the current user just viewed a document, updating their per-user last-view time, and returns the new and previous view times. It is backed by the Backpack `recordView` endpoint. Only artifact-backed documents track per-user views, so a Compass-backed document rejects with `RecordViewNotSupportedForFileSystem`.
- 266112a: Store `DocRef`, `UserRef`, and `ObjectRef` field values as tagged refs, like `S.ResourceIdentifierRef`, so peering can translate them. Apps still read and write the id string. The SDK now saves `{ __packRef: 1, __type: "docRef" | "userRef" | "objectRef", __ref: "<id>" }` instead of the bare string. An `ObjectRef` value must be an object RID.

### Patch Changes

- Updated dependencies [08f4f19]
- Updated dependencies [266112a]
  - @palantir/pack.core@0.38.0
  - @palantir/pack.document-schema.model-types@0.38.0

## 0.37.0

### Patch Changes

- @palantir/pack.core@0.37.0
- @palantir/pack.document-schema.model-types@0.37.0

## 0.36.0

### Minor Changes

- 214fed5: Add `docRef.createRecord(model, data, id?)`. It creates a record and returns its ref. PACK generates the ID unless you pass one. It rejects without writing if a record with that ID already exists or the document's data has not loaded yet. Generated SDKs get typed `createRecord` overloads for each schema version. `setRecord` is unchanged; its docs now point to `createRecord` for new records and `updateRecord` for edits.

### Patch Changes

- Updated dependencies [214fed5]
  - @palantir/pack.document-schema.model-types@0.36.0
  - @palantir/pack.core@0.36.0

## 0.35.0

### Minor Changes

- bd7dfef: Add `S.ResourceIdentifierRef`, a resource reference that peering can translate across stacks. Apps read and write it as a `ResourceRid` string, like `S.ResourceRef`. The SDK stores it in Yjs as one tagged value, `{ __packRef: 1, __type: "resourceRef", __ref: "<rid>" }`, so backpack can find each reference from the update alone, without the document's schema. Existing `S.ResourceRef` fields are unchanged.

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.document-schema.model-types@0.35.0

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.
- 9e646b9: Record the version each union variant was added in. When a union gains a variant in a later schema version, the IR and the schema that `ir asset`, `ir update-schema`, and `ir deploy` send include `variantMetadata` for that variant. Unions that never gained a variant are unchanged. A minor version can now add union variants; older apps read them as unknown and keep them when they save. A write that uses an added variant is tagged with at least the version that added the variant, even when the variant's record is older.

  If a third-party document type was first deployed after one of its unions had already gained a variant, the server recorded that variant at the union's version. The next `ir update-schema` then fails because the variant's version changed. Run that update once with `--force-overwrite`.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
- Updated dependencies [9e646b9]
  - @palantir/pack.core@0.34.0
  - @palantir/pack.document-schema.model-types@0.34.0

## 0.33.0

### Minor Changes

- 5431a80: Add schema minor versions. `nextSchema(previous, { bump: "minor" })` creates the next minor version (e.g. 1.0 → 1.1), which may add fields and new models; `build()` throws for `derivedFrom`, deprecations, and adding or removing union variants. Minor-version fields are added to the existing per-major SDK types, so apps can write them as soon as documents reach that major. A required field added in a minor version gets an upgrade function keyed by that version (e.g. `v1_1`), the same as in a major version.

  `type-gen` records `addedInMinorVersion` in the IR, sends `schemaMinorVersion` from `ir update-schema` and `ir asset`, and accepts versions like `2.1` for `schema ir --max-version`. `ir update-schema` and `ir asset` now use the latest entry of the chain instead of the first entry of the latest major. A third-party `ir deploy` must be at a `.0` version.

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
  - @palantir/pack.document-schema.model-types@0.33.0
  - @palantir/pack.core@0.33.0

## 0.32.0

### Minor Changes

- 45c19fe: Every generated union now has an `Unknown` case for variants the SDK doesn't know, such as ones added by a newer version of the app. Reading one returns `{ [discriminant]: "unknown", rawValue }` instead of failing validation and hiding the record. Writing a record, presence or activity that contains it writes the stored value back unchanged. This is a breaking change for app code: checks on a union's variant must now handle `"unknown"`, which TypeScript enforces. `"unknown"` is now a reserved variant name.

### Patch Changes

- Updated dependencies [45c19fe]
  - @palantir/pack.document-schema.model-types@0.32.0
  - @palantir/pack.core@0.32.0

## 0.31.0

### Minor Changes

- 8a8aff7: Support documents without an ontology and read document types through the V2 APIs. `ontologyRid` is now optional on document metadata (never fabricated), `presenceSupported` is read from the document and gates presence, and document types load via `loadV2`/`loadByNameV2` with the RID exposed only when the type is RID-backed. `loadDocumentTypeByName` resolves ontology-scoped types and falls back to a name reference for types with a globally unique name.
- 33a4189: Load published document versions as read-only document refs. `app.state.loadPublishedVersionDocRef(docRef, ref)` and `app.state.loadLatestPublishedVersionDocRef(docRef)` return a `PublishedVersionDocumentRef` that reads the frozen version through the same records, collections, and hooks as the live draft. Writes are rejected, presence and activity are no-ops, and metadata comes from the live draft. It has the same `id` as the live draft, so use `isPublishedVersionDocRef` or `publishedVersion.ref` to tell them apart.

  Fix live sync not restarting when a document is opened again after its last `useRecord` (or `onInvalid`) subscriber closed. Its data status stayed loaded, so sync never reconnected.

- 0c64d5e: Expose PACK published document versions through `DocumentService`/`app.state`. Documents can now be published as immutable, named snapshots and their versions listed, loaded by ref, resolved to the latest, and deleted, with frozen content read back as a merged binary Yjs update (`Uint8Array`). Published versions are not supported by the demo or in-memory document services.
- 34439f4: Rename `PublishedVersionRef` to `PublishedVersionId` and `PublishedVersion.ref` to `PublishedVersion.id`, so a published version's id isn't mistaken for a ref object like `DocumentRef`. Methods that took a `ref` now take a `publishedVersionId`, and the `usePublishedVersionDocRef` selection is now `{ type: "specific", publishedVersionId }`. The server API still calls it `ref`; the value is unchanged.

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.document-schema.model-types@0.31.0
  - @palantir/pack.core@0.31.0

## 0.30.0

### Minor Changes

- 08633a3: Expose a persistent refresh-required document error when updates remain unacknowledged after the retry limit. Stop outgoing updates and block local record writes until a fresh document is loaded, while continuing to receive remote changes. The retry limit is only spent while the transport is connected, so a network outage no longer counts against it.

### Patch Changes

- Updated dependencies [08633a3]
  - @palantir/pack.document-schema.model-types@0.30.0
  - @palantir/pack.core@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.core@0.29.0
- @palantir/pack.document-schema.model-types@0.29.0

## 0.28.0

### Patch Changes

- @palantir/pack.core@0.28.0
- @palantir/pack.document-schema.model-types@0.28.0

## 0.27.0

### Minor Changes

- 064eee7: Allow `app.state.createDocument` callers to set an optional description. Foundry forwards the
  description through both the legacy and V2 create endpoints, and the demo service preserves it in
  document metadata.
- aa09906: Add document search ordering by name, creation time, last-modified time, or last-view time.
  Foundry-backed searches forward the ordering to the server, and `useSearchDocuments` accepts
  ordering as an optional sixth argument.

### Patch Changes

- @palantir/pack.core@0.27.0
- @palantir/pack.document-schema.model-types@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.core@0.26.0
- @palantir/pack.document-schema.model-types@0.26.0

## 0.25.0

### Patch Changes

- @palantir/pack.core@0.25.0
- @palantir/pack.document-schema.model-types@0.25.0

## 0.24.0

### Minor Changes

- baadfd9: Add backward-compatible support for the PACK `createV2` document endpoint. Existing
  `createDocument` calls continue to use the legacy endpoint, while providing a namespace or folder
  through `CreateDocumentMetadata.parent` opts into V2. Legacy and V2 routing fields cannot be
  combined.
- 276b1ae: Fix stale data-load status blocking document reopen. `waitForDataLoad` resolved off `dataStatus.load === LOADED`, which on reopen of a previously-loaded document could still read `LOADED` from the prior open — resolving against a torn-down subscription and leaving callers acting on stale state. The reset to `UNLOADED` on subscription close now lives in the base class (`closeDataSubscription`) and runs unconditionally on every close path, so subclasses can no longer skip it and a reopen re-runs the load. `waitForDataLoad` also now rejects (instead of hanging forever) when no data subscription is registered or when an in-flight load is canceled.
- ef44c87: Record snapshots are now validated against their model's zod schema at read time, so corrupted document state can be observed and handled gracefully instead of crashing consumers. Invalid records are withheld from `onChange` delivery and surfaced through the new `RecordRef.onInvalid` / `onRecordInvalid` subscriptions, a new `"invalid"` status (with a `RecordValidationError`) on `useRecord`, `getInvalidRecords` on the state module/document service (returning the known invalid records observed so far, re-validated and pruned on each call), and an `invalidRecordCount` on the data channel of `DocumentStatus`. `RecordRef.getSnapshot` now rejects with `RecordInvalidError` when the record exists but fails validation. Records repaired by a later update automatically resume `onChange` delivery. Exceptions thrown during snapshot computation (e.g. an upgrade lens applied to corrupt data) are contained and reported as invalid records rather than escaping into notification fan-out; `updateRecord` rejects with `RecordInvalidError` for unreadable records, while `deleteRecord` remains usable on them so delete-and-recreate repair works.
- 767b541: Fix `waitForMetadataLoad` hanging forever when no metadata load will ever start. Metadata loads are demand-driven in the same way as data loads, but `waitForMetadataLoad` had none of the fast-fail guarding that `waitForDataLoad` gained: calling it on a document with no metadata subscription returned a promise that never settled, with no timeout and no status transition to wake it. It now rejects with the same explanatory message shape as the data path. The guard keys off the load status rather than the subscription flag, so an in-flight load is still awaited even after its subscription is dropped.

### Patch Changes

- Updated dependencies [ef44c87]
- Updated dependencies [eae6a45]
  - @palantir/pack.document-schema.model-types@0.24.0
  - @palantir/pack.core@0.24.0

## 0.20.0

### Minor Changes

- 1c9e1f2: Fix document subscription ownership so activity, presence, metadata, and data channels are shared and cleaned up according to their own subscribers. Preserve client identity across data restarts, safely discard canceled asynchronous opens, and apply presence self-update filtering per subscriber.

## 0.19.0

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

## 0.18.0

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

## 0.17.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.document-schema.model-types@0.14.0
  - @palantir/pack.core@0.6.0

## 0.16.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events
- aac4760: calculate document maximum write version
- 2026c0a: Unify additive defaults with upgrade fns; remove schema-level defaults.

  The schema layer no longer carries field default values. Every required field added past v1 — derived or additive — must have a typed entry in the generated `DocumentUpgradeFns` interface, supplied to `DocumentModel({...})` at boot. Optional additive fields need no entry; the lens leaves them alone.

  Breaking changes:

  - `addField(name, type, { default: ... })` is no longer accepted. For required additive fields, register an entry like `opacity: () => 1.0` in `DocumentUpgradeFns`. For optional fields, drop the option and read `value ?? fallback` at the render site if needed.
  - `FieldLensDef.default` and `FieldDef.default` are removed from `@palantir/pack.document-schema.model-types`. The runtime lens no longer reads a "step default" — every entry in a step's `fields` corresponds 1:1 with an entry in `UpgradeFns`.
  - `chainHasDerivedFields` renamed to `chainNeedsUpgradeFns` and broadened to also return true when a required additive field is added past v1.
  - `JsonValue` removed from `@palantir/pack.document-schema.model-types`.

- c872dde: Use backend-calculated document operational versions for schema version gating.

  Foundry document loads now provide the document's operational version, which Pack stores on document metadata and uses as the fallback version for writes that do not have a lower calculated update schema version.

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [d86ec14]
- Updated dependencies [aac4760]
- Updated dependencies [2026c0a]
- Updated dependencies [c872dde]
  - @palantir/pack.document-schema.model-types@0.13.0
  - @palantir/pack.core@0.5.0

## 0.15.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef
- e49616d: add endpoints for document type metadata, including operational version

### Patch Changes

- Updated dependencies [98803f7]
  - @palantir/pack.document-schema.model-types@0.12.0
  - @palantir/pack.core@0.4.0

## 0.14.0

### Minor Changes

- d44fe3f: Allow `createDocument` to target a specific ontology via `CreateDocumentMetadata.ontologyRid`.

  When provided, the document is created in that ontology (the target ontology travels in the create
  request body); when omitted, the app's default ontology is used. This lets multi-tenant hosts create
  documents in different ontologies without a separate OSDK client per ontology — the app's single
  client is used regardless, since its bound ontology does not affect document creation.

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [e540eba]
  - @palantir/pack.document-schema.model-types@0.11.0

## 0.13.0

### Patch Changes

- Updated dependencies [597bb0c]
  - @palantir/pack.core@0.3.0
  - @palantir/pack.document-schema.model-types@0.10.0

## 0.12.0

### Minor Changes

- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

### Patch Changes

- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.document-schema.model-types@0.9.0

## 0.11.0

### Minor Changes

- 2b00422: Add 'gen-types' command, along with scope, metadata and manifest generators
- 222e157: Wire in lens upgrade registry to reads in the yjs layer
- ad7a355: Add UpgradeLens utilities
- 792a1b0: Add new 'gen-types' command, direct from TS schema to Versioned SDK Types.

### Patch Changes

- Updated dependencies [2b00422]
- Updated dependencies [222e157]
- Updated dependencies [ad7a355]
- Updated dependencies [792a1b0]
  - @palantir/pack.document-schema.model-types@0.8.0

## 0.10.0

### Patch Changes

- Updated dependencies [2ccb561]
  - @palantir/pack.document-schema.model-types@0.7.0

## 0.9.0

### Patch Changes

- Updated dependencies [2b912f2]
  - @palantir/pack.document-schema.model-types@0.6.0

## 0.8.0

### Minor Changes

- 8117bbe: add soft deletion api

## 0.7.0

### Minor Changes

- 09e51b1: add update metadata api and demo canvas metadata
- 63409f4: add security field to metadata to enable editing

### Patch Changes

- Updated dependencies [09e51b1]
  - @palantir/pack.document-schema.model-types@0.5.0

## 0.6.0

### Minor Changes

- 5c7e2a2: add build and test step to release pr

## 0.5.0

### Minor Changes

- 72c058b: remove hardcoded metadata response values
- ceb06a9: make filesystem type required option for doc type deploy
- 8109bd7: add compass filesystem option for document type and doc creation

## 0.4.0

### Minor Changes

- bb1ba4e: update ephemeral events and custom presence event types and search request query

### Patch Changes

- Updated dependencies [bb1ba4e]
  - @palantir/pack.document-schema.model-types@0.4.0

## 0.3.1

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.document-schema.model-types@0.3.1
  - @palantir/pack.core@0.2.2

## 0.3.0

### Minor Changes

- 15f7f90: fix search api to match required types and add search pagination

### Patch Changes

- 9f45b8e: Improve document creation API to separate create request from raw API types
- 571578c: Add Booleans to pack.schema
- 87f1e63: Support for demo mode (offline) document services
- e6e40f7: Improve demo mode services and add offline demo oauth implementation
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- Updated dependencies [9f45b8e]
- Updated dependencies [571578c]
- Updated dependencies [862daf6]
- Updated dependencies [e6e40f7]
- Updated dependencies [15f7f90]
- Updated dependencies [7ee55de]
- Updated dependencies [4a44875]
- Updated dependencies [8057223]
- Updated dependencies [19b8f5b]
  - @palantir/pack.document-schema.model-types@0.3.0
  - @palantir/pack.core@0.2.1

## 0.2.2

### Patch Changes

- Updated dependencies [0954a30]
  - @palantir/pack.document-schema.model-types@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [c2012a1]
  - @palantir/pack.document-schema.model-types@0.2.1

## 0.2.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.document-schema.model-types@0.2.0
  - @palantir/pack.core@0.2.0

## 0.1.1

### Patch Changes

- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- 67df6e4: Documented public apis
- Updated dependencies [eba27ae]
- Updated dependencies [67df6e4]
  - @palantir/pack.document-schema.model-types@0.1.1
  - @palantir/pack.core@0.1.1

## 0.1.0

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types

### Patch Changes

- 09f7acd: Add activity & presence custom event subscriptions
- 99d9186: Add doc transactions for grouping multiple edits, and include an optional edit description for activity/history
- 3ebc927: Drop packApiPath
- fe9891e: Add new state packages
- Updated dependencies [8698373]
- Updated dependencies [09f7acd]
- Updated dependencies [99d9186]
- Updated dependencies [77c07c4]
- Updated dependencies [27a3b33]
- Updated dependencies [511ee0c]
- Updated dependencies [3ebc927]
  - @palantir/pack.core@0.1.0
  - @palantir/pack.document-schema.model-types@0.1.0

## 0.1.0-beta.2

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types

### Patch Changes

- Updated dependencies [77c07c4]
  - @palantir/pack.document-schema.model-types@0.1.0-beta.3
  - @palantir/pack.core@0.1.0-beta.2
