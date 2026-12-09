/**
 * Zodスキーマから JSON Schema（draft 2020-12）を schemas/ に書き出す。
 *   node scripts/generate-schemas.ts
 * Zod側が正本。schemas/*.schema.json は他言語・他ツール向けの派生物。
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderJsonSchemas } from "../src/schemas/json-schema.ts";

const outDir = path.resolve(import.meta.dirname, "..", "schemas");
await mkdir(outDir, { recursive: true });
for (const [name, content] of Object.entries(renderJsonSchemas())) {
  await writeFile(path.join(outDir, name), content);
  console.log(`schemas/${name}`);
}
