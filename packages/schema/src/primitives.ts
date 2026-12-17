/*
 * Copyright 2025 Palantir Technologies, Inc. All rights reserved.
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

export const TypeKind = {
  ARRAY: "array",
  BOOLEAN: "boolean",
  DOC_REF: "docRef",
  DOUBLE: "double",
  INDEXED: "indexed",
  MEDIA_REF: "mediaRef",
  OBJECT_REF: "objectRef",
  OPTIONAL: "optional",
  REF: "ref",
  RESOURCE_IDENTIFIER_REF: "resourceIdentifierRef",
  STRING: "string",
  UNKNOWN: "unknown",
  USER_REF: "userRef",
} as const;

export type TypeKind = typeof TypeKind[keyof typeof TypeKind];

/** A UTF-8 string field. */
export type String = {
  readonly type: typeof TypeKind.STRING;
};

/** A double-precision floating point number field. */
export type Double = {
  readonly type: typeof TypeKind.DOUBLE;
};

/** A boolean field. */
export type Boolean = {
  readonly type: typeof TypeKind.BOOLEAN;
};

// Forward declaration to avoid circular reference
interface TypeBase {
  readonly type: TypeKind;
}

/** A list of `T`. Nested arrays are not supported — wrap the inner array in a record. */
export type Array<T extends TypeBase = TypeBase> = {
  readonly type: typeof TypeKind.ARRAY;
  readonly items: T;
};

/** A reference to another record or union in the same schema. */
export type Ref = {
  readonly type: typeof TypeKind.REF;
  readonly refType: "record" | "union"; // TODO: do we care?
  readonly name: string;
};

/** A `T` that may be absent. Nested optionals are not supported. */
export type Optional<T extends TypeBase = TypeBase> = {
  readonly type: typeof TypeKind.OPTIONAL;
  readonly item: T;
};

/** An opaque, arbitrary JSON value. */
export type Unknown = {
  readonly type: typeof TypeKind.UNKNOWN;
};

export type DocRef = {
  readonly type: typeof TypeKind.DOC_REF;
};

export type MediaRef = {
  readonly type: typeof TypeKind.MEDIA_REF;
};

export type ObjectRef = {
  readonly type: typeof TypeKind.OBJECT_REF;
};

export type ResourceIdentifierRef = {
  readonly type: typeof TypeKind.RESOURCE_IDENTIFIER_REF;
};

export type UserRef = {
  readonly type: typeof TypeKind.USER_REF;
};

/** The field types search can index: a string, or a reference (indexed as its RID). */
export type IndexableValueType =
  | ResourceIdentifierRef
  | String
  | UserRef;

/** A field the backend indexer stamps onto the document so search can filter on it. */
export type Indexed<T extends IndexableValueType = IndexableValueType> = {
  readonly type: typeof TypeKind.INDEXED;
  readonly item: T;
};

/** Any valid field type: a primitive, a composite (`Array`/`Optional`/`Indexed`), or a `Ref`. */
export type Type =
  | Array
  | Boolean
  | DocRef
  | Double
  | Indexed
  | MediaRef
  | ObjectRef
  | ResourceIdentifierRef
  | Optional
  | Ref
  | String
  | Unknown
  | UserRef;

/** A UTF-8 string field. */
export const String: String = { type: TypeKind.STRING };
/** A double-precision floating point number field. */
export const Double: Double = { type: TypeKind.DOUBLE };
/** A boolean field. */
export const Boolean: Boolean = { type: TypeKind.BOOLEAN };
/** An opaque, arbitrary JSON value. */
export const Unknown: Unknown = { type: TypeKind.UNKNOWN };
/**
 * A reference to a Foundry resource, held as a RID string. The SDK stores it as a tagged object, so
 * peering can find and translate it across stacks.
 */
export const ResourceIdentifierRef: ResourceIdentifierRef = {
  type: TypeKind.RESOURCE_IDENTIFIER_REF,
};
/** A reference to a Foundry user. */
export const UserRef: UserRef = { type: TypeKind.USER_REF };
function unwrapOneOptional(t: TypeBase): TypeBase {
  return t.type === TypeKind.OPTIONAL && "item" in t ? (t as { item: TypeBase }).item : t;
}

/** Build an array field whose elements are `item`. */
export const Array = <T extends TypeBase>(item: T): Array<T> => {
  if (unwrapOneOptional(item).type === TypeKind.ARRAY) {
    throw new Error(
      "Nested arrays (Array(Array(...)) or Array(Optional(Array(...)))) are not supported. "
        + "Wrap the inner array in a record instead.",
    );
  }
  return { type: TypeKind.ARRAY, items: item };
};
/** Build an optional field wrapping `item`, marking it as possibly absent. */
export const Optional = <T extends TypeBase>(item: T): Optional<T> => {
  if (item.type === TypeKind.OPTIONAL) {
    throw new Error("Nested optionals (Optional(Optional(...))) are not supported.");
  }
  return { type: TypeKind.OPTIONAL, item };
};

/**
 * Mark `item` as an indexed field. Only {@link IndexableValueType} fields qualify. For an optional
 * indexed field, keep `Optional` outside: `Optional(Indexed(String))`.
 */
export const Indexed = <T extends IndexableValueType>(item: T): Indexed<T> => {
  return { type: TypeKind.INDEXED, item };
};
