---
"@palantir/pack.state.foundry": patch
---

Only record a document view for artifact-backed documents. Record view was firing on every open, including Compass-backed documents, which reject it and log an error each time. The document type is now resolved on open and the view is recorded only when it's artifact-backed; Compass is skipped silently.
