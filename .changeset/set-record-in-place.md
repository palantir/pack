---
"@palantir/pack.state.core": minor
---

`setRecord` on an existing record now writes only the values that changed and deletes the fields left out, instead of deleting every field and writing them all again. The record ends up the same, but another user's concurrent edit to a field that `setRecord` didn't change is no longer lost, and a `setRecord` that changes nothing no longer notifies subscribers.
