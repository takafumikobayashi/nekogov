import { isIsoDate, type FactDefinition, type Rule } from "../schemas/index.ts";

/** 評価器に渡す事実の値。null・undefined は「値がない（未確認）」を表す。 */
export type FactInput = Record<string, unknown>;

export type FactValue = string | number | boolean;

/** 入力の検査結果。値は known（使える）、missing（ない）、invalid（定義に合わない）のいずれか。 */
export type FactState =
  | { status: "known"; value: FactValue }
  | { status: "missing" }
  | { status: "invalid"; reason: string };

/** 入力値を事実の定義に照らして検査する。0・false・空でない文字列は値として扱う。 */
export function checkFact(def: FactDefinition, raw: unknown): FactState {
  if (raw === null || raw === undefined) return { status: "missing" };
  const invalid = (reason: string): FactState => ({ status: "invalid", reason });

  switch (def.type) {
    case "boolean":
      return typeof raw === "boolean" ? { status: "known", value: raw } : invalid("真偽値ではない");

    case "string":
      if (typeof raw !== "string") return invalid("文字列ではない");
      if (raw.trim() === "") return invalid("空の文字列");
      if (def.enum !== undefined && !def.enum.includes(raw)) {
        return invalid(`選択肢（${def.enum.join(" / ")}）にない値`);
      }
      return { status: "known", value: raw };

    case "date":
      return isIsoDate(raw) ? { status: "known", value: raw } : invalid("YYYY-MM-DD の日付ではない");

    case "number":
      if (typeof raw !== "number" || !Number.isFinite(raw)) return invalid("有限の数値ではない");
      if (def.integer === true && !Number.isSafeInteger(raw)) return invalid("整数ではない");
      if (def.minimum !== undefined && raw < def.minimum) return invalid(`${def.minimum} 未満`);
      if (def.maximum !== undefined && raw > def.maximum) return invalid(`${def.maximum} を超える`);
      return { status: "known", value: raw };
  }
}

/**
 * ルールが宣言する全事実について入力を検査する。
 * 宣言されていない名前が入力にあれば例外にする（呼び出し側の誤りで、判定を続けると取り違えの原因になるため）。
 */
export function checkFacts(rule: Rule, input: FactInput): Map<string, FactState> {
  const defs = new Map(rule.facts.map((f) => [f.name, f]));
  const unknownNames = Object.keys(input).filter((k) => !defs.has(k));
  if (unknownNames.length > 0) {
    throw new Error(`ルール "${rule.id}" に宣言されていない事実が入力された: ${unknownNames.join(", ")}`);
  }
  const states = new Map<string, FactState>();
  for (const def of rule.facts) states.set(def.name, checkFact(def, input[def.name]));
  return states;
}
