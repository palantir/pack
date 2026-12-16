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
import type { Document } from "@palantir/pack.core/generatedPlatformSdk";
import { Documents } from "@palantir/pack.core/generatedPlatformSdk";
import type { DocumentId } from "@palantir/pack.document-schema.model-types";
import type { FoundryEventService } from "@palantir/pack.state.foundry-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mock } from "vitest-mock-extended";
import { internalCreateFoundryDocumentService } from "../FoundryDocumentService.js";

vi.mock("@palantir/pack.core/generatedPlatformSdk", () => ({
  Documents: {
    get: vi.fn(),
    getBatch: vi.fn(),
  },
}));

const mockLogger = {
  child: vi.fn(),
  debug: vi.fn((..._args: unknown[]) => {}),
  error: vi.fn((..._args: unknown[]) => {}),
  info: vi.fn((..._args: unknown[]) => {}),
  warn: vi.fn((..._args: unknown[]) => {}),
};
mockLogger.child.mockReturnValue(mockLogger);

const mockOsdkClient = {};
const mockApp = {
  getModule: vi.fn().mockReturnValue({}),
  config: {
    logger: mockLogger,
    ontologyRid: "ri.ontology..default",
    osdkClient: mockOsdkClient,
  },
} as unknown as PackAppInternal;

const wireSecurity = {
  discretionary: { editors: [], owners: [], viewers: [] },
  mandatory: { classification: [], markings: [] },
};

function wireDocument(id: string, name: string): Document {
  return {
    id,
    name,
    documentTypeName: "com.palantir.pack.test",
    security: wireSecurity,
  } as unknown as Document;
}

const ID_A = "ri.pack.document..a" as DocumentId;
const ID_B = "ri.pack.document..b" as DocumentId;

function newService() {
  return internalCreateFoundryDocumentService(mockApp, {}, mock<FoundryEventService>());
}

describe("FoundryDocumentService document loading", () => {
  beforeEach(() => {
    vi.mocked(Documents.get).mockReset();
    vi.mocked(Documents.getBatch).mockReset();
  });

  it("loads a single document's metadata", async () => {
    vi.mocked(Documents.get).mockResolvedValue(wireDocument(ID_A, "Doc A"));

    const metadata = await newService().loadDocument(ID_A);

    expect(metadata.name).toBe("Doc A");
    expect(Documents.get).toHaveBeenCalledWith(mockOsdkClient, ID_A, { preview: true });
  });

  it("loads many documents keyed by id, omitting ids the backend didn't return", async () => {
    vi.mocked(Documents.getBatch).mockResolvedValue({
      data: { [ID_A]: wireDocument(ID_A, "Doc A") },
    });

    const result = await newService().loadDocuments([ID_A, ID_B]);

    expect(Documents.getBatch).toHaveBeenCalledWith(
      mockOsdkClient,
      [{ documentId: ID_A }, { documentId: ID_B }],
      { preview: true },
    );
    expect(result.get(ID_A)?.name).toBe("Doc A");
    expect(result.has(ID_B)).toBe(false);
  });

  it("rejects the whole batch when the backend rejects a malformed id, rather than omitting it", async () => {
    vi.mocked(Documents.getBatch).mockRejectedValue(new Error("INVALID_ARGUMENT"));

    await expect(
      newService().loadDocuments([ID_A, "not-a-rid" as DocumentId]),
    ).rejects.toThrow("INVALID_ARGUMENT");
  });

  it("returns an empty map for an empty list without calling the backend", async () => {
    const result = await newService().loadDocuments([]);

    expect(result.size).toBe(0);
    expect(Documents.getBatch).not.toHaveBeenCalled();
  });

  it("rejects more than 100 ids without calling the backend", async () => {
    const ids = Array.from({ length: 101 }, (_, i) => `ri.pack.document..${i}` as DocumentId);

    await expect(newService().loadDocuments(ids)).rejects.toThrow(
      "loadDocuments accepts at most 100 document ids",
    );
    expect(Documents.getBatch).not.toHaveBeenCalled();
  });
});
