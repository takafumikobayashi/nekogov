import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadDataset } from "../dataset/load.ts";
import { PatternSet, applicantFacts, extractionSchema, patternSetErrors } from "../facts/index.ts";
import { ExtractionCase, MethodSet, type ExtractionMethod, type Rule } from "../schemas/index.ts";
import { unsupportedKeywords } from "./json-schema-check.ts";

export type ResolvedMethod =
  | { id: string; kind: "pattern"; description: string; patterns: PatternSet; hash: string }
  | {
      id: string;
      kind: "llm";
      description: string;
      template: string;
      schema: Record<string, unknown>;
      variant: "values" | "with_quote";
      keyMap: Record<string, string>;
      facts: string[] | null;
      promptHash: string;
      schemaHash: string;
    };

export interface Suite {
  root: string;
  rule: Rule;
  cases: ExtractionCase[];
  methods: ResolvedMethod[];
  /** 方式・プロンプト・スキーマ・ケース・ルール・パターンを合わせたハッシュ。データの版の識別に使う。 */
  hash: string;
}

export const sha256 = (s: string) => `sha256:${createHash("sha256").update(s).digest("hex")}`;

/**
 * データセットの extraction/methods.json を読み、評価に必要なものを揃える。
 * 不整合（ルールがない、プロンプトに {{text}} がない、対応しないスキーマなど）は例外にする。
 */
export async function loadSuite(root: string): Promise<Suite> {
  const { dataset, issues } = await loadDataset(root);
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length > 0) throw new Error(`データセットにエラーがある: ${JSON.stringify(errors)}`);

  const dir = path.join(root, "extraction");
  const read = (rel: string) => readFile(path.join(dir, rel), "utf8");
  const hashed: string[] = [];
  const readHashed = async (rel: string) => {
    const s = await read(rel);
    hashed.push(`${rel}\n${s}`);
    return s;
  };

  const set = MethodSet.parse(JSON.parse(await readHashed("methods.json")));
  const rule = dataset.rules.find((e) => e.data.id === set.rule_id)?.data;
  if (rule === undefined) throw new Error(`ルール ${set.rule_id} がデータセットにない`);
  hashed.push(`rule\n${JSON.stringify(rule)}`);

  const cases = (await readHashed(set.cases))
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l, i) => {
      const r = ExtractionCase.safeParse(JSON.parse(l));
      if (!r.success) throw new Error(`${set.cases}:${i + 1}: ${r.error.message}`);
      return r.data;
    });
  const wrongRule = cases.filter((c) => c.rule_id !== rule.id).map((c) => c.case_id);
  if (wrongRule.length > 0) throw new Error(`ルールの違うケースがある: ${wrongRule.join(", ")}`);
  // 期待値が申請者の事実を網羅していないと、採点されない項目の誤りが集計に表れない
  const applicant = applicantFacts(rule).map((f) => f.name);
  for (const c of cases) {
    const missing = applicant.filter((f) => !(f in c.expected));
    const extra = Object.keys(c.expected).filter((f) => !applicant.includes(f));
    if (missing.length > 0) throw new Error(`ケース ${c.case_id} の期待値に申請者の事実がない: ${missing.join(", ")}（記載がなければ null にする）`);
    if (extra.length > 0) throw new Error(`ケース ${c.case_id} の期待値に申請者の事実でない項目がある: ${extra.join(", ")}`);
  }
  const ids = cases.map((c) => c.case_id);
  if (new Set(ids).size !== ids.length) throw new Error("case_id が重複している");

  const methods: ResolvedMethod[] = [];
  for (const m of set.methods) methods.push(await resolveMethod(m, rule, readHashed));
  const methodIds = methods.map((m) => m.id);
  if (new Set(methodIds).size !== methodIds.length) throw new Error("方式の id が重複している");

  return { root, rule, cases, methods, hash: sha256(hashed.join("\n\0\n")) };
}

async function resolveMethod(
  m: ExtractionMethod,
  rule: Rule,
  read: (rel: string) => Promise<string>,
): Promise<ResolvedMethod> {
  if (m.kind === "pattern") {
    const raw = await read(m.patterns);
    const patterns = PatternSet.parse(JSON.parse(raw));
    const errs = patternSetErrors(patterns, rule);
    if (errs.length > 0) throw new Error(`方式 ${m.id}: ${errs.join(" / ")}`);
    return { id: m.id, kind: "pattern", description: m.description, patterns, hash: sha256(raw) };
  }

  const template = await read(m.prompt);
  if (!template.includes("{{text}}")) throw new Error(`方式 ${m.id}: プロンプトに {{text}} がない`);
  const schema =
    "file" in m.schema
      ? (JSON.parse(await read(m.schema.file)) as Record<string, unknown>)
      : extractionSchema(rule, m.schema.generate);
  const unsupported = unsupportedKeywords(schema);
  if (unsupported.length > 0) throw new Error(`方式 ${m.id}: 検査できないスキーマのキーワード ${unsupported.join(", ")}`);
  const declared = new Set(rule.facts.map((f) => f.name));
  const unknownFacts = [...(m.facts ?? []), ...Object.values(m.key_map ?? {})].filter((f) => !declared.has(f));
  if (unknownFacts.length > 0) throw new Error(`方式 ${m.id}: ルールにない事実 ${unknownFacts.join(", ")}`);

  return {
    id: m.id,
    kind: "llm",
    description: m.description,
    template,
    schema,
    variant: m.variant,
    keyMap: m.key_map ?? {},
    facts: m.facts ?? null,
    promptHash: sha256(template),
    schemaHash: sha256(JSON.stringify(schema)),
  };
}
