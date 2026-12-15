# Examples

Worked examples for `pack/preferences.yml`. Every snippet is valid against the validator.

## Dark mode (the flagship: a cross-app override)

Dark mode is a platform-wide preference, so defer to it with an `overrides` field instead of
redefining it:

```yaml
- type: preference
  id: dark-mode
  field:
    type: overrides
    cross-app-preference-id: ca-dark-mode-id
```

Generated: `darkMode: "light" | "dark" | "system"`. It is read-only (platform-owned), so it is not
part of `setPreferences`.

## An on/off toggle

There is no boolean type; use an enumeration:

```yaml
- type: preference
  id: grid
  field:
    type: enumeration
    enumerations: [enabled, disabled]
```

Generated: `grid: "enabled" | "disabled"`.

## A bounded number

```yaml
- type: preference
  id: default-stroke-width
  field:
    type: number
    min: 1
    max: 20
```

Generated: `defaultStrokeWidth: number`.

## A text value

```yaml
- type: preference
  id: default-stroke-color
  field:
    type: text
    max-length: 9
```

Generated: `defaultStrokeColor: string`.

## A list of structs (saved presets)

```yaml
- type: preference
  id: shape-presets
  field:
    type: list
    max-items: 5
    item:
      field:
        type: struct
        fields:
          - id: tool
            field: { type: text, max-length: 32 }
          - id: color
            field: { type: text, max-length: 9 }
          - id: opacity
            field: { type: number, min: 0, max: 100 }
```

Generated: `shapePresets: Array<{ tool: string; color: string; opacity: number }>`.

## A complete schema

```yaml
app:
  id: my-app
categories:
  - type: category
    id: appearance
    contains:
      - type: preference
        id: dark-mode
        field:
          type: overrides
          cross-app-preference-id: ca-dark-mode-id
      - type: preference
        id: grid
        field:
          type: enumeration
          enumerations: [enabled, disabled]
      - type: preference
        id: default-stroke-color
        field:
          type: text
          max-length: 9
      - type: preference
        id: default-stroke-width
        field:
          type: number
          min: 1
          max: 20
      - type: preference
        id: shape-presets
        field:
          type: list
          max-items: 5
          item:
            field:
              type: struct
              fields:
                - id: tool
                  field: { type: text, max-length: 32 }
                - id: color
                  field: { type: text, max-length: 9 }
                - id: opacity
                  field: { type: number, min: 0, max: 100 }
```

This generates a `Preferences` interface with: `darkMode: "light" | "dark" | "system"`,
`grid: "enabled" | "disabled"`, `defaultStrokeColor: string`, `defaultStrokeWidth: number`, and
`shapePresets: Array<{ tool: string; color: string; opacity: number }>`.
