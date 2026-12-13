/**
 * 人が原典と照合するための確認用一覧（Markdown）を作る。
 *   node src/cli/review-checklist.ts [--root .] [--out docs/review-checklist.md] [--all]
 * 既定では verified でない項目だけを載せる。--all で verified の項目も載せる。
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { loadDataset } from "../dataset/load.ts";
import { renderChecklist } from "../review/checklist.ts";

const { values: args } = parseArgs({
  options: { root: { type: "string" }, out: { type: "string" }, all: { type: "boolean" } },
});
const root = path.resolve(args.root ?? ".");
const { dataset, issues } = await loadDataset(root);
const errors = issues.filter((i) => i.level === "error");
if (errors.length > 0) {
  console.error(`データにエラーが ${errors.length} 件ある。先に npm run validate で直す`);
  process.exit(1);
}
const date = new Date().toISOString().slice(0, 10);
const md = renderChecklist(dataset, { includeVerified: args.all === true, date });
const out = args.out ?? "docs/review-checklist.md";
await writeFile(out, md + "\n");
console.log(`書き出し：${out}（${md.split("\n").filter((l) => /- \[ \]/.test(l)).length} 項目）`);
