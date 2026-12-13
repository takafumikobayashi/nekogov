import { describe, expect, it } from "vitest";
import {
  BenchmarkQuestion,
  Comparison,
  GraphEdge,
  GraphNode,
  Program,
  Rule,
  SourceDocument,
} from "../src/schemas/index.ts";
import { loadFixture } from "./helpers.ts";

const ds = await loadFixture();
const doc = ds.documents[0]!.data;
const program = ds.programs[0]!.data;
const edge = ds.edges[0]!.data;
const rule = ds.rules[0]!.data;
const question = ds.questions[0]!.data;

describe("SourceDocument", () => {
  it("例示データは通る", () => {
    expect(SourceDocument.safeParse(doc).success).toBe(true);
  });

  it("kebab-case でないIDは拒否する", () => {
    expect(SourceDocument.safeParse({ ...doc, document_id: "Doc_Example" }).success).toBe(false);
  });

  it("有効期間の逆転は拒否する", () => {
    const r = SourceDocument.safeParse({
      ...doc,
      effective_from: "2026-04-01",
      effective_to: "2025-03-31",
    });
    expect(r.success).toBe(false);
  });

  it("再配布可能でない文書に本文テキストは置けない", () => {
    const r = SourceDocument.safeParse({ ...doc, license_status: "unknown" });
    expect(r.success).toBe(false);
  });

  it("日付が不明なら null を許す（キー自体は必須）", () => {
    expect(SourceDocument.safeParse({ ...doc, published_at: null }).success).toBe(true);
    const { published_at: _omit, ...withoutKey } = doc;
    expect(SourceDocument.safeParse(withoutKey).success).toBe(false);
  });

  it("ハッシュ形式と http(s) 以外のURLを拒否する", () => {
    expect(SourceDocument.safeParse({ ...doc, content_hash: "md5:abc" }).success).toBe(false);
    expect(SourceDocument.safeParse({ ...doc, source_url: "ftp://example.org/x" }).success).toBe(false);
  });

  it("未知のプロパティは拒否する", () => {
    expect(SourceDocument.safeParse({ ...doc, extra: 1 }).success).toBe(false);
  });

  it("管轄コードは JP か6桁のみ", () => {
    expect(SourceDocument.safeParse({ ...doc, jurisdiction_code: "JP" }).success).toBe(true);
    expect(SourceDocument.safeParse({ ...doc, jurisdiction_code: "34" }).success).toBe(false);
  });
});

describe("Program", () => {
  it("根拠のない記述は拒否する", () => {
    const r = Program.safeParse({ ...program, conditions: [{ text: "根拠なし", evidence: [] }] });
    expect(r.success).toBe(false);
  });

  it("verified には last_checked_at が必要", () => {
    expect(Program.safeParse({ ...program, review_status: "verified" }).success).toBe(false);
    expect(
      Program.safeParse({ ...program, review_status: "verified", last_checked_at: "2026-12-09" })
        .success,
    ).toBe(true);
  });

  it("手続きの順序番号の重複を拒否する", () => {
    const step = program.procedure[0]!;
    expect(Program.safeParse({ ...program, procedure: [step, step] }).success).toBe(false);
  });
});

describe("Graph", () => {
  it("document ノードには document_id が必要", () => {
    const r = GraphNode.safeParse({
      id: "node-x",
      type: "document",
      label: "x",
      evidence: [],
      review_status: "unverified",
    });
    expect(r.success).toBe(false);
  });

  it("自己ループのエッジは拒否する", () => {
    expect(GraphEdge.safeParse({ ...edge, to: edge.from }).success).toBe(false);
  });

  it("未知のエッジ種別は拒否する", () => {
    expect(GraphEdge.safeParse({ ...edge, type: "RELATED_TO" }).success).toBe(false);
  });
});

describe("Rule", () => {
  it("入れ子の条件式を受け付ける", () => {
    const r = Rule.safeParse({
      ...rule,
      eligibility: {
        any: [
          { not: { id: "c-special", fact: "special_circumstances", op: "exists" } },
          { all: [{ id: "c-jurisdiction", fact: "jurisdiction_code", op: "in", value: ["999999"] }] },
        ],
      },
    });
    expect(r.success).toBe(true);
  });

  it("演算子と value の組み合わせを検査する", () => {
    expect(Comparison.safeParse({ id: "c", fact: "a", op: "exists", value: 1 }).success).toBe(false);
    expect(Comparison.safeParse({ id: "c", fact: "a", op: "eq" }).success).toBe(false);
    expect(Comparison.safeParse({ id: "c", fact: "a", op: "in", value: "x" }).success).toBe(false);
  });

  it("条件の id を必須にする", () => {
    expect(Comparison.safeParse({ fact: "a", op: "exists" }).success).toBe(false);
  });

  it("左辺は fact か sum のどちらか一方に限る", () => {
    expect(Comparison.safeParse({ id: "c", op: "eq", value: 1 }).success).toBe(false);
    expect(
      Comparison.safeParse({ id: "c", fact: "a", sum: ["a", "b"], op: "eq", value: 1 }).success,
    ).toBe(false);
    expect(Comparison.safeParse({ id: "c", sum: ["a", "b"], op: "lte", value: 2 }).success).toBe(true);
  });

  it("sum には数値の value と比較演算子だけを使える", () => {
    expect(Comparison.safeParse({ id: "c", sum: ["a", "b"], op: "lte", value: "2" }).success).toBe(false);
    expect(Comparison.safeParse({ id: "c", sum: ["a", "b"], op: "in", value: [1] }).success).toBe(false);
    expect(Comparison.safeParse({ id: "c", sum: ["a"], op: "lte", value: 2 }).success).toBe(false);
  });

  it("事実の制約は型に合うものだけを受け付ける", () => {
    const withFact = (f: object) => Rule.safeParse({ ...rule, facts: [...rule.facts, f] }).success;
    expect(withFact({ name: "n", description: "d", type: "number", integer: true, minimum: 0 })).toBe(true);
    expect(withFact({ name: "n", description: "d", type: "boolean", minimum: 0 })).toBe(false);
    expect(withFact({ name: "n", description: "d", type: "number", enum: ["a"] })).toBe(false);
    expect(withFact({ name: "n", description: "d", type: "number", minimum: 3, maximum: 1 })).toBe(false);
  });

  it("facts の重複を拒否する", () => {
    const f = rule.facts[0]!;
    expect(Rule.safeParse({ ...rule, facts: [f, f] }).success).toBe(false);
  });
});

describe("BenchmarkQuestion", () => {
  it("期待要素も保留条件もない質問は拒否する", () => {
    const r = BenchmarkQuestion.safeParse({
      ...question,
      expected_elements: [],
      abstain_conditions: [],
    });
    expect(r.success).toBe(false);
  });

  it("情報不足の質問には追加質問か保留条件が必要", () => {
    const r = BenchmarkQuestion.safeParse({
      ...question,
      category: "insufficient_info",
      acceptable_followups: [],
      abstain_conditions: [],
    });
    expect(r.success).toBe(false);
  });
});
