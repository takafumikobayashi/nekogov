import type { GenerateRequest, GenerateResult, LlmProvider } from "./types.ts";

export const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";

/**
 * Ollama のローカル API（/api/generate など）を fetch で呼ぶ。
 * - 既定ではループバックのアドレスだけを受け付ける（推論 API を外部に向けない）。
 * - stream は使わず、context（会話の履歴）も渡さない。
 * - HTTP の失敗・API のエラー・タイムアウトは例外にせず、結果の error に入れて返す。
 * localhost で動くことは、外部への通信がないことの証明ではない（閉域の確認は別に行う）。
 */
export class OllamaProvider implements LlmProvider {
  readonly name = "ollama";
  readonly baseUrl: string;
  readonly timeoutMs: number;

  constructor(opts: { baseUrl?: string; timeoutMs?: number; allowRemote?: boolean } = {}) {
    this.baseUrl = (opts.baseUrl ?? DEFAULT_OLLAMA_URL).replace(/\/+$/, "");
    this.timeoutMs = opts.timeoutMs ?? 120_000;
    const host = new URL(this.baseUrl).hostname;
    if (!opts.allowRemote && !["127.0.0.1", "localhost", "[::1]", "::1"].includes(host)) {
      throw new Error(`ループバック以外の Ollama には接続しない: ${this.baseUrl}`);
    }
  }

  async version(): Promise<string | null> {
    const body = await this.getJson("/api/version");
    return typeof body?.version === "string" ? body.version : null;
  }

  async modelDigest(model: string): Promise<string | null> {
    const body = await this.getJson("/api/tags");
    const models = Array.isArray(body?.models) ? (body.models as Record<string, unknown>[]) : [];
    const found = models.find((m) => m.name === model || m.model === model);
    return typeof found?.digest === "string" ? found.digest : null;
  }

  async loadedModels(): Promise<string[]> {
    const body = await this.getJson("/api/ps");
    const models = Array.isArray(body?.models) ? (body.models as Record<string, unknown>[]) : [];
    return models.map((m) => String(m.name ?? m.model));
  }

  async unload(model: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, keep_alive: 0 }),
      signal: AbortSignal.timeout(30_000),
    });
    await res.text();
    if (!res.ok) throw new Error(`モデルを降ろせなかった: ${model}（HTTP ${res.status}）`);
  }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const started = performance.now();
    const result = (partial: Partial<GenerateResult>): GenerateResult => ({
      error: null,
      response: null,
      done_reason: null,
      wall_ms: performance.now() - started,
      total_duration_ns: null,
      load_duration_ns: null,
      prompt_eval_count: null,
      prompt_eval_cached_count: null,
      prompt_eval_duration_ns: null,
      eval_count: null,
      eval_duration_ns: null,
      ...partial,
    });

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: req.model,
          prompt: req.prompt,
          format: req.format,
          options: req.options,
          think: req.think,
          stream: false,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (e) {
      const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return result({ error: { stage: timeout ? "timeout" : "http", message: String(e) } });
    }

    let body: Record<string, unknown>;
    try {
      body = (await res.json()) as Record<string, unknown>;
    } catch (e) {
      return result({ error: { stage: "http", message: `HTTP ${res.status}: 応答が JSON ではない（${String(e)}）` } });
    }
    if (!res.ok || typeof body.error === "string") {
      return result({ error: { stage: "api", message: `HTTP ${res.status}: ${String(body.error ?? "")}` } });
    }

    const num = (k: string) => (typeof body[k] === "number" ? (body[k] as number) : null);
    return result({
      response: typeof body.response === "string" ? body.response : null,
      done_reason: typeof body.done_reason === "string" ? body.done_reason : null,
      error:
        body.done === true && typeof body.response === "string"
          ? null
          : { stage: "api", message: "done が true でないか、response が文字列でない" },
      total_duration_ns: num("total_duration"),
      load_duration_ns: num("load_duration"),
      prompt_eval_count: num("prompt_eval_count"),
      prompt_eval_cached_count: num("prompt_eval_cached_count"),
      prompt_eval_duration_ns: num("prompt_eval_duration"),
      eval_count: num("eval_count"),
      eval_duration_ns: num("eval_duration"),
    });
  }

  private async getJson(pathname: string): Promise<Record<string, unknown> | null> {
    try {
      const res = await fetch(`${this.baseUrl}${pathname}`, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      return (await res.json()) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
