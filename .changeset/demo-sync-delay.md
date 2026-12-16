---
"@palantir/pack.state.demo": minor
---

Add a per-tab sync delay to the demo document service for testing concurrent edits. `demoSyncDelay.setDelayMs(ms)` holds this tab's document edits and activity events for `ms` before other tabs receive them, in order; `flush()` sends them at once. Waiting edits are also sent when the tab is closed or reloaded. Only live sync between open tabs is delayed: edits are still saved to the IndexedDB database all tabs share, so a tab that opens or compacts its stored updates can see them early.
