/*
 * Copyright 2026 Palantir Technologies, Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { SchemaBuilder, SchemaDefinition } from "@palantir/pack.schema";
import {
  defineRecord,
  defineSchema,
  defineSchemaUpdate,
  defineUnion,
  modelToRef,
  nextSchema,
} from "@palantir/pack.schema";
import * as P from "@palantir/pack.schema";

/** Single-version schema: ShapeBox with 5 fields */
const singleVersionModels = {
  ShapeBox: defineRecord("ShapeBox", {
    docs: "A box shape",
    fields: {
      left: P.Double,
      right: P.Double,
      top: P.Double,
      bottom: P.Double,
      color: P.Optional(P.String),
    },
  }),
};
const singleVersionSchemaNarrow = defineSchema(singleVersionModels);
export const singleVersionSchema: SchemaDefinition = singleVersionSchemaNarrow;

/** Two-version schema with field removal (color removed, fillColor + strokeColor + opacity added) */
export const twoVersionFieldRemovalSchema: SchemaDefinition = {
  type: "versioned",
  models: {
    ShapeBox: defineRecord("ShapeBox", {
      docs: "A box shape",
      fields: {
        left: P.Double,
        right: P.Double,
        top: P.Double,
        bottom: P.Double,
        fillColor: P.Optional(P.String),
        strokeColor: P.Optional(P.String),
        opacity: P.Optional(P.Double),
      },
    }),
  },
  version: 2,
  previous: singleVersionSchema,
};

/** Two-version schema with additive change only (adds fillColor) */
const addFillColorUpdate = defineSchemaUpdate(
  "addFillColor",
  (schema: SchemaBuilder<typeof singleVersionModels>) => ({
    ShapeBox: schema.ShapeBox
      .addField("fillColor", P.Optional(P.String))
      .build(),
  }),
);

export const twoVersionAdditiveSchema: SchemaDefinition = nextSchema(singleVersionSchemaNarrow)
  .addSchemaUpdate(addFillColorUpdate)
  .build();

/**
 * Two-version schema adding a *required* additive field. Drives the type
 * generator down the path where `DocumentUpgradeFns` must include a zero-arg
 * thunk for the new field — `() => Model__v<current>[field]`. Optional
 * additive fields (above) are deliberately absent from `DocumentUpgradeFns`.
 */
const addOpacityRequiredUpdate = defineSchemaUpdate(
  "addOpacityRequired",
  (schema: SchemaBuilder<typeof singleVersionModels>) => ({
    ShapeBox: schema.ShapeBox
      .addField("opacity", P.Double)
      .build(),
  }),
);

export const twoVersionRequiredAdditiveSchema: SchemaDefinition = nextSchema(
  singleVersionSchemaNarrow,
).addSchemaUpdate(addOpacityRequiredUpdate).build();

/**
 * Schema with ref fields: tests import paths for record refs, DocumentRef, UserRef, ObjectRef, and
 * the stored shape of ResourceIdentifierRef, DocRef, UserRef, and ObjectRef.
 */
const CircleRecord = defineRecord("Circle", {
  docs: "A circle",
  fields: {
    radius: P.Double,
  },
});

const DocRef: P.DocRef = { type: "docRef" };
const UserRefField: P.UserRef = { type: "userRef" };
const ObjectRefField: P.ObjectRef = { type: "objectRef" };

export const refFieldsSchema: SchemaDefinition = defineSchema({
  Circle: CircleRecord,
  Drawing: defineRecord("Drawing", {
    docs: "A drawing with references",
    fields: {
      mainShape: CircleRecord,
      extraShapes: P.Array(modelToRef(CircleRecord)),
      background: P.Optional(modelToRef(CircleRecord)),
      attachment: DocRef,
      linkedObject: ObjectRefField,
      owner: P.Optional(UserRefField),
      resourceIdentifier: P.Optional(P.ResourceIdentifierRef),
      resourceIdentifiers: P.Array(P.ResourceIdentifierRef),
    },
  }),
});

/** Schema with union types: tests union variant interfaces, discriminated union, and type guards */
const RectangleRecord = defineRecord("Rectangle", {
  docs: "A rectangle",
  fields: {
    width: P.Double,
    height: P.Double,
  },
});

export const unionTypesSchema: SchemaDefinition = defineSchema({
  Circle: CircleRecord,
  Rectangle: RectangleRecord,
  Shape: defineUnion("Shape", {
    docs: "A shape",
    variants: {
      circle: CircleRecord,
      rectangle: RectangleRecord,
    },
  }),
});

/**
 * Single-version schema consumed by state-core's Yjs schema-merge matrix.
 * Its checked-in SDK output is guarded byte-for-byte by a generator drift
 * test, so the collaboration tests exercise actual generated artifacts.
 */
const MergePointRecord = defineRecord("MergePoint", {
  docs: "A point in a drawing.",
  fields: {
    id: P.String,
    x: P.Double,
    y: P.Double,
  },
});

const MergeBoundsRecord = defineRecord("MergeBounds", {
  docs: "Nested bounds for a scene node.",
  fields: {
    height: P.Double,
    width: P.Double,
    x: P.Double,
    y: P.Double,
  },
});

const MergeShapeCircleRecord = defineRecord("MergeShapeCircle", {
  docs: "A permissive shape variant.",
  fields: {
    items: P.Array(P.Unknown),
    label: P.Optional(P.String),
    payload: P.Unknown,
    x: P.Double,
    y: P.Double,
  },
});

const MergeShapeBoxRecord = defineRecord("MergeShapeBox", {
  docs: "A shape variant with stricter fields.",
  fields: {
    items: P.Array(modelToRef(MergePointRecord)),
    label: P.String,
    payload: P.String,
    x: P.Double,
    y: P.Double,
  },
});

const MergeNodeShapeUnion = defineUnion("MergeNodeShape", {
  discriminant: "shapeType",
  docs: "The shape of a scene node.",
  variants: {
    box: MergeShapeBoxRecord,
    circle: MergeShapeCircleRecord,
  },
});

export const yjsSchemaMergeSchema: SchemaDefinition = defineSchema({
  MergeBounds: MergeBoundsRecord,
  MergeNodeShape: MergeNodeShapeUnion,
  MergePoint: MergePointRecord,
  MergeSceneNode: defineRecord("MergeSceneNode", {
    docs: "A scene node containing nested records, a union, and an array of records.",
    fields: {
      bounds: MergeBoundsRecord,
      id: P.String,
      points: P.Array(modelToRef(MergePointRecord)),
      shape: MergeNodeShapeUnion,
    },
  }),
  MergeShapeBox: MergeShapeBoxRecord,
  MergeShapeCircle: MergeShapeCircleRecord,
});

/** Schema with nested optionals: tests that optional inside array structures is preserved */
export const nestedOptionalsSchema: SchemaDefinition = defineSchema({
  Config: defineRecord("Config", {
    docs: "A config with nested optional fields",
    fields: {
      tags: P.Array(P.Optional(P.String)),
      scores: P.Array(P.Optional(P.Double)),
      label: P.Optional(P.String),
    },
  }),
});

/** Two-version schema with derived fields (color split into fillColor + strokeColor) */
export const twoVersionDerivedFieldsSchema: SchemaDefinition = {
  type: "versioned",
  models: {
    ShapeBox: defineRecord("ShapeBox", {
      docs: "A box shape",
      fields: {
        left: P.Double,
        right: P.Double,
        top: P.Double,
        bottom: P.Double,
        fillColor: P.Optional(P.String),
        strokeColor: P.Optional(P.String),
        opacity: P.Optional(P.Double),
      },
    }),
  },
  version: 2,
  previous: singleVersionSchema,
  migrations: {
    ShapeBox: {
      fillColor: {
        derivedFrom: ["color"],
      },
      strokeColor: {
        derivedFrom: ["color"],
      },
    },
  },
};

/** Schema with aliased export key: export key "FooAlias" differs from model name "Foo" */
export const aliasedEntryNameSchema: SchemaDefinition = defineSchema({
  FooAlias: defineRecord("Foo", {
    docs: "A record exported under an alias",
    fields: {
      name: P.String,
    },
  }),
});

/** Schema with nested union: Entity union has a variant that points to another union (LivingBeing) */
const AnimalRecord = defineRecord("Animal", {
  docs: "An animal",
  fields: { species: P.String },
});

const PlantRecord = defineRecord("Plant", {
  docs: "A plant",
  fields: { genus: P.String },
});

const LivingBeingUnion = defineUnion("LivingBeing", {
  docs: "A living being",
  variants: {
    animal: AnimalRecord,
    plant: PlantRecord,
  },
});

export const nestedUnionSchema: SchemaDefinition = defineSchema({
  Animal: AnimalRecord,
  Plant: PlantRecord,
  LivingBeing: LivingBeingUnion,
  Entity: defineUnion("Entity", {
    docs: "An entity",
    variants: {
      livingBeing: LivingBeingUnion,
    },
  }),
});

/**
 * Two-version schema where a field starts as Optional(String) in v1 and becomes
 * required (String) in v2. The internal schema must remain optional because
 * documents written under v1 may legitimately omit the field.
 */
export const optionalToRequiredFieldSchema: SchemaDefinition = (() => {
  const v1 = defineSchema({
    Item: defineRecord("Item", {
      docs: "An item",
      fields: {
        name: P.String,
        label: P.Optional(P.String),
      },
    }),
  });
  return {
    type: "versioned" as const,
    models: {
      Item: defineRecord("Item", {
        docs: "An item",
        fields: {
          name: P.String,
          label: P.String,
        },
      }),
    },
    version: 2,
    previous: v1,
  };
})();

/** Three-version chain: Item (name, color -> name, hexColor -> name, hexColor, tags) */
export const threeVersionChainSchema: SchemaDefinition = (() => {
  const v1Models = {
    Item: defineRecord("Item", {
      docs: "",
      fields: {
        name: P.String,
        color: P.Optional(P.String),
      },
    }),
  };
  const v2Models = {
    Item: defineRecord("Item", {
      docs: "",
      fields: {
        name: P.String,
        hexColor: P.Optional(P.String),
      },
    }),
  };
  const v3Models = {
    Item: defineRecord("Item", {
      docs: "",
      fields: {
        name: P.String,
        hexColor: P.Optional(P.String),
        tags: P.Optional(P.String),
      },
    }),
  };
  return {
    type: "versioned",
    models: v3Models,
    version: 3,
    previous: {
      type: "versioned",
      models: v2Models,
      version: 2,
      previous: { type: "initial", version: 1, models: v1Models },
    },
  };
})();
