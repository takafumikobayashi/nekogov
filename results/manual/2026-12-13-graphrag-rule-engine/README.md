# 手動実験の生ファイル（2026-12-13、G1〜G5-E8）

[docs/graphrag-rule-engine-validation-report.md](../../../docs/graphrag-rule-engine-validation-report.md) の手動実験で使ったリクエスト、Ollama API の応答、スクリプトです。リポジトリ直下の `tmp/`（Git 管理外）から移しました。

- 制度は**検証用の架空データ**です。実在の自治体・制度を表すものではありません。
- 応答（`result-*.json`）は Ollama `/api/generate` の出力から `context` を除いたものです。duration の単位はナノ秒です。
- 実行環境、設定、評価は報告書の第2章〜第10章を参照してください。
- G1〜G3 と G4 初回の応答ファイルはありません。報告書の数値は、会話に記録された値から再構成したものです。
- 2026-12-12 の試験（自由回答、A〜F、JSON Schema 抽出）の生ログは残っていません。数値は [docs/local-llm-validation-report.md](../../../docs/local-llm-validation-report.md) を参照してください。
- `graph-search.mjs` と `rule-engine.mjs` は実験用の使い捨てスクリプトです。本実装（`src/`）では使いません。

| 種類 | ファイル |
|---|---|
| 初期比較 | `test-g1.json`, `test-g1-fixed.json`, `policy.json`, `test-g2.json`, `test-g3.json` |
| グラフ | `graph.json`, `graph-search.mjs`, `retrieved-graph.json`, `test-g4.json`, `result-g4-1.json`〜`result-g4-5.json` |
| 要素除去 | `graph-no-*.json`, `graph-nodes-only.json`, `test-g4a.json`, `test-g4b.json`, `test-g4ab.json` と対応する result |
| 表現変更 | `test-g4c.json`, `test-g4c2.json` と対応する result |
| ルール | `rule-engine.mjs`, `graph-v2.json`, `retrieved-graph-v2.json` |
| 数値抽出（0.8B） | `test-g5e.json`, `test-g5e2.json`〜`test-g5e6.json` と対応する result |
| 原文引用・文番号 | `test-g5e7.json`, `test-g5e7b.json`, `test-g5e7c.json` と対応する result |
| モデル比較 | `test-g5e7c-2b.json`, `test-g5e7c-4b.json` と対応する result |
