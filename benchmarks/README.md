# benchmarks/

評価質問と正解です（1行1問の JSONL）。スキーマは `src/schemas/question.ts` です。

- `development/`：開発中の調整に使う質問
- `evaluation/`：比較試験に使う質問。**RAG の検索対象にも、プロンプトの例示にも使わない**

各質問の `split` は置き場所のディレクトリと一致させます。正解は公式情報で確認してから `verified` にします。
