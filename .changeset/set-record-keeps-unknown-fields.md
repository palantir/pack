---
"@palantir/pack.state.core": patch
---

`setRecord` on an existing record no longer deletes fields that a newer minor version of the schema added. It deletes only the fields this app's schema has, in the record and in embedded records, so an older app replacing a record keeps a newer app's data, as the versioning guide describes. List items are still written whole, and so is a union whose variant changes.
