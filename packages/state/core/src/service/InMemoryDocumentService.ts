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

import type { ModuleConfigTuple, PackAppInternal, Unsubscribe } from "@palantir/pack.core";
import { generateId } from "@palantir/pack.core";
import type {
  ActivityEvent,
  DocumentId,
  DocumentMetadata,
  DocumentRef,
  DocumentSchema,
  Model,
  ModelData,
  PresenceEvent,
  PresencePublishOptions,
  PresenceSubscriptionOptions,
  PublishedVersion,
  PublishedVersionDocumentRef,
  PublishedVersionId,
} from "@palantir/pack.document-schema.model-types";
import { toUnknownChannelError } from "@palantir/pack.document-schema.model-types";
import { createDocumentServiceConfig } from "../DocumentServiceModule.js";
import type { CreateDocumentMetadata } from "../types/CreateDocumentMetadata.js";
import { createDocRef } from "../types/DocumentRefImpl.js";
import type {
  CreatePublishedVersionOptions,
  CreatePublishedVersionResult,
  DocumentService,
  DocumentType,
  RecordDocumentViewResult,
  SearchDocumentsOptions,
  SearchDocumentsResult,
  UpdateDocumentMetadata,
} from "../types/DocumentService.js";
import {
  DocumentLoadStatus,
  MAX_LOAD_DOCUMENTS_BATCH_SIZE,
  tooManyDocumentIdsError,
} from "../types/DocumentService.js";
import type { InternalYjsDoc } from "./BaseYjsDocumentService.js";
import { BaseYjsDocumentService } from "./BaseYjsDocumentService.js";

export interface InMemoryDocumentServiceOptions {
  /**
   * Automatically create documents when referenced
   * @default true
   */
  readonly autoCreateDocuments?: boolean;
}

export function createInMemoryDocumentServiceConfig(
  { autoCreateDocuments = true }: InMemoryDocumentServiceOptions = {},
): ModuleConfigTuple<DocumentService> {
  const config: InMemoryDocumentServiceOptions = {
    autoCreateDocuments,
  };

  return createDocumentServiceConfig(internalCreateInMemoryDocumentService, config);
}

export function internalCreateInMemoryDocumentService(
  app: PackAppInternal,
  options: InMemoryDocumentServiceOptions,
): BaseYjsDocumentService {
  return new InMemoryDocumentService(app, options);
}

class InMemoryDocumentService extends BaseYjsDocumentService {
  constructor(
    app: PackAppInternal,
    readonly config: InMemoryDocumentServiceOptions,
  ) {
    super(
      app,
      app.config.logger.child({}, { level: "debug", msgPrefix: "InMemoryDocumentService" }),
    );
  }

  override createInternalDoc(
    ref: DocumentRef,
    metadata?: DocumentMetadata,
  ): InternalYjsDoc {
    return this.createBaseInternalDoc(ref, metadata);
  }

  get hasMetadataSubscriptions() {
    return Array.from(this.documents.values()).some(doc =>
      this.hasSubscriptions(doc) && doc.metadataSubscribers.size > 0
    );
  }

  get hasStateSubscriptions() {
    return Array.from(this.documents.values()).some(doc =>
      this.hasSubscriptions(doc) && doc.docStateSubscribers.size > 0
    );
  }

  readonly createDocument = <T extends DocumentSchema>(
    metadata: CreateDocumentMetadata,
    schema: T,
  ): Promise<DocumentRef<T>> => {
    const id = generateDocumentId();
    const docRef = createDocRef(this.app, id, schema);

    const yDoc = this.initializeYDoc(schema);
    this.getCreateInternalDoc(docRef, metadata, yDoc);

    return Promise.resolve(docRef);
  };

  readonly searchDocuments = <T extends DocumentSchema>(
    documentTypeName: string,
    schema: T,
    options?: SearchDocumentsOptions,
  ): Promise<SearchDocumentsResult> => {
    const results: Array<DocumentMetadata & { readonly id: DocumentId }> = [];
    const { documentName, pageSize } = options ?? {};

    for (const [docId, internalDoc] of this.documents.entries()) {
      if (internalDoc.metadata?.documentTypeName === documentTypeName) {
        if (documentName && !internalDoc.metadata.name.includes(documentName)) {
          continue;
        }
        results.push({
          ...internalDoc.metadata,
          id: docId as DocumentId,
        });

        if (pageSize && results.length >= pageSize) {
          break;
        }
      }
    }

    // In-memory service doesn't support pagination
    return Promise.resolve({ data: results, nextPageToken: undefined });
  };

  readonly loadDocument = (
    documentId: DocumentId,
  ): Promise<DocumentMetadata> => {
    const internalDoc = this.documents.get(documentId);
    if (internalDoc?.metadata == null) {
      return Promise.reject(new Error(`Document not found: ${documentId}`));
    }
    return Promise.resolve(internalDoc.metadata);
  };

  readonly loadDocuments = (
    documentIds: readonly DocumentId[],
  ): Promise<Map<DocumentId, DocumentMetadata>> => {
    if (documentIds.length > MAX_LOAD_DOCUMENTS_BATCH_SIZE) {
      return Promise.reject(tooManyDocumentIdsError(documentIds.length));
    }
    const result = new Map<DocumentId, DocumentMetadata>();
    for (const documentId of documentIds) {
      const internalDoc = this.documents.get(documentId);
      if (internalDoc?.metadata != null) {
        result.set(documentId, internalDoc.metadata);
      }
    }
    return Promise.resolve(result);
  };

  readonly updateDocument = (
    docRef: DocumentRef,
    update: UpdateDocumentMetadata,
  ): Promise<DocumentMetadata> => {
    const internalDoc = this.documents.get(docRef.id);
    if (internalDoc?.metadata == null) {
      return Promise.reject(new Error(`Document not found: ${docRef.id}`));
    }

    const metadata: DocumentMetadata = {
      ...internalDoc.metadata,
      ...update,
    };

    this.updateMetadata(docRef.id, metadata);

    return Promise.resolve(metadata);
  };

  readonly deleteDocument = (
    docRef: DocumentRef,
  ): Promise<void> => {
    const internalDoc = this.documents.get(docRef.id);
    if (internalDoc == null) {
      return Promise.reject(new Error(`Document not found: ${docRef.id}`));
    }
    this.documents.delete(docRef.id);
    return Promise.resolve();
  };

  readonly loadDocumentTypeByName = (
    _documentTypeName: string,
    _ontologyRid?: string,
  ): Promise<DocumentType> => {
    return Promise.reject(
      new Error("loadDocumentTypeByName is not supported by the in-memory document service"),
    );
  };

  readonly getDocumentType = (
    _documentTypeRid: string,
  ): Promise<DocumentType> => {
    return Promise.reject(
      new Error("getDocumentType is not supported by the in-memory document service"),
    );
  };

  readonly getDocumentTypeOperationalVersion = (
    _documentTypeName: string,
    _ontologyRid?: string,
  ): Promise<number | undefined> => {
    return Promise.reject(
      new Error(
        "getDocumentTypeOperationalVersion is not supported by the in-memory document service",
      ),
    );
  };

  readonly resolveDocumentApplication = (
    _docRef: DocumentRef,
  ): Promise<string | undefined> => {
    return Promise.reject(
      new Error(
        "resolveDocumentApplication is not supported by the in-memory document service",
      ),
    );
  };

  readonly recordDocumentView = (
    _docRef: DocumentRef,
  ): Promise<RecordDocumentViewResult> => {
    return Promise.reject(
      new Error(
        "recordDocumentView is not supported by the in-memory document service",
      ),
    );
  };

  readonly createPublishedVersion = (
    _docRef: DocumentRef,
    _options?: CreatePublishedVersionOptions,
  ): Promise<CreatePublishedVersionResult> => {
    return Promise.reject(
      new Error("createPublishedVersion is not supported by the in-memory document service"),
    );
  };

  readonly listPublishedVersions = (
    _docRef: DocumentRef,
  ): Promise<readonly PublishedVersion[]> => {
    return Promise.reject(
      new Error("listPublishedVersions is not supported by the in-memory document service"),
    );
  };

  readonly getPublishedVersion = (
    _docRef: DocumentRef,
    _publishedVersionId: PublishedVersionId,
  ): Promise<PublishedVersion> => {
    return Promise.reject(
      new Error("getPublishedVersion is not supported by the in-memory document service"),
    );
  };

  readonly getLatestPublishedVersion = (
    _docRef: DocumentRef,
  ): Promise<PublishedVersion> => {
    return Promise.reject(
      new Error("getLatestPublishedVersion is not supported by the in-memory document service"),
    );
  };

  readonly getPublishedVersionContents = (
    _docRef: DocumentRef,
    _publishedVersionId: PublishedVersionId,
  ): Promise<Uint8Array> => {
    return Promise.reject(
      new Error("getPublishedVersionContents is not supported by the in-memory document service"),
    );
  };

  readonly getLatestPublishedVersionContents = (
    _docRef: DocumentRef,
  ): Promise<Uint8Array> => {
    return Promise.reject(
      new Error(
        "getLatestPublishedVersionContents is not supported by the in-memory document service",
      ),
    );
  };

  readonly deletePublishedVersion = (
    _docRef: DocumentRef,
    _publishedVersionId: PublishedVersionId,
  ): Promise<void> => {
    return Promise.reject(
      new Error("deletePublishedVersion is not supported by the in-memory document service"),
    );
  };

  readonly loadPublishedVersionDocRef = <T extends DocumentSchema>(
    _docRef: DocumentRef<T>,
    _publishedVersionId: PublishedVersionId,
  ): Promise<PublishedVersionDocumentRef<T>> => {
    return Promise.reject(
      new Error("loadPublishedVersionDocRef is not supported by the in-memory document service"),
    );
  };

  readonly loadLatestPublishedVersionDocRef = <T extends DocumentSchema>(
    _docRef: DocumentRef<T>,
  ): Promise<PublishedVersionDocumentRef<T>> => {
    return Promise.reject(
      new Error(
        "loadLatestPublishedVersionDocRef is not supported by the in-memory document service",
      ),
    );
  };

  // Lifecycle method implementations
  protected onMetadataSubscriptionOpened(
    internalDoc: InternalYjsDoc,
    docRef: DocumentRef,
  ): void {
    if (internalDoc.metadataStatus.load !== DocumentLoadStatus.UNLOADED) {
      return;
    }
    this.updateMetadataStatus(internalDoc, docRef, {
      load: DocumentLoadStatus.LOADING,
    });

    if (this.config.autoCreateDocuments === false && internalDoc.metadata == null) {
      this.updateMetadataStatus(internalDoc, docRef, {
        error: toUnknownChannelError(
          new Error("Document not found and autoCreateDocuments is disabled"),
        ),
        load: DocumentLoadStatus.ERROR,
      });
      return;
    }

    this.updateMetadataStatus(internalDoc, docRef, {
      load: DocumentLoadStatus.LOADED,
    });
  }

  protected onDataSubscriptionOpened(
    internalDoc: InternalYjsDoc,
    docRef: DocumentRef,
  ): void {
    this.updateDataStatus(internalDoc, docRef, {
      load: DocumentLoadStatus.LOADING,
    });

    if (this.config.autoCreateDocuments === false && internalDoc.metadata == null) {
      this.updateDataStatus(internalDoc, docRef, {
        error: toUnknownChannelError(
          new Error("Document not found and autoCreateDocuments is disabled"),
        ),
        load: DocumentLoadStatus.ERROR,
      });
      return;
    }

    this.updateDataStatus(internalDoc, docRef, {
      load: DocumentLoadStatus.LOADED,
    });
  }

  protected onMetadataSubscriptionClosed(
    _internalDoc: InternalYjsDoc,
    _docRef: DocumentRef,
  ): void {
    // No cleanup needed for in-memory service
  }

  protected onDataSubscriptionClosed(
    _internalDoc: InternalYjsDoc,
    _docRef: DocumentRef,
  ): void {
    // No cleanup needed for in-memory service
  }

  onActivity<T extends DocumentSchema>(
    _docRef: DocumentRef<T>,
    _callback: (docRef: DocumentRef<T>, event: ActivityEvent) => void,
  ): Unsubscribe {
    return () => {};
  }

  onPresence<T extends DocumentSchema>(
    _docRef: DocumentRef<T>,
    _callback: (docRef: DocumentRef<T>, event: PresenceEvent) => void,
    _options?: PresenceSubscriptionOptions,
  ): Unsubscribe {
    return () => {};
  }

  updateCustomPresence<M extends Model>(
    _docRef: DocumentRef,
    _model: M,
    _eventData: ModelData<M>,
    _options?: PresencePublishOptions,
  ): void {
  }
}

function generateDocumentId(): DocumentId {
  return generateId() as DocumentId;
}
