import { z } from "zod";
import { exportedSchemas } from "./index.ts";

/** ファイル名（*.schema.json）→ JSON文字列。 */
export function renderJsonSchemas(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, schema] of Object.entries(exportedSchemas)) {
    const json = z.toJSONSchema(schema, { target: "draft-2020-12" });
    out[`${name}.schema.json`] = JSON.stringify(json, null, 2) + "\n";
  }
  return out;
}
