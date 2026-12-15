---
"@palantir/pack.state.core": minor
---

Add `loadDocument` and `loadDocuments` to `app.state` for loading document metadata by id. `loadDocument(documentId)` returns a single document's metadata and rejects if it doesn't exist or isn't viewable. `loadDocuments(documentIds)` loads up to 100 documents in one request, returning a map keyed by document id with unknown or non-viewable ids omitted.
