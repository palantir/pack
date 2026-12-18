---
"@palantir/pack.state.core": patch
---

`setRecord` on an existing record no longer deletes fields that a newer minor version of the schema added. It deletes only the fields this app's schema has, so an older app replacing a record keeps a newer app's data, as the versioning guide describes. Changing a union record's variant still deletes every field.
