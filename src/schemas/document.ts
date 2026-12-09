import { z } from "zod";
import {
  Id,
  IsoDate,
  IsoDateTime,
  JurisdictionCode,
  ReviewStatus,
  isValidPeriod,
  periodError,
} from "./common.ts";

export const DocumentType = z.enum([
  "law", // 法律・政令・省令
  "ordinance", // 条例
  "regulation", // 規則・要綱
  "guideline", // ガイドライン・通知
  "webpage", // 案内ページ
  "faq",
  "form", // 申請様式
  "other",
]);

/**
 * 原典の利用条件。
 * - unknown: 未確認（リポジトリに本文を含めない）
 * - redistributable: 再配布可。抽出テキストをリポジトリに含めてよい
 * - metadata_only: URL・ハッシュ・構造化情報のみ保持
 * - restricted: 利用制限あり。参照のみ
 */
export const LicenseStatus = z.enum(["unknown", "redistributable", "metadata_only", "restricted"]);

/** 原典の文書メタデータ。コンセプト4.1の管理項目に対応する。 */
export const SourceDocument = z
  .object({
    document_id: Id,
    title: z.string().min(1),
    source_url: z.url({ protocol: /^https?$/ }),
    publisher: z.string().min(1).describe("発行主体"),
    jurisdiction_code: JurisdictionCode,
    document_type: DocumentType,
    retrieved_at: IsoDateTime.describe("取得日時"),
    published_at: IsoDate.nullable().describe("公開日。不明ならnull"),
    effective_from: IsoDate.nullable().describe("施行・適用開始日。不明ならnull"),
    effective_to: IsoDate.nullable().describe("適用終了日。不明・現行ならnull"),
    version: z.string().min(1).nullable(),
    content_hash: z
      .string()
      .regex(/^sha256:[0-9a-f]{64}$/, 'content_hash は "sha256:" + 16進64桁')
      .nullable()
      .describe("取得した原典ファイルのハッシュ"),
    license_status: LicenseStatus,
    review_status: ReviewStatus,
    supersedes: Id.nullable().describe("この文書が置き換える旧版の document_id"),
    local_text_path: z
      .string()
      .regex(/^data\/sources\/text\/[^/]+\.md$/, "抽出テキストは data/sources/text/*.md に置く")
      .nullable()
      .describe("再配布可能な場合のみ、抽出テキストのリポジトリ内パス"),
    notes: z.string().nullable().optional(),
  })
  .strict()
  .refine(isValidPeriod, periodError)
  .refine((d) => d.local_text_path === null || d.license_status === "redistributable", {
    message: "本文テキストを置けるのは license_status が redistributable の文書だけ",
    path: ["local_text_path"],
  })
  .refine((d) => d.supersedes !== d.document_id, {
    message: "supersedes に自身の document_id は指定できない",
    path: ["supersedes"],
  });

export type SourceDocument = z.infer<typeof SourceDocument>;
