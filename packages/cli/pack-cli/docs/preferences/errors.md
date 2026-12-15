# Validator errors

Every diagnostic has a `code`, a `path` into the schema, a `message`, and a `fix`. Codes are
grouped: `schema-*` are structural (shape, unknown or misplaced keys), `pref-*` are meaning
(bad values), and `safe-*` are compatibility (changes that would break already-stored values,
checked against the schema on the repo's base branch; skip them with `--no-safe-change`).
`config-invalid` covers a bad `preferences-config.json`.

Note: ids are turned into camelCase keys in the generated SDK (`default-stroke-width` ->
`defaultStrokeWidth`), so ids that differ only by `-` vs `_` collide, and an id whose key would
not be a legal identifier is rejected.

## schema-* (structure)

| Code                                | Cause                                                                                                   | Fix                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `schema-yaml-syntax`                | The file is not valid YAML                                                                              | Fix the syntax                                                           |
| `schema-duplicate-key`              | A mapping has the same key twice                                                                        | Remove the duplicate                                                     |
| `schema-unknown-property`           | A key that isn't allowed here (often `name` or `description`)                                           | Remove it; ids are the contract, there are no labels                     |
| `schema-missing-property`           | A required key is absent (e.g. `app.id`, a `text` field's `max-length`)                                 | Add the key                                                              |
| `schema-wrong-type`                 | A value has the wrong shape (e.g. `categories` not a list, a wrong `type:` tag)                         | Correct the shape                                                        |
| `schema-unknown-field-type`         | A field `type` that doesn't exist                                                                       | Use text, number, enumeration, list, struct, overrides, timezone, or rid |
| `schema-unsupported-field-type`     | A valid Backpack type pack.cli can't generate yet (`ontology`, `object-type`, `object`, or `subfields`) | Model it with a supported type for now                                   |
| `schema-field-property-not-allowed` | A property that doesn't belong to that field type (e.g. `min` on a text field)                          | Remove it; see the allowed keys per type                                 |
| `schema-overrides-nested`           | An `overrides` field nested in a list or struct                                                         | `overrides` is top-level only; move it to a preference                   |

## pref-* (meaning)

| Code                                | Cause                                                                             | Fix                                                            |
| ----------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `pref-duplicate-category-id`        | Two categories share an id                                                        | Make category ids unique                                       |
| `pref-duplicate-preference-id`      | A preference id is reused                                                         | Ids are unique across the whole app                            |
| `pref-duplicate-field-id`           | A nested struct field id is reused anywhere in the app                            | Rename one; nested field ids are app-wide unique               |
| `pref-invalid-id`                   | An id's camelCased key would not be a legal identifier (e.g. starts with a digit) | Use letters, digits, hyphens, underscores; start with a letter |
| `pref-id-collision`                 | Two ids produce the same generated key (e.g. `dark-mode` and `dark_mode`)         | Rename one so the keys differ                                  |
| `pref-blank-id`                     | An id is blank or has surrounding whitespace or control characters                | Trim it                                                        |
| `pref-text-max-length`              | `max-length` is not a positive whole number                                       | Set a positive integer                                         |
| `pref-number-bounds`                | `min` is not less than `max`                                                      | Widen the range so min < max                                   |
| `pref-enumeration-empty`            | An enumeration has no options                                                     | Add at least one option                                        |
| `pref-enumeration-duplicate`        | An enumeration lists the same option twice                                        | Remove the duplicate                                           |
| `pref-list-max-items`               | `max-items` is not a whole number greater than 1                                  | Set an integer of 2 or more                                    |
| `pref-struct-empty`                 | A struct declares no fields                                                       | Add a field, or use a different field type                     |
| `pref-unknown-cross-app-preference` | `cross-app-preference-id` isn't a known cross-app preference                      | Use a listed cross-app id (see schema-reference.md)            |

## config (preferences-config.json)

| Code             | Cause                                                                       | Fix                                                      |
| ---------------- | --------------------------------------------------------------------------- | -------------------------------------------------------- |
| `config-invalid` | `preferences-config.json` isn't a JSON object, or `outDir` escapes the repo | Fix the JSON, or use a relative `outDir` inside the repo |

## safe-* (compatibility vs the released schema)

A `safe-change-skipped` **warning** (not an error) is emitted when no base branch can be found to
compare against; the other `safe-*` codes are errors.

| Code                       | Cause                                                            | Fix                                                                      |
| -------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `safe-change-skipped`      | No base branch (origin/HEAD, main, or master) was found          | Fetch the base branch so compatibility can be checked (warning only)     |
| `safe-deleted-preference`  | A preference that existed on the base branch was removed         | Keep it; stored values would be orphaned. Add a new preference instead   |
| `safe-deleted-category`    | A category was removed                                           | Empty it if needed, but don't delete it                                  |
| `safe-changed-type`        | A field's type, a struct field, or an `overrides` target changed | These are fixed once released                                            |
| `safe-narrowed-text`       | `max-length` shrank                                              | It may only grow                                                         |
| `safe-narrowed-list`       | `max-items` shrank                                               | It may only grow                                                         |
| `safe-tightened-number`    | A number bound was tightened or added                            | min may only decrease or be removed; max may only increase or be removed |
| `safe-removed-enumeration` | An enumeration option was removed                                | Options may be added but not removed                                     |
