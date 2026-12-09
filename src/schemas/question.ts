import { z } from "zod";
import { Evidence, Id, IsoDate, JurisdictionCode, ReviewStatus } from "./common.ts";

export const QuestionCategory = z.enum([
  "factual", // 制度の有無・内容
  "jurisdiction", // 管轄・窓口
  "temporal", // 時点・版
  "eligibility", // 条件・適格性
  "procedure", // 手続きの順序
  "comparison", // 地域・制度間の比較
  "insufficient_info", // 情報不足（追加質問・保留が期待される）
]);

export const QuestionSplit = z.enum(["development", "evaluation"]);

/**
 * 評価質問と正解（コンセプト7.2）。
 * benchmarks/{development,evaluation}/*.jsonl に1行1問で置く。
 * 正解データはRAGの検索対象に含めない。
 */
export const BenchmarkQuestion = z
  .object({
    question_id: Id,
    split: QuestionSplit,
    question: z.string().min(1),
    as_of: IsoDate.nullable().describe("想定時点"),
    jurisdiction_code: JurisdictionCode.nullable(),
    input_conditions: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
    expected_elements: z.array(z.string().min(1)).describe("回答に含まれるべき要素"),
    required_evidence: z.array(Evidence).describe("必須根拠文書と箇所"),
    acceptable_followups: z.array(z.string().min(1)).describe("許容される追加質問"),
    abstain_conditions: z.array(z.string().min(1)).describe("回答を保留すべき条件"),
    forbidden_answers: z.array(z.string().min(1)).describe("禁止すべき誤回答"),
    category: QuestionCategory,
    review_status: ReviewStatus,
    notes: z.string().nullable().optional(),
  })
  .strict()
  .refine(
    (q) =>
      q.category === "insufficient_info" ||
      q.expected_elements.length > 0 ||
      q.abstain_conditions.length > 0,
    {
      message: "expected_elements か abstain_conditions の少なくとも一方が必要",
      path: ["expected_elements"],
    },
  )
  .refine(
    (q) =>
      q.category !== "insufficient_info" ||
      q.acceptable_followups.length > 0 ||
      q.abstain_conditions.length > 0,
    {
      message: "insufficient_info の質問には追加質問か保留条件が必要",
      path: ["acceptable_followups"],
    },
  );

export type BenchmarkQuestion = z.infer<typeof BenchmarkQuestion>;
