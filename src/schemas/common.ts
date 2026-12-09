import { z } from "zod";

/** データセット内の識別子。小文字英数字とハイフン（kebab-case）。 */
export const Id = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "IDは小文字英数字とハイフン（kebab-case）で記述する");

/** 日付（YYYY-MM-DD）。公開日・施行日など。 */
export const IsoDate = z.iso.date();

/** タイムゾーン付き日時。取得日時など。 */
export const IsoDateTime = z.iso.datetime({ offset: true });

/**
 * 管轄コード。国の共通制度は "JP"、地方公共団体は総務省の全国地方公共団体コード（6桁、検査数字付き）。
 * コードの値そのものは収集時に総務省の公表資料で確認する。
 */
export const JurisdictionCode = z
  .string()
  .regex(/^(JP|\d{6})$/, '管轄コードは "JP" または6桁の全国地方公共団体コード');

/**
 * 確認状態。
 * - unverified: 未確認（登録直後の既定値）
 * - ai_candidate: AIが抽出した候補。人間の確認前
 * - verified: 人間が原典で確認済み
 * - needs_recheck: 原典の変更などで再確認が必要
 * - rejected: 確認の結果、誤りと判断したもの
 */
export const ReviewStatus = z.enum([
  "unverified",
  "ai_candidate",
  "verified",
  "needs_recheck",
  "rejected",
]);

/** 根拠箇所。文書IDと、見出し・条項・ページなどの位置で特定する。 */
export const Evidence = z
  .object({
    document_id: Id,
    locator: z.string().min(1).describe("見出し、条項、項目名など根拠箇所を特定する記述"),
    page: z.number().int().positive().nullable().optional(),
    quote: z
      .string()
      .min(1)
      .max(200)
      .nullable()
      .optional()
      .describe("根拠の短い引用。転載条件の範囲内に限る"),
  })
  .strict();

/** 根拠付きの記述。制度データの各主張は必ず根拠を持つ。 */
export const Claim = z
  .object({
    text: z.string().min(1),
    evidence: z.array(Evidence).min(1),
  })
  .strict();

/** 初期スコープの分野。 */
export const ProgramCategory = z.enum([
  "microchip",
  "community_cat",
  "spay_neuter",
  "lost_and_found",
  "disaster",
]);

/** 有効期間の前後関係が正しいか。どちらかがnullなら判定しない。 */
export function isValidPeriod(v: {
  effective_from: string | null;
  effective_to: string | null;
}): boolean {
  return v.effective_from === null || v.effective_to === null || v.effective_from <= v.effective_to;
}

export const periodError = {
  message: "effective_from は effective_to 以前の日付にする",
  path: ["effective_to"],
};

export type Evidence = z.infer<typeof Evidence>;
export type Claim = z.infer<typeof Claim>;
export type ReviewStatus = z.infer<typeof ReviewStatus>;
