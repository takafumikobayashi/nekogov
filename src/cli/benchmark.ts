/**
 * 抽出の評価を実行し、結果を JSONL に記録する。
 *
 *   node src/cli/benchmark.ts --models qwen3.5:2b,qwen3.5:4b --methods g5e-legacy --cases e1,e2 --repeat 1
 *   node src/cli/benchmark.ts --methods pattern            # LLM を使わない基準だけ
 *   node src/cli/benchmark.ts --models qwen3.5:0.8b --dry-run   # プロンプトを表示するだけ（推論しない）
 *
 * モデルは1つずつ順に実行し、開始前・終了後にメモリから降ろす。
 * 記録は1試行ごとに追記するので、途中で止まってもそこまでの結果は残る。
 */
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { loadSuite, memorySnapshot, renderPrompt, runBenchmark } from "../benchmark/index.ts";
import { OllamaProvider } from "../providers/ollama.ts";
import type { GenerationOptions, RunRecord } from "../schemas/index.ts";

const { values: args } = parseArgs({
  options: {
    dataset: { type: "string", default: "tests/fixtures/example-cat-surgery-subsidy" },
    models: { type: "string", default: "" },
    methods: { type: "string" },
    cases: { type: "string" },
    repeat: { type: "string", default: "1" },
    out: { type: "string" },
    "ollama-url": { type: "string" },
    "timeout-ms": { type: "string", default: "120000" },
    "min-free-percent": { type: "string", default: "10" },
    temperature: { type: "string", default: "0" },
    "num-predict": { type: "string", default: "256" },
    "num-ctx": { type: "string", default: "2048" },
    seed: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

const list = (s: string | undefined) => (s === undefined ? null : s.split(",").map((x) => x.trim()).filter(Boolean));
const int = (name: string, s: string) => {
  const n = Number(s);
  if (!Number.isSafeInteger(n)) throw new Error(`--${name} は整数で指定する: ${s}`);
  return n;
};

const root = path.resolve(args.dataset);
const suite = await loadSuite(root);
const models = list(args.models) ?? [];
const options: GenerationOptions = {
  temperature: Number(args.temperature),
  num_predict: int("num-predict", args["num-predict"]),
  num_ctx: int("num-ctx", args["num-ctx"]),
  think: false,
  ...(args.seed !== undefined ? { seed: int("seed", args.seed) } : {}),
};
const repeat = int("repeat", args.repeat);
if (repeat < 1) throw new Error("--repeat は1以上");

if (args["dry-run"]) {
  const c = suite.cases.find((x) => (list(args.cases) ?? [x.case_id]).includes(x.case_id)) ?? suite.cases[0]!;
  for (const m of suite.methods) {
    if (m.kind !== "llm" || !(list(args.methods) ?? [m.id]).includes(m.id)) continue;
    console.log(`===== ${m.id}（ケース ${c.case_id}）=====`);
    console.log(renderPrompt(m.template, suite.rule, c.text));
    console.log(`----- format -----\n${JSON.stringify(m.schema, null, 2)}\n`);
  }
  process.exit(0);
}

const runId = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const out = path.resolve(args.out ?? path.join("results", "runs", `${runId}.jsonl`));
await mkdir(path.dirname(out), { recursive: true });

const needsLlm = suite.methods.some((m) => m.kind === "llm" && (list(args.methods) ?? [m.id]).includes(m.id));
const provider = needsLlm
  ? new OllamaProvider({
      ...(args["ollama-url"] !== undefined ? { baseUrl: args["ollama-url"] } : {}),
      timeoutMs: int("timeout-ms", args["timeout-ms"]),
    })
  : null;
if (provider !== null && (await provider.version()) === null) {
  console.error(`Ollama に接続できない: ${provider.baseUrl}（ollama serve を起動しているか確認）`);
  process.exit(1);
}

let written = 0;
const summary = await runBenchmark(
  {
    suite,
    datasetLabel: path.relative(process.cwd(), root) || ".",
    runId,
    models,
    methodIds: list(args.methods),
    caseIds: list(args.cases),
    repeat,
    options,
    minFreePercent: args["min-free-percent"] === "none" ? null : int("min-free-percent", args["min-free-percent"]),
  },
  {
    provider,
    memory: memorySnapshot,
    write: async (r: RunRecord) => {
      await appendFile(out, JSON.stringify(r) + "\n");
      written += 1;
      if (r.type === "trial") {
        const mark = r.error ? `エラー(${r.error.stage})` : r.dangerous ? "危険な誤り" : r.exact ? "一致" : "不一致";
        console.log(`${r.model ?? "-"} ${r.method_id} #${r.iteration} ${r.case_id}: ${mark}`);
      } else if (r.type === "model") {
        console.log(`[${r.model}] ${r.event}${r.note ? `：${r.note}` : ""}（空き ${r.memory?.free_percent ?? "?"}%、swap ${r.memory?.swap_used_mb ?? "?"} MB）`);
      }
    },
  },
);

console.log(`\n試行 ${summary.trials} 件${summary.aborted ? "（中断あり）" : ""}。記録：${path.relative(process.cwd(), out)}（${written} 行）`);
console.log(`集計：node src/cli/benchmark-report.ts --input ${path.relative(process.cwd(), out)}`);
if (summary.aborted) process.exitCode = 2;
