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

import {
  type DocumentSchema,
  type FieldDef,
  type FieldTypeDescriptor,
  getMetadata,
  type Model,
  type ModelData,
  type RecordId,
  type UpgradeFns,
  type UpgradeRegistryMap,
} from "@palantir/pack.document-schema.model-types";
import * as Y from "yjs";
import { isStoredPackRef } from "../upgrade/PackRef.js";
import { resolveAndApplyLens } from "../upgrade/UpgradeLens.js";
import { addDocumentUpdateSchemaVersionToTransaction } from "./DocumentUpdateSchemaVersion.js";

export function initializeDocumentStructure(
  yDoc: Y.Doc,
  schema: DocumentSchema,
): void {
  // Initialize storage for each model type using storageName directly on the root Y.Doc
  Object.values(schema).forEach(modelEntry => {
    yDoc.getMap(getMetadata(modelEntry).name);
  });
}

export function getRecordsMap(
  yDoc: Y.Doc,
  storageName: string,
): Y.Map<unknown> {
  return yDoc.getMap(storageName);
}

export function getRecordData(
  yDoc: Y.Doc,
  storageName: string,
  recordId: RecordId,
): Y.Map<unknown> | undefined {
  const recordsCollection = getRecordsMap(yDoc, storageName);
  return recordsCollection.get(recordId as string) as Y.Map<unknown> | undefined;
}

export function setRecord(
  yDoc: Y.Doc,
  storageName: string,
  recordId: RecordId,
  state: ModelData<Model>,
  documentUpdateSchemaVersion?: number,
  upgrades?: UpgradeRegistryMap,
): boolean {
  const recordsCollection = getRecordsMap(yDoc, storageName);
  const currentRecord = recordsCollection.get(recordId as string) as Y.Map<unknown> | undefined;
  const wasExisting = currentRecord != null;

  // Use transaction for atomic update
  yDoc.transact(transaction => {
    if (documentUpdateSchemaVersion != null) {
      addDocumentUpdateSchemaVersionToTransaction(transaction, documentUpdateSchemaVersion);
    }
    if (currentRecord != null) {
      const fields = state as Record<string, unknown>;
      replaceFields(
        currentRecord,
        fields,
        getKnownFields(currentRecord, fields, storageName, upgrades),
        upgrades,
      );
    } else {
      // Create new record
      const newRecord = new Y.Map();
      populateYMapFromState(newRecord, state);
      recordsCollection.set(recordId as string, newRecord);
    }
  });

  return wasExisting;
}

/**
 * Make an existing map hold `state`. Deletes the fields in `knownFields` and keeps the others, such
 * as fields a newer minor version added; without `knownFields`, deletes every field. A known field
 * holding an embedded record or union is replaced the same way, so newer fields inside it are kept
 * too. When this app can't tell an embedded value's fields, it's written anew.
 */
function replaceFields(
  yMap: Y.Map<unknown>,
  state: Record<string, unknown>,
  knownFields: ReadonlyMap<string, FieldTypeDescriptor> | undefined,
  upgrades: UpgradeRegistryMap | undefined,
): void {
  const replacedInPlace = new Set<string>();
  for (const [key, value] of Object.entries(state)) {
    const existing = yMap.get(key);
    const embeddedModelName = getEmbeddedModelName(knownFields?.get(key));
    if (embeddedModelName == null || !(existing instanceof Y.Map) || !isPlainObject(value)) {
      continue;
    }
    const embeddedFields = getKnownFields(existing, value, embeddedModelName, upgrades);
    if (embeddedFields != null) {
      replaceFields(existing, value, embeddedFields, upgrades);
      replacedInPlace.add(key);
    }
  }

  for (const key of Array.from(yMap.keys())) {
    if (!replacedInPlace.has(key) && (knownFields == null || knownFields.has(key))) {
      yMap.delete(key);
    }
  }
  populateYMapFromState(
    yMap,
    Object.fromEntries(Object.entries(state).filter(([key]) => !replacedInPlace.has(key))),
  );
}

/**
 * The fields, with their types, that this app's schema has for a stored value of `modelName`, or
 * undefined if it can't tell. A union value's fields are its variant's, so undefined too when
 * `state` changes the variant: none of the old variant's fields belong to the new one, even those
 * this app doesn't know.
 */
function getKnownFields(
  stored: Y.Map<unknown>,
  state: Record<string, unknown>,
  modelName: string,
  upgrades: UpgradeRegistryMap | undefined,
): ReadonlyMap<string, FieldTypeDescriptor> | undefined {
  const entry = upgrades?.[modelName];
  if (entry == null) {
    return undefined;
  }
  if (!("discriminant" in entry)) {
    return getFieldTypes(entry.allFields);
  }

  const variant = state[entry.discriminant];
  const variantModelName = typeof variant === "string" ? entry.variants[variant] : undefined;
  const variantEntry = variantModelName == null ? undefined : upgrades?.[variantModelName];
  if (
    variantEntry == null || "discriminant" in variantEntry
    || stored.get(entry.discriminant) !== variant
  ) {
    return undefined;
  }
  return getFieldTypes(variantEntry.allFields).set(entry.discriminant, { kind: "primitive" });
}

function getFieldTypes(
  fields: Record<string, FieldDef>,
): Map<string, FieldTypeDescriptor> {
  return new Map(Object.entries(fields).map(([name, field]) => [name, field.type]));
}

/** The record or union model a field of this type holds, if it holds exactly one. */
function getEmbeddedModelName(type: FieldTypeDescriptor | undefined): string | undefined {
  if (type?.kind === "optional") {
    return getEmbeddedModelName(type.inner);
  }
  return type?.kind === "modelRef" ? type.model : undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

export function getRecordSnapshot(
  yDoc: Y.Doc,
  storageName: string,
  recordId: RecordId,
  upgrades?: UpgradeRegistryMap,
  upgradeFns?: UpgradeFns,
): unknown {
  const data = getRecordData(yDoc, storageName, recordId);
  if (!data) {
    return undefined;
  }

  const rawState = yMapToState(data);

  // Apply read lens if upgrades exist for this model
  const entry = upgrades?.[storageName];
  if (entry != null) {
    return resolveAndApplyLens(rawState as Record<string, unknown>, entry, upgrades!, upgradeFns);
  }

  return rawState;
}

export function updateRecord(
  yDoc: Y.Doc,
  storageName: string,
  recordId: RecordId,
  partialState: Partial<ModelData<Model>>,
  documentUpdateSchemaVersion?: number,
): boolean {
  const recordsCollection = getRecordsMap(yDoc, storageName);
  const currentRecord = recordsCollection.get(recordId as string) as Y.Map<unknown> | undefined;

  if (currentRecord == null) {
    return false; // Record doesn't exist, cannot update
  }

  // Use transaction for atomic partial update
  yDoc.transact(transaction => {
    if (documentUpdateSchemaVersion != null) {
      addDocumentUpdateSchemaVersionToTransaction(transaction, documentUpdateSchemaVersion);
    }
    updateYMapFromPartialState(currentRecord, partialState);
  });

  return true;
}

export function getAllRecordIds(yDoc: Y.Doc, storageName: string): RecordId[] {
  const recordsCollection = getRecordsMap(yDoc, storageName);
  return Array.from(recordsCollection.keys()).map(key => key as RecordId);
}

function populateYMapFromState(
  yMap: Y.Map<unknown>,
  state: unknown,
): void {
  if (state != null && typeof state === "object") {
    Object.entries(state).forEach(([key, value]) => {
      if (value === undefined) return;

      if (Array.isArray(value)) {
        const yArray = new Y.Array();
        value.forEach(item => {
          yArray.push([item]);
        });
        yMap.set(key, yArray);
      } else if (isStoredPackRef(value)) {
        yMap.set(key, value);
      } else if (typeof value === "object" && value != null) {
        const nestedMap = new Y.Map();
        populateYMapFromState(nestedMap, value as Model);
        yMap.set(key, nestedMap);
      } else {
        yMap.set(key, value);
      }
    });
  }
}

function updateYMapFromPartialState(
  yMap: Y.Map<unknown>,
  partialState: Partial<unknown>,
): void {
  if (typeof partialState === "object") {
    Object.entries(partialState).forEach(([key, value]) => {
      if (value === undefined) {
        // Remove the field if undefined is explicitly provided
        yMap.delete(key);
        return;
      }

      if (Array.isArray(value)) {
        const yArray = new Y.Array();
        value.forEach(item => {
          yArray.push([item]);
        });
        yMap.set(key, yArray);
      } else if (isStoredPackRef(value)) {
        yMap.set(key, value);
      } else if (typeof value === "object" && value != null) {
        // For nested objects, we need to handle partial updates
        const existingValue = yMap.get(key);
        if (existingValue instanceof Y.Map) {
          // Recursively update nested Y.Map
          updateYMapFromPartialState(existingValue, value as Partial<unknown>);
        } else {
          // Replace with new nested map if existing value is not a Y.Map
          const nestedMap = new Y.Map();
          populateYMapFromState(nestedMap, value as Model);
          yMap.set(key, nestedMap);
        }
      } else {
        yMap.set(key, value);
      }
    });
  }
}

function yMapToState(yMap: Y.Map<unknown>): ModelData<Model> {
  const state: Record<string, unknown> = {};

  yMap.forEach((value, key) => {
    if (value instanceof Y.Array) {
      state[key] = value.toArray();
    } else if (value instanceof Y.Map) {
      state[key] = yMapToState(value);
    } else {
      state[key] = value;
    }
  });

  return state as ModelData<Model>;
}
