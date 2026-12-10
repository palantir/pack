---
"@palantir/pack.state.core": minor
"@palantir/pack.state.foundry": minor
"@palantir/pack.state.demo": minor
---

Add `recordDocumentView` to the document service and state module. It records that the current user just viewed a document, updating their per-user last-view time, and returns the new and previous view times. It is backed by the Backpack `recordView` endpoint. Only artifact-backed documents track per-user views, so a Compass-backed document rejects with `RecordViewNotSupportedForFileSystem`.
