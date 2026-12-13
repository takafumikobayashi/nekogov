import type { TextSpan } from "../schemas/index.ts";

/** 文の範囲。原文中の位置を保つ。 */
export interface Sentence {
  index: number;
  start: number;
  end: number;
  text: string;
}

/** 「。」「？」「！」「?」「!」と改行で文に分ける。区切り文字は前の文に含める。空の文は除く。 */
export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = [];
  const re = /[^。？！?!\n]*(?:[。？！?!]+|\n|$)/g;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    if (raw.trim() === "") continue;
    // 前後の空白を除いた範囲にする
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    const start = m.index + lead;
    out.push({ index: out.length, start, end: start + body.length, text: body });
  }
  return out;
}

const KANJI_DIGITS: Record<string, number> = {
  〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

/**
 * 頭数などの小さな数を整数に直す。半角・全角の数字と、九十九までの漢数字に対応する。
 * 解釈できなければ null を返す（推測しない）。
 */
export function parseJapaneseInteger(s: string): number | null {
  const ascii = s.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0));
  if (/^[0-9]+$/.test(ascii)) {
    const n = Number(ascii);
    return Number.isSafeInteger(n) ? n : null;
  }
  if (s.length === 1 && s in KANJI_DIGITS) return KANJI_DIGITS[s]!;
  // 十・二十・十五・二十五 の形（九十九まで）
  const m = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(s);
  if (m === null) return null;
  const [, tens, ones] = m;
  return (tens === "" ? 1 : KANJI_DIGITS[tens!]!) * 10 + (ones === "" ? 0 : KANJI_DIGITS[ones!]!);
}

export type QuoteLocation =
  | { status: "found"; span: TextSpan }
  | { status: "not_found" }
  | { status: "ambiguous"; count: number };

/**
 * 引用を利用者の原文の中で探す。1か所だけ見つかったときに範囲を返す。
 * 複数か所にあれば、どの文脈か区別できないので ambiguous とする。
 * 見つかることは、その引用が値を支持していることの保証ではない。
 */
export function locateQuote(source: string, quote: string): QuoteLocation {
  if (quote.trim() === "") return { status: "not_found" };
  const positions: number[] = [];
  for (let i = source.indexOf(quote); i !== -1; i = source.indexOf(quote, i + 1)) positions.push(i);
  if (positions.length === 0) return { status: "not_found" };
  if (positions.length > 1) return { status: "ambiguous", count: positions.length };
  const start = positions[0]!;
  return { status: "found", span: { start, end: start + quote.length, text: quote } };
}

/** 範囲が原文と一致しているか（位置と文字列の両方）。 */
export function spanMatches(source: string, span: TextSpan): boolean {
  return span.end <= source.length && source.slice(span.start, span.end) === span.text;
}
