# アーキテクチャ

全体像はコンセプト（[concept.md](concept.md)）の5〜6章を参照してください。この文書では、実装済みの部分と今後の構成を説明します。

## 1. 方針

- **データは推論基盤から独立させる。** 原本は Markdown / JSON / JSONL とし、SQLite の索引やグラフ用テーブルは原本から再生成できる派生物にします。
- **検索・判断・生成・確定的なルールを分ける。** LLM に金額の計算や適格性の確定をさせません。
- **小さく始める。** LLM なしでも制度を検索できることを優先し、必要性が実証された機能だけを追加します。

## 2. 実装済み（Phase 0）

```text
data/, benchmarks/ ──▶ loadDataset() ──▶ checkIntegrity() ──▶ validate CLI
                        │ スキーマ検証      │ ファイル間の整合性
                        ▼                   ▼
                       Issue[]（error / warning、ファイル位置付き）

src/schemas/*.ts（Zod：正本） ──▶ scripts/generate-schemas.ts ──▶ schemas/*.schema.json
```

| モジュール | 役割 |
|---|---|
| `src/schemas/` | データモデルの Zod スキーマ。型（`z.infer`）もここから得る |
| `src/schemas/json-schema.ts` | JSON Schema（draft 2020-12）への変換 |
| `src/dataset/load.ts` | ファイルの読み込み、スキーマ検証、ファイル名と ID の一致、JSONL の split とディレクトリの一致、抽出テキストの実在確認 |
| `src/dataset/integrity.ts` | ID の一意性、根拠文書の参照、エッジの始点・終点の種別、ルールが使う事実の宣言、確認状態の矛盾 |
| `src/cli/validate.ts` | 上記をまとめて実行する CLI |

## 3. データモデル

```text
SourceDocument ◀── Evidence { document_id, locator, page?, quote? } ──┐
                                                                      │
Program ── target / conditions / benefits / procedure / contacts ─────┤（各記述が根拠を持つ）
GraphNode ── evidence[] ──────────────────────────────────────────────┤
GraphEdge ── evidence（1件）, effective_from/to ───────────────────────┤
Rule ── facts[], eligibility, manual_review_when[] ───────────────────┤
BenchmarkQuestion ── required_evidence[] ─────────────────────────────┘
```

### エッジ種別の制約

`checkIntegrity` は次の組み合わせを検査します。記載のないものは制約なしです。

| エッジ | 始点 | 終点 |
|---|---|---|
| `GROUNDED_IN` | — | law / article / document |
| `ADMINISTERED_BY` | — | agency |
| `APPLIES_IN` | — | jurisdiction |
| `REQUIRES` | — | requirement / required_document / procedure |
| `EXCEPTION_TO` | exception | — |
| `PRECEDES` | procedure | procedure |
| `EVIDENCED_BY` | — | document |
| `SUPERSEDES` | 始点と終点が同じ種別 | |

### 業務ルールの条件式

```json
{
  "all": [
    { "fact": "jurisdiction_code", "op": "eq", "value": "..." },
    { "any": [ { "fact": "...", "op": "in", "value": ["...", "..."] },
               { "not": { "fact": "...", "op": "exists" } } ] }
  ]
}
```

演算子は `eq` `neq` `in` `not_in` `gt` `gte` `lt` `lte` `exists` です。評価器（Phase 3）は三値論理（真・偽・不明）で評価し、次の順で結果を決める予定です。

1. `eligibility` が偽 → `ineligible`
2. `manual_review_when` のいずれかが真 → `manual_review`
3. `eligibility` が不明（必要な事実がない） → `unknown`。不足している事実を `missing_facts` で返す
4. それ以外 → `eligible`

`verified` でないルールは確定した判定に使いません。

## 4. 今後の構成（予定）

| Phase | 追加するもの | 置き場所 |
|---|---|---|
| 1 | 原典の取得・ハッシュ計算の補助 | `src/ingest/`, `scripts/` |
| 2 | SQLite FTS5 による全文検索、地域・時点フィルター、検索 CLI | `src/retrieval/` |
| 3 | nodes/edges テーブルと再帰 CTE による関係探索、ルール評価器 | `src/graph/`, `src/rules/` |
| 4 | Ollama などの推論アダプタ、ベクトル検索 | `src/providers/` |
| 4〜5 | 比較試験の実行と記録（JSONL） | `src/evaluation/`, `results/` |

SQLite の日本語全文検索は、トークナイザ（trigram など）と部分一致を実測してから方式を決めます。
