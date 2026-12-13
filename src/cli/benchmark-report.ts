/**
 * 評価の記録（JSONL）を集計し、Markdown で出力する。
 *
 *   node src/cli/benchmark-report.ts --input results/runs/<run_id>.jsonl [--out results/runs/<run_id>.md]
 *   node src/cli/benchmark-report.ts --input ... --rescore tests/fixtures/example-cat-surgery-subsidy
 *
 * --rescore を付けると、記録済みの抽出結果を、指定したデータセットのいまの期待値で採点し直す（推論はしない）。
 * JSONL が正本で、Markdown は再生成できる派生物。
 */
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { loadSuite, parseRunJsonl, renderMarkdown, rescoreTrials, sha256 } from "../benchmark/index.ts";

const { values: args } = parseArgs({
  options: { input: { type: "string" }, out: { type: "string" }, rescore: { type: "string" } },
});
if (args.input === undefined) {
  console.error("--input に評価の記録（JSONL）を指定する");
  process.exit(1);
}

const run = parseRunJsonl(await readFile(args.input, "utf8"), args.input);
if (args.rescore !== undefined) {
  const suite = await loadSuite(args.rescore);
  run.trials = rescoreTrials(run.trials, suite, sha256);
}
let md = renderMarkdown(run);
if (args.rescore !== undefined) {
  md += `\n採点：記録後に ${args.rescore} の期待値で採点し直した（推論はやり直していない）。\n`;
}
if (args.out !== undefined) await writeFile(args.out, md + "\n");
else console.log(md);
