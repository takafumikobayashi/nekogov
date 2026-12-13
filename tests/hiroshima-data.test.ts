/**
 * 広島の実データ（data/）のルールが、原典の条件どおりに判定するかの回帰試験。
 * データは ai_candidate（人の確認前）。期待値は Claude が原典から読み取ったもので、人の照合で変わりうる。
 */
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadDataset } from "../src/dataset/load.ts";
import { evaluateRule, type FactInput } from "../src/rules/index.ts";
import type { Rule } from "../src/schemas/index.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
let rules: Map<string, Rule>;

beforeAll(async () => {
  const { dataset, issues } = await loadDataset(ROOT);
  expect(issues.filter((i) => i.level === "error")).toEqual([]);
  rules = new Map(dataset.rules.map((e) => [e.data.id, e.data]));
});

const outcome = (id: string, input: FactInput) => evaluateRule(rules.get(id)!, input);

describe("広島市 地域猫活動支援事業", () => {
  const ID = "rule-hiroshima-city-community-cat-support";
  const base = { activity_area_in_hiroshima_city: true, can_continue_required_activities: true };

  it("町内会・自治会等は、グループの要件を問わず対象", () => {
    expect(outcome(ID, { ...base, applicant_type: "neighborhood_association" }).outcome).toBe("eligible");
  });

  it("グループは3つの要件をすべて満たせば対象、1つでも欠ければ対象外", () => {
    const group = {
      ...base,
      applicant_type: "group",
      group_has_two_adults_not_same_household: true,
      group_representative_and_half_members_live_or_work_in_city: true,
      group_representative_and_member_live_or_work_in_area: true,
    };
    expect(outcome(ID, group).outcome).toBe("eligible");
    const r = outcome(ID, { ...group, group_has_two_adults_not_same_household: false });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toContain("group-two-adults");
  });

  it("グループの要件が分からなければ不明", () => {
    const r = outcome(ID, { ...base, applicant_type: "group" });
    expect(r.outcome).toBe("unknown");
    expect(r.missing_facts).toContain("group_has_two_adults_not_same_household");
  });

  it("個人は対象外", () => {
    expect(outcome(ID, { ...base, applicant_type: "individual" }).outcome).toBe("ineligible");
  });

  it("活動を継続できない（原則の例外）・その他の団体は人の判断", () => {
    expect(outcome(ID, { ...base, applicant_type: "neighborhood_association", can_continue_required_activities: false }).outcome).toBe("manual_review");
    expect(outcome(ID, { ...base, applicant_type: "other" }).outcome).toBe("manual_review");
  });
});

describe("広島県の協力・無料手術（広島市・呉市・福山市を除く）", () => {
  const SURGERY = "rule-hiroshima-pref-community-cat-surgery-r8";
  const akitakata = {
    activity_area_in_hiroshima_prefecture: true,
    activity_area_municipality_code: "342149",
    applicant_type: "neighborhood_association",
    cooperation_request_approved: true,
    cat_listed_in_surgery_application: true,
  };

  it("安芸高田市の自治会は対象（除外の3市ではない）", () => {
    expect(outcome(SURGERY, akitakata).outcome).toBe("eligible");
    expect(
      outcome("rule-hiroshima-pref-community-cat-cooperation", {
        activity_area_in_hiroshima_prefecture: true,
        activity_area_municipality_code: "342149",
        applicant_type: "neighborhood_association",
        meets_cooperation_criteria: true,
      }).outcome,
    ).toBe("eligible");
  });

  it.each(["341002", "342025", "342076"])("除外の市（%s）は対象外", (code) => {
    const r = outcome(SURGERY, { ...akitakata, activity_area_municipality_code: code });
    expect(r.outcome).toBe("ineligible");
    expect(r.failed_conditions).toEqual(["area-not-excluded-city"]);
  });

  it("協力要請の承認がない、または申請後に追加した猫は対象外", () => {
    expect(outcome(SURGERY, { ...akitakata, cooperation_request_approved: false }).failed_conditions).toEqual(["cooperation-approved"]);
    expect(outcome(SURGERY, { ...akitakata, cat_listed_in_surgery_application: false }).failed_conditions).toEqual(["cat-listed"]);
  });

  it("町内会・自治会等ではないグループは人の判断、個人は対象外", () => {
    expect(outcome(SURGERY, { ...akitakata, applicant_type: "group" }).outcome).toBe("manual_review");
    expect(outcome(SURGERY, { ...akitakata, applicant_type: "individual" }).outcome).toBe("ineligible");
  });

  it("市町が分からなければ不明（対象と断定しない）", () => {
    const { activity_area_municipality_code: _, ...rest } = akitakata;
    expect(outcome(SURGERY, rest).outcome).toBe("unknown");
  });
});

describe("実データの状態", () => {
  it("人の確認前のため、verified の項目はまだない", async () => {
    const { dataset } = await loadDataset(ROOT);
    const statuses = [
      ...dataset.programs.map((e) => e.data.review_status),
      ...dataset.rules.map((e) => e.data.review_status),
      ...dataset.nodes.map((e) => e.data.review_status),
      ...dataset.edges.map((e) => e.data.review_status),
      ...dataset.questions.map((e) => e.data.review_status),
    ];
    expect(statuses.filter((s) => s === "verified")).toEqual([]);
  });
});
