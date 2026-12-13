import { z } from "zod";
import { Evidence, Id, IsoDate, ReviewStatus, isValidPeriod, periodError } from "./common.ts";

/** 事実（入力条件）の名前。snake_case。 */
export const FactName = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, "事実名は snake_case で記述する");

const Scalar = z.union([z.string(), z.number(), z.boolean()]);

const COMPARISON_OPS = ["eq", "neq", "in", "not_in", "gt", "gte", "lt", "lte", "exists"] as const;
/** 数値の比較に使える演算子。sum の比較もこの範囲に限る。 */
export const ORDER_OPS: readonly string[] = ["gt", "gte", "lt", "lte"];

/**
 * 比較条件（条件式の葉）。
 * 左辺は1つの事実（fact）か、数値の事実の合計（sum）のどちらか。任意の式は書けない（許可リスト方式）。
 * id は判定結果から根拠条項へたどるためのもので、ルール内で一意にする。
 */
export const Comparison = z
  .object({
    id: Id,
    description: z.string().min(1).optional().describe("条件の説明。判定理由の表示に使う"),
    fact: FactName.optional(),
    sum: z.array(FactName).min(2).optional().describe("合計する数値の事実"),
    op: z.enum(COMPARISON_OPS),
    value: z.union([Scalar, z.array(Scalar)]).optional(),
    evidence: z.array(Evidence).min(1).optional().describe("この条件の根拠。省略時はルール全体の根拠"),
  })
  .strict()
  .refine((c) => (c.fact === undefined) !== (c.sum === undefined), {
    message: "左辺は fact か sum のどちらか一方を指定する",
    path: ["fact"],
  })
  .refine((c) => (c.op === "exists") === (c.value === undefined), {
    message: "exists 以外の演算子には value が必要で、exists には value を付けない",
    path: ["value"],
  })
  .refine((c) => !(c.op === "in" || c.op === "not_in") || Array.isArray(c.value), {
    message: "in / not_in の value は配列にする",
    path: ["value"],
  })
  .refine(
    (c) =>
      c.sum === undefined ||
      (["eq", "neq", ...ORDER_OPS].includes(c.op) && typeof c.value === "number"),
    { message: "sum には eq / neq / gt / gte / lt / lte と数値の value を使う", path: ["op"] },
  );

export type Comparison = z.infer<typeof Comparison>;
export type Condition =
  | Comparison
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };

/** 条件式。all / any / not で組み合わせる。評価は三値（真・偽・不明）で行う。 */
export const Condition: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    Comparison,
    z.object({ all: z.array(Condition).min(1) }).strict(),
    z.object({ any: z.array(Condition).min(1) }).strict(),
    z.object({ not: Condition }).strict(),
  ]),
);

/**
 * 事実の定義。値の検査（型・整数・範囲・選択肢）は評価器が入力ごとに行い、
 * 検査に通らない値は「不明」として扱う（不正な値で判定しない）。
 */
export const FactDefinition = z
  .object({
    name: FactName,
    description: z.string().min(1),
    type: z.enum(["string", "number", "boolean", "date"]),
    kind: z
      .enum(["applicant", "program_state"])
      .optional()
      .describe("applicant: 申請者に関する事実（既定）。program_state: 受付状況など制度側の状態で、利用者の文章からは抽出しない"),
    integer: z.boolean().optional().describe("number のとき整数に限る"),
    minimum: z.number().optional().describe("number の下限（含む）"),
    maximum: z.number().optional().describe("number の上限（含む）"),
    enum: z.array(z.string().min(1)).min(1).optional().describe("string の選択肢"),
  })
  .strict()
  .refine(
    (f) =>
      f.type === "number" ||
      (f.integer === undefined && f.minimum === undefined && f.maximum === undefined),
    { message: "integer / minimum / maximum は number の事実にだけ指定できる", path: ["type"] },
  )
  .refine((f) => f.type === "string" || f.enum === undefined, {
    message: "enum は string の事実にだけ指定できる",
    path: ["enum"],
  })
  .refine((f) => f.minimum === undefined || f.maximum === undefined || f.minimum <= f.maximum, {
    message: "minimum は maximum 以下にする",
    path: ["minimum"],
  });

/**
 * 業務ルール。原典に明示された条件を機械判定可能にしたもの（コンセプト4.3）。
 * 複雑な例外や裁量が必要な事項は manual_review_when で人間の判断に回す。
 */
export const Rule = z
  .object({
    id: Id,
    program_id: Id,
    description: z.string().min(1),
    facts: z.array(FactDefinition).min(1),
    eligibility: Condition,
    manual_review_when: z.array(Condition),
    evidence: z.array(Evidence).min(1),
    effective_from: IsoDate.nullable(),
    effective_to: IsoDate.nullable(),
    review_status: ReviewStatus,
  })
  .strict()
  .refine(isValidPeriod, periodError)
  .refine((r) => new Set(r.facts.map((f) => f.name)).size === r.facts.length, {
    message: "facts の name が重複している",
    path: ["facts"],
  });

/** ルール評価の結果。条件の不足（unknown）と不適格（ineligible）を区別する。 */
export const RuleOutcome = z.enum(["eligible", "ineligible", "unknown", "manual_review"]);

export const InvalidFact = z
  .object({ fact: FactName, reason: z.string().min(1) })
  .strict();

export const RuleResult = z
  .object({
    rule_id: Id,
    outcome: RuleOutcome,
    /** 判定を偽にした条件の id。 */
    failed_conditions: z.array(Id),
    /** 値が不明だった条件の id（判定に影響しなかったものも含む）。 */
    unknown_conditions: z.array(Id),
    /** 真になった manual_review_when の条件の id。 */
    manual_review_triggers: z.array(Id),
    /** 値がなかった事実。null・未入力。 */
    missing_facts: z.array(FactName),
    /** 値はあったが定義に合わず、不明として扱った事実。 */
    invalid_facts: z.array(InvalidFact),
    reasons: z.array(z.string()),
    evidence: z.array(Evidence),
  })
  .strict();

export type FactDefinition = z.infer<typeof FactDefinition>;
export type Rule = z.infer<typeof Rule>;
export type RuleOutcome = z.infer<typeof RuleOutcome>;
export type RuleResult = z.infer<typeof RuleResult>;

/** 条件式が参照する事実名を集める。 */
export function collectFacts(cond: Condition, out: Set<string> = new Set()): Set<string> {
  if ("all" in cond) cond.all.forEach((c) => collectFacts(c, out));
  else if ("any" in cond) cond.any.forEach((c) => collectFacts(c, out));
  else if ("not" in cond) collectFacts(cond.not, out);
  else if (cond.sum !== undefined) cond.sum.forEach((f) => out.add(f));
  else if (cond.fact !== undefined) out.add(cond.fact);
  return out;
}

/** 条件式の葉（比較条件）を順に集める。 */
export function collectComparisons(cond: Condition, out: Comparison[] = []): Comparison[] {
  if ("all" in cond) cond.all.forEach((c) => collectComparisons(c, out));
  else if ("any" in cond) cond.any.forEach((c) => collectComparisons(c, out));
  else if ("not" in cond) collectComparisons(cond.not, out);
  else out.push(cond);
  return out;
}

/** ISO 日付（YYYY-MM-DD）として正しいか。 */
export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && IsoDate.safeParse(v).success;
}

export interface RuleConsistencyError {
  code: "duplicate-condition-id" | "undeclared-fact" | "condition-type";
  message: string;
}

/**
 * ルール内の整合性（ファイル単体で分かるもの）を検査し、エラーの説明を返す。
 * 検証 CLI と評価器の両方が使う。評価器はエラーがあれば評価しない。
 * - 条件の id の重複
 * - 未宣言の事実の参照
 * - 演算子・value と事実の型の組み合わせ
 */
export function ruleConsistencyErrors(rule: Rule): RuleConsistencyError[] {
  const errors: RuleConsistencyError[] = [];
  const err = (code: RuleConsistencyError["code"], message: string) => errors.push({ code, message });
  const defs = new Map(rule.facts.map((f) => [f.name, f]));
  const conds = [rule.eligibility, ...rule.manual_review_when].flatMap((c) => collectComparisons(c));

  const ids = new Set<string>();
  for (const c of conds) {
    if (ids.has(c.id)) err("duplicate-condition-id", `条件 id "${c.id}" が重複している`);
    ids.add(c.id);
  }

  const valueMatches = (def: FactDefinition, v: unknown): boolean => {
    switch (def.type) {
      case "string":
        return typeof v === "string" && (def.enum === undefined || def.enum.includes(v));
      case "number":
        return typeof v === "number" && Number.isFinite(v);
      case "boolean":
        return typeof v === "boolean";
      case "date":
        return isIsoDate(v);
    }
  };

  for (const c of conds) {
    const names = c.sum ?? (c.fact !== undefined ? [c.fact] : []);
    const used = names.map((n) => defs.get(n));
    if (used.some((d) => d === undefined)) {
      const missing = names.filter((n) => !defs.has(n));
      err("undeclared-fact", `条件 "${c.id}": 事実 ${missing.map((n) => `"${n}"`).join(", ")} が facts に宣言されていない`);
      continue;
    }
    const facts = used as FactDefinition[];
    if (c.sum !== undefined) {
      const notNumber = facts.filter((d) => d.type !== "number");
      if (notNumber.length > 0) {
        err("condition-type", `条件 "${c.id}": sum には number の事実だけを使う（${notNumber.map((d) => d.name).join(", ")}）`);
      }
      continue;
    }
    const def = facts[0]!;
    if (ORDER_OPS.includes(c.op) && def.type !== "number" && def.type !== "date") {
      err("condition-type", `条件 "${c.id}": ${c.op} は number / date の事実にだけ使える（"${def.name}" は ${def.type}）`);
    }
    if (c.op === "exists") continue;
    const values = Array.isArray(c.value) ? c.value : [c.value];
    if (!values.every((v) => valueMatches(def, v))) {
      err("condition-type", `条件 "${c.id}": value が事実 "${def.name}"（${def.type}）の定義に合わない`);
    }
  }
  return errors;
}
