---
"@palantir/pack.core": minor
"@palantir/pack.document-schema.type-gen": minor
"@palantir/pack.state.foundry": minor
"@palantir/pack.state.foundry-event": minor
---

Regenerate the platform SDK from api-gateway 1.1977.0, which adds indexed fields and document search filters, `Documents.getBatch`, document content download, the `orderedSet` field type, and optional schema versions when creating a document type. `state.foundry`, `state.foundry-event`, and `document-schema.type-gen` now require api-gateway 1.1977.0 or newer, and gotham-objects-gateway 2.1001.0 or newer on stacks that run it.
