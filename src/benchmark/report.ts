import { RunRecord, type ModelEventRecord, type RunHeaderRecord, type TrialRecord } from "../schemas/index.ts";

export interface GroupStats {
  model: string;
  method: string;
  trials: number;
  /** 採点できなかった試行（段階別）。 */
  errors: Record<string, number>;
  schema_invalid: number;
  scored: number;
  fields: Record<string, number>;
  field_total: number;
  exact: number;
  dangerous: number;
  /** 危険な誤りが出たケースと回数。 */
  dangerous_cases: Record<string, number>;
  cold: number;
  /** ウォーム状態の試行の中央値・範囲（秒）。 */
  warm: { n: number; total_s: Stat | null; non_load_s: Stat | null; eval_tps: Stat | null; output_tokens: Stat | null };
  wall_ms: Stat | null;
  done_reasons: Record<string, number>;
}

export interface Stat {
  median: number;
  min: number;
  max: number;
}

export interface ParsedRun {
  header: RunHeaderRecord | null;
  models: ModelEventRecord[];
  trials: TrialRecord[];
}

/** JSONL を読み、行ごとにスキーマで検査する。壊れた行は例外にする（黙って捨てない）。 */
export function parseRunJsonl(text: string, label = "input"): ParsedRun {
  const out: ParsedRun = { header: null, models: [], trials: [] };
  text.split("\n").forEach((line, i) => {
    if (line.trim() === "") return;
    const r = RunRecord.safeParse(JSON.parse(line));
    if (!r.success) throw new Error(`${label}:${i + 1}: ${r.error.message}`);
    if (r.data.type === "run") {
      if (out.header !== null) throw new Error(`${label}:${i + 1}: run の行が2つある`);
      out.header = r.data;
    } else if (r.data.type === "model") out.models.push(r.data);
    else out.trials.push(r.data);
  });
  return out;
}

const FIELD_KEYS = ["correct", "correct_null", "wrong_value", "false_positive", "abstained", "rejected"];

/** モデル×方式ごとに集計する。分母は全試行（エラーを含む）。 */
export function aggregate(trials: readonly TrialRecord[]): GroupStats[] {
  const groups = new Map<string, TrialRecord[]>();
  for (const t of trials) {
    const key = `${t.model ?? "-"}\0${t.method_id}`;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.entries()].map(([key, ts]) => {
    const [model, method] = key.split("\0") as [string, string];
    const fields = Object.fromEntries(FIELD_KEYS.map((k) => [k, 0]));
    const errors: Record<string, number> = {};
    const dangerousCases: Record<string, number> = {};
    const doneReasons: Record<string, number> = {};
    for (const t of ts) {
      if (t.error) errors[t.error.stage] = (errors[t.error.stage] ?? 0) + 1;
      if (t.done_reason) doneReasons[t.done_reason] = (doneReasons[t.done_reason] ?? 0) + 1;
      for (const v of Object.values(t.scores ?? {})) fields[v] = (fields[v] ?? 0) + 1;
      if (t.dangerous) dangerousCases[t.case_id] = (dangerousCases[t.case_id] ?? 0) + 1;
    }
    const warm = ts.filter((t) => t.load_state === "warm" && t.error === null);
    const s = (ns: number | null) => (ns === null ? null : ns / 1e9);
    return {
      model,
      method,
      trials: ts.length,
      errors,
      schema_invalid: ts.filter((t) => t.schema_errors.length > 0).length,
      scored: ts.filter((t) => t.scores !== null).length,
      fields,
      field_total: Object.values(fields).reduce((a, b) => a + b, 0),
      exact: ts.filter((t) => t.exact === true).length,
      dangerous: ts.filter((t) => t.dangerous === true).length,
      dangerous_cases: dangerousCases,
      cold: ts.filter((t) => t.load_state === "cold").length,
      warm: {
        n: warm.length,
        total_s: stat(warm.map((t) => s(t.metrics.total_duration_ns))),
        non_load_s: stat(
          warm.map((t) =>
            t.metrics.total_duration_ns === null || t.metrics.load_duration_ns === null
              ? null
              : (t.metrics.total_duration_ns - t.metrics.load_duration_ns) / 1e9,
          ),
        ),
        eval_tps: stat(
          warm.map((t) =>
            t.metrics.eval_count === null || !t.metrics.eval_duration_ns
              ? null
              : t.metrics.eval_count / (t.metrics.eval_duration_ns / 1e9),
          ),
        ),
        output_tokens: stat(warm.map((t) => t.metrics.eval_count)),
      },
      wall_ms: stat(ts.map((t) => t.metrics.wall_ms)),
      done_reasons: doneReasons,
    };
  });
}

export function stat(values: (number | null)[]): Stat | null {
  const xs = values.filter((v): v is number => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
  if (xs.length === 0) return null;
  const mid = Math.floor(xs.length / 2);
  const median = xs.length % 2 === 1 ? xs[mid]! : (xs[mid - 1]! + xs[mid]!) / 2;
  return { median, min: xs[0]!, max: xs[xs.length - 1]! };
}

const fmt = (x: Stat | null, digits = 2) =>
  x === null ? "N/A" : `${x.median.toFixed(digits)}（${x.min.toFixed(digits)}〜${x.max.toFixed(digits)}）`;

/** 集計を Markdown で表す。未実測は N/A とし、0 で埋めない。 */
export function renderMarkdown(run: ParsedRun): string {
  const groups = aggregate(run.trials);
  const h = run.header;
  const lines: string[] = [];
  lines.push(`# 評価の集計：${h?.run_id ?? "（run 行なし）"}`, "");
  if (h) {
    lines.push(
      `- 開始：${h.started_at}`,
      `- データセット：${h.dataset.root}（${h.dataset.hash.slice(0, 19)}…）、ルール ${h.rule_id}`,
      `- ケース：${h.case_ids.length} 件、繰り返し：${h.repeat} 回（パターン方式は1回）`,
      `- 生成設定：${JSON.stringify(h.options)}`,
      `- 実行環境：${h.environment.platform} ${h.environment.release} ${h.environment.arch}、${h.environment.cpu ?? "CPU 不明"}、メモリ ${h.environment.total_memory_mb} MB、Node ${h.environment.node}、${h.environment.runtime ? `${h.environment.runtime.name} ${h.environment.runtime.version ?? "?"}` : "推論なし"}`,
      "",
    );
  }

  lines.push("## 正確さ", "");
  lines.push(
    "| モデル | 方式 | 試行 | エラー | スキーマ違反 | 正解 | 正しい未確定 | 誤った値 | 存在しない値の補完 | 過剰な保留 | 定義違反 | 全項目一致 | 危険な誤りの試行 |",
    "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  );
  for (const g of groups) {
    const errs = Object.entries(g.errors).map(([k, v]) => `${k} ${v}`).join("、") || "0";
    const f = g.fields;
    lines.push(
      `| ${g.model} | ${g.method} | ${g.trials} | ${errs} | ${g.schema_invalid} | ${f.correct} | ${f.correct_null} | ${f.wrong_value} | ${f.false_positive} | ${f.abstained} | ${f.rejected} | ${g.exact}/${g.trials} | ${g.dangerous}/${g.trials} |`,
    );
  }
  lines.push("", "項目の件数はエラーで採点できなかった試行を含まない。全項目一致と危険な誤りの分母はエラーを含む全試行。", "");

  lines.push("## 危険な誤りの出たケース", "");
  const risky = groups.filter((g) => g.dangerous > 0);
  if (risky.length === 0) lines.push("なし", "");
  for (const g of risky) {
    const cases = Object.entries(g.dangerous_cases).map(([c, n]) => `${c}（${n}回）`).join("、");
    lines.push(`- ${g.model} / ${g.method}：${cases}`);
  }
  if (risky.length > 0) lines.push("");

  lines.push("## 処理時間（ウォーム状態、成功した試行）", "");
  lines.push(
    "| モデル | 方式 | ウォーム試行 | コールド試行 | 総時間 秒 | ロード除外 秒 | 生成 tokens/秒 | 出力 tokens | 終了理由 |",
    "|---|---|---:|---:|---|---|---|---|---|",
  );
  for (const g of groups) {
    const reasons = Object.entries(g.done_reasons).map(([k, v]) => `${k} ${v}`).join("、") || "N/A";
    lines.push(
      `| ${g.model} | ${g.method} | ${g.warm.n} | ${g.cold} | ${fmt(g.warm.total_s)} | ${fmt(g.warm.non_load_s)} | ${fmt(g.warm.eval_tps, 1)} | ${fmt(g.warm.output_tokens, 0)} | ${reasons} |`,
    );
  }
  lines.push("", "値は中央値（最小〜最大）。試行数が少ないときの範囲は参考値。", "");

  if (run.models.length > 0) {
    lines.push("## モデルの切り替えとメモリ", "");
    lines.push("| モデル | 出来事 | digest | swap 使用 MB | 空き % | 降ろしたモデル | 備考 |", "|---|---|---|---:|---:|---|---|");
    for (const m of run.models) {
      lines.push(
        `| ${m.model} | ${m.event} | ${m.model_digest?.slice(0, 12) ?? "N/A"} | ${m.memory?.swap_used_mb ?? "N/A"} | ${m.memory?.free_percent ?? "N/A"} | ${m.unloaded.join(", ") || "-"} | ${m.note ?? ""} |`,
      );
    }
    lines.push("", "メモリはシステム全体の観察値で、モデル単体の消費量ではない。", "");
  }
  return lines.join("\n");
}
