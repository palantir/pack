---
"@palantir/pack.state.foundry": minor
---

Record a view automatically the first time a client opens a document, updating the user's last-view time for Recent-style sorting. It records once per open (a reconnect or rerender doesn't re-record, reopening does) and is best-effort, so a document whose backend doesn't track per-user views (Compass-backed) silently no-ops.
