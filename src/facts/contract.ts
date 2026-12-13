import type { FactDefinition, Rule, TextSpan, UserFact } from "../schemas/index.ts";
import { checkFact, type FactInput, type FactValue } from "../rules/index.ts";

/** 申請者に関する事実（利用者の文章から抽出・確認するもの）だけを返す。 */
export function applicantFacts(rule: Rule): FactDefinition[] {
  return rule.facts.filter((f) => (f.kind ?? "applicant") === "applicant");
}

export function missingFact(fact: string, reason: string | null = null, evidence: TextSpan | null = null): UserFact {
  return { fact, status: "missing", value: null, evidence, source: null, reason };
}

/**
 * フォームに利用者が直接入力した値。定義に合えば confirmed、合わなければ invalid。
 * 空欄（null・undefined）は missing。
 */
export function fromForm(def: FactDefinition, raw: unknown): UserFact {
  const state = checkFact(def, raw);
  if (state.status === "missing") return missingFact(def.name, "未入力");
  if (state.status === "invalid") return invalidFact(def.name, raw, state.reason, "form");
  return { fact: def.name, status: "confirmed", value: state.value, evidence: null, source: "form", reason: null };
}

/**
 * 抽出器（pattern / llm）が出した値を候補にする。定義に合わなければ invalid。
 * 抽出した値は、根拠の引用があっても confirmed にはしない。
 */
export function fromExtractor(
  def: FactDefinition,
  raw: unknown,
  source: "pattern" | "llm",
  evidence: TextSpan | null,
  reason: string | null = null,
): UserFact {
  const state = checkFact(def, raw);
  if (state.status === "missing") return missingFact(def.name, reason, evidence);
  if (state.status === "invalid") return invalidFact(def.name, raw, state.reason, source);
  return { fact: def.name, status: "candidate", value: state.value, evidence, source, reason };
}

/**
 * 利用者が候補を確認・訂正した値を confirmed にする。
 * value を省略すると候補の値をそのまま確認したものとして扱う。
 * 訂正後の値も定義で検査し、合わなければ invalid のままにする。
 */
export function confirmFact(def: FactDefinition, fact: UserFact, value?: unknown): UserFact {
  if (fact.fact !== def.name) throw new Error(`事実の名前が一致しない: ${fact.fact} / ${def.name}`);
  const raw = value === undefined ? fact.value : value;
  const state = checkFact(def, raw);
  if (state.status === "missing") return missingFact(def.name, "確認できなかった");
  if (state.status === "invalid") return invalidFact(def.name, raw, state.reason, "user_confirmed");
  const keepEvidence = value === undefined || value === fact.value;
  return {
    fact: def.name,
    status: "confirmed",
    value: state.value,
    evidence: keepEvidence ? fact.evidence : null,
    source: "user_confirmed",
    reason: null,
  };
}

/**
 * ルールの評価器に渡す入力を作る。confirmed の事実だけを値として渡し、それ以外は null（未確認）にする。
 * 制度側の状態（program_state）は利用者の事実から作らないので、別途 programState で渡す。
 */
export function toRuleInput(
  rule: Rule,
  facts: readonly UserFact[],
  programState: Record<string, FactValue | null> = {},
): FactInput {
  const input: FactInput = {};
  const byName = new Map(facts.map((f) => [f.fact, f]));
  for (const def of rule.facts) {
    if ((def.kind ?? "applicant") === "program_state") {
      input[def.name] = programState[def.name] ?? null;
      continue;
    }
    const f = byName.get(def.name);
    input[def.name] = f?.status === "confirmed" ? f.value : null;
  }
  return input;
}

function invalidFact(fact: string, raw: unknown, reason: string, source: UserFact["source"]): UserFact {
  return { fact, status: "invalid", value: null, evidence: null, source, reason, raw_value: raw };
}
