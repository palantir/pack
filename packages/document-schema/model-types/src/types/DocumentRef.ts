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

import type { Flavored } from "@palantir/pack.core";
import type { ActivityEvent } from "./ActivityEvent.js";
import type { DocumentMetadata } from "./DocumentMetadata.js";
import type { DocumentSchema, DocumentState } from "./DocumentSchema.js";
import type { EditDescription, Model } from "./Model.js";
import type { PresenceEvent } from "./PresenceEvent.js";
import type { RecordCollectionRef } from "./RecordCollectionRef.js";
import type { RecordId, RecordRef } from "./RecordRef.js";
import type { Unsubscribe } from "./Unsubscribe.js";

export type DocumentId = Flavored<"DocumentId">;

/**
 * Options for subscribing to presence events on a document.
 */
export interface PresenceSubscriptionOptions {
  /**
   * If true, presence events originating from the local user will be ignored.
   *
   * @default true
   */
  readonly ignoreSelfUpdates?: boolean;
}

/**
 * Options for publishing custom presence events.
 */
export interface PresencePublishOptions {
  /**
   * If true (default), event is broadcast only and not persisted.
   * If false, event is persisted and replayed to new clients on catchup.
   *
   * @default true
   */
  readonly isEphemeral?: boolean;
}

export const DocumentRefBrand: unique symbol = Symbol("pack:DocumentRef");

/**
 * A reference to a document in the Pack system.
 *
 * A documentRef returned by various interfaces from the pack app instance or
 * utilities such as react hooks from @palantir/pack.state.react provides
 * methods to interact with the document, such as subscribing to & making
 * changes to the document state and also related activity or presence events.
 *
 * A stable documentRef object is guaranteed for the same document id within the
 * same app instance. The one exception is a `PublishedVersionDocumentRef`: it has
 * the same id as its live draft but different data, so the id alone can't tell
 * them apart. Use the ref you're given, since a ref made from its id is the live
 * draft. If you store data per document (for example in a Map or as a React key),
 * include `publishedVersion.id` in the key.
 */
export interface DocumentRef<D extends DocumentSchema = DocumentSchema> {
  readonly id: DocumentId;
  readonly schema: D;
  readonly [DocumentRefBrand]: typeof DocumentRefBrand;

  /**
   * Get a snapshot of the current document state.
   *
   * This is largely for debugging and dumps a json view of the whole document state.
   *
   * @experimental
   */
  getDocSnapshot(): Promise<DocumentState<D>>;

  /**
   * Get or create a ref to the collection of all records for the specified
   * model in this document.
   *
   * @param model The model type from the application's generated schema.
   * @returns A stable {@link RecordCollectionRef} object providing an interface
   * to interact with the records of the specified model type in this document.
   *
   * @example
   * ```ts
   * import { DocumentModel, MyModel } from "@myapp/schema";
   * import { app } from "./appInstance";
   *
   * const docRef = app.state.createDocRef(DocumentModel, someDocumentId);
   * const myRecordCollection = docRef.getRecords(MyModel);
   *
   * myRecordCollection.onItemsAdded((items) => {
   *   console.log("New records added:", items);
   * })
   * ```
   */
  getRecords<R extends Model>(model: R): RecordCollectionRef<R>;

  /**
   * Subscribe to activity events for the document.
   *
   * Activity is used by applications to describe changes to the document, for
   * populating activity feeds, change histories, notifications and similar
   * features.
   *
   * @see {withTransaction} for making edits that generate activity events.
   *
   * @returns An unsubscribe function.
   * @example
   * ```ts
   * const unsubscribe = docRef.onActivity((docRef, event) => {
   *   console.log("Activity event:", event);
   * });
   *
   * // Submit an edit with a description to generate an activity event.
   * docRef.withTransaction(() => {
   *   // make some edits to the document here
   * }, {
   *   model: MyEventModel,
   *   data: {
   *     myDataField: "some value",
   *     foo: 42,
   *   },
   * });
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   */
  onActivity(
    callback: (docRef: DocumentRef<D>, event: ActivityEvent) => void,
  ): Unsubscribe;

  /**
   * Subscribe to metadata changes for the document.
   *
   * In Foundry, metadata update events are sent for metadata edits/deletion.
   * Name and description changes are not identified in the event payload, and
   * operational-version-only changes do not currently trigger this callback.
   *
   * @returns An unsubscribe function.
   * @example
   * ```ts
   * const unsubscribe = docRef.onMetadataChange((docRef, metadata) => {
   *   console.log("Metadata changed:", metadata);
   * });
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   */
  onMetadataChange(
    callback: (docRef: DocumentRef<D>, metadata: DocumentMetadata) => void,
  ): Unsubscribe;

  /**
   * Subscribe to presence events for the document.
   *
   * Presence events are a way to broadcast and receive non-persisted awareness
   * and presence events. For example, a user moving their cursor in a
   * collaborative editor could be broadcast via custom presence events.
   *
   * @see {@link updateCustomPresence} to publish custom presence updates.
   *
   * @param callback The callback to invoke on presence events.
   * @param options Options for the presence subscription.
   * @returns An unsubscribe function.
   * @example
   * ```ts
   * const unsubscribe = docRef.onPresence((docRef, event) => {
   *   console.log("Presence event:", event);
   *   if (event.model === MyPresenceModel) {
   *     updateCursor((event.eventData as ModelData<MyPresenceModel>).cursorPosition);
   *   }
   * }, { ignoreSelfUpdates: true });
   *
   * // Broadcast a presence update after narrowing to a generated versioned doc ref.
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   */
  onPresence(
    callback: (docRef: DocumentRef<D>, event: PresenceEvent) => void,
    options?: PresenceSubscriptionOptions,
  ): Unsubscribe;

  /**
   * Subscribe to be notified any time the document state changes.
   * This is largely for testing purposes.
   *
   * @experimental
   *
   * @param callback The callback to invoke on state changes.
   * @returns An unsubscribe function.
   * @example
   * ```ts
   * const unsubscribe = docRef.onStateChange((docRef) => {
   *   console.log("Document state changed:", docRef);
   * });
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   */
  onStateChange(
    callback: (docRef: DocumentRef<D>) => void,
  ): Unsubscribe;

  /**
   * Broadcasts an update for the specified model as presence data to other
   * subscribers.
   *
   * Presence data is ephemeral and not stored as part of the document state. It
   * is intended for broadcasting transient user presence and awareness
   * information. Each different model type used for presence is expected to
   * update the latest 'presence state' for that model type.
   *
   * @see {@link onPresence} to subscribe to presence updates.
   *
   * @param model The model type to update presence for.
   * @param eventData The new presence data for the model.
   * @param options Options for presence publishing.
   */
  updateCustomPresence(
    model: Model,
    eventData: never,
    options?: PresencePublishOptions,
  ): void;

  /**
   * Create a custom activity edit description.
   *
   * The data parameter is `never` on the base interface — narrow to a
   * version-specific type before calling this method.
   */
  describeEdit(model: Model, data: never): EditDescription;

  /**
   * Execute one or more document edits within a transaction, optionally providing
   * a description of the edit for activity tracking.
   *
   * All edits made within the provided function will be treated as a single
   * atomic edit operation. If a description is provided, an activity event will
   * be generated for the edit.
   *
   * If this is called within an existing transaction, the inner edits will be
   * included in the outer transaction only, and the inner descriptions will be
   * discarded.
   *
   * @see {@link onActivity} to subscribe to activity events on this document.
   *
   * @param fn A lambda including some document edits.
   * @param description Optional description of the edit for activity tracking.
   *
   * @example
   * ```ts
   * docRef.withTransaction(() => {
   *   const myRecords = docRef.getRecords(MyModel);
   *   myRecords.set("record-1", { field: "new value" });
   *   myRecords.delete("record-2");
   * }, doc.describeEdit(MyEditEventModel, {
   *   summary: "Updated record-1 and deleted record-2",
   * }));
   * ```
   */
  withTransaction(fn: () => void, description?: EditDescription): void;

  /**
   * The document's current schema operational version.
   *
   * The backend determines the highest schema version this document currently
   * accepts. This may change during a session.
   */
  readonly version: number;

  /**
   * Create a new record and return its ref. Use this to add records; use
   * {@link updateRecord} to edit them.
   *
   * Leave out the ID and PACK generates a unique one. Pass your own ID for a
   * record you look up by a fixed ID, such as a single settings record, or
   * when you need the ID before the write, for example inside
   * {@link withTransaction}.
   *
   * Rejects without writing if a record with this ID already exists, or if the
   * document's data status is not `loaded` (then the app can't see every
   * existing record). The data loads only while a data subscription, such as
   * `useRecords` or {@link onStateChange}, is open. If two users create the
   * same ID at the same moment, neither sees the other's record yet, so one
   * whole record wins.
   *
   * The data parameter is `never` on the base interface — narrow to a
   * version-specific type before calling this method.
   *
   * Rejects without applying the write while the document requires a refresh;
   * see {@link updateRecord}.
   *
   * @example
   * ```ts
   * const shapeRef = await doc.createRecord(NodeShapeModel, box); // generated ID
   * await doc.createRecord(SettingsModel, defaults, "settings"); // your own ID
   * await doc.createRecord(SettingsModel, defaults, "settings"); // rejects: settings already exists
   * ```
   */
  createRecord(model: Model, data: never, id?: RecordId): Promise<RecordRef>;

  /**
   * Change fields on an existing record. Use this for edits.
   *
   * Only the fields you pass change; other fields are kept, including fields a
   * newer app version added. Passing `undefined` removes a field. An array is
   * replaced as a whole, so if two users change the same array at once, one
   * array wins. Rejects if the record doesn't exist.
   *
   * The data parameter is `never` on the base interface — narrow the ref to a
   * version-specific type (via the generated SDK's `asVersioned` +
   * `switch (doc.version)`) before calling this method.
   *
   * Rejects without applying the write while the document requires a refresh
   * (`status.data.error.requiresRefresh`). Handle the rejection — an unhandled
   * one surfaces as an `unhandledrejection`.
   */
  updateRecord(ref: RecordRef, data: never): Promise<void>;

  /**
   * Create a record, or replace every field of an existing one. Prefer
   * {@link createRecord} to add records and {@link updateRecord} to edit them.
   *
   * On an existing ID, this leaves the record with exactly the fields you pass:
   * it deletes the others and writes the values that changed. A value you pass
   * unchanged isn't written again, so a concurrent edit to that field is kept.
   * Fields you leave out are removed — including fields a newer app version
   * added — and `{}` clears the record.
   *
   * The data parameter is `never` on the base interface — narrow to a
   * version-specific type before calling this method.
   *
   * Rejects without applying the write while the document requires a refresh;
   * see {@link updateRecord}.
   */
  setRecord(model: Model, id: RecordId, data: never): Promise<void>;

  /**
   * Delete a record. Does nothing if it doesn't exist. Version-agnostic —
   * callable without narrowing.
   *
   * Rejects without applying the delete while the document requires a refresh;
   * see {@link updateRecord}.
   */
  deleteRecord<M extends Model>(ref: RecordRef<M>): Promise<void>;
}
