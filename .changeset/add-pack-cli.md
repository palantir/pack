---
"@palantir/pack.cli": minor
"@palantir/pack.preference-schema.pref-gen": minor
---

Add the `pack` CLI (`@palantir/pack.cli`) for working with PACK user-preference schemas, backed by a
new `@palantir/pack.preference-schema.pref-gen` domain package. `pack preferences add` scaffolds a
starter `pack/preferences.yml`, `pack preferences validate` runs strict parse, meaning, and
safe-change (git merge-base) checks against the Backpack preference-asset rules, and
`pack preferences generate` emits a self-contained typed preferences SDK. The CLI is a thin
composition layer over the domain package so a `documents` sibling can be added the same way.
