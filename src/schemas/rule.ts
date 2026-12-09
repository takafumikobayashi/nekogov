import { z } from "zod";
import { Evidence, Id, IsoDate, ReviewStatus, isValidPeriod, periodError } from "./common.ts";

/** 事実（入力条件）の名前。snake_case。 */
export const FactName = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, "事実名は snake_case で記述する");

const Scalar = z.union([z.string(), z.number(), z.boolean()]);

export const Comparison = z
  .object({
    fact: FactName,
    op: z.enum(["eq", "neq", "in", "not_in", "gt", "gte", "lt", "lte", "exists"]),
    value: z.union([Scalar, z.array(Scalar)]).optional(),
  })
  .strict()
  .refine((c) => (c.op === "exists") === (c.value === undefined), {
    message: "exists 以外の演算子には value が必要で、exists には value を付けない",
    path: ["value"],
  })
  .refine((c) => !(c.op === "in" || c.op === "not_in") || Array.isArray(c.value), {
    message: "in / not_in の value は配列にする",
    path: ["value"],
  });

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

export const FactDefinition = z
  .object({
    name: FactName,
    description: z.string().min(1),
    type: z.enum(["string", "number", "boolean", "date"]),
  })
  .strict();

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

export const RuleResult = z
  .object({
    rule_id: Id,
    outcome: RuleOutcome,
    missing_facts: z.array(FactName),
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
  else out.add(cond.fact);
  return out;
}
