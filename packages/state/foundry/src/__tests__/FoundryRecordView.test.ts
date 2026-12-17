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

import type { PackAppInternal } from "@palantir/pack.core";
import type { Document, DocumentTypeV2 } from "@palantir/pack.core/generatedPlatformSdk";
import { Documents, DocumentTypes } from "@palantir/pack.core/generatedPlatformSdk";
import type { DocumentSchema } from "@palantir/pack.document-schema.model-types";
import { Metadata } from "@palantir/pack.document-schema.model-types";
import { DocumentLoadStatus } from "@palantir/pack.state.core";
import type {
  FoundryEventService,
  SubscriptionId,
  SyncSession,
} from "@palantir/pack.state.foundry-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockProxy } from "vitest-mock-extended";
import { mock } from "vitest-mock-extended";
import type { FoundryDocumentService } from "../FoundryDocumentService.js";
import { internalCreateFoundryDocumentService } from "../FoundryDocumentService.js";

vi.mock("@palantir/pack.core/generatedPlatformSdk", () => ({
  Documents: {
    get: vi.fn(),
    recordView: vi.fn(),
  },
  DocumentTypes: {
    loadByNameV2: vi.fn(),
    loadV2: vi.fn(),
  },
  PublishedVersions: {},
}));

const mockAuthModule = {
  getCurrentUser: vi.fn().mockReturnValue({ userId: "local-user" }),
  onTokenChange: vi.fn(),
  getToken: vi.fn().mockReturnValue("mock-token"),
};

const mockLogger = {
  child: vi.fn(),
  debug: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
};
mockLogger.child.mockReturnValue(mockLogger);

const mockOsdkClient = {};

const mockApp = {
  getModule: vi.fn().mockReturnValue(mockAuthModule),
  config: {
    logger: mockLogger,
    osdkClient: mockOsdkClient,
    remote: {
      packEventsUrl: "https://test.example.com/ws/cometd",
      baseUrl: "https://test.example.com",
    },
  },
} as unknown as PackAppInternal;

const testSchema = {
  [Metadata]: { version: 1 },
} as const satisfies DocumentSchema;

const mockDocument: Document = {
  id: "doc-1",
  name: "Test Document",
  documentTypeName: "TestType",
  ontologyRid: "ri.ontology..test-rid",
  createdBy: "user-1",
  createdTime: "2025-01-01T00:00:00Z",
  updatedBy: "user-1",
  updatedTime: "2025-01-01T00:00:00Z",
  operations: ["VIEW", "EDIT", "OWN", "DELETE"],
  indexedFields: {},
  security: {
    mandatory: { classification: [], markings: [] },
    discretionary: { owners: [], editors: [], viewers: [] },
  },
};

const mockDocumentType: DocumentTypeV2 = {
  reference: { type: "rid", rid: "ri.pack..document-type.test" },
  name: "TestType",
  fileSystemType: "ARTIFACTS",
};

// Record view is gated behind metadata + a document-type resolve, so it fires asynchronously,
// not synchronously on open. Drain the microtask queue before asserting on it.
async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 20; i++) {
    await Promise.resolve();
  }
}

describe("Foundry record view on open", () => {
  let mockEventService: MockProxy<FoundryEventService>;
  let service: FoundryDocumentService;
  let sessionCounter: number;

  beforeEach(() => {
    vi.useFakeTimers();
    mockEventService = mock();
    sessionCounter = 0;

    vi.mocked(Documents.get).mockResolvedValue(mockDocument);
    vi.mocked(Documents.recordView)
      .mockReset()
      .mockResolvedValue({ lastViewed: "2025-01-02T00:00:00Z" });
    vi.mocked(DocumentTypes.loadByNameV2)
      .mockReset()
      .mockResolvedValue(mockDocumentType);

    mockEventService.startDocumentSync.mockImplementation(
      (documentId, _yDoc, _range, onStatusChange) => {
        const session: SyncSession = {
          clientId: `test-client-${++sessionCounter}`,
          documentId,
        };
        void Promise.resolve().then(() => onStatusChange({ load: DocumentLoadStatus.LOADED }));
        return session;
      },
    );
    mockEventService.stopDocumentSync.mockImplementation(() => {});
    mockEventService.subscribeToMetadataUpdates.mockResolvedValue("mock-sub-id" as SubscriptionId);

    service = internalCreateFoundryDocumentService(mockApp, {}, mockEventService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("records a view when an artifact-backed document's data is first opened", async () => {
    const docRef = service.createDocRef("doc-1", testSchema);
    const unsubscribe = service.onStateChange(docRef, () => {});
    await flushMicrotasks();

    expect(Documents.recordView).toHaveBeenCalledTimes(1);
    expect(Documents.recordView).toHaveBeenCalledWith(mockOsdkClient, "doc-1", expect.anything());

    unsubscribe();
  });

  it("does not record a view for a Compass-backed document", async () => {
    vi.mocked(DocumentTypes.loadByNameV2).mockResolvedValue({
      ...mockDocumentType,
      fileSystemType: "COMPASS",
    });

    const docRef = service.createDocRef("doc-1", testSchema);
    const unsubscribe = service.onStateChange(docRef, () => {});
    await flushMicrotasks();

    expect(Documents.recordView).not.toHaveBeenCalled();

    unsubscribe();
  });

  it("does not record a second time while the document stays open", async () => {
    const docRef = service.createDocRef("doc-1", testSchema);
    const unsubscribeFirst = service.onStateChange(docRef, () => {});
    const unsubscribeSecond = service.onStateChange(docRef, () => {});
    await flushMicrotasks();

    expect(Documents.recordView).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    unsubscribeSecond();
  });

  it("records again when the document is reopened", async () => {
    const docRef = service.createDocRef("doc-1", testSchema);
    const unsubscribe = service.onStateChange(docRef, () => {});
    await flushMicrotasks();
    unsubscribe();

    service.onStateChange(docRef, () => {});
    await flushMicrotasks();

    expect(Documents.recordView).toHaveBeenCalledTimes(2);
  });

  it("does not record for a metadata-only subscription", async () => {
    const docRef = service.createDocRef("doc-1", testSchema);
    service.onMetadataChange(docRef, () => {});
    await flushMicrotasks();

    expect(Documents.recordView).not.toHaveBeenCalled();
  });
});
