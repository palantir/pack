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
  getMetadata,
  type Model,
  type ModelData,
  type RecordId,
  type UpgradeFns,
  type UpgradeRegistryMap,
} from "@palantir/pack.document-schema.model-types";
import { clone, isDeepEqual } from "remeda";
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
      reconcileYMapWithState(currentRecord, state);
    } else {
      // Create new record
      const newRecord = new Y.Map();
      populateYMapFromState(newRecord, state);
      recordsCollection.set(recordId as string, newRecord);
    }
  });

  return wasExisting;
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
          yArray.push([clone(item)]);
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

/**
 * Makes an existing map hold exactly `state`, writing only what differs. Fields that `state`
 * leaves out or sets to undefined are deleted. Unchanged values aren't written again, so a
 * concurrent edit to them from another client survives. Nested objects are reconciled the same way.
 */
function reconcileYMapWithState(
  yMap: Y.Map<unknown>,
  state: unknown,
): void {
  if (state == null || typeof state !== "object") return;

  const entries = Object.entries(state).filter(([, value]) => value !== undefined);
  const keys = new Set(entries.map(([key]) => key));
  for (const key of Array.from(yMap.keys())) {
    if (!keys.has(key)) {
      yMap.delete(key);
    }
  }

  for (const [key, value] of entries) {
    const existing = yMap.get(key);
    if (isNestedObject(value) && existing instanceof Y.Map) {
      reconcileYMapWithState(existing, value);
    } else if (!isStoredValueEqual(existing, value)) {
      populateYMapFromState(yMap, { [key]: value });
    }
  }
}

/** A value that populateYMapFromState stores as a nested Y.Map. */
function isNestedObject(value: unknown): value is object {
  return typeof value === "object" && value != null && !Array.isArray(value)
    && !isStoredPackRef(value);
}

/** Whether `stored` already holds `value`. Nested objects are reconciled instead of compared. */
function isStoredValueEqual(stored: unknown, value: unknown): boolean {
  if (Array.isArray(value)) {
    return stored instanceof Y.Array && isDeepEqual(stored.toArray(), value);
  }
  return !isNestedObject(value) && !(stored instanceof Y.AbstractType)
    && isDeepEqual(stored, value);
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
          yArray.push([clone(item)]);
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
      // Yjs keeps array items by reference. Copying them here and on write means app code can't
      // change stored content without writing it, which setRecord's unchanged-value check needs.
      state[key] = clone(value.toArray());
    } else if (value instanceof Y.Map) {
      state[key] = yMapToState(value);
    } else {
      state[key] = value;
    }
  });

  return state as ModelData<Model>;
}
