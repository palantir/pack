# Document schema examples

Worked examples for `pack/documents/`. Each file is a list of migration steps.

## A document type

```yaml
# 001-initial.yaml
- add-records:
    Note:
      docs: "A simple note document."
      fields:
        title: string
        body: optional<string>
        pinned: boolean
```

Generated: a typed `Note` document SDK in the output folder.

## A reusable fragment

```yaml
# 001-initial.yaml
- local-fragment:
    audit:
      createdAt: datetime
      createdBy: userRef

- add-records:
    Invoice:
      docs: "An invoice."
      fields:
        amount: double
        audit: audit
```

## A union

```yaml
# 001-initial.yaml
- add-records:
    BugTask:
      fields:
        severity: string
    FeatureTask:
      fields:
        requestedBy: userRef

- add-union:
    Task:
      bug: BugTask
      feature: FeatureTask
```

## Evolving a type (a new version)

Keep `001-initial.yaml` unchanged and add a new file. This is a minor version (only adds a field):

```yaml
# 002-add-description.yaml
- modify-records:
    Note:
      add-fields:
        description: optional<string>
```

Then `pack documents generate` (regenerate the SDK) and `pack documents create` (create the type in
Foundry).

## Lists and references

```yaml
# 001-initial.yaml
- add-records:
    Board:
      fields:
        name: string
        tags: list<string>
        relatedDocs: list<documentRef>
```
