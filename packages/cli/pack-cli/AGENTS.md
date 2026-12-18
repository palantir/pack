# @palantir/pack.cli (v0.37.0)

The `pack` CLI authors PACK **document types** and creates them in Foundry. You are reading this from
`node_modules/@palantir/pack.cli/`. A document type is defined as a schema in `pack/documents/`
(migration-steps YAML), from which the CLI generates a typed SDK and creates the type in Foundry
over the third-party OSDK path.

## Workflow

1. Edit the schema under `pack/documents/` (start with `pack documents add`).
2. Run `pack documents generate` to produce the typed SDK in the configured output folder.
3. Run `pack documents create` to create the document type in Foundry (third-party).
4. Use the generated SDK from the output folder (default `src/generated/pack-documents/`).

## Commands

- `pack documents add [--overwrite]` — scaffold `pack/documents/001-initial.yaml` and `pack/documents-config.json`.
- `pack documents generate` — build the schema and write the typed SDK.
- `pack documents create [-b <base-url>] [-a <token>] [-p <parent-folder-rid>]` — create the document type in Foundry via the third-party `DocumentTypes.create` API. Values default to `foundryUrl` / `parentFolderRid` in `pack/documents-config.json` and the `FOUNDRY_TOKEN` env var.

## Rules

1. The schema lives in `pack/documents/` as migration-steps YAML. One file is version 1; add more files (`002-*.yaml`, …) to evolve the type across versions. Files apply in sorted order.
2. Use a **user** OAuth token for `create` (the app's own token, or `FOUNDRY_TOKEN`), not a service token.
3. `create` needs a **parent folder RID** (where the document type is created) and the Foundry **base URL**. Put them in `pack/documents-config.json` or pass `-p` / `-b`.
4. `pack/documents-config.json` holds `{ outDir, foundryUrl?, parentFolderRid? }` — it is not part of the schema.
5. This CLI only creates **third-party** document types (the api-gateway `DocumentTypes.create` path). First-party publishing is out of scope.
6. Never edit files under the generated output folder; change the schema and re-run `generate`.

## Schema format (migration steps)

Each YAML file is a list of steps. The common ones:

- `add-records` — define document/record types and their fields.
- `add-union` — define a union (a choice between record variants).
- `local-fragment` — a reusable, named group of fields to compose into records.
- `modify-records` — `add-fields` to an existing record (use in a later version file).

```yaml
- add-records:
    MyDocument:
      docs: "A document type created with the pack CLI."
      fields:
        title: string
        notes: optional<string>
        tags: list<string>
```

Field types: scalars `string`, `double`, `integer`, `boolean`, `datetime`, `unmanagedJson`; wrappers
`optional<T>`, `list<T>`, `map<K, V>`; references to other records/unions by name; and typed refs
`documentRef`, `userRef`, `objectRef`, `modelRef`, `mediaRef`, `resourceRef`, `resourceIdentifierRef`.

## References

- `docs/documents/schema-reference.md` — the migration-steps format, step kinds, field types, and versioning.
- `docs/documents/examples.md` — worked examples (a document type, a union, evolving a type).

## Generated SDK

`pack documents generate` writes a typed SDK into the output folder. It is generated from the schema;
regenerate it after any schema change rather than editing it by hand.
