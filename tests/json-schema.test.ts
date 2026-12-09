import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderJsonSchemas } from "../src/schemas/json-schema.ts";

describe("schemas/*.schema.json", () => {
  it("Zodスキーマから生成した内容と一致する（不一致なら npm run schemas:generate）", async () => {
    const dir = path.resolve(import.meta.dirname, "..", "schemas");
    for (const [name, expected] of Object.entries(renderJsonSchemas())) {
      const actual = await readFile(path.join(dir, name), "utf8");
      expect(actual, name).toBe(expected);
    }
  });
});
