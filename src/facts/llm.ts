import type { Rule, UserFact } from "../schemas/index.ts";
import { applicantFacts, fromExtractor, missingFact } from "./contract.ts";
import { locateQuote } from "./text.ts";

/**
 * LLM の構造化出力（JSON を解析したもの）を、事実の候補に変換する。
 * - values:     { 事実名: 値 }
 * - with_quote: { 事実名: { quote, value } }。quote は利用者の原文（userText）の中で照合する
 * keyMap は、出力のキー名がルールの事実名と違う場合（過去の手動実験など）の対応表。
 *
 * どの場合も confirmed にはしない。引用が原文に見つからない値は候補にもしない。
 * 引用が見つかっても、その引用が値を支持しているとは限らない（意味の検証は別に行う）。
 */
export function fromLlmOutput(
  rule: Rule,
  output: unknown,
  userText: string,
  variant: "values" | "with_quote",
  keyMap: Record<string, string> = {},
): UserFact[] {
  const obj = isRecord(output) ? output : {};
  const renamed: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) renamed[keyMap[k] ?? k] = v;

  return applicantFacts(rule).map((def) => {
    if (!(def.name in renamed)) return missingFact(def.name, "LLM の出力にない");
    const item = renamed[def.name];
    if (variant === "values") return fromExtractor(def, item, "llm", null, "引用なし");

    if (!isRecord(item)) return missingFact(def.name, "出力の形が { quote, value } ではない");
    const { quote, value } = item;
    if (value === null || value === undefined) return missingFact(def.name, null);
    if (typeof quote !== "string" || quote.trim() === "") {
      return { ...missingFact(def.name, "値に引用がない"), raw_value: value };
    }
    const loc = locateQuote(userText, quote);
    if (loc.status === "not_found") return { ...missingFact(def.name, "引用が原文にない"), raw_value: value };
    if (loc.status === "ambiguous") {
      return fromExtractor(def, value, "llm", null, `引用が原文の ${loc.count} か所に一致し、位置を特定できない`);
    }
    return fromExtractor(def, value, "llm", loc.span);
  });
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
