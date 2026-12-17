# @palantir/pack.app

## 0.38.0

### Patch Changes

- Updated dependencies [0735e9d]
- Updated dependencies [1ff7fe3]
- Updated dependencies [08f4f19]
- Updated dependencies [0eefbca]
- Updated dependencies [60233ca]
- Updated dependencies [266112a]
  - @palantir/pack.state.demo@0.38.0
  - @palantir/pack.state.core@0.38.0
  - @palantir/pack.core@0.38.0
  - @palantir/pack.state.foundry@0.38.0
  - @palantir/pack.auth@0.38.0
  - @palantir/pack.auth.foundry@0.38.0

## 0.37.0

### Patch Changes

- @palantir/pack.state.foundry@0.37.0
- @palantir/pack.auth@0.37.0
- @palantir/pack.auth.foundry@0.37.0
- @palantir/pack.core@0.37.0
- @palantir/pack.state.core@0.37.0
- @palantir/pack.state.demo@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [214fed5]
  - @palantir/pack.state.core@0.36.0
  - @palantir/pack.state.demo@0.36.0
  - @palantir/pack.state.foundry@0.36.0
  - @palantir/pack.auth@0.36.0
  - @palantir/pack.auth.foundry@0.36.0
  - @palantir/pack.core@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [f5c100e]
- Updated dependencies [bd7dfef]
  - @palantir/pack.core@0.35.0
  - @palantir/pack.state.foundry@0.35.0
  - @palantir/pack.state.core@0.35.0
  - @palantir/pack.auth@0.35.0
  - @palantir/pack.auth.foundry@0.35.0
  - @palantir/pack.state.demo@0.35.0

## 0.34.0

### Minor Changes

- 8810d4c: Fix imports of package subpaths, such as `@palantir/pack.core/generatedPlatformSdk`. The `"./*"` entry in each package's `exports` pointed at `build/js/public/*.js` and `build/cjs/public/*.js`, which the build never writes. It now points at `build/esm/public/*.js` and `build/cjs/public/*.cjs`.

### Patch Changes

- Updated dependencies [8810d4c]
- Updated dependencies [8810d4c]
- Updated dependencies [9e646b9]
  - @palantir/pack.auth@0.34.0
  - @palantir/pack.auth.foundry@0.34.0
  - @palantir/pack.core@0.34.0
  - @palantir/pack.state.core@0.34.0
  - @palantir/pack.state.demo@0.34.0
  - @palantir/pack.state.foundry@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [78774fb]
- Updated dependencies [5431a80]
  - @palantir/pack.state.foundry@0.33.0
  - @palantir/pack.state.core@0.33.0
  - @palantir/pack.state.demo@0.33.0
  - @palantir/pack.auth@0.33.0
  - @palantir/pack.auth.foundry@0.33.0
  - @palantir/pack.core@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [45c19fe]
  - @palantir/pack.state.core@0.32.0
  - @palantir/pack.state.demo@0.32.0
  - @palantir/pack.state.foundry@0.32.0
  - @palantir/pack.auth@0.32.0
  - @palantir/pack.auth.foundry@0.32.0
  - @palantir/pack.core@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [8a8aff7]
- Updated dependencies [5e7c9b9]
- Updated dependencies [33a4189]
- Updated dependencies [0c64d5e]
- Updated dependencies [34439f4]
  - @palantir/pack.state.core@0.31.0
  - @palantir/pack.state.foundry@0.31.0
  - @palantir/pack.state.demo@0.31.0
  - @palantir/pack.auth@0.31.0
  - @palantir/pack.auth.foundry@0.31.0
  - @palantir/pack.core@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [08633a3]
  - @palantir/pack.state.core@0.30.0
  - @palantir/pack.state.demo@0.30.0
  - @palantir/pack.state.foundry@0.30.0
  - @palantir/pack.auth@0.30.0
  - @palantir/pack.auth.foundry@0.30.0
  - @palantir/pack.core@0.30.0

## 0.29.0

### Patch Changes

- @palantir/pack.auth@0.29.0
- @palantir/pack.auth.foundry@0.29.0
- @palantir/pack.core@0.29.0
- @palantir/pack.state.core@0.29.0
- @palantir/pack.state.demo@0.29.0
- @palantir/pack.state.foundry@0.29.0

## 0.28.0

### Patch Changes

- @palantir/pack.state.foundry@0.28.0
- @palantir/pack.auth@0.28.0
- @palantir/pack.auth.foundry@0.28.0
- @palantir/pack.core@0.28.0
- @palantir/pack.state.core@0.28.0
- @palantir/pack.state.demo@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [064eee7]
- Updated dependencies [399dd27]
- Updated dependencies [aa09906]
  - @palantir/pack.state.core@0.27.0
  - @palantir/pack.state.demo@0.27.0
  - @palantir/pack.state.foundry@0.27.0
  - @palantir/pack.auth@0.27.0
  - @palantir/pack.auth.foundry@0.27.0
  - @palantir/pack.core@0.27.0

## 0.26.0

### Minor Changes

- 10bc060: Fix reload loop in demo mode: DemoPublicOauthClient now completes the OAuth callback from signIn()/getToken() instead of its constructor, and signIn() no longer redirects when a valid token already exists

### Patch Changes

- @palantir/pack.auth@0.26.0
- @palantir/pack.auth.foundry@0.26.0
- @palantir/pack.core@0.26.0
- @palantir/pack.state.core@0.26.0
- @palantir/pack.state.demo@0.26.0
- @palantir/pack.state.foundry@0.26.0

## 0.25.0

### Minor Changes

- 51295ea: Drop documentTypeName from the PageEnv

### Patch Changes

- @palantir/pack.auth@0.25.0
- @palantir/pack.auth.foundry@0.25.0
- @palantir/pack.core@0.25.0
- @palantir/pack.state.core@0.25.0
- @palantir/pack.state.demo@0.25.0
- @palantir/pack.state.foundry@0.25.0

## 0.24.0

### Minor Changes

- d0ec426: Guard meta tag reads against non-DOM scopes. `getPageEnv` called `document.querySelectorAll` unconditionally, so it threw `ReferenceError: document is not defined` in a Worker, SharedWorker, or Node scope — the only DOM dependency left on PACK's worker path. `getMetaTagContent` now returns `null` when `document` is undefined, so callers fall back to their explicit `options` and get the normal "missing configuration" errors instead of a `ReferenceError`. Browser behavior is unchanged.

### Patch Changes

- Updated dependencies [baadfd9]
- Updated dependencies [276b1ae]
- Updated dependencies [ef44c87]
- Updated dependencies [e2108bd]
- Updated dependencies [767b541]
  - @palantir/pack.state.core@0.24.0
  - @palantir/pack.state.foundry@0.24.0
  - @palantir/pack.state.demo@0.24.0
  - @palantir/pack.auth@0.24.0
  - @palantir/pack.auth.foundry@0.24.0
  - @palantir/pack.core@0.24.0

## 0.21.0

### Patch Changes

- Updated dependencies [1c9e1f2]
  - @palantir/pack.state.core@0.20.0
  - @palantir/pack.state.demo@0.18.0
  - @palantir/pack.state.foundry@0.23.0

## 0.20.0

### Patch Changes

- Updated dependencies [9d0c61a]
  - @palantir/pack.state.core@0.19.0
  - @palantir/pack.state.foundry@0.22.0
  - @palantir/pack.state.demo@0.17.0

## 0.19.0

### Patch Changes

- Updated dependencies [6e3062b]
  - @palantir/pack.state.core@0.18.0
  - @palantir/pack.state.foundry@0.21.0
  - @palantir/pack.state.demo@0.16.0

## 0.18.0

### Minor Changes

- a1580ba: Deduplicate schema version / lense logic

### Patch Changes

- Updated dependencies [a1580ba]
  - @palantir/pack.state.foundry@0.20.0
  - @palantir/pack.auth.foundry@0.5.0
  - @palantir/pack.state.core@0.17.0
  - @palantir/pack.state.demo@0.15.0
  - @palantir/pack.auth@0.5.0
  - @palantir/pack.core@0.6.0

## 0.17.0

### Minor Changes

- a98cdbc: Add `max-version` parameter to schema IR generation to cap generation at a given version
- d86ec14: Extend versioning to activity and presence events

### Patch Changes

- Updated dependencies [a98cdbc]
- Updated dependencies [d86ec14]
- Updated dependencies [aac4760]
- Updated dependencies [2026c0a]
- Updated dependencies [c872dde]
  - @palantir/pack.state.foundry@0.19.0
  - @palantir/pack.auth.foundry@0.4.0
  - @palantir/pack.state.core@0.16.0
  - @palantir/pack.state.demo@0.14.0
  - @palantir/pack.auth@0.4.0
  - @palantir/pack.core@0.5.0

## 0.16.0

### Minor Changes

- 98803f7: Add version-safe update methods to DocumentRef

### Patch Changes

- Updated dependencies [98803f7]
- Updated dependencies [e49616d]
  - @palantir/pack.state.foundry@0.18.0
  - @palantir/pack.auth.foundry@0.3.0
  - @palantir/pack.state.core@0.15.0
  - @palantir/pack.state.demo@0.13.0
  - @palantir/pack.auth@0.3.0
  - @palantir/pack.core@0.4.0

## 0.15.0

### Minor Changes

- e540eba: Move upgrade forward functions out of the schema/IR into a typed UpgradeFns table that apps supply to the generated DocumentModel(...) factory at boot, eliminating Function.toString() source-splicing and enforcing exhaustive upgrade function coverage at compile time.

### Patch Changes

- Updated dependencies [d44fe3f]
- Updated dependencies [e540eba]
  - @palantir/pack.state.foundry@0.17.0
  - @palantir/pack.state.core@0.14.0
  - @palantir/pack.state.demo@0.12.0

## 0.14.0

### Minor Changes

- 597bb0c: rewrite websocket url

### Patch Changes

- Updated dependencies [597bb0c]
  - @palantir/pack.core@0.3.0
  - @palantir/pack.state.foundry@0.16.0
  - @palantir/pack.auth@0.2.0
  - @palantir/pack.auth.foundry@0.2.0
  - @palantir/pack.state.core@0.13.0
  - @palantir/pack.state.demo@0.11.0

## 0.13.0

### Minor Changes

- 3c7a9f3: Split IR Versioned Tasks
- 1ebb677: Always use the IR as intermediary between builders and SDK/Zod/Wire

### Patch Changes

- Updated dependencies [3c7a9f3]
- Updated dependencies [1ebb677]
  - @palantir/pack.state.foundry@0.15.0
  - @palantir/pack.state.core@0.12.0
  - @palantir/pack.state.demo@0.10.0

## 0.12.0

### Patch Changes

- Updated dependencies [2b00422]
- Updated dependencies [222e157]
- Updated dependencies [ad7a355]
- Updated dependencies [792a1b0]
  - @palantir/pack.state.core@0.11.0
  - @palantir/pack.state.demo@0.9.0
  - @palantir/pack.state.foundry@0.14.0

## 0.11.1

### Patch Changes

- Updated dependencies [71255f9]
  - @palantir/pack.state.foundry@0.13.0

## 0.11.0

### Minor Changes

- 646de2f: Bundle cometd directly into pack.state.foundry-event to avoid issues with different loaders needing to understand its module packaging

### Patch Changes

- Updated dependencies [646de2f]
- Updated dependencies [45f9caf]
- Updated dependencies [2a2b839]
  - @palantir/pack.state.foundry@0.12.0

## 0.10.0

### Patch Changes

- Updated dependencies [cd09e6f]
  - @palantir/pack.state.foundry@0.11.0

## 0.9.0

### Patch Changes

- Updated dependencies [2ccb561]
  - @palantir/pack.state.foundry@0.10.0
  - @palantir/pack.state.core@0.10.0
  - @palantir/pack.state.demo@0.8.0

## 0.8.0

### Patch Changes

- Updated dependencies [2b912f2]
  - @palantir/pack.state.foundry@0.9.0
  - @palantir/pack.state.core@0.9.0
  - @palantir/pack.state.demo@0.7.0

## 0.7.0

### Patch Changes

- Updated dependencies [8117bbe]
  - @palantir/pack.state.foundry@0.8.0
  - @palantir/pack.state.core@0.8.0
  - @palantir/pack.state.demo@0.6.0

## 0.6.0

### Patch Changes

- Updated dependencies [d0bdb16]
  - @palantir/pack.state.foundry@0.7.0

## 0.5.0

### Patch Changes

- Updated dependencies [09e51b1]
- Updated dependencies [63409f4]
  - @palantir/pack.state.foundry@0.6.0
  - @palantir/pack.state.core@0.7.0
  - @palantir/pack.state.demo@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [5c7e2a2]
- Updated dependencies [5fa10ca]
  - @palantir/pack.state.core@0.6.0
  - @palantir/pack.state.foundry@0.5.0
  - @palantir/pack.state.demo@0.4.0

## 0.3.0

### Minor Changes

- 8109bd7: add compass filesystem option for document type and doc creation

### Patch Changes

- Updated dependencies [72c058b]
- Updated dependencies [ceb06a9]
- Updated dependencies [8109bd7]
  - @palantir/pack.state.foundry@0.4.0
  - @palantir/pack.state.core@0.5.0
  - @palantir/pack.state.demo@0.3.0

## 0.2.2

### Patch Changes

- Updated dependencies [bb1ba4e]
  - @palantir/pack.state.foundry@0.3.0
  - @palantir/pack.state.core@0.4.0
  - @palantir/pack.state.demo@0.2.0

## 0.2.1

### Patch Changes

- 5120719: Update dependency ranges
- Updated dependencies [5120719]
  - @palantir/pack.state.foundry@0.2.1
  - @palantir/pack.auth.foundry@0.1.2
  - @palantir/pack.state.core@0.3.1
  - @palantir/pack.state.demo@0.1.1
  - @palantir/pack.auth@0.1.2
  - @palantir/pack.core@0.2.2

## 0.2.0

### Minor Changes

- bfac932: require doc type name in env var and refactor demo app to use doc search

### Patch Changes

- 9f45b8e: Improve document creation API to separate create request from raw API types
- 571578c: Add Booleans to pack.schema
- 87f1e63: Support for demo mode (offline) document services
- e6e40f7: Improve demo mode services and add offline demo oauth implementation
- 7ee55de: Bump dependencies
- 4a44875: Remove bun-specific scripts and dependency
- Updated dependencies [319660b]
- Updated dependencies [9f45b8e]
- Updated dependencies [887cab4]
- Updated dependencies [571578c]
- Updated dependencies [87f1e63]
- Updated dependencies [e6e40f7]
- Updated dependencies [15f7f90]
- Updated dependencies [7ee55de]
- Updated dependencies [83e4a85]
- Updated dependencies [4a44875]
- Updated dependencies [8057223]
  - @palantir/pack.state.demo@0.1.0
  - @palantir/pack.state.foundry@0.2.0
  - @palantir/pack.state.core@0.3.0
  - @palantir/pack.core@0.2.1
  - @palantir/pack.auth.foundry@0.1.1
  - @palantir/pack.auth@0.1.1

## 0.1.2

### Patch Changes

- @palantir/pack.state.core@0.2.2
- @palantir/pack.state.foundry@0.1.2

## 0.1.1

### Patch Changes

- @palantir/pack.state.core@0.2.1
- @palantir/pack.state.foundry@0.1.1

## 0.1.0

### Minor Changes

- dfeaeb0: Fix bug in core, where multiple yDocs could get created, causing the initial update to be dropped

### Patch Changes

- Updated dependencies [dfeaeb0]
  - @palantir/pack.state.foundry@0.1.0
  - @palantir/pack.auth.foundry@0.1.0
  - @palantir/pack.state.core@0.2.0
  - @palantir/pack.auth@0.1.0
  - @palantir/pack.core@0.2.0

## 0.0.2

### Patch Changes

- eba27ae: Fix issues locating model metadata when multiple copies of the schema package are present
- Updated dependencies [4ab9c98]
- Updated dependencies [eba27ae]
- Updated dependencies [67df6e4]
  - @palantir/pack.state.foundry@0.0.2
  - @palantir/pack.core@0.1.1
  - @palantir/pack.state.core@0.1.1
  - @palantir/pack.auth@0.0.2
  - @palantir/pack.auth.foundry@0.0.2

## 0.0.1

### Patch Changes

- 8698373: Updated websocket path
- fe9891e: Add new state packages
- Updated dependencies [8ed48e6]
- Updated dependencies [8698373]
- Updated dependencies [09f7acd]
- Updated dependencies [99d9186]
- Updated dependencies [77c07c4]
- Updated dependencies [3ebc927]
- Updated dependencies [fe9891e]
  - @palantir/pack.auth.foundry@0.0.1
  - @palantir/pack.auth@0.0.1
  - @palantir/pack.core@0.1.0
  - @palantir/pack.state.foundry@0.0.1
  - @palantir/pack.state.core@0.1.0
