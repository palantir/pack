# @palantir/pack.core

## 0.38.0

### Minor Changes

- 08f4f19: Regenerate the platform SDK from api-gateway 1.1977.0, which adds indexed fields and document search filters, `Documents.getBatch`, document content download, the `orderedSet` field type, and optional schema versions when creating a document type. `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1977.0 or newer, and gotham-objects-gateway 2.1001.0 or newer on stacks that run it.

## 0.37.0

## 0.36.0

## 0.35.0

### Minor Changes

- f5c100e: Regenerate the platform SDK from api-gateway 1.1895.0, which adds the `resourceIdentifierRef` field value type (`FieldValueResourceIdentifierRef`). `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1895.0 or newer, and gotham-objects-gateway 2.959.0 or newer on stacks that run it.

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.
- 8810d4c: Use the generated platform SDK instead of npm `@osdk/foundry.pack`. PACK now generates the Pack API client itself into `@palantir/pack.core` (imported as `@palantir/pack.core/generatedPlatformSdk`), and `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` use it. It is generated from api-gateway 1.1885.0, which adds union variant metadata (`variantMetadata`) and `Documents.recordView`. These packages now require api-gateway 1.1885.0 or newer, and gotham-objects-gateway 2.955.0 or newer on stacks that run it.

## 0.33.0

## 0.32.0

## 0.31.0

## 0.30.0

## 0.29.0

## 0.28.0

## 0.27.0

## 0.26.0

## 0.25.0

## 0.24.0

## 0.6.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

## 0.5.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events

## 0.4.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef

## 0.3.0

### Minor Changes

- 597bb0c: rewrite websocket url

## 0.2.2

### Patch Changes

- 5120719: Update dependency ranges

## 0.2.1

### Patch Changes

- 9f45b8e: Improve document creation API to separate create request from raw API types
- 571578c: Add Booleans to pack.schema
- e6e40f7: Improve demo mode services and add offline demo oauth implementation
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency

## 0.2.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

## 0.1.1

### Patch Changes

- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- 67df6e4: Documented public apis

## 0.1.0

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types

### Patch Changes

- 8698373: Updated websocket path
- 3ebc927: Drop packApiPath

## 0.1.0-beta.2

### Minor Changes

- 77c07c4: Add Core and State Core packages, add Refs to core model types
