import { z } from "zod";
import { Id } from "./common.ts";
import { FactName } from "./rule.ts";
import { UserFact } from "./fact.ts";

/**
 * 抽出方式の定義（データセットの extraction/methods.json）。
 * パスは methods.json のあるディレクトリからの相対パス。
 */
export const ExtractionMethod = z.discriminatedUnion("kind", [
  z
    .object({
      id: Id,
      kind: z.literal("pattern"),
      description: z.string().min(1),
      patterns: z.string().min(1),
    })
    .strict(),
  z
    .object({
      id: Id,
      kind: z.literal("llm"),
      description: z.string().min(1),
      /** プロンプトのテンプレート。{{text}} は利用者の原文、{{facts}} は抽出する項目の一覧に置き換わる。 */
      prompt: z.string().min(1),
      /** 構造化出力のスキーマ。ファイルで与えるか、ルールから生成する。 */
      schema: z.union([
        z.object({ file: z.string().min(1) }).strict(),
        z.object({ generate: z.enum(["values", "with_quote"]) }).strict(),
      ]),
      variant: z.enum(["values", "with_quote"]),
      /** 出力のキー名 → ルールの事実名（旧形式の出力を読むため）。 */
      key_map: z.record(z.string(), FactName).optional(),
      /** 採点する事実を限る（省略時はケースの期待値すべて）。 */
      facts: z.array(FactName).min(1).optional(),
    })
    .strict(),
]);

export const MethodSet = z
  .object({
    rule_id: Id,
    cases: z.string().min(1),
    methods: z.array(ExtractionMethod).min(1),
  })
  .strict();

/** 生成の設定。Ollama の options に渡す値と think。 */
export const GenerationOptions = z
  .object({
    temperature: z.number(),
    num_predict: z.number().int().positive(),
    num_ctx: z.number().int().positive(),
    seed: z.number().int().optional(),
    think: z.boolean(),
  })
  .strict();

/** 端末のメモリの観察値。取れない項目は null（macOS 以外など）。 */
export const MemorySnapshot = z
  .object({
    at: z.string(),
    swap_used_mb: z.number().nullable(),
    swap_total_mb: z.number().nullable(),
    free_percent: z.number().nullable(),
  })
  .strict();

/** 試行の失敗の段階。スキーマ違反は失敗にせず schema_errors に記録して採点する。 */
export const ErrorStage = z.enum(["http", "api", "timeout", "parse"]);

const RunHeader = z
  .object({
    type: z.literal("run"),
    record_version: z.literal(1),
    run_id: z.string().min(1),
    started_at: z.string(),
    dataset: z.object({ root: z.string(), hash: z.string() }).strict(),
    rule_id: Id,
    options: GenerationOptions,
    repeat: z.number().int().positive(),
    models: z.array(z.string()),
    methods: z.array(Id),
    case_ids: z.array(Id),
    environment: z
      .object({
        platform: z.string(),
        release: z.string(),
        arch: z.string(),
        cpu: z.string().nullable(),
        total_memory_mb: z.number(),
        node: z.string(),
        runtime: z.object({ name: z.string(), version: z.string().nullable() }).strict().nullable(),
      })
      .strict(),
  })
  .strict();

const ModelEvent = z
  .object({
    type: z.literal("model"),
    run_id: z.string(),
    event: z.enum(["start", "end", "abort"]),
    model: z.string(),
    model_digest: z.string().nullable(),
    unloaded: z.array(z.string()),
    memory: MemorySnapshot.nullable(),
    note: z.string().nullable(),
  })
  .strict();

const Metrics = z
  .object({
    wall_ms: z.number(),
    total_duration_ns: z.number().nullable(),
    load_duration_ns: z.number().nullable(),
    prompt_eval_count: z.number().nullable(),
    prompt_eval_cached_count: z.number().nullable(),
    prompt_eval_duration_ns: z.number().nullable(),
    eval_count: z.number().nullable(),
    eval_duration_ns: z.number().nullable(),
  })
  .strict();

const Trial = z
  .object({
    type: z.literal("trial"),
    run_id: z.string(),
    started_at: z.string(),
    case_id: Id,
    split: z.enum(["development", "evaluation"]),
    method_id: Id,
    model: z.string().nullable(),
    model_digest: z.string().nullable(),
    iteration: z.number().int().positive(),
    load_state: z.enum(["cold", "warm"]).nullable(),
    prompt_hash: z.string().nullable(),
    schema_hash: z.string().nullable(),
    text_hash: z.string(),
    prompt: z.string().nullable(),
    raw_response: z.string().nullable(),
    done_reason: z.string().nullable(),
    metrics: Metrics,
    error: z.object({ stage: ErrorStage, message: z.string() }).strict().nullable(),
    parsed: z.unknown(),
    schema_errors: z.array(z.string()),
    facts: z.array(UserFact),
    /** エラーの試行は null（採点しない。未採点として数える）。 */
    scores: z.record(FactName, z.string()).nullable(),
    exact: z.boolean().nullable(),
    dangerous: z.boolean().nullable(),
  })
  .strict();

/** 実行記録（JSONL の1行）。type で種類を区別する。 */
export const RunRecord = z.discriminatedUnion("type", [RunHeader, ModelEvent, Trial]);

export type ExtractionMethod = z.infer<typeof ExtractionMethod>;
export type MethodSet = z.infer<typeof MethodSet>;
export type GenerationOptions = z.infer<typeof GenerationOptions>;
export type MemorySnapshot = z.infer<typeof MemorySnapshot>;
export type ErrorStage = z.infer<typeof ErrorStage>;
export type RunRecord = z.infer<typeof RunRecord>;
export type RunHeaderRecord = z.infer<typeof RunHeader>;
export type ModelEventRecord = z.infer<typeof ModelEvent>;
export type TrialRecord = z.infer<typeof Trial>;
