# results/runs/

評価基盤（`npm run benchmark`）の記録です。1回の実行につき、JSONL（正本）と、そこから生成した Markdown の集計を置きます。

- ファイル名は実行 ID（開始時刻、UTC）です。
- JSONL の各行は `src/schemas/benchmark.ts` の `RunRecord` に従います。`type` が `run`（実行全体の設定と環境）、`model`（モデルの開始・終了・中断とメモリ）、`trial`（1試行）のいずれかです。
- 失敗した試行も削除しません。
- 実在の個人情報を含む入力の記録は置きません。架空のケースと公開情報に基づくケースだけを対象にします。
