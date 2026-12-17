---
"@palantir/pack.schema": minor
"@palantir/pack.document-schema.model-types": minor
"@palantir/pack.document-schema.type-gen": minor
"@palantir/pack.state.core": minor
"@palantir/pack.state.foundry": minor
"@palantir/pack.state.react": minor
---

Add indexed fields. Mark a schema field with `S.Indexed(...)` (string or reference types) to have the backend index it, then filter document search by indexed values: `searchDocuments(..., { where })` and the `useSearchDocuments` hook take an `IndexedFieldFilter`, built with the `IndexedFieldFilters` helpers. `DocumentMetadata.indexedFields` exposes a document's indexed values on read. Needs api-gateway 1.1977.0 or newer.
