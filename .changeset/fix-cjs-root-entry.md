---
"@palantir/pack.app": patch
"@palantir/pack.app.react": patch
"@palantir/pack.auth.foundry": patch
"@palantir/pack.auth": patch
"@palantir/pack.core": patch
"@palantir/pack.document-schema.model-types": patch
"@palantir/pack.schema": patch
"@palantir/pack.sdkgen.demo-template": patch
"@palantir/pack.sdkgen.pack-template": patch
"@palantir/pack.sdkgen.pack-versioned-template": patch
"@palantir/pack.state.core": patch
"@palantir/pack.state.demo": patch
"@palantir/pack.state.foundry-event": patch
"@palantir/pack.state.foundry": patch
"@palantir/pack.state.react": patch
---

Fix `require()` of the package root. `exports["."].require` and `main` pointed at `build/cjs/index.js` and `types` at `build/cjs/index.d.ts`, which the build never writes; they now point at `build/cjs/index.cjs` and `build/cjs/index.d.cts`.
