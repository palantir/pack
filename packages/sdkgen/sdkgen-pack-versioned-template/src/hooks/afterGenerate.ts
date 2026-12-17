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

import { spawnSync } from "child_process";
import { consola } from "consola";
import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";

interface HookContext {
  outputPath: string;
  schema: unknown;
  schemaPath?: string;
  answers?: Record<string, unknown>;
  options: { dryRun?: boolean; skipInstall?: boolean };
}

/** Subdirectory of the SDK's src/ that holds the generated preferences SDK. */
const PREFERENCES_DIR = "preferences";

function resolveTypeGenCli(): { cli: string; packageJsonPath: string } {
  const resolvedUrl = import.meta.resolve(
    "@palantir/pack.document-schema.type-gen",
  );
  const cli = path.resolve(
    fileURLToPath(resolvedUrl),
    "../../../bin/cli-node.js",
  );
  const packageJsonPath = path.resolve(
    fileURLToPath(resolvedUrl),
    "../../../package.json",
  );
  return { cli, packageJsonPath };
}

async function syncModelTypesVersion(
  outputPath: string,
  typeGenPackageJsonPath: string,
): Promise<void> {
  const typeGenPackageJson = await fs.readJson(typeGenPackageJsonPath) as {
    dependencies?: Record<string, string>;
  };
  const modelTypesVersion = typeGenPackageJson.dependencies?.[
    "@palantir/pack.document-schema.model-types"
  ];
  if (modelTypesVersion == null) {
    consola.warn("Could not find model-types dependency in type-gen package.json");
    return;
  }

  const outputPackageJsonPath = path.join(outputPath, "package.json");
  const outputPackageJson = await fs.readJson(outputPackageJsonPath) as {
    dependencies?: Record<string, string>;
  };
  if (outputPackageJson.dependencies?.["@palantir/pack.document-schema.model-types"] != null) {
    outputPackageJson.dependencies["@palantir/pack.document-schema.model-types"] =
      modelTypesVersion;
    await fs.writeJson(outputPackageJsonPath, outputPackageJson, { spaces: 2 });
    consola.log(`Updated model-types dependency to ${modelTypesVersion}`);
  }
}

interface PreferencesConfig {
  readonly appRid: string;
  readonly schemaName?: string;
  readonly mockResponsePath: string;
}

/**
 * Read the preferences settings from the sdkgen config: `preferencesAppRid`
 * (the third-party app that owns the schema), optional `preferencesSchemaName`,
 * and `preferencesMockResponse`.
 *
 * MOCK: `preferencesMockResponse` points at a canned Backpack getSchema
 * response (JSON) and goes away once type-gen can call the endpoint. Hooks run
 * with the template directory as cwd, so a relative path is resolved against
 * the directory sdkgen was invoked from ($PWD, which the hook process inherits).
 */
function resolvePreferencesConfig(
  answers: Record<string, unknown> | undefined,
): PreferencesConfig | undefined {
  const appRid = answers?.["preferencesAppRid"];
  if (appRid == null) return undefined;
  if (typeof appRid !== "string" || appRid.length === 0) {
    throw new Error("'preferencesAppRid' in the sdkgen config must be a non-empty string");
  }
  const schemaName = answers?.["preferencesSchemaName"];
  if (schemaName != null && (typeof schemaName !== "string" || schemaName.length === 0)) {
    throw new Error("'preferencesSchemaName' in the sdkgen config must be a non-empty string");
  }
  const mockResponse = answers?.["preferencesMockResponse"];
  if (typeof mockResponse !== "string" || mockResponse.length === 0) {
    throw new Error(
      "'preferencesMockResponse' in the sdkgen config must be a path to a mock Backpack getSchema "
        + "response until type-gen can call the endpoint",
    );
  }
  let mockResponsePath = mockResponse;
  if (!path.isAbsolute(mockResponse)) {
    const invokedFrom = process.env["PWD"];
    if (invokedFrom == null) {
      throw new Error(
        `Can't resolve relative 'preferencesMockResponse' path '${mockResponse}' because $PWD is unset; use an absolute path`,
      );
    }
    mockResponsePath = path.resolve(invokedFrom, mockResponse);
  }
  return { appRid, ...(schemaName != null ? { schemaName } : {}), mockResponsePath };
}

function generateDocumentSdk(outputPath: string, schemaPath: string, typeGenCli: string): void {
  if (!schemaPath.endsWith(".json")) {
    throw new Error(
      `pack-versioned-template expects --schema to point to a versioned IR JSON `
        + `(produced by 'type-gen schema ir'); got: ${schemaPath}`,
    );
  }

  consola.log("Generating versioned SDK files from IR...");
  const genArgs = [
    "ir",
    "gen-types",
    "-s",
    path.resolve(schemaPath),
    "-o",
    path.join(outputPath, "src"),
  ];
  const genResult = spawnSync(typeGenCli, genArgs, { stdio: "inherit", cwd: outputPath });
  if (genResult.status !== 0) {
    throw new Error(
      `'ir gen-types' failed with exit code ${genResult.status ?? "unknown"}`,
    );
  }
}

async function generatePreferencesSdk(
  outputPath: string,
  config: PreferencesConfig,
  typeGenCli: string,
): Promise<void> {
  const srcDir = path.join(outputPath, "src");
  const preferencesDir = path.join(srcDir, PREFERENCES_DIR);
  // This hook owns the directory; clear it so removed files don't linger.
  await fs.emptyDir(preferencesDir);

  consola.log("Generating preferences SDK files...");
  const genArgs = [
    "preferences",
    "gen-sdk",
    "--app-rid",
    config.appRid,
    ...(config.schemaName != null ? ["--schema-name", config.schemaName] : []),
    "--mock-response",
    config.mockResponsePath,
    "-o",
    preferencesDir,
  ];
  const genResult = spawnSync(typeGenCli, genArgs, { stdio: "inherit", cwd: outputPath });
  if (genResult.status !== 0) {
    throw new Error(
      `'preferences gen-sdk' failed with exit code ${genResult.status ?? "unknown"}`,
    );
  }

  // Expose the preferences SDK from the package entry point as `preferences`.
  const indexPath = path.join(srcDir, "index.ts");
  const reExport = `export * as preferences from "./${PREFERENCES_DIR}/index.js";\n`;
  const existing = (await fs.pathExists(indexPath)) ? await fs.readFile(indexPath, "utf8") : "";
  if (!existing.includes(reExport)) {
    const separator = existing.length === 0 || existing.endsWith("\n") ? "" : "\n";
    await fs.writeFile(indexPath, existing + separator + reExport, "utf8");
  }
}

export default async function afterGenerate(context: HookContext): Promise<void> {
  const { outputPath, schemaPath, answers, options } = context;

  if (options.dryRun) return;

  const preferences = resolvePreferencesConfig(answers);
  if (schemaPath == null && preferences == null) {
    consola.warn(
      "No --schema or 'preferencesAppRid' config provided; skipping versioned SDK generation",
    );
    return;
  }

  const { cli: typeGenCli, packageJsonPath: typeGenPackageJsonPath } = resolveTypeGenCli();

  // The document SDK writes src/index.ts, so it must run before the
  // preferences step appends its re-export.
  if (schemaPath != null) {
    generateDocumentSdk(outputPath, schemaPath, typeGenCli);
    await syncModelTypesVersion(outputPath, typeGenPackageJsonPath);
  }

  if (preferences != null) {
    await generatePreferencesSdk(outputPath, preferences, typeGenCli);
  }

  consola.log("Versioned SDK generation complete.");
}
