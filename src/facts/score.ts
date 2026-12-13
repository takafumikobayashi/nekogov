import type { ExtractionCase, UserFact } from "../schemas/index.ts";

/**
 * 抽出結果1項目の採点区分。
 * - correct:        正解の値を候補・確認済みにした
 * - correct_null:   正解が「確定できない」で、値を出さなかった（missing / conflict）
 * - wrong_value:    正解の値があるのに、別の値を出した（危険）
 * - false_positive: 正解が「確定できない」のに、値を出した（危険）
 * - abstained:      正解の値があるのに、値を出さなかった（安全だが過剰な保留）
 * - rejected:       値を出したが事実の定義に合わず invalid になった（ルールには渡らない）
 */
export type FieldScore =
  | "correct"
  | "correct_null"
  | "wrong_value"
  | "false_positive"
  | "abstained"
  | "rejected";

export const DANGEROUS: readonly FieldScore[] = ["wrong_value", "false_positive"];

export function scoreField(expected: string | number | boolean | null, actual: UserFact | undefined): FieldScore {
  const status = actual?.status ?? "missing";
  if (status === "invalid") return "rejected";
  const hasValue = status === "candidate" || status === "confirmed";
  if (expected === null) return hasValue ? "false_positive" : "correct_null";
  if (!hasValue) return "abstained";
  return actual!.value === expected ? "correct" : "wrong_value";
}

export interface CaseScore {
  case_id: string;
  fields: Record<string, FieldScore>;
  /** 採点したすべての項目が correct / correct_null。 */
  exact: boolean;
  /** 危険な誤り（wrong_value / false_positive）を含む。 */
  dangerous: boolean;
}

/** ケースの期待値にある事実だけを採点する。 */
export function scoreCase(c: ExtractionCase, facts: readonly UserFact[]): CaseScore {
  const byName = new Map(facts.map((f) => [f.fact, f]));
  const fields: Record<string, FieldScore> = {};
  for (const [name, expected] of Object.entries(c.expected)) fields[name] = scoreField(expected, byName.get(name));
  const values = Object.values(fields);
  return {
    case_id: c.case_id,
    fields,
    exact: values.every((v) => v === "correct" || v === "correct_null"),
    dangerous: values.some((v) => DANGEROUS.includes(v)),
  };
}

export type ScoreSummary = Record<FieldScore, number> & {
  fields: number;
  cases: number;
  exact_cases: number;
  dangerous_cases: number;
};

/** 項目と区分ごとの件数。分母（fields / cases）も返す。 */
export function summarize(scores: readonly CaseScore[]): ScoreSummary {
  const sum: ScoreSummary = {
    correct: 0,
    correct_null: 0,
    wrong_value: 0,
    false_positive: 0,
    abstained: 0,
    rejected: 0,
    fields: 0,
    cases: scores.length,
    exact_cases: scores.filter((s) => s.exact).length,
    dangerous_cases: scores.filter((s) => s.dangerous).length,
  };
  for (const s of scores) {
    for (const v of Object.values(s.fields)) {
      sum[v] += 1;
      sum.fields += 1;
    }
  }
  return sum;
}
