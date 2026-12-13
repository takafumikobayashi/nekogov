import { z } from "zod";
import { FactName, Id, type Rule, type UserFact } from "../schemas/index.ts";
import { applicantFacts, fromExtractor, missingFact } from "./contract.ts";
import { parseJapaneseInteger, splitSentences } from "./text.ts";

const Scalar = z.union([z.string(), z.number(), z.boolean()]);

/**
 * パターン抽出の定義（LLM を使わない基準 R6）。制度ごとにデータとして持つ。
 *
 * - regex: 1文ごとに照合する正規表現（u フラグ）。`{N}` は数（半角・全角・漢数字）に置き換わり、
 *   名前付きグループ n として取り出される。
 * - value: 一致したときの値。省略すると `{N}` の数を値にする。
 * - blockers: 安全に解釈できない表現。一致した事実は候補にせず missing にする（推測しない）。
 *   scope が sentence なら、パターンが一致した文の中だけを見る。anywhere なら原文全体を見る。
 */
export const PatternSet = z
  .object({
    rule_id: Id,
    description: z.string().min(1),
    facts: z.array(
      z
        .object({
          fact: FactName,
          patterns: z.array(z.object({ regex: z.string().min(1), value: Scalar.optional() }).strict()).min(1),
          blockers: z.array(
            z
              .object({
                regex: z.string().min(1),
                reason: z.string().min(1),
                scope: z.enum(["sentence", "anywhere"]).default("sentence"),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict();

export type PatternSet = z.infer<typeof PatternSet>;

const NUMBER = "(?<n>[0-9０-９]+|[〇零一二三四五六七八九十]+)";

function compile(regex: string): RegExp {
  return new RegExp(regex.replaceAll("{N}", NUMBER), "gu");
}

/** パターン定義がルールと整合しているか。宣言のない事実・制度側の事実・`{N}` も value もないパターンを拒否する。 */
export function patternSetErrors(set: PatternSet, rule: Rule): string[] {
  const errors: string[] = [];
  if (set.rule_id !== rule.id) errors.push(`rule_id が一致しない: ${set.rule_id} / ${rule.id}`);
  const applicant = new Set(applicantFacts(rule).map((f) => f.name));
  for (const f of set.facts) {
    if (!applicant.has(f.fact)) errors.push(`"${f.fact}" はルールの申請者の事実ではない`);
    for (const p of f.patterns) {
      if (p.value === undefined && !p.regex.includes("{N}")) {
        errors.push(`"${f.fact}" のパターン ${p.regex} には {N} か value が必要`);
      }
      try {
        compile(p.regex);
      } catch (e) {
        errors.push(`"${f.fact}" のパターン ${p.regex} が不正: ${String(e)}`);
      }
    }
  }
  return errors;
}

/**
 * 利用者の原文から、パターンで事実の候補を取り出す。
 * - 一致なし → missing（記載なし）
 * - 解釈できない表現（blocker）に当たった → missing（理由付き）。値を推測しない
 * - 値が1種類 → candidate（定義に合わなければ invalid）
 * - 値が食い違う → conflict
 * ルールの申請者の事実すべてについて1件ずつ返す。
 */
export function extractWithPatterns(set: PatternSet, rule: Rule, text: string): UserFact[] {
  const errors = patternSetErrors(set, rule);
  if (errors.length > 0) throw new Error(`パターン定義に不整合がある: ${errors.join(" / ")}`);
  const sentences = splitSentences(text);
  const byFact = new Map(set.facts.map((f) => [f.fact, f]));

  return applicantFacts(rule).map((def) => {
    const spec = byFact.get(def.name);
    if (spec === undefined) return missingFact(def.name, "パターン未定義");

    const hits: { value: unknown; start: number; end: number; text: string; sentence: string }[] = [];
    for (const s of sentences) {
      for (const p of spec.patterns) {
        for (const m of s.text.matchAll(compile(p.regex))) {
          const value = p.value !== undefined ? p.value : parseJapaneseInteger(m.groups?.n ?? "");
          const start = s.start + m.index;
          hits.push({ value, start, end: start + m[0].length, text: m[0], sentence: s.text });
        }
      }
    }

    const blocked: string[] = [];
    for (const b of spec.blockers) {
      const targets = b.scope === "anywhere" ? [text] : [...new Set(hits.map((h) => h.sentence))];
      if (targets.some((t) => compile(b.regex).test(t))) blocked.push(b.reason);
    }
    if (hits.some((h) => h.value === null)) blocked.push("数を解釈できない");
    const first = hits[0];
    const span = first ? { start: first.start, end: first.end, text: first.text } : null;
    if (blocked.length > 0) return missingFact(def.name, `確認が必要: ${blocked.join("、")}`, span);
    if (first === undefined) return missingFact(def.name, "記載なし");

    const values = [...new Set(hits.map((h) => h.value as string | number | boolean))];
    if (values.length > 1) {
      return {
        fact: def.name,
        status: "conflict",
        value: null,
        evidence: span,
        source: "pattern",
        reason: "原文の中で値が食い違う",
        candidates: values,
      } satisfies UserFact;
    }
    return fromExtractor(def, values[0], "pattern", span);
  });
}
