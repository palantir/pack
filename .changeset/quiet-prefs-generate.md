---
"@palantir/pack.document-schema.type-gen": minor
---

Generate typed SDKs for third-party app preference schemas. Adds `type-gen preferences gen-sdk` (and `loadPreferenceSchema`/`generatePreferencesSdk`/`writePreferencesSdk`), which loads an app's preference schema from Backpack and emits per-preference value types, typed descriptors, type guards (`isXValue`) and a typed client with per-preference setters (e.g. `setTimeZone(value: string)`). Until Backpack's TPA `getSchema` endpoint exists, the schema is read from a mock response file (`--mock-response`).
