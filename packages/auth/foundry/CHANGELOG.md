# @palantir/pack.auth.foundry

## 0.38.0

### Patch Changes

- Updated dependencies [08f4f19]
  - @palantir/pack.core@0.38.0
  - @palantir/pack.auth@0.38.0

## 0.37.0

### Patch Changes

- @palantir/pack.auth@0.37.0
- @palantir/pack.core@0.37.0

## 0.36.0

### Patch Changes

- @palantir/pack.auth@0.36.0
- @palantir/pack.core@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [f5c100e]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.auth@0.35.0

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
  - @palantir/pack.auth@0.34.0
  - @palantir/pack.core@0.34.0

## 0.33.0

### Patch Changes

- @palantir/pack.auth@0.33.0
- @palantir/pack.core@0.33.0

## 0.32.0

### Patch Changes

- @palantir/pack.auth@0.32.0
- @palantir/pack.core@0.32.0

## 0.31.0

### Patch Changes

- @palantir/pack.auth@0.31.0
- @palantir/pack.core@0.31.0

## 0.30.0

### Patch Changes

- @palantir/pack.auth@0.30.0
- @palantir/pack.core@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.auth@0.29.0
- @palantir/pack.core@0.29.0

## 0.28.0

### Patch Changes

- @palantir/pack.auth@0.28.0
- @palantir/pack.core@0.28.0

## 0.27.0

### Patch Changes

- @palantir/pack.auth@0.27.0
- @palantir/pack.core@0.27.0

## 0.26.0

### Patch Changes

- @palantir/pack.auth@0.26.0
- @palantir/pack.core@0.26.0

## 0.25.0

### Patch Changes

- @palantir/pack.auth@0.25.0
- @palantir/pack.core@0.25.0

## 0.24.0

### Patch Changes

- @palantir/pack.auth@0.24.0
- @palantir/pack.core@0.24.0

## 0.5.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.auth@0.5.0
  - @palantir/pack.core@0.6.0

## 0.4.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [d86ec14]
  - @palantir/pack.auth@0.4.0
  - @palantir/pack.core@0.5.0

## 0.3.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef

### Patch Changes

- Updated dependencies [98803f7]
  - @palantir/pack.auth@0.3.0
  - @palantir/pack.core@0.4.0

## 0.2.0

### Patch Changes

- Updated dependencies [597bb0c]
  - @palantir/pack.core@0.3.0
  - @palantir/pack.auth@0.2.0

## 0.1.2

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.auth@0.1.2
  - @palantir/pack.core@0.2.2

## 0.1.1

### Patch Changes

- 571578c: Add Booleans to pack.schema
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- Updated dependencies [9f45b8e]
- Updated dependencies [571578c]
- Updated dependencies [87f1e63]
- Updated dependencies [e6e40f7]
- Updated dependencies [7ee55de]
- Updated dependencies [4a44875]
  - @palantir/pack.core@0.2.1
  - @palantir/pack.auth@0.1.1

## 0.1.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.auth@0.1.0
  - @palantir/pack.core@0.2.0

## 0.0.2

### Patch Changes

- Updated dependencies [eba27ae]
- Updated dependencies [67df6e4]
  - @palantir/pack.core@0.1.1
  - @palantir/pack.auth@0.0.2

## 0.0.1

### Patch Changes

- 8ed48e6: Initial release of auth packages
- 09f7acd: Add activity & presence custom event subscriptions
- fe9891e: Add new state packages
- Updated dependencies [8ed48e6]
- Updated dependencies [8698373]
- Updated dependencies [09f7acd]
- Updated dependencies [77c07c4]
- Updated dependencies [3ebc927]
  - @palantir/pack.auth@0.0.1
  - @palantir/pack.core@0.1.0
