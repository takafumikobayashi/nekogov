import { extractWithPatterns, fromLlmOutput, scoreCase } from "../facts/index.ts";
import type { LlmProvider } from "../providers/types.ts";
import type {
  ExtractionCase,
  GenerationOptions,
  MemorySnapshot,
  RunRecord,
  TrialRecord,
  UserFact,
} from "../schemas/index.ts";
import { checkJsonSchema } from "./json-schema-check.ts";
import { renderPrompt } from "./prompt.ts";
import { sha256, type ResolvedMethod, type Suite } from "./suite.ts";
import { environment } from "./system.ts";

export interface RunOptions {
  suite: Suite;
  /** データセットの表示用のパス（リポジトリからの相対パスなど）。 */
  datasetLabel: string;
  runId: string;
  models: string[];
  methodIds: string[] | null;
  caseIds: string[] | null;
  repeat: number;
  options: GenerationOptions;
  /** 空きメモリの割合がこれを下回ったら中断する。null なら確認しない。 */
  minFreePercent: number | null;
}

export interface RunDeps {
  provider: LlmProvider | null;
  memory: () => Promise<MemorySnapshot | null>;
  write: (record: RunRecord) => void | Promise<void>;
  now?: () => Date;
}

export interface RunSummary {
  trials: number;
  aborted: boolean;
}

/**
 * 評価を実行し、記録を1件ずつ write に渡す（JSONL の正本）。
 * - モデルは1つずつ順に実行する。開始前に読み込まれているモデルをすべて降ろし、終了後に降ろす。
 * - パターン方式（LLM なし）は決定的なので、repeat にかかわらず1回だけ実行する。
 * - 失敗した試行も記録する。採点できない試行は scores を null にし、成功から除外しない。
 */
export async function runBenchmark(opts: RunOptions, deps: RunDeps): Promise<RunSummary> {
  const now = deps.now ?? (() => new Date());
  const { suite } = opts;
  const methods = select(suite.methods, opts.methodIds, (m) => m.id, "方式");
  const cases = select(suite.cases, opts.caseIds, (c) => c.case_id, "ケース");
  const llmMethods = methods.filter((m) => m.kind === "llm");
  const patternMethods = methods.filter((m) => m.kind === "pattern");
  if (llmMethods.length > 0 && opts.models.length === 0) throw new Error("LLM の方式にはモデルの指定が必要");
  if (llmMethods.length > 0 && deps.provider === null) throw new Error("LLM の方式には推論の接続先が必要");
  const provider = deps.provider;

  await deps.write({
    type: "run",
    record_version: 1,
    run_id: opts.runId,
    started_at: now().toISOString(),
    dataset: { root: opts.datasetLabel, hash: suite.hash },
    rule_id: suite.rule.id,
    options: opts.options,
    repeat: opts.repeat,
    models: llmMethods.length > 0 ? opts.models : [],
    methods: methods.map((m) => m.id),
    case_ids: cases.map((c) => c.case_id),
    environment: {
      ...environment(),
      runtime: provider ? { name: provider.name, version: await provider.version() } : null,
    },
  });

  let trials = 0;
  for (const m of patternMethods) {
    for (const c of cases) {
      await deps.write(patternTrial(opts, m, c, now));
      trials += 1;
    }
  }
  if (llmMethods.length === 0 || provider === null) return { trials, aborted: false };

  for (const model of opts.models) {
    const digest = await provider.modelDigest(model);
    const unloaded = await unloadAll(provider);
    const before = await deps.memory();
    const event = (ev: "start" | "end" | "abort", memory: MemorySnapshot | null, note: string | null, un: string[] = []) =>
      deps.write({ type: "model", run_id: opts.runId, event: ev, model, model_digest: digest, unloaded: un, memory, note });

    if (digest === null) {
      await event("abort", before, "モデルが見つからない（ollama list で確認）", unloaded);
      return { trials, aborted: true };
    }
    if (tooLow(before, opts.minFreePercent)) {
      await event("abort", before, `空きメモリが ${opts.minFreePercent}% 未満のため開始しない`, unloaded);
      return { trials, aborted: true };
    }
    await event("start", before, null, unloaded);

    for (const m of llmMethods) {
      for (let iteration = 1; iteration <= opts.repeat; iteration++) {
        for (const c of cases) {
          await deps.write(await llmTrial(opts, provider, model, digest, m, c, iteration, now));
          trials += 1;
        }
        // 繰り返しの区切りごとに確認する（モデルの読み込み後にメモリが逼迫するため）
        const mem = await deps.memory();
        if (tooLow(mem, opts.minFreePercent)) {
          await provider.unload(model).catch(() => undefined);
          await event("abort", mem, `空きメモリが ${opts.minFreePercent}% 未満になったため中断`);
          return { trials, aborted: true };
        }
      }
    }
    await provider.unload(model);
    await event("end", await deps.memory(), null, [model]);
  }
  return { trials, aborted: false };
}

function patternTrial(opts: RunOptions, m: ResolvedMethod & { kind: "pattern" }, c: ExtractionCase, now: () => Date): TrialRecord {
  const started = now();
  const t0 = performance.now();
  const facts = extractWithPatterns(m.patterns, opts.suite.rule, c.text);
  const wall = performance.now() - t0;
  return {
    ...baseTrial(opts, c, m.id, null, null, 1, started),
    prompt_hash: m.hash,
    metrics: emptyMetrics(wall),
    facts,
    ...score(c, facts, null),
  };
}

async function llmTrial(
  opts: RunOptions,
  provider: LlmProvider,
  model: string,
  digest: string,
  m: ResolvedMethod & { kind: "llm" },
  c: ExtractionCase,
  iteration: number,
  now: () => Date,
): Promise<TrialRecord> {
  const started = now();
  const loaded = await provider.loadedModels();
  const prompt = renderPrompt(m.template, opts.suite.rule, c.text);
  const { seed, think, ...rest } = opts.options;
  const res = await provider.generate({
    model,
    prompt,
    format: m.schema,
    options: { ...rest, ...(seed !== undefined ? { seed } : {}) },
    think,
  });

  const trial: TrialRecord = {
    ...baseTrial(opts, c, m.id, model, digest, iteration, started),
    load_state: loaded.includes(model) ? "warm" : "cold",
    prompt_hash: m.promptHash,
    schema_hash: m.schemaHash,
    prompt,
    raw_response: res.response,
    done_reason: res.done_reason,
    metrics: {
      wall_ms: res.wall_ms,
      total_duration_ns: res.total_duration_ns,
      load_duration_ns: res.load_duration_ns,
      prompt_eval_count: res.prompt_eval_count,
      prompt_eval_cached_count: res.prompt_eval_cached_count,
      prompt_eval_duration_ns: res.prompt_eval_duration_ns,
      eval_count: res.eval_count,
      eval_duration_ns: res.eval_duration_ns,
    },
    error: res.error,
  };
  if (res.error !== null || res.response === null) return trial;

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.response);
  } catch (e) {
    return { ...trial, error: { stage: "parse", message: String(e) } };
  }
  // スキーマに違反していても採点はする（定義に合わない値は invalid になり、ルールには渡らない）
  const schemaErrors = checkJsonSchema(m.schema, parsed);
  const facts = fromLlmOutput(opts.suite.rule, parsed, c.text, m.variant, m.keyMap);
  return { ...trial, parsed, schema_errors: schemaErrors, facts, ...score(c, facts, m.facts) };
}

function baseTrial(
  opts: RunOptions,
  c: ExtractionCase,
  methodId: string,
  model: string | null,
  digest: string | null,
  iteration: number,
  started: Date,
): TrialRecord {
  return {
    type: "trial",
    run_id: opts.runId,
    started_at: started.toISOString(),
    case_id: c.case_id,
    split: c.split,
    method_id: methodId,
    model,
    model_digest: digest,
    iteration,
    load_state: null,
    prompt_hash: null,
    schema_hash: null,
    text_hash: sha256(c.text),
    prompt: null,
    raw_response: null,
    done_reason: null,
    metrics: emptyMetrics(0),
    error: null,
    parsed: null,
    schema_errors: [],
    facts: [],
    scores: null,
    exact: null,
    dangerous: null,
  };
}

/** 採点。facts を指定した方式は、その事実だけを採点する。 */
export function score(c: ExtractionCase, facts: UserFact[], only: string[] | null) {
  const expected = only === null ? c.expected : Object.fromEntries(Object.entries(c.expected).filter(([k]) => only.includes(k)));
  const s = scoreCase({ ...c, expected }, facts);
  return { scores: s.fields, exact: s.exact, dangerous: s.dangerous };
}

function emptyMetrics(wall: number): TrialRecord["metrics"] {
  return {
    wall_ms: wall,
    total_duration_ns: null,
    load_duration_ns: null,
    prompt_eval_count: null,
    prompt_eval_cached_count: null,
    prompt_eval_duration_ns: null,
    eval_count: null,
    eval_duration_ns: null,
  };
}

async function unloadAll(provider: LlmProvider): Promise<string[]> {
  const loaded = await provider.loadedModels();
  for (const m of loaded) await provider.unload(m);
  return loaded;
}

function tooLow(mem: MemorySnapshot | null, min: number | null): boolean {
  return min !== null && mem?.free_percent != null && mem.free_percent < min;
}

function select<T>(items: T[], ids: string[] | null, idOf: (t: T) => string, label: string): T[] {
  if (ids === null) return items;
  const unknown = ids.filter((id) => !items.some((t) => idOf(t) === id));
  if (unknown.length > 0) throw new Error(`${label}が見つからない: ${unknown.join(", ")}`);
  return items.filter((t) => ids.includes(idOf(t)));
}
