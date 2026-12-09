import path from "node:path";
import { loadDataset } from "../src/dataset/load.ts";
import type { Dataset } from "../src/dataset/types.ts";

export const FIXTURE_ROOT = path.resolve(import.meta.dirname, "fixtures", "example-dataset");

/** 例示データセットを読み込み、テストごとに書き換えられる複製を返す。 */
export async function loadFixture(): Promise<Dataset> {
  const { dataset, issues } = await loadDataset(FIXTURE_ROOT);
  if (issues.length > 0) throw new Error(`fixture has issues: ${JSON.stringify(issues)}`);
  return structuredClone(dataset);
}
