# NekoGov（ねこ役所）

> 猫から始める、行政AIの実証プロジェクト。
> 猫の手続き、どこに聞けばいいにゃ？

> [!IMPORTANT]
> 本サイト・本リポジトリは行政機関の公式サービスではなく、猫に関する公開行政情報を活用した個人の技術実証プロジェクトです。制度の適用・申請にあたっては、掲載する公式情報および担当窓口をご確認ください。申請の受付や行政上の判断は行いません。

NekoGov は、実在する猫に関する行政情報（マイクロチップ登録、地域猫活動、不妊去勢手術の助成、迷い猫・保護猫、ペット同行避難など）を題材に、根拠と管轄を明示する行政情報案内の仕組みを、少ない計算資源で再現できる形で検証する個人の OSS プロジェクトです。

- LLM 単体、全文検索、ベクトル RAG、GraphRAG、確定的なルール、判断系 AI の違いを同じ評価データで比較します。
- 根拠となる一次情報の URL と確認日を示し、情報が足りないときは推測せず、確認先を案内するか回答を保留します。
- 実在する自治体の内部情報や個人情報は使いません。架空の制度も混ぜません。猫らしいユーモアは、キャラクター・表現・UI だけにとどめます。

詳しい構想は [docs/concept.md](docs/concept.md) を参照してください。

## 現在の状況

**Step 4（評価基盤）完了**。Step 3（実データの登録）は、広島の3制度を AI の抽出候補（`ai_candidate`）として登録した段階で、人による原典との照合を待っています。照合が済むまで、制度データは案内に使いません。手動の探索的実証（ローカル LLM、グラフ、ルール）は済んでおり、結果は `docs/` の報告書にあります。進め方は [実装計画](docs/implementation-plan.md) を正とします。

| Step | 内容 | 状態 |
|---|---|---|
| 0 | リポジトリ、スキーマ、データ利用方針 | 完了 |
| — | ローカル LLM・グラフ・ルールの手動実証 | 完了（探索的） |
| 1 | ルール評価部分と oracle 試験（LLM なし） | 完了 |
| 2 | 利用者の事実の契約、LLM を使わない抽出の基準 | 完了 |
| 3 | 実データの登録（広島市・広島県・安芸高田市の地域猫支援、評価質問10問） | 登録済み・人の照合待ち |
| 4 | 評価基盤（Ollama 接続、JSONL、採点、集計） | 完了 |
| 5 | テンプレートによる回答 | 未着手 |
| 6 | SQLite 全文検索、グラフ、通常 RAG と GraphRAG の比較 | 未着手 |
| 以降 | 評価データの拡充、UI、閉域検証、AWS 比較 | 未着手 |

## 使い方

Node.js 22.18 以上が必要です（TypeScript をビルドせずに Node.js で直接実行します）。

```sh
npm install
npm run check            # 型検査 + テスト + データ検証
npm run validate         # data/ と benchmarks/ を検証
npm run schemas:generate # Zod スキーマから schemas/*.schema.json を再生成
```

`npm run validate` は、スキーマ検証とファイル間の整合性（根拠文書の参照、ID の重複、エッジの種別、ルールの事実宣言など）を確認し、エラーがあれば終了コード 1 で終わります。別のディレクトリを検証するときは `node src/cli/validate.ts <root>` を使います。

制度データを原典と照合するときは、`npm run review:checklist` で確認用の一覧（`docs/review-checklist.md`）を作ります。データの各記述・条件・関係・評価質問を、根拠のリンクと引用付きで並べます。

### 抽出の評価（ローカル LLM）

[Ollama](https://ollama.com/) をローカルで起動し、モデルを取得しておきます（`ollama pull qwen3.5:2b` など）。評価基盤はループバックのアドレス（既定は `http://127.0.0.1:11434`）にだけ接続します。

```sh
ollama serve   # 別のターミナルで起動（例：OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 ollama serve）

npm run benchmark -- --methods pattern                                    # LLM を使わない基準だけ
npm run benchmark -- --models qwen3.5:0.8b --methods g5e-legacy --cases e1 --dry-run   # プロンプトの確認だけ
npm run benchmark -- --models qwen3.5:2b,qwen3.5:4b --methods g5e-legacy,values,with-quote --repeat 3
npm run benchmark:report -- --input results/runs/<run_id>.jsonl --out results/runs/<run_id>.md
```

- 既定のデータは架空制度のテスト用データ（`tests/fixtures/example-cat-surgery-subsidy`）です。方式は `extraction/methods.json`、ケースは `extraction/cases-development.jsonl` で定義します。
- 生成設定の既定値は `temperature 0`、`num_predict 256`、`num_ctx 2048`、Thinking なしです（`--temperature` などで変更できます）。
- モデルは1つずつ順に実行し、開始前・終了後にメモリから降ろします。空きメモリが `--min-free-percent`（既定 10%）を下回ると中断します。
- 記録（JSONL）は1試行ずつ追記します。プロンプト、応答の原文、計測値、エラー、抽出した事実、採点、モデルの digest、メモリの観察値を含みます。集計（Markdown）は JSONL から再生成できる派生物です。

## ディレクトリ構成

```text
data/                 制度データの原本（Markdown / JSON）
  sources/            原典メタデータ（1文書1ファイル）と再配布可能な抽出テキスト
  programs/           制度・条件・窓口（1制度1ファイル）
  graph/              nodes.json / edges.json
  rules/              検証済みの業務ルール
benchmarks/
  development/        開発用の評価質問（JSONL）
  evaluation/         評価用の評価質問（JSONL、RAG の検索対象に含めない）
schemas/              JSON Schema（Zod から生成した派生物）
src/
  schemas/            Zod スキーマ（正本）
  dataset/            読み込みと整合性チェック
  rules/              業務ルールの評価（三値論理）と版の選択
  review/             原典との照合用の一覧の生成
  facts/              利用者の事実の契約、抽出スキーマの生成、パターン抽出、採点
  providers/          推論の接続（Ollama のローカル API）
  benchmark/          評価の実行・記録・集計
  cli/                コマンドラインツール
scripts/              補助スクリプト
tests/                テストと架空の例示データセット
results/              公開可能な実測結果（manual/ は手動実験の生ファイル、runs/ は評価基盤の記録）
docs/                 設計文書
```

## ドキュメント

- [コンセプト](docs/concept.md)
- [データ利用方針](docs/data-policy.md)：一次情報の収集、利用条件、確認状態、レビューの流れ
- [アーキテクチャ](docs/architecture.md)：データモデルと処理の構成
- [セキュリティ](docs/security.md)
- [実装計画](docs/implementation-plan.md)：決定事項と Step 1〜6 の作業・完了条件
- [開発ロードマップ](docs/development-roadmap.md)：評価基盤を中心にした次期計画案（2026-12-12）
- [ローカル LLM 実証報告](docs/local-llm-validation-report.md)：Qwen3.5 0.8B/2B/4B の自由回答・構造化抽出（2026-12-12）
- [GraphRAG・ルール・事実抽出 実証報告](docs/graphrag-rule-engine-validation-report.md)：グラフ、ルール、利用者の事実の抽出（2026-12-13）

## ライセンス

- ソフトウェア：[MIT License](LICENSE)
- データ：原典ごとに権利条件が異なるため、各文書メタデータの `license_status` と [データ利用方針](docs/data-policy.md) に従います。再配布できない原典の本文はリポジトリに含めません。

名称「NekoGov」「ねこ役所」はいずれも仮称です。
