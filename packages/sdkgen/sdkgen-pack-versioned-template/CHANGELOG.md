# @palantir/pack.sdkgen.pack-versioned-template

## 0.38.0

### Patch Changes

- Updated dependencies [8a964e9]
- Updated dependencies [08f4f19]
- Updated dependencies [c753d5f]
- Updated dependencies [266112a]
  - @palantir/pack.document-schema.type-gen@0.38.0
  - @palantir/pack.document-schema.model-types@0.38.0

## 0.37.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.37.0
- @palantir/pack.document-schema.type-gen@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [214fed5]
- Updated dependencies [bbdda7b]
  - @palantir/pack.document-schema.model-types@0.36.0
  - @palantir/pack.document-schema.type-gen@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.document-schema.type-gen@0.35.0
  - @palantir/pack.document-schema.model-types@0.35.0

## 0.34.0

### Minor Changes

- 9e646b9: Point the `"./*"` entry in each sdkgen template's `exports` at `build/esm/public/*.js` and `build/cjs/public/*.cjs`, matching the other PACK packages. It pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
- Updated dependencies [9e646b9]
  - @palantir/pack.document-schema.model-types@0.34.0
  - @palantir/pack.document-schema.type-gen@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
- Updated dependencies [d1d5f1f]
  - @palantir/pack.document-schema.model-types@0.33.0
  - @palantir/pack.document-schema.type-gen@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [0407d86]
- Updated dependencies [2d9b1ae]
- Updated dependencies [45c19fe]
  - @palantir/pack.document-schema.type-gen@0.32.0
  - @palantir/pack.document-schema.model-types@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.document-schema.model-types@0.31.0
  - @palantir/pack.document-schema.type-gen@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [08633a3]
  - @palantir/pack.document-schema.model-types@0.30.0
  - @palantir/pack.document-schema.type-gen@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.29.0
- @palantir/pack.document-schema.type-gen@0.29.0

## 0.28.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.28.0
- @palantir/pack.document-schema.type-gen@0.28.0

## 0.27.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.27.0
- @palantir/pack.document-schema.type-gen@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.26.0
- @palantir/pack.document-schema.type-gen@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [f455d89]
- Updated dependencies [61fd33d]
  - @palantir/pack.document-schema.type-gen@0.25.0
  - @palantir/pack.document-schema.model-types@0.25.0

## 0.24.0

### Patch Changes

- Updated dependencies [ef44c87]
- Updated dependencies [eae6a45]
  - @palantir/pack.document-schema.model-types@0.24.0
  - @palantir/pack.document-schema.type-gen@0.24.0

## 0.11.0

### Patch Changes

- Updated dependencies [931c9a4]
  - @palantir/pack.document-schema.type-gen@0.20.0

## 0.10.0

### Patch Changes

- Updated dependencies [9e9b29d]
  - @palantir/pack.document-schema.type-gen@0.19.0

## 0.9.0

### Patch Changes

- Updated dependencies [4fef953]
  - @palantir/pack.document-schema.type-gen@0.18.0

## 0.8.0

### Patch Changes

- Updated dependencies [6e3062b]
- Updated dependencies [11c75ce]
  - @palantir/pack.document-schema.model-types@0.15.0
  - @palantir/pack.document-schema.type-gen@0.17.0

## 0.7.0

### Patch Changes

- Updated dependencies [ba9fa6a]
  - @palantir/pack.document-schema.type-gen@0.16.0

## 0.6.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
- Updated dependencies [a8432cf]
  - @palantir/pack.document-schema.model-types@0.14.0
  - @palantir/pack.document-schema.type-gen@0.15.0

## 0.5.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [0d90a68]
- Updated dependencies [d86ec14]
- Updated dependencies [aac4760]
- Updated dependencies [2026c0a]
- Updated dependencies [c872dde]
  - @palantir/pack.document-schema.model-types@0.13.0
  - @palantir/pack.document-schema.type-gen@0.14.0

## 0.4.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef

### Patch Changes

- Updated dependencies [1cc9a09]
- Updated dependencies [98803f7]
  - @palantir/pack.document-schema.type-gen@0.13.0
  - @palantir/pack.document-schema.model-types@0.12.0

## 0.3.0

### Minor Changes

- e40ca65: Pipe minimum supported schema version from the SDK's pack-config so the IR is the single source of truth. `ir asset` now also emits a sibling `*-schema-compatibility-range.json` file required by the backend to compute operational versions for first-party apps.

  - `schema ir` now requires `--config <pack-config.json>`. Its optional `minSupportedVersion` field declares the oldest schema version this SDK supports; omit the field to track latest only.
  - `ir gen-types` no longer accepts `--min-version`; the value is read from the IR payload.
  - `pack-versioned-template` no longer prompts for `minVersion`; declare `minSupportedVersion` in your pack-config instead.

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [4b27697]
- Updated dependencies [e40ca65]
- Updated dependencies [8ff3c6a]
- Updated dependencies [f92557e]
- Updated dependencies [e540eba]
  - @palantir/pack.document-schema.type-gen@0.12.0
  - @palantir/pack.document-schema.model-types@0.11.0

## 0.2.0

### Patch Changes

- @palantir/pack.document-schema.model-types@0.10.0
- @palantir/pack.document-schema.type-gen@0.11.0

## 0.1.0

### Minor Changes

- ee3e008: Add Versioned SDK Template

### Patch Changes

- Updated dependencies [2153788]
- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.document-schema.type-gen@0.10.0
  - @palantir/pack.document-schema.model-types@0.9.0
