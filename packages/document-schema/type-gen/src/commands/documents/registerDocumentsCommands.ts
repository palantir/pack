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

import type { Command } from "commander";
import { consola } from "consola";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
import { irDeployHandler } from "../ir/irDeployHandler.js";
import { irGenTypesHandler } from "../ir/irGenTypesHandler.js";
import { stepsGenIrHandler } from "../steps/stepsGenIrHandler.js";

/**
 * Mounts the documents `add` / `generate` / `create` verbs onto a parent command, composing the
 * existing type-gen pipeline (steps -> IR -> types / third-party deploy). The `create` verb uses
 * ONLY the third-party path (`DocumentTypes.create` via the OSDK platform client), which routes
 * through the Foundry api-gateway and works from a standalone app; the first-party publish path is
 * intentionally not exposed here. `pack.cli` calls this to expose `pack documents …`.
 */
export function registerDocumentsCommands(parent: Command): void {
  parent
    .command("add")
    .description("Scaffold pack/documents (a migration-steps schema) and documents-config.json")
    .option("--overwrite", "overwrite existing files")
    .action((options: { overwrite?: boolean }) => {
      const cwd = process.cwd();
      writeScaffold(
        join(cwd, SCHEMA_DIR, STARTER_FILE),
        STARTER_SCHEMA,
        options.overwrite === true,
      );
      writeScaffold(join(cwd, CONFIG_PATH), STARTER_CONFIG, options.overwrite === true);
    });

  parent
    .command("generate")
    .description("Generate the typed document SDK from pack/documents")
    .action(async () => {
      const cwd = process.cwd();
      const config = loadConfig(cwd);
      const irPath = buildIr(cwd);
      await irGenTypesHandler({ schema: irPath, output: join(cwd, config.outDir) });
    });

  parent
    .command("create")
    .description("Create (deploy) the document type in Foundry over the third-party OSDK path")
    .option("-b, --base-url <url>", "Foundry base URL (or set foundryUrl in documents-config.json)")
    .option("-a, --auth <token>", "Foundry user token (or set FOUNDRY_TOKEN)")
    .option(
      "-p, --parent-folder <rid>",
      "Parent folder RID (or set parentFolderRid in documents-config.json)",
    )
    .action(async (options: { baseUrl?: string; auth?: string; parentFolder?: string }) => {
      const cwd = process.cwd();
      const config = loadConfig(cwd);
      const baseUrl = firstNonEmpty(options.baseUrl, config.foundryUrl);
      const auth = firstNonEmpty(options.auth, process.env.FOUNDRY_TOKEN);
      const parentFolder = firstNonEmpty(options.parentFolder, config.parentFolderRid);
      if (baseUrl === undefined) {
        throw new Error(
          "A Foundry base URL is required: pass --base-url or set foundryUrl in documents-config.json.",
        );
      }
      if (auth === undefined) {
        throw new Error("A Foundry user token is required: pass --auth or set FOUNDRY_TOKEN.");
      }
      if (parentFolder === undefined) {
        throw new Error(
          "A parent folder RID is required: pass --parent-folder or set parentFolderRid in documents-config.json.",
        );
      }
      const irPath = buildIr(cwd);
      // No `firstParty` flag: this is the third-party DocumentTypes.create path only.
      await irDeployHandler({ ir: irPath, baseUrl, auth, parentFolder });
    });
}

const SCHEMA_DIR = join("pack", "documents");
const CONFIG_PATH = join("pack", "documents-config.json");
const DEFAULT_OUT_DIR = "src/generated/pack-documents";
const STARTER_FILE = "001-initial.yaml";

const STARTER_SCHEMA = `# PACK document type schema, in migration-steps form.
# Edit the fields, then run \`pack documents generate\` and \`pack documents create\`.
# Add more files (002-*.yaml, …) to evolve the type across versions.
- add-records:
    MyDocument:
      docs: "A document type created with the pack CLI."
      fields:
        title: string
        notes: optional<string>
`;

const STARTER_CONFIG = `{
  "outDir": "${DEFAULT_OUT_DIR}"
}
`;

interface DocumentsConfig {
  readonly outDir: string;
  readonly foundryUrl?: string;
  readonly parentFolderRid?: string;
}

/** Reads documents-config.json if present; a missing file yields the default outDir. */
function loadConfig(cwd: string): DocumentsConfig {
  const path = join(cwd, CONFIG_PATH);
  if (!existsSync(path)) {
    return { outDir: DEFAULT_OUT_DIR };
  }
  const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<DocumentsConfig>;
  const outDir = typeof parsed.outDir === "string" && parsed.outDir.length > 0
    ? parsed.outDir
    : DEFAULT_OUT_DIR;
  return {
    outDir,
    ...(typeof parsed.foundryUrl === "string" ? { foundryUrl: parsed.foundryUrl } : {}),
    ...(typeof parsed.parentFolderRid === "string"
      ? { parentFolderRid: parsed.parentFolderRid }
      : {}),
  };
}

/** Converts the pack/documents step files into an IR file and returns its path. */
function buildIr(cwd: string): string {
  const schemaDir = join(cwd, SCHEMA_DIR);
  if (!existsSync(schemaDir)) {
    throw new Error(`No document schema found at ${SCHEMA_DIR}. Run \`pack documents add\` first.`);
  }
  const irPath = join(tmpdir(), `pack-documents-ir-${process.pid}.json`);
  stepsGenIrHandler({ input: schemaDir, output: irPath });
  return irPath;
}

function writeScaffold(path: string, content: string, overwrite: boolean): void {
  if (existsSync(path) && !overwrite) {
    consola.info(`Exists, leaving as-is: ${path} (pass --overwrite to replace)`);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf8");
  consola.success(`Wrote: ${path}`);
}

function firstNonEmpty(...values: ReadonlyArray<string | undefined>): string | undefined {
  for (const value of values) {
    if (value !== undefined && value.length > 0) {
      return value;
    }
  }
  return undefined;
}
