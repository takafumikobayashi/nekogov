import type { TrialRecord } from "../schemas/index.ts";
import { score } from "./runner.ts";
import type { Suite } from "./suite.ts";

/**
 * 記録済みの試行を、いまのケースの期待値で採点し直す（推論はやり直さない）。
 * 抽出した事実（facts）は記録に残っているので、期待値を直したときに使う。
 * - エラーで採点しなかった試行はそのまま
 * - 原文（text_hash）が変わったケースや、なくなったケース・方式は例外にする（別のデータで採点しないため）
 */
export function rescoreTrials(trials: readonly TrialRecord[], suite: Suite, hashText: (s: string) => string): TrialRecord[] {
  return trials.map((t) => {
    if (t.scores === null) return t;
    const c = suite.cases.find((x) => x.case_id === t.case_id);
    if (c === undefined) throw new Error(`ケース ${t.case_id} がいまのデータにない`);
    if (hashText(c.text) !== t.text_hash) throw new Error(`ケース ${t.case_id} の原文が記録時と違う`);
    const m = suite.methods.find((x) => x.id === t.method_id);
    if (m === undefined) throw new Error(`方式 ${t.method_id} がいまのデータにない`);
    return { ...t, ...score(c, t.facts, m.kind === "llm" ? m.facts : null) };
  });
}
