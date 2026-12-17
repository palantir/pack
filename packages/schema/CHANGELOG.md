# @palantir/pack.schema

## 0.38.0

### Minor Changes

- c753d5f: Remove the `S.ResourceRef` field type, which stored a bare RID string, and the `resourceRef` IR field type. Use `S.ResourceIdentifierRef`. It also holds a RID string, but the SDK stores it as a tagged ref so peering can translate it.

## 0.37.0

## 0.36.0

## 0.35.0

### Minor Changes

- bd7dfef: Add `S.ResourceIdentifierRef`, a resource reference that peering can translate across stacks. Apps read and write it as a `ResourceRid` string, like `S.ResourceRef`. The SDK stores it in Yjs as one tagged value, `{ __packRef: 1, __type: "resourceRef", __ref: "<rid>" }`, so backpack can find each reference from the update alone, without the document's schema. Existing `S.ResourceRef` fields are unchanged.

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.
- 9e646b9: Record the version each union variant was added in. When a union gains a variant in a later schema version, the IR and the schema that `ir asset`, `ir update-schema`, and `ir deploy` send include `variantMetadata` for that variant. Unions that never gained a variant are unchanged. A minor version can now add union variants; older apps read them as unknown and keep them when they save. A write that uses an added variant is tagged with at least the version that added the variant, even when the variant's record is older.

  If a third-party document type was first deployed after one of its unions had already gained a variant, the server recorded that variant at the union's version. The next `ir update-schema` then fails because the variant's version changed. Run that update once with `--force-overwrite`.

## 0.33.0

### Minor Changes

- 5431a80: Add schema minor versions. `nextSchema(previous, { bump: "minor" })` creates the next minor version (e.g. 1.0 → 1.1), which may add fields and new models; `build()` throws for `derivedFrom`, deprecations, and adding or removing union variants. Minor-version fields are added to the existing per-major SDK types, so apps can write them as soon as documents reach that major. A required field added in a minor version gets an upgrade function keyed by that version (e.g. `v1_1`), the same as in a major version.

  `type-gen` records `addedInMinorVersion` in the IR, sends `schemaMinorVersion` from `ir update-schema` and `ir asset`, and accepts versions like `2.1` for `schema ir --max-version`. `ir update-schema` and `ir asset` now use the latest entry of the chain instead of the first entry of the latest major. A third-party `ir deploy` must be at a `.0` version.

## 0.32.0

### Minor Changes

- 2d9b1ae: `formatVariantName` now lives in `@palantir/pack.schema`, so the schema builder's reserved-name check and type-gen share one copy instead of two that must match.
- 7e66bbc: `addVariant` and the union builder's `build` now keep the union's `discriminant` and `docs`. Before, both reset the discriminant to `"type"`, so a union with a custom discriminant got an SDK that couldn't read its existing records. `addVariant` now also rejects known duplicate variant names in TypeScript and throws for duplicates at runtime, instead of silently replacing them.

  Record builders now preserve `docs` through `addField`, `deprecateField`, and `build`, so schema updates retain record documentation in the generated SDK.

- 45c19fe: Every generated union now has an `Unknown` case for variants the SDK doesn't know, such as ones added by a newer version of the app. Reading one returns `{ [discriminant]: "unknown", rawValue }` instead of failing validation and hiding the record. Writing a record, presence or activity that contains it writes the stored value back unchanged. This is a breaking change for app code: checks on a union's variant must now handle `"unknown"`, which TypeScript enforces. `"unknown"` is now a reserved variant name.

## 0.31.0

## 0.30.0

## 0.29.0

## 0.28.0

## 0.27.0

## 0.26.0

## 0.25.0

## 0.24.0

### Minor Changes

- eae6a45: Document Type schemas can now declare a field as a reference to an arbitrary platform resource via the new `resourceRef` field type, written as `S.ResourceRef`. Such fields surface as the new `ResourceRid` type in generated read and write types, matching the `string` / `z.string()` internal representation, and are reported through model metadata as `externalRefFieldTypes: { <field>: "resourceRef" }`. The generated document type asset carries the field as `{ type: "resourceRef" }`, allowing backpack to identify and extract resource references from document content.

  Also fixes `RecordModelMetadata.externalRefFieldTypes` to be partial. It was `Record<keyof T, ExternalRefType>`, which required an entry for _every_ field in the model, so any model combining a reference field with ordinary fields produced a generated `models.ts` that did not typecheck.

## 0.10.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

## 0.9.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events
- 2026c0a: Unify additive defaults with upgrade fns; remove schema-level defaults.

  The schema layer no longer carries field default values. Every required field added past v1 — derived or additive — must have a typed entry in the generated `DocumentUpgradeFns` interface, supplied to `DocumentModel({...})` at boot. Optional additive fields need no entry; the lens leaves them alone.

  Breaking changes:

  - `addField(name, type, { default: ... })` is no longer accepted. For required additive fields, register an entry like `opacity: () => 1.0` in `DocumentUpgradeFns`. For optional fields, drop the option and read `value ?? fallback` at the render site if needed.
  - `FieldLensDef.default` and `FieldDef.default` are removed from `@palantir/pack.document-schema.model-types`. The runtime lens no longer reads a "step default" — every entry in a step's `fields` corresponds 1:1 with an entry in `UpgradeFns`.
  - `chainHasDerivedFields` renamed to `chainNeedsUpgradeFns` and broadened to also return true when a required additive field is added past v1.
  - `JsonValue` removed from `@palantir/pack.document-schema.model-types`.

## 0.8.0

### Minor Changes

- 1cc9a09: included versions for added fields and models and deprecations
- 98803f7: Add version-safe update methods to DocumentRef

## 0.7.0

### Minor Changes

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

## 0.6.0

### Minor Changes

- b114b1a: Propagate lenses explicitly

## 0.5.0

### Minor Changes

- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

## 0.4.0

### Minor Changes

- 2b00422: Add 'gen-types' command, along with scope, metadata and manifest generators
- 222e157: Wire in lens upgrade registry to reads in the yjs layer
- d6d49e3: Add new schema builder methods for schema updates
- 792a1b0: Add new 'gen-types' command, direct from TS schema to Versioned SDK Types.

## 0.3.1

### Patch Changes

- 5120719: Update dependency ranges

## 0.3.0

### Minor Changes

- 862daf6: Schema union types can define custom discriminant

### Patch Changes

- 571578c: Add Booleans to pack.schema
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency

## 0.2.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

## 0.1.1

### Patch Changes

- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present

## 0.1.0

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types

### Patch Changes

- 4a71da0: Initial addition of @palantir/pack.schema

## 0.1.0-beta.3

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types

## 0.1.0-beta.2

### Minor Changes

- 4a71da0: Initial addition of @palantir/pack.schema
