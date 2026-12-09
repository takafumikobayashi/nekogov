/**
 * データセットの検証CLI。
 *   node src/cli/validate.ts [root]
 * スキーマ検証とファイル間の整合性チェックを行い、エラーがあれば終了コード1で終わる。
 */
import path from "node:path";
import { checkIntegrity } from "../dataset/integrity.ts";
import { loadDataset } from "../dataset/load.ts";

const root = path.resolve(process.argv[2] ?? ".");
const { dataset, issues: loadIssues } = await loadDataset(root);
const issues = [...loadIssues, ...checkIntegrity(dataset)];

const counts = {
  文書: dataset.documents.length,
  制度: dataset.programs.length,
  ノード: dataset.nodes.length,
  エッジ: dataset.edges.length,
  ルール: dataset.rules.length,
  評価質問: dataset.questions.length,
};
console.log(
  "読み込み件数: " +
    Object.entries(counts)
      .map(([k, v]) => `${k} ${v}`)
      .join(" / "),
);

for (const issue of issues) {
  const tag = issue.level === "error" ? "ERROR" : "WARN ";
  console.log(`${tag} [${issue.code}] ${issue.file}: ${issue.message}`);
}

const errors = issues.filter((i) => i.level === "error").length;
const warnings = issues.length - errors;
console.log(`結果: エラー ${errors} 件 / 警告 ${warnings} 件`);
process.exitCode = errors > 0 ? 1 : 0;
