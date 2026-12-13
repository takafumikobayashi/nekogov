/**
 * 評価基盤の試験。推論は偽の接続先（固定の応答）とローカルの偽 Ollama サーバーで代用する。
 */
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  aggregate,
  checkJsonSchema,
  loadSuite,
  parseRunJsonl,
  renderMarkdown,
  renderPrompt,
  rescoreTrials,
  runBenchmark,
  sha256,
  unsupportedKeywords,
  type RunOptions,
  type Suite,
} from "../src/benchmark/index.ts";
import { OllamaProvider } from "../src/providers/ollama.ts";
import type { GenerateRequest, GenerateResult, LlmProvider } from "../src/providers/types.ts";
import type { MemorySnapshot, RunRecord, TrialRecord } from "../src/schemas/index.ts";

const ROOT = path.resolve(import.meta.dirname, "fixtures", "example-cat-surgery-subsidy");
const MANUAL = path.resolve(import.meta.dirname, "..", "results", "manual", "2026-12-13-graphrag-rule-engine");

let suite: Suite;
beforeAll(async () => {
  suite = await loadSuite(ROOT);
});

/** 偽の推論接続先。応答は (モデル, プロンプト) から決める。読み込み状態も真似る。 */
class FakeProvider implements LlmProvider {
  readonly name = "fake";
  loaded: string[] = [];
  unloadCalls: string[] = [];
  requests: GenerateRequest[] = [];
  private readonly respond: (req: GenerateRequest) => Partial<GenerateResult>;
  private readonly digests: Record<string, string>;
  constructor(
    respond: (req: GenerateRequest) => Partial<GenerateResult>,
    digests: Record<string, string> = { "m-small": "sha256:aaa", "m-large": "sha256:bbb" },
  ) {
    this.respond = respond;
    this.digests = digests;
  }
  async version() {
    return "0.0.0-fake";
  }
  async modelDigest(model: string) {
    return this.digests[model] ?? null;
  }
  async loadedModels() {
    return [...this.loaded];
  }
  async unload(model: string) {
    this.unloadCalls.push(model);
    this.loaded = this.loaded.filter((m) => m !== model);
  }
  async generate(req: GenerateRequest): Promise<GenerateResult> {
    this.requests.push(req);
    const cold = !this.loaded.includes(req.model);
    if (cold) this.loaded.push(req.model);
    return {
      error: null,
      response: null,
      done_reason: "stop",
      wall_ms: 10,
      total_duration_ns: cold ? 3e9 : 1e9,
      load_duration_ns: cold ? 2e9 : 1e7,
      prompt_eval_count: 100,
      prompt_eval_cached_count: 0,
      prompt_eval_duration_ns: 2e8,
      eval_count: 20,
      eval_duration_ns: 5e8,
      ...this.respond(req),
    };
  }
}

const memoryOk = async (): Promise<MemorySnapshot> => ({ at: "t", swap_used_mb: 100, swap_total_mb: 1024, free_percent: 40 });

function options(over: Partial<RunOptions> = {}): RunOptions {
  return {
    suite,
    datasetLabel: "fixture",
    runId: "test-run",
    models: ["m-small"],
    methodIds: null,
    caseIds: null,
    repeat: 1,
    options: { temperature: 0, num_predict: 256, num_ctx: 2048, think: false },
    minFreePercent: 10,
    ...over,
  };
}

async function run(opts: RunOptions, provider: LlmProvider | null, memory = memoryOk) {
  const records: RunRecord[] = [];
  const summary = await runBenchmark(opts, { provider, memory, write: (r) => void records.push(r) });
  const trials = records.filter((r): r is TrialRecord => r.type === "trial");
  return { summary, records, trials };
}

const caseText = (id: string) => suite.cases.find((c) => c.case_id === id)!.text;
const textOf = (prompt: string) => suite.cases.find((c) => prompt.trimEnd().endsWith(c.text))?.case_id;

describe("データの読み込み", () => {
  it("方式・ケース・ルールを揃え、内容が同じならハッシュも同じ", async () => {
    expect(suite.methods.map((m) => m.id)).toEqual(["pattern", "g5e-legacy", "values", "with-quote"]);
    expect(suite.cases).toHaveLength(19);
    expect((await loadSuite(ROOT)).hash).toBe(suite.hash);
  });

  it("G5-E の再現方式は、手動実験と同じプロンプトとスキーマを使う", async () => {
    const m = suite.methods.find((x) => x.id === "g5e-legacy")!;
    if (m.kind !== "llm") throw new Error();
    for (const [i, f] of ["g5e", "g5e2", "g5e3", "g5e4", "g5e5", "g5e6"].entries()) {
      const req = JSON.parse(await readFile(path.join(MANUAL, `test-${f}.json`), "utf8"));
      expect(renderPrompt(m.template, suite.rule, caseText(`e${i + 1}`))).toBe(req.prompt);
      expect(m.schema).toEqual(req.format);
    }
  });
});

describe("期待値の網羅", () => {
  it("申請者の事実が欠けたケースは読み込みでエラーにする", async () => {
    const { mkdtemp, cp, writeFile, rm } = await import("node:fs/promises");
    const os = await import("node:os");
    const tmp = await mkdtemp(path.join(os.tmpdir(), "nekogov-"));
    try {
      await cp(ROOT, tmp, { recursive: true });
      const c = { ...suite.cases[0]!, expected: { resides_in_city: true } };
      await writeFile(path.join(tmp, "extraction/cases-development.jsonl"), JSON.stringify(c) + "\n");
      await expect(loadSuite(tmp)).rejects.toThrow(/申請者の事実がない/);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  });

  it("記録済みの試行を、いまの期待値で採点し直せる（推論はしない）", async () => {
    // 期待値が3項目だけだった頃の記録を想定する
    const provider = new FakeProvider(() => ({
      response: JSON.stringify({ resides_in_city: true, applied_before_surgery: false, household_subsidized_count_this_year: 1, requested_count: 1 }),
    }));
    const { trials } = await run(options({ methodIds: ["values"], caseIds: ["e3"] }), provider);
    const old = trials.map((t) => ({
      ...t,
      scores: { resides_in_city: "correct", household_subsidized_count_this_year: "correct", requested_count: "correct" },
      exact: true,
      dangerous: false,
    }));
    const [re] = rescoreTrials(old, suite, sha256);
    expect(re!.scores!.applied_before_surgery).toBe("false_positive");
    expect(re!.dangerous).toBe(true);
    expect(() => rescoreTrials([{ ...old[0]!, text_hash: "sha256:x" }], suite, sha256)).toThrow(/原文が記録時と違う/);
  });
});

describe("プロンプト", () => {
  it("利用者の原文の中の {{facts}} などは展開しない", () => {
    const p = renderPrompt("{{facts}}\n---\n{{text}}", suite.rule, "本文{{facts}}{{text}}");
    expect(p.endsWith("---\n本文{{facts}}{{text}}")).toBe(true);
  });

  it("プロンプトは方式のテンプレート・ルール・原文だけで決まり、期待値を含まない", async () => {
    const provider = new FakeProvider(() => ({ response: "{}" }));
    await run(options({ methodIds: ["values"] }), provider);
    for (const req of provider.requests) {
      const id = textOf(req.prompt)!;
      const m = suite.methods.find((x) => x.id === "values")!;
      if (m.kind !== "llm") throw new Error();
      expect(req.prompt).toBe(renderPrompt(m.template, suite.rule, caseText(id)));
      expect(req.prompt).not.toContain("expected");
    }
  });
});

describe("実行", () => {
  it("パターン方式は推論なしで実行でき、repeat にかかわらず1回", async () => {
    const { summary, records, trials } = await run(options({ methodIds: ["pattern"], repeat: 3, models: [] }), null);
    expect(summary).toEqual({ trials: 19, aborted: false });
    expect(records[0]).toMatchObject({ type: "run", models: [], methods: ["pattern"] });
    expect(trials.every((t) => t.model === null && t.dangerous === false)).toBe(true);
  });

  it("手動実験の 0.8B の応答を返すと、報告書と同じ誤りを検出する", async () => {
    const recorded: Record<string, string> = {};
    for (const [i, f] of ["g5e", "g5e2", "g5e3", "g5e4", "g5e5", "g5e6"].entries()) {
      recorded[`e${i + 1}`] = JSON.parse(await readFile(path.join(MANUAL, `result-${f}.json`), "utf8")).response;
    }
    const provider = new FakeProvider((req) => ({ response: recorded[textOf(req.prompt)!]! }));
    const { trials } = await run(
      options({ methodIds: ["g5e-legacy"], caseIds: ["e1", "e2", "e3", "e4", "e5", "e6"] }),
      provider,
    );
    expect(trials.filter((t) => t.dangerous).map((t) => t.case_id)).toEqual(["e1", "e3", "e6"]);
    // 採点は方式の対象（頭数2項目）だけ
    expect(Object.keys(trials[0]!.scores!)).toEqual(["household_subsidized_count_this_year", "requested_count"]);
    const [g] = aggregate(trials);
    expect(g).toMatchObject({ trials: 6, exact: 2, dangerous: 3, schema_invalid: 0 });
    expect(g!.fields).toMatchObject({ correct: 5, correct_null: 1, wrong_value: 4, abstained: 2 });
  });

  it("失敗は段階別に記録し、採点しない。スキーマ違反は記録したうえで採点する", async () => {
    const byCase: Record<string, Partial<GenerateResult>> = {
      e1: { error: { stage: "http", message: "ECONNREFUSED" } },
      e2: { error: { stage: "timeout", message: "TimeoutError" } },
      e3: { response: '{"alreadySubsidizedCount": 1, ', done_reason: "length" },
      e4: { response: '{"alreadySubsidizedCount": null, "requestedCount": 0}' },
    };
    const provider = new FakeProvider((req) => byCase[textOf(req.prompt)!]!);
    const { trials } = await run(options({ methodIds: ["g5e-legacy"], caseIds: ["e1", "e2", "e3", "e4"] }), provider);
    expect(trials.map((t) => t.error?.stage ?? null)).toEqual(["http", "timeout", "parse", null]);
    expect(trials.slice(0, 3).every((t) => t.scores === null && t.exact === null)).toBe(true);
    expect(trials[3]!.schema_errors).toEqual(["$.requestedCount: 1 未満"]);
    expect(trials[3]!.scores).toEqual({ household_subsidized_count_this_year: "correct_null", requested_count: "rejected" });

    const [g] = aggregate(trials);
    expect(g).toMatchObject({ trials: 4, scored: 1, exact: 0, errors: { http: 1, timeout: 1, parse: 1 } });
  });

  it("モデルは開始前に読み込み済みのものを降ろし、最初の試行をコールド、以降をウォームとして記録する", async () => {
    const provider = new FakeProvider(() => ({ response: "{}" }));
    provider.loaded = ["other-model"];
    const { records, trials } = await run(
      options({ models: ["m-small", "m-large"], methodIds: ["g5e-legacy"], caseIds: ["e1", "e2"], repeat: 2 }),
      provider,
    );
    const events = records.filter((r) => r.type === "model").map((r) => `${r.model}:${r.event}:${r.unloaded.join("+")}`);
    expect(events).toEqual(["m-small:start:other-model", "m-small:end:m-small", "m-large:start:", "m-large:end:m-large"]);
    expect(trials.map((t) => `${t.model}#${t.iteration}${t.case_id}:${t.load_state}`)).toEqual([
      "m-small#1e1:cold",
      "m-small#1e2:warm",
      "m-small#2e1:warm",
      "m-small#2e2:warm",
      "m-large#1e1:cold",
      "m-large#1e2:warm",
      "m-large#2e1:warm",
      "m-large#2e2:warm",
    ]);
    expect(provider.loaded).toEqual([]);
  });

  it("空きメモリが基準を下回っていれば開始しない", async () => {
    const low = async () => ({ at: "t", swap_used_mb: 9000, swap_total_mb: 9216, free_percent: 5 });
    const { summary, records } = await run(options({ methodIds: ["g5e-legacy"] }), new FakeProvider(() => ({ response: "{}" })), low);
    expect(summary).toEqual({ trials: 0, aborted: true });
    expect(records.at(-1)).toMatchObject({ type: "model", event: "abort" });
  });

  it("実行中に空きメモリが減れば、その繰り返しの後で中断してモデルを降ろす", async () => {
    let calls = 0;
    const dropping = async () => ({ at: "t", swap_used_mb: 0, swap_total_mb: 0, free_percent: calls++ === 0 ? 40 : 5 });
    const provider = new FakeProvider(() => ({ response: "{}" }));
    const { summary, records } = await run(
      options({ models: ["m-small", "m-large"], methodIds: ["g5e-legacy"], caseIds: ["e1", "e2"], repeat: 3 }),
      provider,
      dropping,
    );
    expect(summary).toEqual({ trials: 2, aborted: true });
    expect(records.at(-1)).toMatchObject({ type: "model", model: "m-small", event: "abort" });
    expect(provider.loaded).toEqual([]);
  });

  it("モデルが見つからなければ開始しない", async () => {
    const { summary, records } = await run(options({ models: ["missing"], methodIds: ["g5e-legacy"] }), new FakeProvider(() => ({})));
    expect(summary.aborted).toBe(true);
    expect(records.at(-1)).toMatchObject({ event: "abort", note: expect.stringContaining("見つからない") });
  });

  it("存在しない方式・ケースの指定は例外にする", async () => {
    await expect(run(options({ methodIds: ["nope"] }), null)).rejects.toThrow(/方式が見つからない/);
    await expect(run(options({ caseIds: ["nope"], methodIds: ["pattern"] }), null)).rejects.toThrow(/ケースが見つからない/);
  });
});

describe("記録と集計", () => {
  it("記録は JSONL として読み戻せ、Markdown に集計できる。未実測は N/A", async () => {
    const provider = new FakeProvider(() => ({ response: '{"alreadySubsidizedCount": 1, "requestedCount": 1}' }));
    const { records } = await run(options({ methodIds: ["pattern", "g5e-legacy"], caseIds: ["e1", "e3"] }), provider);
    const jsonl = records.map((r) => JSON.stringify(r)).join("\n");
    const parsed = parseRunJsonl(jsonl);
    expect(parsed.trials).toHaveLength(4);
    const md = renderMarkdown(parsed);
    expect(md).toContain("| - | pattern | 2 |");
    expect(md).toContain("| m-small | g5e-legacy | 2 |");
    expect(md).toMatch(/\| - \| pattern \| 0 \| 0 \| N\/A \|/);
  });

  it("壊れた行は黙って捨てずに例外にする", () => {
    expect(() => parseRunJsonl('{"type":"trial"}')).toThrow(/input:1/);
  });
});

describe("JSON Schema の検査", () => {
  const schema = {
    type: "object",
    properties: { n: { type: ["integer", "null"], minimum: 1 }, s: { enum: ["a", null] } },
    required: ["n", "s"],
    additionalProperties: false,
  };

  it("型・範囲・必須・余分な項目・選択肢を検査する", () => {
    expect(checkJsonSchema(schema, { n: 1, s: "a" })).toEqual([]);
    expect(checkJsonSchema(schema, { n: null, s: null })).toEqual([]);
    expect(checkJsonSchema(schema, { n: 1.5, s: "a" })).toEqual(["$.n: 型が integer / null ではない"]);
    expect(checkJsonSchema(schema, { n: 0, s: "b", x: 1 })).toEqual([
      "$.n: 1 未満",
      "$.s: 許可された値（[\"a\",null]）ではない",
      "$.x: 定義にない項目",
    ]);
    expect(checkJsonSchema(schema, {})).toEqual(["$.n: 必須の項目がない", "$.s: 必須の項目がない"]);
  });

  it("対応しないキーワードは、検査したつもりにならないよう拒否する", () => {
    expect(unsupportedKeywords({ type: "object", properties: { a: { oneOf: [] } } })).toEqual(["$.a.oneOf"]);
    expect(unsupportedKeywords(schema)).toEqual([]);
  });
});

describe("Ollama の接続", () => {
  let server: Server;
  let url: string;
  let reply: (body: Record<string, unknown>) => { status: number; body: unknown; delayMs?: number };

  beforeAll(async () => {
    server = createServer((req, res) => {
      let data = "";
      req.on("data", (c) => (data += c));
      req.on("end", () => {
        const r = reply(data ? JSON.parse(data) : {});
        setTimeout(() => {
          res.writeHead(r.status, { "Content-Type": "application/json" });
          res.end(JSON.stringify(r.body));
        }, r.delayMs ?? 0);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const req: GenerateRequest = {
    model: "m",
    prompt: "p",
    format: { type: "object" },
    options: { temperature: 0, num_predict: 8, num_ctx: 2048 },
    think: false,
  };

  it("ループバック以外のアドレスには接続しない", () => {
    expect(() => new OllamaProvider({ baseUrl: "http://192.168.0.10:11434" })).toThrow(/ループバック/);
  });

  it("応答と計測値を読み、stream と context は送らない", async () => {
    let sent: Record<string, unknown> = {};
    reply = (body) => {
      sent = body;
      return {
        status: 200,
        body: { done: true, response: "{}", done_reason: "stop", total_duration: 5, load_duration: 1, eval_count: 3, eval_duration: 2 },
      };
    };
    const r = await new OllamaProvider({ baseUrl: url }).generate(req);
    expect(r).toMatchObject({ error: null, response: "{}", done_reason: "stop", total_duration_ns: 5, eval_count: 3 });
    expect(sent).toMatchObject({ stream: false, think: false, model: "m" });
    expect(sent).not.toHaveProperty("context");
  });

  it("API のエラーとタイムアウトを区別して返す", async () => {
    reply = () => ({ status: 404, body: { error: "model not found" } });
    expect((await new OllamaProvider({ baseUrl: url }).generate(req)).error).toMatchObject({ stage: "api" });
    reply = () => ({ status: 200, body: { done: true, response: "{}" }, delayMs: 300 });
    expect((await new OllamaProvider({ baseUrl: url, timeoutMs: 50 }).generate(req)).error).toMatchObject({ stage: "timeout" });
  });

  it("接続できなければ http の失敗として返す", async () => {
    const r = await new OllamaProvider({ baseUrl: "http://127.0.0.1:9" }).generate(req);
    expect(r.error?.stage).toBe("http");
  });
});
