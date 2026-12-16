---
"@palantir/pack.document-schema.type-gen": minor
---

A third-party `ir deploy` now creates the document type at the IR's latest version, including the minor version (for example 1.5). Before, every type was created as 1.0, and a deploy of an IR at a minor version was rejected. Needs api-gateway 1.1977.0 or newer.
