import type { Dataset } from "../dataset/types.ts";
import type { Claim, Condition, Evidence } from "../schemas/index.ts";

/** URL をコード表記にする。GitHub などで自動的にリンクにならないようにする。 */
function code(url: string): string {
  return `\`${url}\``;
}

/**
 * 文中の URL をコード表記にする。
 * 原典のサイトはトップページ以外へのリンクを控えるよう求めているため、一覧では個別ページをリンクにしない。
 */
export function unlink(text: string): string {
  return text.replace(/https?:\/\/[^\s、。，）)」』`]+/g, (u) => code(u));
}

export interface ChecklistOptions {
  /** verified の項目も載せるか。既定は載せない（照合が残っているものだけ）。 */
  includeVerified?: boolean;
  /** 見出しに書く作成日（YYYY-MM-DD）。 */
  date: string;
}

/**
 * 人が原典と照合するための確認用一覧（Markdown）を、データセットから作る。
 * データが正本で、一覧は再生成できる派生物。照合の結果はデータの review_status に反映する。
 */
export function renderChecklist(ds: Dataset, opts: ChecklistOptions): string {
  const docs = new Map(ds.documents.map((e) => [e.data.document_id, e.data]));
  const nodes = new Map(ds.nodes.map((e) => [e.data.id, e.data]));
  const want = (status: string) => opts.includeVerified === true || status !== "verified";
  const out: string[] = [];
  const p = (s = "") => out.push(s);

  const evLine = (e: Evidence, indent = "  "): string => {
    const d = docs.get(e.document_id);
    const title = d === undefined ? e.document_id : `${d.title}（${code(d.source_url)}）`;
    const page = e.page != null ? `、${e.page}ページ` : "";
    const quote = e.quote != null ? `\n${indent}  > ${e.quote}` : "";
    return `${indent}- 根拠：${title} — ${e.locator}${page}${quote}`;
  };
  const claim = (c: Claim, label?: string) => {
    p(`- [ ] ${label !== undefined ? `（${label}）` : ""}${c.text}`);
    c.evidence.forEach((e) => p(evLine(e)));
  };

  p("# 原典との照合用の一覧");
  p();
  p(`作成：${opts.date}（\`npm run review:checklist\` で再生成できます。データが正本で、この一覧は派生物です）`);
  p();
  p("## 使い方");
  p();
  p("各項目について、根拠の URL（原典）をブラウザで開いて該当箇所を探し、次を確かめてチェックを付けます。");
  p();
  p("URL はリンクにしていません。原典のサイト（広島県・広島市・安芸高田市）は、トップページ以外へのリンクを控えるよう求めているためです。");
  p();
  p("1. 記述の内容が原典と一致している（言い換えで意味が変わっていない、条件の抜けや追加がない）");
  p("2. 引用（> の行）が原典と一字一句一致している");
  p("3. 根拠の箇所（見出し・項番号）が正しい");
  p();
  p("判断が必要な点（原文の読み方、原典どうしの食い違い）は、実装計画（docs/implementation-plan.md）の Step 3 にまとめています。");
  p();
  p("誤りや疑問があれば、項目の下にメモを書いてください。照合が済んだら、データの `review_status` を `verified` にし、制度には `last_checked_at` を記録します（誤りは修正するか `rejected` にします）。");
  p();

  // --- 原典 ---
  const sources = ds.documents.map((e) => e.data).filter((d) => want(d.review_status));
  p(`## 1. 原典（${sources.length}件）`);
  p();
  p("URL・題名・発行主体・日付・版・利用条件を確かめます。日付は原典に明記されたものだけを記入し、なければ null のままにします。");
  p();
  for (const d of sources) {
    p(`### ${d.title}`);
    p();
    p(`- [ ] \`${d.document_id}\`（${d.review_status}）`);
    p(`  - URL：${code(d.source_url)}`);
    p(`  - 発行：${d.publisher}／種別：${d.document_type}／団体コード：${d.jurisdiction_code}`);
    p(`  - 公開日：${d.published_at ?? "null"}／施行日：${d.effective_from ?? "null"}／終了日：${d.effective_to ?? "null"}／版：${d.version ?? "null"}`);
    p(`  - 利用条件：${d.license_status}／取得：${d.retrieved_at}`);
    if (d.notes) p(`  - メモ：${unlink(d.notes)}`);
    p();
  }

  // --- 制度 ---
  const programs = ds.programs.map((e) => e.data).filter((x) => want(x.review_status));
  p(`## 2. 制度（${programs.length}件）`);
  p();
  for (const pr of programs) {
    p(`### ${pr.name}`);
    p();
    p(`\`${pr.id}\`（${pr.review_status}）／団体コード ${pr.jurisdiction_code}／年度 ${pr.fiscal_year ?? "null"}／期間 ${pr.effective_from ?? "null"}〜${pr.effective_to ?? "null"}`);
    p();
    if (pr.notes) {
      p(`> メモ：${unlink(pr.notes)}`);
      p();
    }
    p("**概要**（個別の根拠はなく、下の各項目の要約です）");
    p();
    p(`- [ ] ${pr.summary}`);
    pr.evidence.forEach((e) => p(evLine(e)));
    p();
    for (const [title, list] of [
      ["対象", pr.target],
      ["要件・例外", pr.conditions],
      ["支援内容", pr.benefits],
    ] as const) {
      p(`**${title}**`);
      p();
      list.forEach((c) => claim(c));
      p();
    }
    p("**手続き**（順序も確かめる）");
    p();
    [...pr.procedure].sort((a, b) => a.order - b.order).forEach((s) => claim(s, String(s.order)));
    p();
    p("**窓口**");
    p();
    for (const c of pr.contacts) {
      p(`- [ ] ${c.name}${c.department ? `（${c.department}）` : ""}／電話 ${c.phone ?? "null"}／${c.url != null ? code(c.url) : ""}`);
      c.evidence.forEach((e) => p(evLine(e)));
    }
    p();
  }

  // --- ルール ---
  const rules = ds.rules.map((e) => e.data).filter((r) => want(r.review_status));
  p(`## 3. ルール（${rules.length}件）`);
  p();
  p("条件の組み合わせ（すべて／いずれか）が原典の書き方と合っているか、人の判断に回す条件が妥当かを確かめます。");
  p();
  for (const r of rules) {
    p(`### ${r.description}`);
    p();
    p(`\`${r.id}\`（${r.review_status}）／制度 \`${r.program_id}\`／期間 ${r.effective_from ?? "null"}〜${r.effective_to ?? "null"}`);
    p();
    p("**事実**（利用者に確認する項目。説明が原文の意味どおりか）");
    p();
    for (const f of r.facts) {
      const extra = f.enum ? `（選択肢：${f.enum.join(" / ")}）` : "";
      p(`- [ ] \`${f.name}\`（${f.type}）：${f.description}${extra}`);
    }
    p();
    p("**対象になる条件**");
    p();
    renderCondition(r.eligibility, 0, out, evLine);
    p();
    p("**人の判断に回す条件**（どれか1つでも真なら、判定せずに窓口の判断とする）");
    p();
    if (r.manual_review_when.length === 0) p("- なし");
    r.manual_review_when.forEach((c) => renderCondition(c, 0, out, evLine));
    p();
  }

  // --- グラフ ---
  const edges = ds.edges.map((e) => e.data).filter((e) => want(e.review_status));
  const label = (id: string) => nodes.get(id)?.label ?? id;
  const structural = edges.filter((e) => e.type !== "EVIDENCED_BY");
  p(`## 4. グラフの関係（出典以外 ${structural.length}件）`);
  p();
  p("関係の向きと種類が原典どおりかを確かめます。出典（EVIDENCED_BY）の関係は、制度の根拠と同じなので省きます。");
  p();
  const typeLabel: Record<string, string> = {
    GROUNDED_IN: "根拠とする",
    ADMINISTERED_BY: "の所管・実施は",
    APPLIES_IN: "の対象地域は",
    EXCLUDES: "の対象から除く",
    REQUIRES: "に必要なのは",
    EXCEPTION_TO: "は次の例外",
    PRECEDES: "の後に行うのは",
    SUPERSEDES: "が置き換えるのは",
  };
  for (const e of structural) {
    const period = e.effective_from || e.effective_to ? `（${e.effective_from ?? ""}〜${e.effective_to ?? ""}）` : "";
    p(`- [ ] 「${label(e.from)}」${typeLabel[e.type] ?? e.type}「${label(e.to)}」 \`${e.type}\`${period}`);
    p(evLine(e.evidence));
    if (e.note) p(`  - メモ：${e.note}`);
  }
  p();
  const otherNodes = ds.nodes
    .map((e) => e.data)
    .filter((n) => want(n.review_status) && n.type !== "document" && n.type !== "program");
  p(`**ノードの表記**（${otherNodes.length}件。名称・団体コードが正しいか）`);
  p();
  for (const n of otherNodes) {
    p(`- [ ] ${n.label}（${n.type}${n.jurisdiction_code ? `、${n.jurisdiction_code}` : ""}）`);
    n.evidence.forEach((e) => p(evLine(e)));
  }
  p();

  // --- 評価質問 ---
  const questions = ds.questions.map((e) => e.data).filter((q) => want(q.review_status));
  p(`## 5. 評価質問（${questions.length}問）`);
  p();
  p("正解（含めるべき要素）・禁止する回答・保留の条件が原典から言えるか、質問の前提に足りない情報がないかを確かめます。評価用（evaluation）の質問は、検索の対象にしません。");
  p();
  for (const q of questions) {
    p(`### ${q.question_id}（${q.split}、${q.category}）`);
    p();
    p(`- [ ] 質問：${q.question}`);
    p(`  - 時点：${q.as_of ?? "null"}／団体コード：${q.jurisdiction_code ?? "null"}／入力条件：\`${JSON.stringify(q.input_conditions)}\``);
    const list = (title: string, xs: readonly string[]) => {
      if (xs.length === 0) return;
      p(`  - ${title}：`);
      xs.forEach((x) => p(`    - ${x}`));
    };
    list("含めるべき要素", q.expected_elements);
    list("許容する追加質問", q.acceptable_followups);
    list("保留の条件", q.abstain_conditions);
    list("禁止する回答", q.forbidden_answers);
    q.required_evidence.forEach((e) => p(evLine(e)));
    if (q.notes) p(`  - メモ：${unlink(q.notes)}`);
    p();
  }
  return out.join("\n");
}

function renderCondition(
  c: Condition,
  depth: number,
  out: string[],
  evLine: (e: Evidence, indent?: string) => string,
): void {
  const pad = "  ".repeat(depth);
  if ("all" in c) {
    out.push(`${pad}- 次のすべてを満たす`);
    c.all.forEach((x) => renderCondition(x, depth + 1, out, evLine));
  } else if ("any" in c) {
    out.push(`${pad}- 次のいずれかを満たす`);
    c.any.forEach((x) => renderCondition(x, depth + 1, out, evLine));
  } else if ("not" in c) {
    out.push(`${pad}- 次を満たさない`);
    renderCondition(c.not, depth + 1, out, evLine);
  } else {
    const left = c.fact ?? `合計(${(c.sum ?? []).join(" + ")})`;
    const value = c.value === undefined ? "" : ` ${JSON.stringify(c.value)}`;
    out.push(`${pad}- [ ] ${c.description ?? c.id}：\`${left} ${c.op}${value}\`（\`${c.id}\`）`);
    (c.evidence ?? []).forEach((e) => out.push(evLine(e, `${pad}  `)));
  }
}

