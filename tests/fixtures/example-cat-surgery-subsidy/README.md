# 架空の猫の不妊・去勢手術費助成制度（テスト用）

ルール評価部分の単体テストと、手動実験（[docs/local-llm-validation-report.md](../../../docs/local-llm-validation-report.md)、[docs/graphrag-rule-engine-validation-report.md](../../../docs/graphrag-rule-engine-validation-report.md)）を再現する試験に使う**架空のデータ**です。実在の制度・自治体・窓口を表すものではありません。識別子には `example` を含め、URL には `example.org` を使っています。`data/` には置かないでください。

- v1（2026-04-01〜2027-03-31）：報告書の架空資料（`test-document-001`）と同じ条件。上限は1世帯につき年度内2匹
- v2（2027-04-01〜）：報告書 G5-D の改正を想定し、上限を3匹に変えたもの

報告書の資料にない値（施行日など）は、版の選択を試すために置いたテスト用の値です。

```sh
node src/cli/validate.ts tests/fixtures/example-cat-surgery-subsidy
```

## extraction/

- `patterns-v1.json`：申請者の事実をパターンで抽出する定義（LLM を使わない基準 R6）
- `cases-development.jsonl`：抽出の評価ケース（開発用）。報告書の E1〜E6・U・C と、報告書 10.2・11.3 の追加ケース。期待値は採点にだけ使い、抽出器やプロンプトには渡さない

パターンはこのケースを見ながら作ったものです。結果を未知の文章での性能として扱わないでください。評価用のケースは別に作ります。
