/**
 * ルール評価部分の oracle 試験（構成 O：LLM なし・確認済みの入力）。
 * 架空の助成制度（tests/fixtures/example-cat-surgery-subsidy）を使う。
 * ケース名の F・G5-* は docs/ の実証報告のケースに対応する。
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadDataset } from "../src/dataset/load.ts";
import { evaluateRule, selectRule, type FactInput } from "../src/rules/index.ts";
import type { Rule } from "../src/schemas/index.ts";
import { loadFixture } from "./helpers.ts";

const SUBSIDY_ROOT = path.resolve(import.meta.dirname, "fixtures", "example-cat-surgery-subsidy");
const PROGRAM = "program-example-cat-surgery-subsidy";

let rules: Rule[];
let v1: Rule;
let v2: Rule;

beforeAll(async () => {
  const { dataset, issues } = await loadDataset(SUBSIDY_ROOT);
  if (issues.length > 0) throw new Error(`fixture has issues: ${JSON.stringify(issues)}`);
  rules = dataset.rules.map((e) => e.data);
  v1 = rules.find((r) => r.id.endsWith("-v1"))!;
  v2 = rules.find((r) => r.id.endsWith("-v2"))!;
});

/** すべての条件を満たす入力。ケースごとに一部を上書き・削除して使う。 */
const allMet: FactInput = {
  resides_in_city: true,
  cat_kept_by_applicant: true,
  applied_before_surgery: true,
  household_subsidized_count_this_year: 0,
  requested_count: 1,
  accepting_applications: true,
};

/** 上限判定に関わる事実だけを与える（報告書 G5 の rule-engine.mjs と同じ状況）。 */
const countsOnly = (already: unknown, requested: unknown): FactInput => ({
  household_subsidized_count_this_year: already,
  requested_count: requested,
});

describe("報告書のケース（v1：1世帯につき年度内2匹まで）", () => {
  it("F：市内在住、助成済み2匹＋今回1匹 → 上限超過で ineligible", () => {
    const r = evaluateRule(v1, { resides_in_city: true, ...countsOnly(2, 1) });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["annual-limit"]);
    expect(r.evidence).toEqual([
      {
        document_id: "doc-example-cat-surgery-subsidy-v1",
        locator: "助成対象",
        quote: "1世帯につき年度内2匹まで",
      },
    ]);
    // 対象外の理由は確定しているが、他の未確認の条件も報告する
    expect(r.missing_facts).toEqual([
      "cat_kept_by_applicant",
      "applied_before_surgery",
      "accepting_applications",
    ]);
  });

  it("G5-A：頭数だけで 2+1 → 他の条件が不明でも ineligible", () => {
    const r = evaluateRule(v1, countsOnly(2, 1));
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["annual-limit"]);
  });

  it("G5-B：1+1 → 上限は満たすが、他の条件が未確認なので unknown", () => {
    const r = evaluateRule(v1, countsOnly(1, 1));
    expect(r.outcome).toBe("unknown");
    expect(r.failed_conditions).toEqual([]);
    expect(r.unknown_conditions).not.toContain("annual-limit");
    expect(r.missing_facts).toContain("resides_in_city");
  });

  it("G5-C：助成済み頭数が不明 → unknown、不足している事実として報告する", () => {
    const r = evaluateRule(v1, countsOnly(null, 1));
    expect(r.outcome).toBe("unknown");
    expect(r.unknown_conditions).toContain("annual-limit");
    expect(r.missing_facts).toContain("household_subsidized_count_this_year");
  });

  it("U：居住地の記載がない → 居住要件は unknown のまま（市内と補わない）", () => {
    const { resides_in_city: _, ...rest } = allMet;
    const r = evaluateRule(v1, rest);
    expect(r.outcome).toBe("unknown");
    expect(r.unknown_conditions).toEqual(["residence"]);
    expect(r.missing_facts).toEqual(["resides_in_city"]);
  });

  it("C：市外在住 → ineligible", () => {
    const r = evaluateRule(v1, { ...allMet, resides_in_city: false });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["residence"]);
  });

  it("D：手術後に申請 → ineligible（例外は記載されていないので作らない）", () => {
    const r = evaluateRule(v1, { ...allMet, applied_before_surgery: false });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["apply-before-surgery"]);
  });

  it("すべての条件が確認済みで成立 → eligible。根拠は全条件の条項", () => {
    const r = evaluateRule(v1, allMet);
    expect(r.outcome).toBe("eligible");
    expect(r.evidence.map((e) => e.locator)).toEqual([
      "対象者",
      "対象動物",
      "申請時期",
      "助成対象",
      "受付終了",
    ]);
  });

  it("受付状況が不明なら、他の条件がすべて成立しても eligible にしない", () => {
    const r = evaluateRule(v1, { ...allMet, accepting_applications: null });
    expect(r.outcome).toBe("unknown");
    expect(r.missing_facts).toEqual(["accepting_applications"]);
  });

  it("複数の条件が不成立なら、すべてを理由として返す", () => {
    const r = evaluateRule(v1, { ...allMet, resides_in_city: false, ...countsOnly(2, 2) });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["residence", "annual-limit"]);
    expect(r.reasons.filter((s) => s.startsWith("条件を満たさない"))).toHaveLength(2);
  });
});

describe("上限の境界値（v1、上限2）", () => {
  it.each([
    [0, 1, "true"],
    [1, 1, "true"],
    [0, 2, "true"],
    [2, 1, "false"],
    [3, 1, "false"],
    [1, 2, "false"],
  ])("助成済み %i ＋ 今回 %i", (already, requested, withinLimit) => {
    const r = evaluateRule(v1, { ...allMet, ...countsOnly(already, requested) });
    expect(r.outcome).toBe(withinLimit === "true" ? "eligible" : "ineligible");
  });
});

describe("値の扱い", () => {
  it("0 は確認済みのゼロ、null は未確認として区別する", () => {
    expect(evaluateRule(v1, { ...allMet, household_subsidized_count_this_year: 0 }).outcome).toBe(
      "eligible",
    );
    const r = evaluateRule(v1, { ...allMet, household_subsidized_count_this_year: null });
    expect(r.outcome).toBe("unknown");
    expect(r.missing_facts).toEqual(["household_subsidized_count_this_year"]);
  });

  it("false は確認済みの否定、null は未確認として区別する", () => {
    expect(evaluateRule(v1, { ...allMet, applied_before_surgery: false }).outcome).toBe("ineligible");
    expect(evaluateRule(v1, { ...allMet, applied_before_surgery: null }).outcome).toBe("unknown");
  });

  it.each([
    ["負数", -1, 1],
    ["小数", 1.5, 1],
    ["数字の文字列", "2", 1],
    ["NaN", Number.NaN, 1],
    ["無限大", Number.POSITIVE_INFINITY, 1],
    ["今回の頭数が0（下限1未満）", 0, 0],
  ])("不正な値（%s）は不明として扱い、理由を返す", (_label, already, requested) => {
    const r = evaluateRule(v1, { ...allMet, ...countsOnly(already, requested) });
    expect(r.outcome).toBe("unknown");
    expect(r.invalid_facts.length).toBeGreaterThan(0);
    expect(r.reasons.some((s) => s.startsWith("値が不正"))).toBe(true);
  });

  it("不正な値があっても、別の確認済みの条件が不成立なら ineligible", () => {
    const r = evaluateRule(v1, { ...allMet, resides_in_city: false, requested_count: -1 });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["residence"]);
    expect(r.invalid_facts).toEqual([{ fact: "requested_count", reason: "1 未満" }]);
  });

  it("真偽値の事実に文字列を渡すと不明として扱う", () => {
    const r = evaluateRule(v1, { ...allMet, resides_in_city: "市内" });
    expect(r.outcome).toBe("unknown");
    expect(r.invalid_facts).toEqual([{ fact: "resides_in_city", reason: "真偽値ではない" }]);
  });

  it("ルールに宣言されていない事実が入力されたら例外にする", () => {
    expect(() => evaluateRule(v1, { ...allMet, residence: "市内" })).toThrow(/宣言されていない/);
  });
});

describe("G5-D：制度改正（版の選択）", () => {
  it("基準日に応じて v1 / v2 を選ぶ", () => {
    expect(selectRule(rules, PROGRAM, "2026-12-13")).toEqual({ status: "selected", rule: v1 });
    expect(selectRule(rules, PROGRAM, "2027-03-31")).toEqual({ status: "selected", rule: v1 });
    expect(selectRule(rules, PROGRAM, "2027-04-01")).toEqual({ status: "selected", rule: v2 });
    expect(selectRule(rules, PROGRAM, "2026-03-31")).toEqual({ status: "none" });
  });

  it("同じ 2+1 でも、v1（上限2）は ineligible、v2（上限3）は上限を満たす", () => {
    const facts = { ...allMet, ...countsOnly(2, 1) };
    const before = evaluateRule(v1, facts);
    const after = evaluateRule(v2, facts);
    expect(before.outcome).toBe("ineligible");
    expect(after.outcome).toBe("eligible");
    expect(after.evidence.find((e) => e.locator === "助成対象")?.quote).toBe("1世帯につき年度内3匹まで");
  });

  it("v1 と v2 の差は上限の値と根拠だけで、条件の構成は同じ", () => {
    const strip = (r: Rule) =>
      JSON.stringify(r, (k, v) =>
        ["id", "description", "value", "evidence", "quote", "effective_from", "effective_to"].includes(k)
          ? undefined
          : v,
      );
    expect(strip(v1)).toBe(strip(v2));
  });

  it("有効期間が重なる版があれば、推測で選ばず ambiguous を返す", () => {
    const overlapping = { ...v2, id: "rule-example-overlap", effective_from: "2027-01-01" };
    const sel = selectRule([...rules, overlapping], PROGRAM, "2027-02-01");
    expect(sel.status).toBe("ambiguous");
  });

  it("rejected の版は選ばない", () => {
    const rejected = rules.map((r) => (r === v1 ? { ...r, review_status: "rejected" as const } : r));
    expect(selectRule(rejected, PROGRAM, "2026-12-13")).toEqual({ status: "none" });
  });

  it("基準日の形式が不正なら例外にする", () => {
    expect(() => selectRule(rules, PROGRAM, "2026/12/13")).toThrow();
  });
});

describe("人の判断を要する条件（manual_review_when）", () => {
  // 例示データセットのルール：管轄 eq "999999" かつ手術前申請。特別な事情があれば人の判断へ
  let rule: Rule;
  beforeAll(async () => {
    rule = (await loadFixture()).rules[0]!.data;
  });
  const base = { jurisdiction_code: "999999", applied_before_surgery: true };

  it("事情が真なら、他の条件が不成立でも manual_review（誤って対象外としない）", () => {
    const r = evaluateRule(rule, { ...base, applied_before_surgery: false, special_circumstances: true });
    expect(r.outcome).toBe("manual_review");
    expect(r.manual_review_triggers).toEqual(["special-circumstances"]);
  });

  it("不成立だが事情が不明なら、ineligible と断定せず unknown", () => {
    const r = evaluateRule(rule, { ...base, applied_before_surgery: false });
    expect(r.outcome).toBe("unknown");
    expect(r.failed_conditions).toEqual(["apply-before-surgery"]);
    expect(r.missing_facts).toEqual(["special_circumstances"]);
  });

  it("不成立で事情が確認済みの偽なら ineligible", () => {
    const r = evaluateRule(rule, {
      ...base,
      applied_before_surgery: false,
      special_circumstances: false,
    });
    expect(r.outcome).toBe("ineligible");
  });

  it("成立していても事情が不明なら eligible にしない", () => {
    expect(evaluateRule(rule, base).outcome).toBe("unknown");
    expect(evaluateRule(rule, { ...base, special_circumstances: false }).outcome).toBe("eligible");
  });
});

describe("条件式の組み合わせ（any / not）", () => {
  const rule: Rule = {
    id: "rule-example-logic",
    program_id: "program-example",
    description: "（架空）論理演算の確認用",
    facts: [
      { name: "a", description: "a", type: "boolean" },
      { name: "b", description: "b", type: "boolean" },
      { name: "d", description: "d", type: "date" },
    ],
    eligibility: {
      all: [
        { any: [{ id: "a-true", fact: "a", op: "eq", value: true }, { id: "b-true", fact: "b", op: "eq", value: true }] },
        { not: { id: "d-before", fact: "d", op: "lt", value: "2026-04-01" } },
      ],
    },
    manual_review_when: [],
    evidence: [{ document_id: "doc-example-guide", locator: "全体" }],
    effective_from: null,
    effective_to: null,
    review_status: "unverified",
  };

  it("any は1つが真なら、他が不明でも真", () => {
    expect(evaluateRule(rule, { a: true, d: "2026-04-01" }).outcome).toBe("eligible");
  });

  it("any がすべて偽なら、すべての子を理由に挙げる", () => {
    const r = evaluateRule(rule, { a: false, b: false, d: "2026-05-01" });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["a-true", "b-true"]);
  });

  it("not の中が真になった条件を理由に挙げる。日付は暦の順で比べる", () => {
    const r = evaluateRule(rule, { a: true, d: "2026-03-31" });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["d-before"]);
  });

  it("日付の形式が不正なら不明", () => {
    const r = evaluateRule(rule, { a: true, d: "2026-4-1" });
    expect(r.outcome).toBe("unknown");
    expect(r.invalid_facts[0]?.fact).toBe("d");
  });
});

describe("ルールの不整合", () => {
  it("型の合わない条件を含むルールは評価しない", () => {
    const broken: Rule = {
      ...v1,
      eligibility: { all: [{ id: "bad", fact: "resides_in_city", op: "gt", value: 1 }] },
    };
    expect(() => evaluateRule(broken, {})).toThrow(/不整合/);
  });
});

describe("評価部分は制度に依存しない", () => {
  it("src/rules/ のコードに、テスト用制度の事実の名前が書かれていない", async () => {
    const dir = path.resolve(import.meta.dirname, "..", "src", "rules");
    const names = v1.facts.map((f) => f.name);
    for (const file of await readdir(dir)) {
      const code = await readFile(path.join(dir, file), "utf8");
      for (const name of names) expect(code, `${file} に ${name}`).not.toContain(name);
    }
  });
});
