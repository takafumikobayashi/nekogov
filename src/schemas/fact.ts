import { z } from "zod";
import { Id } from "./common.ts";
import { FactName } from "./rule.ts";

const Scalar = z.union([z.string(), z.number(), z.boolean()]);

/**
 * 利用者に関する事実の状態。
 * - missing:   言及がない、または安全に解釈できない（値を補わない）
 * - candidate: 抽出した候補。利用者の確認前で、ルールには渡さない
 * - confirmed: 利用者が入力・確認した値。ルールに渡すのはこれだけ
 * - conflict:  候補が食い違う。利用者に確認する
 * - invalid:   値はあったが事実の定義（型・範囲・選択肢）に合わない
 */
export const FactStatus = z.enum(["missing", "candidate", "confirmed", "conflict", "invalid"]);

/**
 * 値の出どころ。
 * - form:           利用者がフォームに直接入力した
 * - pattern:        パターン（正規表現・辞書）で抽出した
 * - llm:            LLM で抽出した
 * - user_confirmed: 候補を利用者が確認・訂正した
 */
export const FactSource = z.enum(["form", "pattern", "llm", "user_confirmed"]);

/** 利用者の原文の範囲。制度の資料やプロンプトではなく、利用者の入力だけを指す。 */
export const TextSpan = z
  .object({
    start: z.number().int().min(0),
    end: z.number().int().min(0),
    text: z.string().min(1),
  })
  .strict()
  .refine((s) => s.end - s.start === s.text.length, {
    message: "end - start は text の長さと一致させる",
    path: ["end"],
  });

export const UserFact = z
  .object({
    fact: FactName,
    status: FactStatus,
    value: Scalar.nullable(),
    evidence: TextSpan.nullable(),
    source: FactSource.nullable(),
    reason: z.string().min(1).nullable(),
    /** conflict のときの食い違う候補。 */
    candidates: z.array(Scalar).optional(),
    /** invalid のときの元の値（監査用）。判定には使わない。 */
    raw_value: z.unknown().optional(),
  })
  .strict()
  .refine((f) => (f.status === "candidate" || f.status === "confirmed") === (f.value !== null), {
    message: "candidate / confirmed のときだけ value を持つ",
    path: ["value"],
  })
  .refine((f) => f.status !== "conflict" || (f.candidates?.length ?? 0) >= 2, {
    message: "conflict には2つ以上の candidates が必要",
    path: ["candidates"],
  })
  .refine((f) => f.status !== "confirmed" || f.source === "form" || f.source === "user_confirmed", {
    message: "confirmed にできるのは、利用者が入力・確認した値だけ（pattern / llm の値は candidate）",
    path: ["source"],
  });

/**
 * 抽出の評価ケース。期待値（expected）は採点にだけ使い、抽出器やプロンプトには渡さない。
 * expected にない事実は採点しない。null は「原文から確定できない（正しくは missing）」を表す。
 */
export const ExtractionCase = z
  .object({
    case_id: Id,
    split: z.enum(["development", "evaluation"]),
    rule_id: Id,
    text: z.string().min(1).describe("利用者の入力（原文）"),
    expected: z.record(FactName, Scalar.nullable()),
    origin: z.string().min(1).nullable().describe("由来（報告書のケース ID など）"),
    note: z.string().min(1).nullable(),
  })
  .strict();

export type FactStatus = z.infer<typeof FactStatus>;
export type FactSource = z.infer<typeof FactSource>;
export type TextSpan = z.infer<typeof TextSpan>;
export type UserFact = z.infer<typeof UserFact>;
export type ExtractionCase = z.infer<typeof ExtractionCase>;
