import {
  collectComparisons,
  ruleConsistencyErrors,
  type Comparison,
  type Condition,
  type Evidence,
  type Rule,
  type RuleResult,
} from "../schemas/index.ts";
import { checkFacts, type FactInput, type FactState, type FactValue } from "./facts.ts";

/** 三値論理の値。 */
export type Truth = "true" | "false" | "unknown";

/**
 * 業務ルールを確認済みの事実で評価する。
 *
 * 結果の決め方（上から順に適用）:
 * 1. manual_review_when のいずれかが真 → manual_review
 *    （人の判断を要する事情は、不成立の判定も覆し得るため最優先にする）
 * 2. eligibility が偽 → ineligible。ただし manual_review_when に不明が残れば unknown
 * 3. eligibility が真で manual_review_when がすべて偽 → eligible
 * 4. それ以外 → unknown
 *
 * 確認済みの必要条件が不成立なら、他の事実が不明でも ineligible を返す。
 * 値がない事実・定義に合わない事実は「不明」として扱い、推測で補わない。
 * 制度の正式な決定ではなく、記載された条件に照らした機械的な判定である。
 */
export function evaluateRule(rule: Rule, input: FactInput): RuleResult {
  const errors = ruleConsistencyErrors(rule);
  if (errors.length > 0) {
    throw new Error(`ルール "${rule.id}" に不整合がある: ${errors.map((e) => e.message).join(" / ")}`);
  }
  const facts = checkFacts(rule, input);
  const truths = new Map<Condition, Truth>();
  const truthOf = (c: Condition): Truth => evaluateCondition(c, facts, truths);

  const eligibility = truthOf(rule.eligibility);
  const reviewTruths = rule.manual_review_when.map((c) => ({ cond: c, truth: truthOf(c) }));
  const triggered = reviewTruths.filter((r) => r.truth === "true");
  const reviewUnknown = reviewTruths.some((r) => r.truth === "unknown");

  let outcome: RuleResult["outcome"];
  if (triggered.length > 0) outcome = "manual_review";
  else if (eligibility === "false") outcome = reviewUnknown ? "unknown" : "ineligible";
  else if (eligibility === "true" && !reviewUnknown) outcome = "eligible";
  else outcome = "unknown";

  const failed = eligibility === "false" ? explain(rule.eligibility, "false", truths) : [];
  const triggers = triggered.flatMap((r) => explain(r.cond, "true", truths));
  const allLeaves = [rule.eligibility, ...rule.manual_review_when].flatMap((c) => collectComparisons(c));
  const unknownLeaves = allLeaves.filter((c) => truths.get(c) === "unknown");

  const missing: string[] = [];
  const invalid: RuleResult["invalid_facts"] = [];
  for (const name of uniq(unknownLeaves.flatMap(factsOf))) {
    const state = facts.get(name)!;
    if (state.status === "missing") missing.push(name);
    else if (state.status === "invalid") invalid.push({ fact: name, reason: state.reason });
  }

  const reasons = [
    ...triggers.map((c) => `人の判断が必要: ${describe(c)}`),
    ...failed.map((c) => `条件を満たさない: ${describe(c)}`),
    ...missing.map((f) => `未確認の事実: ${f}`),
    ...invalid.map((f) => `値が不正なため不明として扱った事実: ${f.fact}（${f.reason}）`),
  ];

  const decisive = outcome === "manual_review" ? triggers : outcome === "ineligible" ? failed : [];
  const evidenceSource =
    outcome === "eligible" ? collectComparisons(rule.eligibility) : decisive;
  const evidence = uniqEvidence([
    ...evidenceSource.flatMap((c) => c.evidence ?? rule.evidence),
    ...(evidenceSource.length === 0 ? rule.evidence : []),
  ]);

  return {
    rule_id: rule.id,
    outcome,
    failed_conditions: uniq(failed.map((c) => c.id)),
    unknown_conditions: uniq(unknownLeaves.map((c) => c.id)),
    manual_review_triggers: uniq(triggers.map((c) => c.id)),
    missing_facts: missing,
    invalid_facts: invalid,
    reasons,
    evidence,
  };
}

/** 条件式を三値で評価する。各ノード（部分式・葉）の値を truths に記録する。 */
export function evaluateCondition(
  cond: Condition,
  facts: Map<string, FactState>,
  truths: Map<Condition, Truth> = new Map(),
): Truth {
  const t = (() => {
    if ("all" in cond) {
      // 子をすべて評価する（理由と不足事実を漏れなく集めるため、短絡しない）
      const ts = cond.all.map((c) => evaluateCondition(c, facts, truths));
      return ts.includes("false") ? "false" : ts.includes("unknown") ? "unknown" : "true";
    }
    if ("any" in cond) {
      const ts = cond.any.map((c) => evaluateCondition(c, facts, truths));
      return ts.includes("true") ? "true" : ts.includes("unknown") ? "unknown" : "false";
    }
    if ("not" in cond) return negate(evaluateCondition(cond.not, facts, truths));
    return evaluateComparison(cond, facts);
  })();
  truths.set(cond, t);
  return t;
}

function negate(t: Truth): Truth {
  return t === "true" ? "false" : t === "false" ? "true" : "unknown";
}

function evaluateComparison(c: Comparison, facts: Map<string, FactState>): Truth {
  if (c.sum !== undefined) {
    const states = c.sum.map((n) => facts.get(n)!);
    if (states.some((s) => s.status !== "known")) return "unknown";
    const total = states.reduce((acc, s) => acc + (s as { value: number }).value, 0);
    if (!Number.isFinite(total)) return "unknown";
    return compare(total, c.op, c.value);
  }
  const state = facts.get(c.fact!)!;
  if (c.op === "exists") {
    return state.status === "known" ? "true" : state.status === "missing" ? "false" : "unknown";
  }
  if (state.status !== "known") return "unknown";
  return compare(state.value, c.op, c.value);
}

function compare(left: FactValue, op: Comparison["op"], right: Comparison["value"]): Truth {
  const result = (() => {
    switch (op) {
      case "eq":
        return left === right;
      case "neq":
        return left !== right;
      case "in":
        return (right as FactValue[]).includes(left);
      case "not_in":
        return !(right as FactValue[]).includes(left);
      // number どうし、または YYYY-MM-DD の文字列どうし（辞書順が日付順と一致する）
      case "gt":
        return left > (right as FactValue);
      case "gte":
        return left >= (right as FactValue);
      case "lt":
        return left < (right as FactValue);
      case "lte":
        return left <= (right as FactValue);
      case "exists":
        return true;
    }
  })();
  return result ? "true" : "false";
}

/**
 * 条件式が target の値になった原因の葉を返す。
 * all が偽 → 偽の子、any が偽 → すべての子、not → 中身を反転した値の原因、など。
 */
function explain(cond: Condition, target: Truth, truths: Map<Condition, Truth>): Comparison[] {
  if ("all" in cond || "any" in cond) {
    const children = "all" in cond ? cond.all : cond.any;
    const everyChild = ("all" in cond && target === "true") || ("any" in cond && target === "false");
    const picked = everyChild ? children : children.filter((c) => truths.get(c) === target);
    return picked.flatMap((c) => explain(c, target, truths));
  }
  if ("not" in cond) return explain(cond.not, negate(target), truths);
  return truths.get(cond) === target ? [cond] : [];
}

function factsOf(c: Comparison): string[] {
  return c.sum ?? [c.fact!];
}

function describe(c: Comparison): string {
  if (c.description !== undefined) return `${c.description}（${c.id}）`;
  const left = c.sum !== undefined ? `${c.sum.join(" + ")}` : c.fact!;
  const right = c.value === undefined ? "" : ` ${JSON.stringify(c.value)}`;
  return `${left} ${c.op}${right}（${c.id}）`;
}

function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

function uniqEvidence(xs: Evidence[]): Evidence[] {
  const seen = new Set<string>();
  return xs.filter((e) => {
    const key = JSON.stringify([e.document_id, e.locator, e.page ?? null]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
