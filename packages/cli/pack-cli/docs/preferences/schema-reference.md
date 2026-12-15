# Schema reference

`pack/preferences.yml` is a Backpack app preference asset, written in the hyphenated DSL. This is
the reference for its shape and field types.

## Contents

- Top-level shape
- Field types: text, number, enumeration, list, struct, overrides, timezone, rid
- Cross-app preferences
- Not yet supported

## Top-level shape

```yaml
app:
  id: my-app # required; becomes the Backpack WorkspaceAppId
categories:
  - type: category # optional tag; if present it must be "category"
    id: appearance # required; unique across the app
    contains: # the category's preferences
      - type: preference # optional tag; if present it must be "preference"
        id: grid # required; unique across the app
        field: { ... } # required; one of the field types below
```

There are no `name` or `description` keys anywhere. Ids are the contract; display labels live
elsewhere. Any unrecognized key is rejected.

Ids become camelCase keys in the generated SDK (`default-stroke-width` -> `defaultStrokeWidth`), so
an id's key must be a legal identifier, and two ids that differ only by `-` vs `_` collide.

The app id is read from `app.id`. `pack/preferences-config.json` only holds `{ "outDir": "..." }`,
the folder the SDK is generated into.

## Field types

Each field is a mapping with a `type` and that type's allowed keys.

### text — `string`

```yaml
field: { type: text, max-length: 9 }
```

`max-length` is required and must be a positive whole number.

### number — `number`

```yaml
field: { type: number, min: 1, max: 20 }
```

`min` and `max` are optional. If both are present, `min` must be less than `max`.

### enumeration — a string union of the options

```yaml
field: { type: enumeration, enumerations: [enabled, disabled] }
```

`enumerations` must be non-empty and unique. Use an enumeration for on/off toggles; there is no
boolean type.

### list — `Array<item>`

```yaml
field:
  type: list
  max-items: 5
  item:
    field: { type: text, max-length: 32 }
```

`max-items` is required and must be a whole number greater than 1. `item` is a wrapper holding a
single `field`.

### struct — an object type

```yaml
field:
  type: struct
  fields:
    - id: tool
      field: { type: text, max-length: 32 }
    - id: opacity
      field: { type: number, min: 0, max: 100 }
```

Each entry is `{ id, field }`. Struct field ids must be unique across the whole app.

### overrides — the target's value type

```yaml
field: { type: overrides, cross-app-preference-id: ca-dark-mode-id }
```

An `overrides` field defers to a platform-wide cross-app preference. It is top-level only (never
nested in a list or struct) and is read-only (not written through `setPreferences`).

### timezone, rid — `string`

```yaml
field: { type: timezone }
field: { type: rid }
```

No extra keys.

## Cross-app preferences

`overrides` fields may target these cross-app preferences:

| Id                  | Value                           |
| ------------------- | ------------------------------- |
| `ca-dark-mode-id`   | `"light" \| "dark" \| "system"` |
| `ca-time-zone-id`   | a timezone (`string`)           |
| `ca-hour-format-id` | `"12-hour" \| "24-hour"`        |

## Not yet supported

`ontology`, `object-type`, `object`, and `subfields` field types are valid in Backpack but pack.cli
does not generate for them yet; the validator flags them rather than dropping them silently. The
preference-level `mode` and `levels` keys are likewise unsupported for now and rejected as unknown
properties.
