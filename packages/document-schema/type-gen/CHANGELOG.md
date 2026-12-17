# @palantir/pack.document-schema.type-gen

## 0.38.0

### Minor Changes

- 8a964e9: A third-party `ir deploy` now creates the document type at the IR's latest version, including the minor version (for example 1.5). Before, every type was created as 1.0, and a deploy of an IR at a minor version was rejected. Needs api-gateway 1.1977.0 or newer.
- 08f4f19: Regenerate the platform SDK from api-gateway 1.1977.0, which adds indexed fields and document search filters, `Documents.getBatch`, document content download, the `orderedSet` field type, and optional schema versions when creating a document type. `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1977.0 or newer, and gotham-objects-gateway 2.1001.0 or newer on stacks that run it.
- c753d5f: Remove the `S.ResourceRef` field type, which stored a bare RID string, and the `resourceRef` IR field type. Use `S.ResourceIdentifierRef`. It also holds a RID string, but the SDK stores it as a tagged ref so peering can translate it.
- 266112a: Store `DocRef`, `UserRef`, and `ObjectRef` field values as tagged refs, like `S.ResourceIdentifierRef`, so peering can translate them. Apps still read and write the id string. The SDK now saves `{ __packRef: 1, __type: "docRef" | "userRef" | "objectRef", __ref: "<id>" }` instead of the bare string. An `ObjectRef` value must be an object RID.

### Patch Changes

- Updated dependencies [08f4f19]
- Updated dependencies [c753d5f]
- Updated dependencies [266112a]
  - @palantir/pack.core@0.38.0
  - @palantir/pack.schema@0.38.0
  - @palantir/pack.document-schema.model-types@0.38.0

## 0.37.0

### Patch Changes

- @palantir/pack.core@0.37.0
- @palantir/pack.document-schema.model-types@0.37.0
- @palantir/pack.schema@0.37.0

## 0.36.0

### Minor Changes

- 214fed5: Add `docRef.createRecord(model, data, id?)`. It creates a record and returns its ref. PACK generates the ID unless you pass one. It rejects without writing if a record with that ID already exists or the document's data has not loaded yet. Generated SDKs get typed `createRecord` overloads for each schema version. `setRecord` is unchanged; its docs now point to `createRecord` for new records and `updateRecord` for edits.
- bbdda7b: Generated file headers no longer include the type-gen version, so a PACK upgrade only changes generated files whose content changed. The version is now recorded once in a `generatedBy.json` file, written next to each generated SDK's sources and next to the asset files from `ir asset`.

### Patch Changes

- Updated dependencies [214fed5]
  - @palantir/pack.document-schema.model-types@0.36.0
  - @palantir/pack.core@0.36.0
  - @palantir/pack.schema@0.36.0

## 0.35.0

### Minor Changes

- f5c100e: Regenerate the platform SDK from api-gateway 1.1895.0, which adds the `resourceIdentifierRef` field value type (`FieldValueResourceIdentifierRef`). `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1895.0 or newer, and gotham-objects-gateway 2.959.0 or newer on stacks that run it.
- bd7dfef: Add `S.ResourceIdentifierRef`, a resource reference that peering can translate across stacks. Apps read and write it as a `ResourceRid` string, like `S.ResourceRef`. The SDK stores it in Yjs as one tagged value, `{ __packRef: 1, __type: "resourceRef", __ref: "<rid>" }`, so backpack can find each reference from the update alone, without the document's schema. Existing `S.ResourceRef` fields are unchanged.

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.document-schema.model-types@0.35.0
  - @palantir/pack.schema@0.35.0

## 0.34.0

### Minor Changes

- 8810d4c: Use the generated platform SDK instead of npm `@osdk/foundry.pack`. PACK now generates the Pack API client itself into `@palantir/pack.core` (imported as `@palantir/pack.core/generatedPlatformSdk`), and `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` use it. It is generated from api-gateway 1.1885.0, which adds union variant metadata (`variantMetadata`) and `Documents.recordView`. These packages now require api-gateway 1.1885.0 or newer, and gotham-objects-gateway 2.955.0 or newer on stacks that run it.
- 9e646b9: Record the version each union variant was added in. When a union gains a variant in a later schema version, the IR and the schema that `ir asset`, `ir update-schema`, and `ir deploy` send include `variantMetadata` for that variant. Unions that never gained a variant are unchanged. A minor version can now add union variants; older apps read them as unknown and keep them when they save. A write that uses an added variant is tagged with at least the version that added the variant, even when the variant's record is older.

  If a third-party document type was first deployed after one of its unions had already gained a variant, the server recorded that variant at the union's version. The next `ir update-schema` then fails because the variant's version changed. Run that update once with `--force-overwrite`.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
- Updated dependencies [9e646b9]
  - @palantir/pack.core@0.34.0
  - @palantir/pack.document-schema.model-types@0.34.0
  - @palantir/pack.schema@0.34.0

## 0.33.0

### Minor Changes

- 5431a80: Add schema minor versions. `nextSchema(previous, { bump: "minor" })` creates the next minor version (e.g. 1.0 → 1.1), which may add fields and new models; `build()` throws for `derivedFrom`, deprecations, and adding or removing union variants. Minor-version fields are added to the existing per-major SDK types, so apps can write them as soon as documents reach that major. A required field added in a minor version gets an upgrade function keyed by that version (e.g. `v1_1`), the same as in a major version.

  `type-gen` records `addedInMinorVersion` in the IR, sends `schemaMinorVersion` from `ir update-schema` and `ir asset`, and accepts versions like `2.1` for `schema ir --max-version`. `ir update-schema` and `ir asset` now use the latest entry of the chain instead of the first entry of the latest major. A third-party `ir deploy` must be at a `.0` version.

- d1d5f1f: type-gen now throws a clear error when two things in the generated SDK would have the same name, for example a record `KnownFoo` next to a union `Foo`, or a model named like a name the SDK already uses, such as `Metadata` or `DocumentModel`. It also throws when a generated type would have two properties with the same name, such as a union variant record with a field named like the discriminant, and when a model name contains `_v` followed by a number, which could clash in a later schema version. The check runs in `schema ir`, in every command that reads an IR chain, and before an SDK is generated. Before, these schemas produced an SDK that failed to compile or, in some cases, exported the wrong type.

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
  - @palantir/pack.document-schema.model-types@0.33.0
  - @palantir/pack.schema@0.33.0

## 0.32.0

### Minor Changes

- 0407d86: Every generated union now has a `Known<Union>` type (its variants without the Unknown case) and a `narrowKnown<Union>()` function that returns `undefined` for an unknown value. Use them to narrow before reading variant fields, instead of writing the check by hand.
- 2d9b1ae: `formatVariantName` now lives in `@palantir/pack.schema`, so the schema builder's reserved-name check and type-gen share one copy instead of two that must match.
- 45c19fe: Every generated union now has an `Unknown` case for variants the SDK doesn't know, such as ones added by a newer version of the app. Reading one returns `{ [discriminant]: "unknown", rawValue }` instead of failing validation and hiding the record. Writing a record, presence or activity that contains it writes the stored value back unchanged. This is a breaking change for app code: checks on a union's variant must now handle `"unknown"`, which TypeScript enforces. `"unknown"` is now a reserved variant name.

### Patch Changes

- Updated dependencies [2d9b1ae]
- Updated dependencies [7e66bbc]
- Updated dependencies [45c19fe]
  - @palantir/pack.schema@0.32.0
  - @palantir/pack.document-schema.model-types@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.document-schema.model-types@0.31.0
  - @palantir/pack.schema@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [08633a3]
  - @palantir/pack.document-schema.model-types@0.30.0
  - @palantir/pack.schema@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.29.0
- @palantir/pack.schema@0.29.0

## 0.28.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.28.0
- @palantir/pack.schema@0.28.0

## 0.27.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.27.0
- @palantir/pack.schema@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.26.0
- @palantir/pack.schema@0.26.0

## 0.25.0

### Minor Changes

- f455d89: Add `--force-overwrite` to `ir asset`. When set, the generated document type asset carries
  `forceOverwrite: true`, telling the platform to skip incremental schema validation when it
  processes the asset — the asset-track counterpart to `ir update-schema --force-overwrite`.
  The generated workspace app's root `build:asset` script now forwards extra args to the schema
  package so the flag reaches the underlying `ir asset` invocation.
- 61fd33d: `ir deploy --first-party` now publishes to the first-party document type API directly (internal-only), instead of the deprecated `createFirstPartyDocumentType` OSDK endpoint.

  This is a **dev-mode** workflow: the schema is recorded unversioned (version `-1`), no RID is minted, and the per-ontology instance is created lazily on first document creation. Re-run with the same document type name to iterate on the schema freely — versioning and backwards-compatibility only apply once the type graduates to a real version via an asset deploy.

  **Caller migration:** first-party deploys now require `--first-party-api-url` (your stack's first-party document type REST API base URL; installation-dependent). The previous `--first-party-prefix` and `--ontology-rid` options are accepted but ignored with a warning, so scripts that set `--first-party-prefix` must switch to `--first-party-api-url`.

### Patch Changes

- @palantir/pack.document-schema.model-types@0.25.0
- @palantir/pack.schema@0.25.0

## 0.24.0

### Minor Changes

- eae6a45: Document Type schemas can now declare a field as a reference to an arbitrary platform resource via the new `resourceRef` field type, written as `S.ResourceRef`. Such fields surface as the new `ResourceRid` type in generated read and write types, matching the `string` / `z.string()` internal representation, and are reported through model metadata as `externalRefFieldTypes: { <field>: "resourceRef" }`. The generated document type asset carries the field as `{ type: "resourceRef" }`, allowing backpack to identify and extract resource references from document content.

  Also fixes `RecordModelMetadata.externalRefFieldTypes` to be partial. It was `Record<keyof T, ExternalRefType>`, which required an entry for _every_ field in the model, so any model combining a reference field with ordinary fields produced a generated `models.ts` that did not typecheck.

### Patch Changes

- Updated dependencies [ef44c87]
- Updated dependencies [eae6a45]
  - @palantir/pack.document-schema.model-types@0.24.0
  - @palantir/pack.schema@0.24.0

## 0.20.0

### Minor Changes

- 931c9a4: regenerate headers

## 0.19.0

### Minor Changes

- 9e9b29d: Include `owningApplicationId` when deploying a first-party document type via `ir deploy --first-party`. When set in `pack-config.json`, the value now flows through the IR chain payload into the `createFirstParty` request body, matching the existing `ir asset` behavior.

## 0.18.0

### Minor Changes

- 4fef953: Include `owningApplicationId` in the generated document type asset. When set in `pack-config.json`, the value flows through `schema ir` into the IR chain payload and `ir asset` writes it onto the `DocumentTypeAsset`.

## 0.17.0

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

- 11c75ce: Export union variant type guards as values from the generated versioned SDK `index.ts`.

  The versioned generator emits per-variant guard functions (e.g. `isShape_v1Circle`) into `types_vN.ts`, but `index.ts` only re-exported per-version symbols via `export type { ... }`. Since guards are runtime values, the type-only re-export erased them, leaving them unreachable from the package root — unlike the legacy non-versioned generator, whose flat `export *` carried them through.

  `generateIndexFromChain` now emits a per-version value export (`export { isFooBar_v1, ... } from "./types_vN.js"`) alongside the existing type-only export, so consumers can narrow a union at runtime without re-deriving the discriminant check. Records-only schemas are unaffected (no guards, no value export).

### Patch Changes

- Updated dependencies [6e3062b]
  - @palantir/pack.document-schema.model-types@0.15.0

## 0.16.0

### Minor Changes

- ba9fa6a: change comment field name

## 0.15.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic
- a8432cf: Refactor deploy/update-schema to be IR-sourced. `ir deploy` now supports both third-party (`DocumentTypes.create`) and first-party (`--first-party` → `DocumentTypes.createFirstParty`) document types; add `ir update-schema` sourced from IR; remove the `asset deploy` / `asset update-schema` commands. `ir asset` now emits `documentStorageType` in the flat api-gateway shape (`{ type: "yjs", schema }`).

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.document-schema.model-types@0.14.0
  - @palantir/pack.schema@0.10.0

## 0.14.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- 0d90a68: refactor deploy command for chained ir schema input and demo build document type script for easier deployment.
- d86ec14: Extend versioning to activity and presence events
- aac4760: calculate document maximum write version
- 2026c0a: Unify additive defaults with upgrade fns; remove schema-level defaults.

  The schema layer no longer carries field default values. Every required field added past v1 — derived or additive — must have a typed entry in the generated `DocumentUpgradeFns` interface, supplied to `DocumentModel({...})` at boot. Optional additive fields need no entry; the lens leaves them alone.

  Breaking changes:

  - `addField(name, type, { default: ... })` is no longer accepted. For required additive fields, register an entry like `opacity: () => 1.0` in `DocumentUpgradeFns`. For optional fields, drop the option and read `value ?? fallback` at the render site if needed.
  - `FieldLensDef.default` and `FieldDef.default` are removed from `@palantir/pack.document-schema.model-types`. The runtime lens no longer reads a "step default" — every entry in a step's `fields` corresponds 1:1 with an entry in `UpgradeFns`.
  - `chainHasDerivedFields` renamed to `chainNeedsUpgradeFns` and broadened to also return true when a required additive field is added past v1.
  - `JsonValue` removed from `@palantir/pack.document-schema.model-types`.

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [d86ec14]
- Updated dependencies [aac4760]
- Updated dependencies [2026c0a]
- Updated dependencies [c872dde]
  - @palantir/pack.document-schema.model-types@0.13.0
  - @palantir/pack.schema@0.9.0

## 0.13.0

### Minor Changes

- 1cc9a09: included versions for added fields and models and deprecations
- 98803f7: Add version-safe update methods to DocumentRef

### Patch Changes

- Updated dependencies [1cc9a09]
- Updated dependencies [98803f7]
  - @palantir/pack.schema@0.8.0
  - @palantir/pack.document-schema.model-types@0.12.0

## 0.12.0

### Minor Changes

- 4b27697: fix schema shape for asset file
- e40ca65: Pipe minimum supported schema version from the SDK's pack-config so the IR is the single source of truth. `ir asset` now also emits a sibling `*-schema-compatibility-range.json` file required by the backend to compute operational versions for first-party apps.

  - `schema ir` now requires `--config <pack-config.json>`. Its optional `minSupportedVersion` field declares the oldest schema version this SDK supports; omit the field to track latest only.
  - `ir gen-types` no longer accepts `--min-version`; the value is read from the IR payload.
  - `pack-versioned-template` no longer prompts for `minVersion`; declare `minSupportedVersion` in your pack-config instead.

- 8ff3c6a: add update schema endpoint
- f92557e: move document type name and desc to pack config for downstream schema generation and generate runtime constants
- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [e540eba]
  - @palantir/pack.document-schema.model-types@0.11.0
  - @palantir/pack.schema@0.7.0

## 0.11.0

### Patch Changes

- Updated dependencies [b114b1a]
  - @palantir/pack.schema@0.6.0
  - @palantir/pack.document-schema.model-types@0.10.0

## 0.10.0

### Minor Changes

- 2153788: create flag for asset deploy to override api context path
- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

### Patch Changes

- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.document-schema.model-types@0.9.0
  - @palantir/pack.schema@0.5.0

## 0.9.0

### Minor Changes

- 2b00422: Add 'gen-types' command, along with scope, metadata and manifest generators
- 222e157: Wire in lens upgrade registry to reads in the yjs layer
- 792a1b0: Add new 'gen-types' command, direct from TS schema to Versioned SDK Types.
- 2d23ccf: Add internal and Zod generators to the sdk-gen command
- e576652: rm metadata field from record to match api shape

### Patch Changes

- Updated dependencies [2b00422]
- Updated dependencies [222e157]
- Updated dependencies [ad7a355]
- Updated dependencies [d6d49e3]
- Updated dependencies [792a1b0]
  - @palantir/pack.document-schema.model-types@0.8.0
  - @palantir/pack.schema@0.4.0

## 0.8.0

### Minor Changes

- 7081b06: update third party deploy handler to include schema
- 212466e: Create asset deploy command for first-party document type deployment
- 1f6f084: refactor schema types
- 222308b: Support nested generic types in YAML migration step parser

### Patch Changes

- 104c969: add comment to generated json files to not edit the files directly

## 0.7.0

### Minor Changes

- 2a2b839: fix cometd dev mode resolution
- 008fb6c: Generate asset from ir cli command

## 0.6.0

### Patch Changes

- Updated dependencies [2ccb561]
  - @palantir/pack.document-schema.model-types@0.7.0

## 0.5.0

### Patch Changes

- Updated dependencies [2b912f2]
  - @palantir/pack.document-schema.model-types@0.6.0

## 0.4.0

### Patch Changes

- Updated dependencies [09e51b1]
  - @palantir/pack.document-schema.model-types@0.5.0

## 0.3.0

### Minor Changes

- ceb06a9: make filesystem type required option for doc type deploy
- 8109bd7: add compass filesystem option for document type and doc creation

## 0.2.2

### Patch Changes

- Updated dependencies [bb1ba4e]
  - @palantir/pack.document-schema.model-types@0.4.0

## 0.2.1

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.document-schema.model-types@0.3.1
  - @palantir/pack.schema@0.3.1

## 0.2.0

### Minor Changes

- 862daf6: Schema union types can define custom discriminant

### Patch Changes

- 571578c: Add Booleans to pack.schema
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- 94f73a4: add headers to generated output from sdkgen
- Updated dependencies [9f45b8e]
- Updated dependencies [571578c]
- Updated dependencies [862daf6]
- Updated dependencies [15f7f90]
- Updated dependencies [7ee55de]
- Updated dependencies [4a44875]
- Updated dependencies [8057223]
- Updated dependencies [19b8f5b]
  - @palantir/pack.document-schema.model-types@0.3.0
  - @palantir/pack.schema@0.3.0

## 0.1.1

### Patch Changes

- 4c038f5: Add preview flag to API call only available on preview

## 0.1.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.schema@0.2.0

## 0.0.4

### Patch Changes

- bcb62e8: Fix package names generated by type-gen
- f61268d: Fix package names in generated models
- 4ab9c98: Update @osdk/foundry.pack dependency, add searchDocuments to FoundryEventService
- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- Updated dependencies [eba27ae]
  - @palantir/pack.schema@0.1.1

## 0.0.4-beta.1

### Patch Changes

- a2688f6: Fix package names generated by type-gen

## 0.0.4-beta.0

### Patch Changes

- d8582e5: Fix package names in generated models

## 0.0.3

### Patch Changes

- fcb7a68: Fix CLIs to use node

## 0.0.2

### Patch Changes

- aa031e0: Fix dependency

## 0.0.1

### Patch Changes

- 1519a68: Add type gen CLI package
- Updated dependencies [77c07c4]
- Updated dependencies [4a71da0]
  - @palantir/pack.schema@0.1.0
