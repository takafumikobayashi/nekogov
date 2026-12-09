import { z } from "zod";
import {
  Evidence,
  Id,
  IsoDate,
  JurisdictionCode,
  ReviewStatus,
  isValidPeriod,
  periodError,
} from "./common.ts";

export const NodeType = z.enum([
  "law", // 法令
  "article", // 条項
  "agency", // 行政機関
  "jurisdiction", // 地域
  "program", // 制度
  "applicant_class", // 対象者区分
  "cat_class", // 対象猫区分
  "requirement", // 要件
  "exception", // 例外
  "procedure", // 手続き
  "required_document", // 必要書類
  "contact_point", // 窓口
  "document", // 文書
  "program_version", // 制度の版
]);

export const EdgeType = z.enum([
  "GROUNDED_IN", // 根拠（法的な根拠関係）
  "ADMINISTERED_BY", // 所管
  "APPLIES_IN", // 対象地域
  "EXCLUDES", // 除外
  "REQUIRES", // 要件
  "EXCEPTION_TO", // 例外
  "PRECEDES", // 手続き順序
  "SUPERSEDES", // 改正
  "EVIDENCED_BY", // 出典
]);

export const GraphNode = z
  .object({
    id: Id,
    type: NodeType,
    label: z.string().min(1),
    jurisdiction_code: JurisdictionCode.nullable().optional(),
    /** document ノードが表す原典。type が document のときに指定する。 */
    document_id: Id.nullable().optional(),
    evidence: z.array(Evidence),
    review_status: ReviewStatus,
  })
  .strict()
  .refine((n) => n.type !== "document" || (n.document_id ?? null) !== null, {
    message: "document ノードには document_id が必要",
    path: ["document_id"],
  });

/** 関係。各エッジは根拠箇所・有効期間・確認状態を持つ（コンセプト4.2）。 */
export const GraphEdge = z
  .object({
    id: Id,
    from: Id,
    type: EdgeType,
    to: Id,
    evidence: Evidence,
    effective_from: IsoDate.nullable(),
    effective_to: IsoDate.nullable(),
    review_status: ReviewStatus,
    note: z.string().nullable().optional(),
  })
  .strict()
  .refine(isValidPeriod, periodError)
  .refine((e) => e.from !== e.to, { message: "自己ループのエッジは作らない", path: ["to"] });

export type NodeType = z.infer<typeof NodeType>;
export type EdgeType = z.infer<typeof EdgeType>;
export type GraphNode = z.infer<typeof GraphNode>;
export type GraphEdge = z.infer<typeof GraphEdge>;
