import { describe, expect, it } from "vitest";
import { renderChecklist } from "../src/review/checklist.ts";
import { loadFixture } from "./helpers.ts";

describe("照合用の一覧", () => {
  it("未確認の項目を、根拠と引用付きで載せる", async () => {
    const ds = await loadFixture();
    const md = renderChecklist(ds, { date: "2026-12-13" });
    const program = ds.programs[0]!.data;
    expect(md).toContain(program.name);
    for (const c of [...program.target, ...program.conditions]) expect(md).toContain(c.text);
    const rule = ds.rules[0]!.data;
    expect(md).toContain(`\`${rule.id}\``);
    for (const q of ds.questions) expect(md).toContain(q.data.question);
  });

  it("verified の項目は既定で省き、includeVerified で載せる", async () => {
    const ds = await loadFixture();
    ds.programs[0]!.data = { ...ds.programs[0]!.data, review_status: "verified", last_checked_at: "2026-12-13" };
    // 制度の見出しの次の行（\`id\`（状態）／団体コード…）で判定する。ルールの説明は制度名で始まることがある
    const line = `\`${ds.programs[0]!.data.id}\`（verified）／団体コード`;
    expect(renderChecklist(ds, { date: "2026-12-13" })).not.toContain(line);
    expect(renderChecklist(ds, { date: "2026-12-13", includeVerified: true })).toContain(line);
  });
});
