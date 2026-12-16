# @palantir/pack.cli

The `pack` CLI for working with PACK document types in an app repo.

```sh
pack documents add        # scaffold pack/documents/ + documents-config.json
pack documents generate   # build the schema and emit the typed document SDK
pack documents create     # create the document type in Foundry (third-party)
```

Agent instructions live in `AGENTS.md` and `docs/`, shipped with the package so an agent (e.g. AI
FDE) can read them from `node_modules/@palantir/pack.cli/`.

The CLI is a thin composition root over `@palantir/pack.document-schema.type-gen`, which owns the
schema → IR → types/create pipeline. It uses only the third-party `DocumentTypes.create` path.
