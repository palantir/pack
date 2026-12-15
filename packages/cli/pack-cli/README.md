# @palantir/pack.cli

The `pack` CLI for working with PACK schemas in an app repo.

```sh
pack preferences add        # scaffold pack/preferences.yml + config
pack preferences validate   # parse and check the schema
pack preferences generate   # emit the typed preferences SDK
```

Agent instructions live in `AGENTS.md` and `docs/`, shipped with the package so AI FDE and
Pilot can read them from `node_modules/@palantir/pack.cli/`.

Documents commands (`pack documents …`) share this CLI and are added in a follow-up.
