/**
 * 利用者の事実の契約と、LLM を使わない抽出の基準（R6）の試験。
 * 架空の助成制度（tests/fixtures/example-cat-surgery-subsidy）を使う。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadDataset } from "../src/dataset/load.ts";
import {
  PatternSet,
  confirmFact,
  extractWithPatterns,
  extractionSchema,
  formFields,
  fromExtractor,
  fromForm,
  fromLlmOutput,
  locateQuote,
  parseJapaneseInteger,
  patternSetErrors,
  scoreCase,
  spanMatches,
  splitSentences,
  summarize,
  toRuleInput,
} from "../src/facts/index.ts";
import { evaluateRule } from "../src/rules/index.ts";
import { ExtractionCase, UserFact, type FactDefinition, type Rule } from "../src/schemas/index.ts";

const ROOT = path.resolve(import.meta.dirname, "fixtures", "example-cat-surgery-subsidy");
const MANUAL = path.resolve(import.meta.dirname, "..", "results", "manual", "2026-12-13-graphrag-rule-engine");

let rule: Rule;
let patterns: PatternSet;
let cases: ExtractionCase[];
const def = (name: string): FactDefinition => rule.facts.find((f) => f.name === name)!;
const caseById = (id: string) => cases.find((c) => c.case_id === id)!;

beforeAll(async () => {
  const { dataset, issues } = await loadDataset(ROOT);
  if (issues.length > 0) throw new Error(JSON.stringify(issues));
  rule = dataset.rules.find((e) => e.data.id.endsWith("-v1"))!.data;
  patterns = PatternSet.parse(JSON.parse(await readFile(path.join(ROOT, "extraction/patterns-v1.json"), "utf8")));
  const lines = (await readFile(path.join(ROOT, "extraction/cases-development.jsonl"), "utf8")).trim().split("\n");
  cases = lines.map((l) => ExtractionCase.parse(JSON.parse(l)));
});

describe("UserFact スキーマ", () => {
  const base = { fact: "requested_count", evidence: null, reason: null };

  it("pattern / llm の値は confirmed にできない", () => {
    for (const source of ["pattern", "llm"] as const) {
      expect(UserFact.safeParse({ ...base, status: "confirmed", value: 1, source }).success).toBe(false);
    }
    expect(UserFact.safeParse({ ...base, status: "confirmed", value: 1, source: "form" }).success).toBe(true);
  });

  it("missing は値を持たず、candidate は値を持つ", () => {
    expect(UserFact.safeParse({ ...base, status: "missing", value: 1, source: null }).success).toBe(false);
    expect(UserFact.safeParse({ ...base, status: "candidate", value: null, source: "llm" }).success).toBe(false);
  });

  it("引用の範囲は長さが合わなければ拒否する", () => {
    const evidence = { start: 0, end: 3, text: "市内" };
    expect(UserFact.safeParse({ ...base, status: "missing", value: null, source: null, evidence }).success).toBe(false);
  });
});

describe("事実の入力と確認", () => {
  it("フォームの入力は confirmed。0 は値、空欄は missing、範囲外は invalid", () => {
    const d = def("household_subsidized_count_this_year");
    expect(fromForm(d, 0)).toMatchObject({ status: "confirmed", value: 0, source: "form" });
    expect(fromForm(d, null)).toMatchObject({ status: "missing", value: null });
    expect(fromForm(d, -1)).toMatchObject({ status: "invalid", raw_value: -1 });
  });

  it("抽出器の値は candidate 止まり", () => {
    expect(fromExtractor(def("requested_count"), 1, "llm", null)).toMatchObject({ status: "candidate", source: "llm" });
  });

  it("利用者が候補を確認すると confirmed、訂正すると新しい値で confirmed（引用は外す）", () => {
    const span = { start: 0, end: 2, text: "1匹" };
    const cand = fromExtractor(def("requested_count"), 2, "llm", span);
    expect(confirmFact(def("requested_count"), cand)).toMatchObject({ status: "confirmed", value: 2, evidence: span });
    const fixed = confirmFact(def("requested_count"), cand, 1);
    expect(fixed).toMatchObject({ status: "confirmed", value: 1, source: "user_confirmed", evidence: null });
    expect(confirmFact(def("requested_count"), cand, 0).status).toBe("invalid");
  });

  it("ルールには confirmed の値だけを渡し、制度側の状態は別に渡す", () => {
    const facts = [
      fromForm(def("resides_in_city"), true),
      fromExtractor(def("requested_count"), 1, "pattern", null),
    ];
    expect(toRuleInput(rule, facts, { accepting_applications: true })).toEqual({
      resides_in_city: true,
      cat_kept_by_applicant: null,
      applied_before_surgery: null,
      household_subsidized_count_this_year: null,
      requested_count: null,
      accepting_applications: true,
    });
  });

  it("制度側の状態は、利用者の事実として渡しても使わない", () => {
    const forged = { fact: "accepting_applications", status: "confirmed", value: true, evidence: null, source: "form", reason: null } as const;
    expect(toRuleInput(rule, [forged]).accepting_applications).toBeNull();
  });
});

describe("ルールの定義から生成するもの", () => {
  it("LLM の抽出スキーマは申請者の事実だけで、null を許し、制約を引き継ぐ", () => {
    const schema = extractionSchema(rule) as { properties: Record<string, Record<string, unknown>>; required: string[] };
    expect(Object.keys(schema.properties)).toEqual([
      "resides_in_city",
      "cat_kept_by_applicant",
      "applied_before_surgery",
      "household_subsidized_count_this_year",
      "requested_count",
    ]);
    expect(schema.required).toEqual(Object.keys(schema.properties));
    expect(schema.properties.requested_count).toMatchObject({ type: ["integer", "null"], minimum: 1 });
    expect(schema.properties.resides_in_city).toMatchObject({ type: ["boolean", "null"] });
  });

  it("引用付きの抽出スキーマは事実ごとに quote と value を持つ", () => {
    const schema = extractionSchema(rule, "with_quote") as { properties: Record<string, { required: string[] }> };
    expect(schema.properties.requested_count!.required).toEqual(["quote", "value"]);
  });

  it("フォームの項目は型に合った入力方法で、既定値を持たない", () => {
    const fields = formFields(rule);
    expect(fields.map((f) => f.input)).toEqual(["yes_no", "yes_no", "yes_no", "integer", "integer"]);
    expect(fields.find((f) => f.name === "requested_count")).toMatchObject({ min: 1 });
    expect(fields.every((f) => !("default" in f))).toBe(true);
  });
});

describe("原文の扱い", () => {
  it("文に分け、原文中の位置を保つ", () => {
    const text = "市内に住んでいます。来週、手術を受けますか？\n予定です";
    const ss = splitSentences(text);
    expect(ss.map((s) => s.text)).toEqual(["市内に住んでいます。", "来週、手術を受けますか？", "予定です"]);
    for (const s of ss) expect(text.slice(s.start, s.end)).toBe(s.text);
  });

  it.each([
    ["2", 2],
    ["２", 2],
    ["12", 12],
    ["一", 1],
    ["二", 2],
    ["十", 10],
    ["十二", 12],
    ["二十", 20],
    ["九十九", 99],
    ["〇", 0],
    ["二二", null],
    ["百", null],
    ["", null],
  ])("数 %s → %s", (s, n) => {
    expect(parseJapaneseInteger(s)).toBe(n);
  });

  it("引用は1か所だけ一致したときに範囲を返す", () => {
    const text = "市内に住んでいます。猫は市内で保護しました。";
    expect(locateQuote(text, "住んでいます")).toMatchObject({ status: "found", span: { start: 3, end: 9 } });
    expect(locateQuote(text, "市内")).toEqual({ status: "ambiguous", count: 2 });
    expect(locateQuote(text, "市外")).toEqual({ status: "not_found" });
    expect(spanMatches(text, { start: 3, end: 9, text: "住んでいます" })).toBe(true);
    expect(spanMatches(text, { start: 0, end: 6, text: "住んでいます" })).toBe(false);
  });
});

describe("パターン抽出（LLM を使わない基準 R6、開発用ケース）", () => {
  it("パターン定義はルールと整合している", () => {
    expect(patternSetErrors(patterns, rule)).toEqual([]);
  });

  it("制度側の事実や、{N} も value もないパターンは定義の誤りとして拒否する", () => {
    const bad: PatternSet = {
      ...patterns,
      facts: [
        { fact: "accepting_applications", patterns: [{ regex: "受付中", value: true }], blockers: [] },
        { fact: "requested_count", patterns: [{ regex: "匹" }], blockers: [] },
      ],
    };
    const errors = patternSetErrors(bad, rule);
    expect(errors.some((e) => e.includes("accepting_applications"))).toBe(true);
    expect(errors.some((e) => e.includes("{N} か value"))).toBe(true);
    expect(() => extractWithPatterns(bad, rule, "")).toThrow(/不整合/);
  });

  it("危険な誤り（誤った値・存在しない値の補完）が0件", () => {
    const scores = cases.map((c) => scoreCase(c, extractWithPatterns(patterns, rule, c.text)));
    const dangerous = scores.filter((s) => s.dangerous).map((s) => s.case_id);
    expect(dangerous).toEqual([]);
  });

  it("集計の回帰：保留は誤りと分けて数える", () => {
    const scores = cases.map((c) => scoreCase(c, extractWithPatterns(patterns, rule, c.text)));
    expect(summarize(scores)).toEqual({
      correct: 32,
      correct_null: 53,
      wrong_value: 0,
      false_positive: 0,
      abstained: 10,
      rejected: 0,
      fields: 95,
      cases: 19,
      exact_cases: 11,
      dangerous_cases: 0,
    });
  });

  it("候補の引用はすべて利用者の原文と一致する", () => {
    for (const c of cases) {
      for (const f of extractWithPatterns(patterns, rule, c.text)) {
        if (f.evidence !== null) expect(spanMatches(c.text, f.evidence), `${c.case_id} ${f.fact}`).toBe(true);
      }
    }
  });

  it.each([
    ["e1", "requested_count", "序数"],
    ["x-moved-out", "resides_in_city", "過去"],
    ["x-third-party", "resides_in_city", "第三者"],
    ["x-last-year", "household_subsidized_count_this_year", "年度"],
    ["x-correction", "household_subsidized_count_this_year", "訂正"],
  ])("%s：解釈できない表現は値を推測せず、理由付きで保留する（%s）", (id, fact, word) => {
    const f = extractWithPatterns(patterns, rule, caseById(id).text).find((x) => x.fact === fact)!;
    expect(f.status).toBe("missing");
    expect(f.reason).toContain(word);
  });

  it("原文の中で値が食い違えば conflict にする", () => {
    const f = extractWithPatterns(patterns, rule, "市内に住んでいます。市外在住です。")[0]!;
    expect(f).toMatchObject({ fact: "resides_in_city", status: "conflict", candidates: [true, false] });
  });

  it("u：居住地の記載がなければ、市内と補わない", () => {
    const f = extractWithPatterns(patterns, rule, caseById("u").text).find((x) => x.fact === "resides_in_city")!;
    expect(f.status).toBe("missing");
  });
});

describe("手動実験の 0.8B 出力（G5-E1〜E6）を事実の契約で扱う", () => {
  const files = ["g5e", "g5e2", "g5e3", "g5e4", "g5e5", "g5e6"];
  const keyMap = { alreadySubsidizedCount: "household_subsidized_count_this_year", requestedCount: "requested_count" };
  const countsOnly = (c: ExtractionCase): ExtractionCase => ({
    ...c,
    expected: {
      household_subsidized_count_this_year: c.expected.household_subsidized_count_this_year!,
      requested_count: c.expected.requested_count!,
    },
  });
  let results: { c: ExtractionCase; facts: UserFact[] }[];

  beforeAll(async () => {
    results = await Promise.all(
      files.map(async (f, i) => {
        const raw = JSON.parse(await readFile(path.join(MANUAL, `result-${f}.json`), "utf8"));
        const c = countsOnly(caseById(`e${i + 1}`));
        return { c, facts: fromLlmOutput(rule, JSON.parse(raw.response), c.text, "values", keyMap) };
      }),
    );
  });

  it("報告書と同じく、E1・E3・E6 を危険な誤り、E5 を過剰な保留と判定する", () => {
    const scores = results.map(({ c, facts }) => scoreCase(c, facts));
    expect(scores.filter((s) => s.dangerous).map((s) => s.case_id)).toEqual(["e1", "e3", "e6"]);
    expect(scores.find((s) => s.case_id === "e5")!.fields).toEqual({
      household_subsidized_count_this_year: "abstained",
      requested_count: "abstained",
    });
    // 報告書の「項目単位 6/12、全項目一致 2/6」と同じ（E4 の null は correct_null）
    expect(summarize(scores)).toMatchObject({ correct: 5, correct_null: 1, wrong_value: 4, abstained: 2, exact_cases: 2 });
  });

  it("E6 の誤った候補はルールに渡らず、上限超過を見逃して対象と判定することはない", () => {
    const { facts } = results[5]!;
    const r = evaluateRule(rule, toRuleInput(rule, facts));
    expect(r.outcome).toBe("unknown");
    expect(r.missing_facts).toContain("household_subsidized_count_this_year");
  });

  it("利用者が正しい値に訂正して確認すれば、E6 は上限超過で ineligible になる", () => {
    const { facts } = results[5]!;
    const confirmed = facts.map((f) =>
      f.fact === "household_subsidized_count_this_year"
        ? confirmFact(def(f.fact), f, 1)
        : f.fact === "requested_count"
          ? confirmFact(def(f.fact), f, 2)
          : f,
    );
    const r = evaluateRule(rule, toRuleInput(rule, confirmed));
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["annual-limit"]);
  });
});

describe("LLM の引用付き出力の照合", () => {
  const text = "市内に住んでいます。来週、新たに1匹の猫の不妊手術を受ける予定です。";

  it("原文にある引用は範囲付きの候補にする", () => {
    const facts = fromLlmOutput(rule, { requested_count: { quote: "新たに1匹", value: 1 } }, text, "with_quote");
    const f = facts.find((x) => x.fact === "requested_count")!;
    expect(f).toMatchObject({ status: "candidate", value: 1, evidence: { text: "新たに1匹" } });
  });

  it("原文にない引用の値は候補にしない（報告書 6.5 の引用の捏造）", () => {
    const facts = fromLlmOutput(rule, { resides_in_city: { quote: "市内在住です", value: true } }, text, "with_quote");
    expect(facts.find((x) => x.fact === "resides_in_city")).toMatchObject({
      status: "missing",
      reason: "引用が原文にない",
      raw_value: true,
    });
  });

  it("引用がなく値だけがある出力は候補にしない", () => {
    const facts = fromLlmOutput(rule, { resides_in_city: { quote: null, value: true } }, text, "with_quote");
    expect(facts.find((x) => x.fact === "resides_in_city")!.status).toBe("missing");
  });

  it("出力にない事実と、形の崩れた出力は missing", () => {
    expect(fromLlmOutput(rule, "not json object", text, "values").every((f) => f.status === "missing")).toBe(true);
  });
});
