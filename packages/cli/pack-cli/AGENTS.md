# @palantir/pack.cli (v0.37.0)

The `pack` CLI authors PACK user-preference schemas and generates a typed SDK from them. You are
reading this from `node_modules/@palantir/pack.cli/`. The schema you edit (`pack/preferences.yml`)
is a Backpack preference asset, so it must stay valid Backpack YAML.

## Workflow

1. Edit `pack/preferences.yml`.
2. Run `pack preferences validate`.
3. Fix every reported error. Re-run validate until it is clean.
4. Run `pack preferences generate`.
5. Use the generated methods from the configured output folder (default `src/generated/pack-preferences/`).

## Rules

1. Never edit files under the generated output folder. Change `pack/preferences.yml` and re-run `pack preferences generate`.
2. Keep the hyphenated DSL (`max-length`, `max-items`, `cross-app-preference-id`). The parser rejects camelCase and unknown keys.
3. There are no `name` or `description` fields. Ids are the contract; any extra key is rejected.
4. A toggle (on/off) is an `enumeration`, not a boolean. Backpack has no boolean type.
5. `overrides` fields are top-level only, and they are read-only (not writable through `setPreferences`).
6. Do not weaken validation to make an error go away. Fix the schema. Safe-change errors mean a released value would break; prefer a new preference over a breaking edit.
7. The app id lives in the schema's `app.id`. `pack/preferences-config.json` only holds `outDir`.
8. Ids become camelCase keys in the generated SDK, so an id's key must be a legal identifier and two ids that differ only by `-` vs `_` collide (`pref-invalid-id`, `pref-id-collision`).

## Commands

- `pack preferences add` — scaffold `pack/preferences.yml` and `pack/preferences-config.json` (idempotent; `--overwrite` to replace, `--dry-run` to preview).
- `pack preferences validate [--json] [--no-safe-change]` — parse and check the schema. Exits non-zero on errors. `--json` prints `{ code, severity, path, message, fix }`.
- `pack preferences generate` — validate, then emit the typed SDK.

(`pack documents …` is a planned sibling and not shipped yet.)

## Field types

| Type              | Allowed keys                   | Notes                                           | Generated value type    |
| ----------------- | ------------------------------ | ----------------------------------------------- | ----------------------- |
| `text`            | `max-length` (required)        | positive integer                                | `string`                |
| `number`          | `min`, `max`                   | both optional; if both, min < max               | `number`                |
| `enumeration`     | `enumerations`                 | non-empty, unique strings                       | union of the options    |
| `list`            | `max-items` (required), `item` | integer > 1; `item` is `{ field: … }`           | `Array<item>`           |
| `struct`          | `fields`                       | each `{ id, field }`; ids unique across the app | object type             |
| `overrides`       | `cross-app-preference-id`      | top-level only; targets a cross-app preference  | the target's value type |
| `timezone`, `rid` | (none)                         |                                                 | `string`                |

Not yet supported by pack.cli (valid Backpack, but flagged): `ontology`, `object-type`, `object`, and `subfields`.

Cross-app preferences you can target with `overrides`: `ca-dark-mode-id` (light/dark/system), `ca-time-zone-id` (a timezone), `ca-hour-format-id` (12-hour/24-hour).

## Common errors

| Error                                       | Cause                                                        | Fix                                            |
| ------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------- |
| `schema-unknown-property`                   | A key that doesn't belong (often `name`)                     | Remove it; only ids and field keys are allowed |
| `schema-missing-property`                   | A required key is absent (e.g. `text` without `max-length`)  | Add the key                                    |
| `schema-overrides-nested`                   | An `overrides` field inside a list or struct                 | Move it to a top-level preference              |
| `pref-text-max-length`                      | `max-length` is not a positive integer                       | Set a positive integer                         |
| `pref-enumeration-empty`                    | An enumeration with no options                               | Add at least one option                        |
| `pref-list-max-items`                       | `max-items` is not an integer greater than 1                 | Set an integer of 2 or more                    |
| `pref-unknown-cross-app-preference`         | `cross-app-preference-id` isn't a known cross-app preference | Use a listed cross-app id                      |
| `safe-deleted-preference`                   | A released preference was removed                            | Keep it; stored values would be orphaned       |
| `safe-narrowed-text` / `safe-narrowed-list` | `max-length` / `max-items` shrank                            | They may only grow                             |

The full list is in `docs/preferences/errors.md`.

## Generated SDK exports

`pack preferences generate` writes a self-contained `index.ts` (depends only on the app's own
packages) exporting: `APP_ID`, `PREFERENCE_IDS`, the `Preferences` interface, `IPreferenceValue`,
`EvaluateRequest` / `EvaluateResponse` / `PutAppOverridesRequest`, `PreferencesClient` (the app
implements this over its own authenticated transport, e.g. an `@osdk` client), `getPreferences(client, defaults)`
(overlays Backpack values on the app's defaults; falls back to defaults when Backpack omits a value),
and `setPreferences(client, values)` (writes the user's app-level overrides).

Adapter contract for `PreferencesClient`: `evaluate` returns `{ values }` keyed by preference id,
each an `IPreferenceValue` exactly as Backpack returns it (no decoding on your side); `putAppOverrides`
persists the given overrides. `getPreferences` / `setPreferences` handle the wire encoding for you
(numbers are numeric strings, lists and structs are JSON strings, everything else is a plain string),
and `getPreferences` falls back to your defaults when a value is missing or malformed.

## References

- `docs/preferences/schema-reference.md` — read this when you need a field type's exact keys and constraints.
- `docs/preferences/errors.md` — read this when `validate` reports a code you don't recognize.
- `docs/preferences/examples.md` — read this when you need a worked example (dark mode, toggles, lists of structs).
