import { z } from "zod";
import {
  Claim,
  Evidence,
  Id,
  IsoDate,
  JurisdictionCode,
  ProgramCategory,
  ReviewStatus,
  isValidPeriod,
  periodError,
} from "./common.ts";

export const Contact = z
  .object({
    name: z.string().min(1).describe("窓口名"),
    department: z.string().min(1).nullable(),
    url: z.url({ protocol: /^https?$/ }).nullable(),
    phone: z.string().min(1).nullable(),
    evidence: z.array(Evidence).min(1),
  })
  .strict();

export const ProcedureStep = Claim.extend({
  order: z.number().int().positive(),
}).strict();

/**
 * 制度。正規化した行政知識の単位。
 * 対象・条件・内容・手続きの各記述は根拠付き（Claim）で持つ。
 * 金額の計算や適格性の判定はここではなく業務ルール（rules）で行う。
 */
export const Program = z
  .object({
    id: Id,
    name: z.string().min(1),
    category: ProgramCategory,
    jurisdiction_code: JurisdictionCode,
    administering_agency: z.string().min(1).describe("所管・実施機関名"),
    summary: z.string().min(1),
    target: z.array(Claim).describe("対象者・対象猫"),
    conditions: z.array(Claim).describe("要件・例外"),
    benefits: z.array(Claim).describe("支援内容（金額などは原典どおりに記載）"),
    procedure: z.array(ProcedureStep),
    contacts: z.array(Contact),
    fiscal_year: z.number().int().min(2000).max(2100).nullable().describe("年度。年度制でなければnull"),
    effective_from: IsoDate.nullable(),
    effective_to: IsoDate.nullable(),
    evidence: z.array(Evidence).min(1).describe("制度全体の主な根拠"),
    review_status: ReviewStatus,
    last_checked_at: IsoDate.nullable().describe("人間が原典と照合した日"),
    notes: z.string().nullable().optional(),
  })
  .strict()
  .refine(isValidPeriod, periodError)
  .refine((p) => p.review_status !== "verified" || p.last_checked_at !== null, {
    message: "verified の制度には last_checked_at が必要",
    path: ["last_checked_at"],
  })
  .refine(
    (p) => new Set(p.procedure.map((s) => s.order)).size === p.procedure.length,
    { message: "procedure の order が重複している", path: ["procedure"] },
  );

export type Program = z.infer<typeof Program>;
