/**
 * 評価の記録（JSONL）を集計し、Markdown で出力する。
 *
 *   node src/cli/benchmark-report.ts --input results/runs/<run_id>.jsonl [--out results/runs/<run_id>.md]
 *
 * JSONL が正本で、Markdown は再生成できる派生物。
 */
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { parseRunJsonl, renderMarkdown } from "../benchmark/index.ts";

const { values: args } = parseArgs({
  options: { input: { type: "string" }, out: { type: "string" } },
});
if (args.input === undefined) {
  console.error("--input に評価の記録（JSONL）を指定する");
  process.exit(1);
}

const md = renderMarkdown(parseRunJsonl(await readFile(args.input, "utf8"), args.input));
if (args.out !== undefined) await writeFile(args.out, md + "\n");
else console.log(md);
