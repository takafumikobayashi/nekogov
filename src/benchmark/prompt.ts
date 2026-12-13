import { applicantFacts } from "../facts/index.ts";
import type { FactDefinition, Rule } from "../schemas/index.ts";

/** 事実1つの説明行。型と制約をことばで添える。 */
export function describeFact(def: FactDefinition): string {
  const hints: string[] = [];
  switch (def.type) {
    case "boolean":
      hints.push("true / false");
      break;
    case "number":
      hints.push(def.integer === true ? "整数" : "数値");
      if (def.minimum !== undefined) hints.push(`${def.minimum} 以上`);
      if (def.maximum !== undefined) hints.push(`${def.maximum} 以下`);
      break;
    case "string":
      if (def.enum !== undefined) hints.push(def.enum.join(" / "));
      break;
    case "date":
      hints.push("YYYY-MM-DD");
      break;
  }
  return `- ${def.name}：${def.description}（${hints.join("、")}）`;
}

/**
 * プロンプトを組み立てる。入力は、テンプレート・ルールの事実の定義・利用者の原文だけ。
 * 評価ケースの期待値はこの関数に渡らないので、プロンプトに混ざらない。
 */
export function renderPrompt(template: string, rule: Rule, userText: string): string {
  const facts = applicantFacts(rule).map(describeFact).join("\n");
  // 置き換えた後の文字列を再び置き換えない（原文に {{facts}} などが含まれていても展開しない）
  return template.replace(/\{\{(text|facts)\}\}/g, (_, key: string) => (key === "text" ? userText : facts));
}
