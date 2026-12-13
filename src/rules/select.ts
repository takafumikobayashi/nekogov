import { isIsoDate, type Rule } from "../schemas/index.ts";

export type RuleSelection =
  | { status: "selected"; rule: Rule }
  | { status: "none" }
  | { status: "ambiguous"; rules: Rule[] };

/**
 * 制度と基準日から、適用するルールの版を1つ選ぶ。
 * - 基準日は呼び出し側が明示する（「今日」を暗黙に使うと再現できないため）。
 * - rejected のルールは選ばない。有効期間の null は「その側に制限なし」として扱う。
 * - 該当が複数あれば ambiguous を返し、どれかを推測で選ばない。
 * verified でないルールも選ばれる。確定した案内に使ってよいかは呼び出し側が review_status で判断する。
 */
export function selectRule(rules: readonly Rule[], programId: string, asOf: string): RuleSelection {
  if (!isIsoDate(asOf)) throw new Error(`基準日は YYYY-MM-DD で指定する: ${asOf}`);
  const matched = rules.filter(
    (r) =>
      r.program_id === programId &&
      r.review_status !== "rejected" &&
      (r.effective_from === null || r.effective_from <= asOf) &&
      (r.effective_to === null || asOf <= r.effective_to),
  );
  if (matched.length === 0) return { status: "none" };
  if (matched.length > 1) return { status: "ambiguous", rules: matched };
  return { status: "selected", rule: matched[0]! };
}
