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
    { "id": "residence", "description": "市内に住所を有すること", "fact": "resides_in_city", "op": "eq", "value": true,
      "evidence": [{ "document_id": "...", "locator": "対象者" }] },
    { "id": "annual-limit", "sum": ["already_count", "requested_count"], "op": "lte", "value": 2 },
    { "any": [ { "id": "...", "fact": "...", "op": "in", "value": ["...", "..."] },
               { "not": { "id": "...", "fact": "...", "op": "exists" } } ] }
  ]
}
```

- 比較条件（葉）は `id`（ルール内で一意）を必ず持ち、`description` と `evidence`（条件ごとの根拠）を持てます。判定結果から根拠の条項をたどるためです。
- 左辺は1つの事実（`fact`）か、数値の事実の合計（`sum`）のどちらかです。任意の式やコードは書けません（許可リスト方式）。
- 演算子は `eq` `neq` `in` `not_in` `gt` `gte` `lt` `lte` `exists` です。`gt` などの大小比較は number と date の事実にだけ使えます。
- 事実の定義（`facts`）には `integer` `minimum` `maximum`（number）、`enum`（string）の制約を付けられます。
- 演算子・値と事実の型の組み合わせや条件 `id` の重複は、検証 CLI と評価器の両方で検査します（`ruleConsistencyErrors`）。

原文の条件を数式に読み替えると、解釈の誤りが入り込みます。そのため、原文どおりに利用者へ確認できる条件は、真偽値の事実として表します（例：「構成員の半数以上が市内在住又は在勤」→ `boolean` の事実）。

### ルールの評価（`src/rules/`）

`evaluateRule(rule, facts)` は、確認済みの事実を三値論理（真・偽・不明）で評価し、次の順で結果を決めます。

1. `manual_review_when` のいずれかが真 → `manual_review`。人の判断を要する事情は、不成立の判定を覆すことがあるため最優先にします
2. `eligibility` が偽 → `ineligible`。ただし `manual_review_when` に不明が残っていれば `unknown`
3. `eligibility` が真で、`manual_review_when` がすべて偽 → `eligible`
4. それ以外 → `unknown`

- 確認済みの必要条件が成立しなければ、他の事実が不明でも `ineligible` を返します。
- `null`・未入力の事実は `missing_facts`、定義に合わない値（負数、小数、型違いなど）は `invalid_facts` として返し、どちらも「不明」として扱います。値を推測で補いません。`0` と `false` は確認済みの値です。
- 結果には、偽になった条件（`failed_conditions`）、不明だった条件（`unknown_conditions`）、人の判断が必要になった条件（`manual_review_triggers`）、理由、判定に効いた条件の根拠を含めます。
- ルールに宣言されていない事実が入力されたら、例外にします。
- 評価器は制度に依存しません。事実の名前はルールの定義から読み取ります。

`selectRule(rules, program_id, as_of)` は、基準日に有効な版を1つ選びます。基準日は暗黙に「今日」とせず、呼び出し側が指定します。該当する版が複数あれば `ambiguous` を返し、推測では選びません。

`verified` でないルールは確定した案内に使いません（Step 5 の回答生成で確認します）。結果は制度の正式な決定ではなく、記載された条件に照らした機械的な判定です。

### 利用者の事実（`src/schemas/fact.ts`、`src/facts/`）

制度上の事実（ルール）と、利用者に関する事実を分けて扱います。利用者の事実は `UserFact` として、値・状態・根拠（利用者の原文の範囲）・出どころを持ちます。

| 状態 | 意味 | ルールへの受け渡し |
|---|---|---|
| `missing` | 言及がない、または安全に解釈できない | 未確認（`null`） |
| `candidate` | パターン・LLM で抽出した候補 | 未確認（`null`） |
| `confirmed` | フォームで入力された値、または利用者が確認・訂正した値 | 値を渡す |
| `conflict` | 原文の中で候補が食い違う | 未確認（`null`） |
| `invalid` | 定義（型・範囲・選択肢）に合わない | 未確認（`null`） |

- パターンや LLM の値は `confirmed` になりません（スキーマで拒否します）。`toRuleInput` は `confirmed` の値だけをルールに渡します。
- ルールの事実には `kind` があります。`applicant` は申請者の事実（既定）、`program_state` は受付状況などの制度側の状態です。制度側の状態は利用者の文章から抽出せず、`toRuleInput` に別に渡します。
- LLM の抽出スキーマ（`extractionSchema`。値だけの形と、引用付きの形）と入力フォームの項目（`formFields`）は、ルールの申請者の事実から生成します。制度を差し替えると自動で変わります。
- LLM の引用付きの出力は、引用を利用者の原文の中で照合します（`fromLlmOutput`）。原文にない引用の値は候補にもしません。引用が見つかっても、値を支持しているかどうかは別の問題です。
- パターン抽出（LLM を使わない基準）は、制度ごとのデータ（`PatternSet`）で定義します。序数・過去年度・第三者・訂正など、安全に解釈できない表現（blocker）に当たった事実は、値を推測せずに理由付きで `missing` にします。
- 採点（`scoreCase`）は、正解・正しい未確定・誤った値・存在しない値の補完・過剰な保留・定義違反を分けて数えます。危険な誤りは「誤った値」と「存在しない値の補完」です。

### 評価基盤（`src/providers/`、`src/benchmark/`）

```text
extraction/methods.json ─┐
cases-development.jsonl ─┼─▶ loadSuite ─▶ runBenchmark ─▶ JSONL（正本）─▶ benchmark:report ─▶ Markdown
ルール・パターン定義 ─────┘                  │
                                          ├─ pattern：extractWithPatterns（LLM なし）
                                          └─ llm：renderPrompt → LlmProvider.generate → JSON 解析
                                                  → checkJsonSchema → fromLlmOutput → scoreCase
```

- `LlmProvider` は推論の接続の共通の形です。`OllamaProvider` は Ollama のローカル API を fetch で呼び、ループバック以外のアドレスには既定で接続しません。失敗は例外にせず、段階（http / api / timeout）付きで返します。
- プロンプトは、方式のテンプレート・ルールの事実の定義・利用者の原文だけから組み立てます。評価ケースの期待値はプロンプトに入りません。
- 構造化出力は、Ollama がスキーマで制約していても、`checkJsonSchema` で独立に検査します。検査できないキーワードを含むスキーマは、読み込みの時点で拒否します。
- コールド・ウォームは、試行の直前に読み込まれているモデル（`/api/ps`）で判定します。

## 4. 今後の構成（予定）

| Phase | 追加するもの | 置き場所 |
|---|---|---|
| 1 | 原典の取得・ハッシュ計算の補助 | `src/ingest/`, `scripts/` |
| 2 | SQLite FTS5 による全文検索、地域・時点フィルター、検索 CLI | `src/retrieval/` |
| 3 | nodes/edges テーブルと再帰 CTE による関係探索（ルール評価器は Step 1 で実装済み） | `src/graph/` |
| 4 | ベクトル検索（推論の接続は Step 4 で実装済み） | `src/retrieval/` |
| 4〜5 | 検索・最終回答の比較試験（抽出の評価基盤は Step 4 で実装済み） | `src/benchmark/`, `results/` |

SQLite の日本語全文検索は、トークナイザ（trigram など）と部分一致を実測してから方式を決めます。
