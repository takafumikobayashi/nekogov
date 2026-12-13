import { mkdtemp, mkdir, writeFile, cp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkIntegrity } from "../src/dataset/integrity.ts";
import { loadDataset } from "../src/dataset/load.ts";
import { FIXTURE_ROOT, loadFixture } from "./helpers.ts";

const codes = (issues: { code: string; level: string }[], level = "error") =>
  issues.filter((i) => i.level === level).map((i) => i.code);

describe("checkIntegrity", () => {
  it("例示データセットは問題なし", async () => {
    expect(checkIntegrity(await loadFixture())).toEqual([]);
  });

  it("登録されていない文書を根拠にすると検出する", async () => {
    const ds = await loadFixture();
    ds.programs[0]!.data.evidence[0]!.document_id = "doc-missing";
    expect(codes(checkIntegrity(ds))).toContain("missing-document");
  });

  it("rejected の文書を根拠にすると検出する", async () => {
    const ds = await loadFixture();
    ds.documents[0]!.data.review_status = "rejected";
    expect(codes(checkIntegrity(ds))).toContain("rejected-source");
  });

  it("verified の項目が未確認の文書を根拠にすると警告する", async () => {
    const ds = await loadFixture();
    ds.programs[0]!.data.review_status = "verified";
    expect(codes(checkIntegrity(ds), "warning")).toContain("unverified-source");
  });

  it("種別をまたいだIDの重複を検出する", async () => {
    const ds = await loadFixture();
    ds.nodes[0]!.data.id = "program-example";
    expect(codes(checkIntegrity(ds))).toContain("duplicate-id");
  });

  it("存在しないノードへのエッジを検出する", async () => {
    const ds = await loadFixture();
    ds.edges[0]!.data.to = "node-missing";
    expect(codes(checkIntegrity(ds))).toContain("missing-node");
  });

  it("エッジ種別とノード種別の不整合を検出する", async () => {
    const ds = await loadFixture();
    // APPLIES_IN の終点は jurisdiction に限る
    ds.edges[0]!.data.to = "node-document-example";
    expect(codes(checkIntegrity(ds))).toContain("edge-type");
  });

  it("存在しない旧版を supersedes に指定すると検出する", async () => {
    const ds = await loadFixture();
    ds.documents[0]!.data.supersedes = "doc-old-missing";
    expect(codes(checkIntegrity(ds))).toContain("missing-document");
  });

  it("ルールの未登録制度・未宣言の事実を検出する", async () => {
    const ds = await loadFixture();
    const rule = ds.rules[0]!.data;
    rule.program_id = "program-missing";
    rule.manual_review_when.push({ id: "c-undeclared", fact: "undeclared_fact", op: "exists" });
    const found = codes(checkIntegrity(ds));
    expect(found).toContain("missing-program");
    expect(found).toContain("undeclared-fact");
  });

  it("ルール内の条件 id の重複と、演算子・値と事実の型の不一致を検出する", async () => {
    const ds = await loadFixture();
    const rule = ds.rules[0]!.data;
    rule.manual_review_when.push(
      { id: "jurisdiction", fact: "jurisdiction_code", op: "exists" },
      { id: "c-order-on-boolean", fact: "applied_before_surgery", op: "gt", value: 1 },
      { id: "c-value-type", fact: "applied_before_surgery", op: "eq", value: "true" },
      { id: "c-sum-of-strings", sum: ["jurisdiction_code", "applied_before_surgery"], op: "lte", value: 1 },
    );
    const issues = checkIntegrity(ds).filter((i) => i.level === "error");
    expect(codes(issues)).toContain("duplicate-condition-id");
    const typeErrors = issues.filter((i) => i.code === "condition-type").map((i) => i.message);
    expect(typeErrors.some((m) => m.includes("c-order-on-boolean"))).toBe(true);
    expect(typeErrors.some((m) => m.includes("c-value-type"))).toBe(true);
    expect(typeErrors.some((m) => m.includes("c-sum-of-strings"))).toBe(true);
  });

  it("評価質問の必須根拠が未登録なら検出する", async () => {
    const ds = await loadFixture();
    ds.questions[0]!.data.required_evidence[0]!.document_id = "doc-missing";
    expect(codes(checkIntegrity(ds))).toContain("missing-document");
  });
});

describe("loadDataset", () => {
  let tmp: string | undefined;
  afterEach(async () => {
    if (tmp) await rm(tmp, { recursive: true, force: true });
    tmp = undefined;
  });

  const copyFixture = async () => {
    tmp = await mkdtemp(path.join(os.tmpdir(), "nekogov-test-"));
    await cp(FIXTURE_ROOT, tmp, { recursive: true });
    return tmp;
  };

  it("空のディレクトリは0件として読める", async () => {
    tmp = await mkdtemp(path.join(os.tmpdir(), "nekogov-test-"));
    const { dataset, issues } = await loadDataset(tmp);
    expect(issues).toEqual([]);
    expect(dataset.documents).toEqual([]);
  });

  it("ファイル名とIDの不一致を検出する", async () => {
    const root = await copyFixture();
    await cp(
      path.join(root, "data/programs/program-example.json"),
      path.join(root, "data/programs/wrong-name.json"),
    );
    const { issues } = await loadDataset(root);
    expect(codes(issues)).toContain("filename");
  });

  it("split とディレクトリの不一致を検出する", async () => {
    const root = await copyFixture();
    await cp(
      path.join(root, "benchmarks/development/example.jsonl"),
      path.join(root, "benchmarks/evaluation/misplaced.jsonl"),
    );
    const { issues } = await loadDataset(root);
    expect(codes(issues)).toContain("split-mismatch");
  });

  it("壊れたJSONと本文テキストの欠落を検出する", async () => {
    const root = await copyFixture();
    await rm(path.join(root, "data/sources/text/doc-example-guide.md"));
    await mkdir(path.join(root, "data/rules"), { recursive: true });
    await writeFile(path.join(root, "data/rules/broken.json"), "{ not json");
    const found = codes((await loadDataset(root)).issues);
    expect(found).toContain("missing-text");
    expect(found).toContain("json");
  });
});
