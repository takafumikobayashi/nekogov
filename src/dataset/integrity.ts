import {
  collectFacts,
  type EdgeType,
  type Evidence,
  type NodeType,
  type ReviewStatus,
} from "../schemas/index.ts";
import type { Dataset, Issue } from "./types.ts";

/** エッジ種別ごとに許す始点・終点のノード種別。未指定は制約なし。 */
const EDGE_CONSTRAINTS: Partial<Record<EdgeType, { from?: NodeType[]; to?: NodeType[] }>> = {
  GROUNDED_IN: { to: ["law", "article", "document"] },
  ADMINISTERED_BY: { to: ["agency"] },
  APPLIES_IN: { to: ["jurisdiction"] },
  REQUIRES: { to: ["requirement", "required_document", "procedure"] },
  EXCEPTION_TO: { from: ["exception"] },
  PRECEDES: { from: ["procedure"], to: ["procedure"] },
  EVIDENCED_BY: { to: ["document"] },
};

/**
 * ファイルをまたぐ整合性を確認する。
 * スキーマ単体では確認できない、ID参照・重複・種別の組み合わせ・確認状態の矛盾を扱う。
 */
export function checkIntegrity(ds: Dataset): Issue[] {
  const issues: Issue[] = [];
  const error = (code: string, message: string, file: string) =>
    issues.push({ level: "error", code, message, file });
  const warn = (code: string, message: string, file: string) =>
    issues.push({ level: "warning", code, message, file });

  // --- IDの一意性（種別をまたいで一意にする） ---
  const seen = new Map<string, string>();
  const register = (id: string, file: string) => {
    const prev = seen.get(id);
    if (prev !== undefined) error("duplicate-id", `ID "${id}" が ${prev} と重複している`, file);
    else seen.set(id, file);
  };
  ds.documents.forEach((e) => register(e.data.document_id, e.file));
  ds.programs.forEach((e) => register(e.data.id, e.file));
  ds.nodes.forEach((e) => register(e.data.id, e.file));
  ds.edges.forEach((e) => register(e.data.id, e.file));
  ds.rules.forEach((e) => register(e.data.id, e.file));
  ds.questions.forEach((e) => register(e.data.question_id, e.file));

  const documents = new Map(ds.documents.map((e) => [e.data.document_id, e.data]));
  const nodes = new Map(ds.nodes.map((e) => [e.data.id, e.data]));
  const programs = new Set(ds.programs.map((e) => e.data.id));

  // --- 根拠の参照先 ---
  const checkEvidence = (
    evidence: readonly Evidence[],
    holderStatus: ReviewStatus,
    file: string,
  ) => {
    for (const ev of evidence) {
      const doc = documents.get(ev.document_id);
      if (doc === undefined) {
        error("missing-document", `根拠の文書 "${ev.document_id}" が登録されていない`, file);
      } else if (doc.review_status === "rejected") {
        error("rejected-source", `根拠の文書 "${ev.document_id}" は rejected`, file);
      } else if (holderStatus === "verified" && doc.review_status !== "verified") {
        warn(
          "unverified-source",
          `verified の項目が未確認の文書 "${ev.document_id}"（${doc.review_status}）を根拠にしている`,
          file,
        );
      }
    }
  };

  // --- 文書 ---
  for (const { file, data } of ds.documents) {
    if (data.supersedes !== null && !documents.has(data.supersedes)) {
      error("missing-document", `supersedes の文書 "${data.supersedes}" が登録されていない`, file);
    }
  }

  // --- 制度 ---
  for (const { file, data: p } of ds.programs) {
    const all = [
      ...p.evidence,
      ...[...p.target, ...p.conditions, ...p.benefits, ...p.procedure].flatMap((c) => c.evidence),
      ...p.contacts.flatMap((c) => c.evidence),
    ];
    checkEvidence(all, p.review_status, file);
  }

  // --- ノード ---
  for (const { file, data: n } of ds.nodes) {
    checkEvidence(n.evidence, n.review_status, file);
    if (n.document_id != null && !documents.has(n.document_id)) {
      error("missing-document", `document_id "${n.document_id}" が登録されていない`, file);
    }
  }

  // --- エッジ ---
  for (const { file, data: e } of ds.edges) {
    checkEvidence([e.evidence], e.review_status, file);
    const from = nodes.get(e.from);
    const to = nodes.get(e.to);
    if (from === undefined) error("missing-node", `始点ノード "${e.from}" がない`, file);
    if (to === undefined) error("missing-node", `終点ノード "${e.to}" がない`, file);
    if (from === undefined || to === undefined) continue;

    const c = EDGE_CONSTRAINTS[e.type];
    if (c?.from && !c.from.includes(from.type)) {
      error("edge-type", `${e.type} の始点に ${from.type} は使えない（許可: ${c.from.join(", ")}）`, file);
    }
    if (c?.to && !c.to.includes(to.type)) {
      error("edge-type", `${e.type} の終点に ${to.type} は使えない（許可: ${c.to.join(", ")}）`, file);
    }
    if (e.type === "SUPERSEDES" && from.type !== to.type) {
      error("edge-type", `SUPERSEDES は同じ種別のノード間に限る（${from.type} → ${to.type}）`, file);
    }
    if (
      e.review_status === "verified" &&
      (from.review_status !== "verified" || to.review_status !== "verified")
    ) {
      warn("unverified-node", "verified のエッジが未確認のノードを結んでいる", file);
    }
  }

  // --- ルール ---
  for (const { file, data: r } of ds.rules) {
    checkEvidence(r.evidence, r.review_status, file);
    if (!programs.has(r.program_id)) {
      error("missing-program", `program_id "${r.program_id}" が登録されていない`, file);
    }
    const declared = new Set(r.facts.map((f) => f.name));
    const used = new Set<string>();
    [r.eligibility, ...r.manual_review_when].forEach((c) => collectFacts(c, used));
    for (const name of used) {
      if (!declared.has(name)) error("undeclared-fact", `事実 "${name}" が facts に宣言されていない`, file);
    }
    for (const name of declared) {
      if (!used.has(name)) warn("unused-fact", `事実 "${name}" は条件で使われていない`, file);
    }
  }

  // --- 評価質問 ---
  for (const { file, data: q } of ds.questions) {
    checkEvidence(q.required_evidence, q.review_status, file);
  }

  return issues;
}
