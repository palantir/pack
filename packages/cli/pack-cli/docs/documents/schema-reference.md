# Document schema reference

A PACK document type is defined under `pack/documents/` as **migration-steps YAML**. Each file is a
list of steps; files apply in sorted filename order. The first file is version 1; each additional
file evolves the type to a new version.

## Layout

```
pack/
  documents/
    001-initial.yaml      # version 1
    002-add-fields.yaml   # version 2 (optional, later)
  documents-config.json   # { "outDir": "...", "foundryUrl"?: "...", "parentFolderRid"?: "..." }
```

`documents-config.json` is the CLI's config, not part of the schema. `outDir` is where the generated
SDK is written (default `src/generated/pack-documents`). `foundryUrl` and `parentFolderRid` are
defaults for `pack documents create`.

## Steps

### add-records

Define one or more record types (a document type is a record). Each record has an optional `docs`
string and a `fields` map.

```yaml
- add-records:
    Project:
      docs: "A project document."
      fields:
        name: string
        archived: boolean
        owner: userRef
```

### add-union

A union is a choice between named record variants.

```yaml
- add-union:
    Task:
      bug: BugTask
      feature: FeatureTask
```

### local-fragment

A reusable, named group of fields you can compose into records (reduces repetition).

```yaml
- local-fragment:
    timestamps:
      createdAt: datetime
      updatedAt: optional<datetime>
```

### modify-records

Add fields to an existing record in a later version file. New fields must be additive (see
Versioning).

```yaml
# 002-add-fields.yaml
- modify-records:
    Project:
      add-fields:
        description: optional<string>
```

## Field types

- Scalars: `string`, `double`, `integer`, `boolean`, `datetime`, `unmanagedJson`.
- Wrappers: `optional<T>`, `list<T>`, `map<K, V>`.
- References to other records or unions, by name (e.g. `owner: Person`).
- Typed refs: `documentRef`, `userRef`, `objectRef`, `modelRef`, `mediaRef`, `resourceRef`,
  `resourceIdentifierRef`.

## Versioning

Each step file after the first is a new version. A new **major** version may make any change; a new
**minor** version may only add fields, union variants, and new records — it cannot remove or retype
existing ones. Keep older files unchanged; add a new file to evolve the type so existing documents
stay readable.

## Creating the type

`pack documents create` builds the schema into the wire format and calls Foundry's third-party
`DocumentTypes.create`. It needs the Foundry base URL, a user token (`FOUNDRY_TOKEN` or `-a`), and a
parent folder RID (`parentFolderRid` or `-p`) for where the type is created.
