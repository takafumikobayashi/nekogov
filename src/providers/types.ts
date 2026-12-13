/** 推論の要求。履歴（context）は渡さず、1回ごとに独立させる。 */
export interface GenerateRequest {
  model: string;
  prompt: string;
  /** 構造化出力の JSON Schema。 */
  format: Record<string, unknown>;
  options: { temperature: number; num_predict: number; num_ctx: number; seed?: number };
  think: boolean;
}

/** 推論の結果。失敗も例外ではなく値として返し、記録できるようにする。 */
export interface GenerateResult {
  /** 失敗の段階。成功なら null。 */
  error: { stage: "http" | "api" | "timeout"; message: string } | null;
  response: string | null;
  done_reason: string | null;
  wall_ms: number;
  total_duration_ns: number | null;
  load_duration_ns: number | null;
  prompt_eval_count: number | null;
  prompt_eval_cached_count: number | null;
  prompt_eval_duration_ns: number | null;
  eval_count: number | null;
  eval_duration_ns: number | null;
}

export interface LlmProvider {
  readonly name: string;
  version(): Promise<string | null>;
  /** モデルの digest。取れなければ null。 */
  modelDigest(model: string): Promise<string | null>;
  /** いまメモリに読み込まれているモデル。 */
  loadedModels(): Promise<string[]>;
  /** モデルをメモリから降ろす。 */
  unload(model: string): Promise<void>;
  generate(req: GenerateRequest): Promise<GenerateResult>;
}
