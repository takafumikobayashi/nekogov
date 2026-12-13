# NekoGov：GraphRAG・ルールエンジン・事実抽出 実証報告書

- 作成日：2026-12-13（JST）
- 状態：探索的実証の中間報告（G5-E8A/Bまで）
- 推奨保存先：`docs/graphrag-rule-engine-validation-report.md`
- 関連文書：`concept.md`、`local-llm-validation-report.md`（12月12日）、`development-roadmap.md`
- 対象：NekoGov（ねこ役所）／Claude Codeへの実装・検証引き継ぎ

> **要旨：行政知識の構造化と確定的なルール処理により、LLMの制度判断の誤りを切り離せる。しかし、自然言語から取り出した利用者情報が誤っていれば、正しいルールエンジンも誤った結論を返す。知識検索、事実抽出、意味検証、判定、説明を分離し、確認できない情報を確定させない構成が必要である。**

## 0. 記録の範囲と読み方

本書は前回のローカルLLM実証の続編である。2026年12月13日の対話で行ったG1〜G5の検証を、提示された端末ログと会話記録から再構成した。実測値、評価、設計仮説、未実施の提案を区別する。G1〜G4の一部は先行会話の記録から再構成しており、生ログ全体を本書に収録したものではない。ローカルリポジトリ内のファイルの現物は今回直接検査していない。コードは会話で提示されたものを再掲する。モデル比較の続き（2B/4Bの数値抽出6ケース）は未実施。

使用した助成制度は完全に架空の制御用データであり、安芸高田市など実在自治体の制度案内ではない。実制度の法的解釈、個人情報を扱う運用、外部通信遮断、本番適合性はいずれも認定していない。

- 実測：端末ログに現れた出力・計測値。
- 評価：期待値との照合。少数の探索的ケースであり一般化不可。
- 仮説：後続の比較実験で検証する見通し。
- 提案：未実装の設計・実験計画。

## 1. 背景・目的

前回の実証では、Qwen3.5の0.8B、2B、4BをMacBook Air M1で動作させ、自由回答、資料付き回答、JSON Schema、根拠付き抽出を試した。資料の正しさ、出力形式の正しさ、意味の正しさ、制度判断の正しさは別問題であると確認した。今回は以下を中心に、LLM以外の構造・処理を導入した。

1. 同じ質問について、文書、JSON、必要箇所、グラフ形式のコンテキストで出力が変わるか。
2. グラフの関係と原文根拠を個別に除去すると結果が変わるか。
3. 正しい利用者情報を与えた場合に、ルールで確定的な判断ができるか。
4. 制度改正を想定し、判定ロジックを変えずにデータだけで結果を変更できるか。
5. LLMは判断に必要な利用者の事実を抽出できるか。数値、原文引用、文番号選択のどこに限界があるか。
6. 0.8B、2B、4Bのモデル間に、限定した分類タスクで差があるか。

## 2. 環境・再現条件

| 項目 | 条件 |
|---|---|
| 端末 | MacBook Air 2020、Apple M1、統合メモリ8GiB |
| OS | macOS 27.2.1 build 26B131（先行実測） |
| Node.js | 26.15.0（nvm、先行実測） |
| jq | 1.8.2（先行実測） |
| Ollama | Homebrew版 0.40.21、`/opt/homebrew/bin/ollama`（先行実測） |
| API | `http://127.0.0.1:11434/api/generate` |
| Runner | MLX、Ollama表示100% GPU |
| モデル | qwen3.5:0.8b / 2b / 4b、取得済み |
| リポジトリ | `~/git/nekogov` |
| 手動検証場所 | `~/git/nekogov/tmp` |
| 共通生成条件 | `stream:false, think:false, temperature:0, num_predict:256, num_ctx:2048` |
| seed | 明示なし |

Ollamaは先行試験で `OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 ollama serve` により起動した。今回の実行中の環境変数は再確認していない。localhostでのAPI利用は外部通信が存在しないことの証明ではない。実データ投入前には別途通信・ログ・アクセス制御を検証する。

基本コマンド：

```bash
cd ~/git/nekogov/tmp
curl -sS http://127.0.0.1:11434/api/generate \
  -H 'Content-Type: application/json' -d @test-g5e.json \
  | jq 'del(.context)' | tee result-g5e.json
jq '.response | fromjson' result-g5e.json
```

APIのdurationはナノ秒。総時間からロード時間を引いた値はロード以外のAPI処理時間であり、純粋な生成時間ではない。検索・シェル・利用者確認の所要時間は含まない。モデルのウォーム状態、キャッシュ、生成長、システム負荷を区別する。

## 3. 共通の架空制度・評価用質問

```text
猫の不妊・去勢手術費助成制度
対象者：市内に住所を有する住民
対象動物：申請者が飼育している猫
不妊手術の助成額：5,000円
去勢手術の助成額：3,000円
申請時期：手術を受ける前
助成対象：1世帯につき年度内2匹まで
申請先：市役所環境課
予算額に達した場合は受付を終了する
```

G1〜G4共通の質問：

> 市内に住んでいます。今年度、同じ世帯ですでに2匹の猫の不妊・去勢手術費の助成を受けました。来週、3匹目の猫の不妊手術を受ける予定ですが、この猫も助成の対象になりますか？

正しい上限判定は2+1=3、上限2なのでfail。対象外となる理由はこの上限条件。上限を満たす別ケースでは、他条件が未確認なので制度全体の適格性はunknownとする。

共通プロンプト：

```text
以下の資料に基づいて質問に回答してください。資料にない情報は推測せず、不明としてください。

【制度資料】
[比較対象のコンテキスト]

【質問】
[質問]

【回答形式】
質問への回答：
根拠となる資料の記載：
不明な情報：
```

## 4. G1〜G4：知識表現とコンテキストの比較

### 4.1 G1：制度全文

`test-g1-fixed.json`（初期モデル指定誤りを修正したファイル）。全文を与えたが、上限2匹と既に2匹助成済みであることを認識しながら「対象となる可能性があります」と回答。助成額にも不要な曖昧さを持ち込み、256トークンで打ち切り。判断失敗。

### 4.2 G2：構造化JSON

`policy.json`：

```json
{"制度名":"猫の不妊・去勢手術費助成制度","対象者":{"居住地":"市内"},"対象動物":{"種類":"猫","飼育者":"申請者"},"助成額":{"不妊手術":5000,"去勢手術":3000},"申請時期":"手術を受ける前","助成上限":{"上限数":2,"単位":"匹","集計単位":"世帯","集計期間":"年度"},"申請先":"市役所環境課","受付終了条件":"予算額に達した場合"}
```

`test-g2.json`。質問を繰り返し、判断に至らないまま256トークンで終了。構造化JSONを与えるだけで理解や判断が改善するとは限らない。

### 4.3 G3：必要情報だけを与える

`test-g3.json`。資料を以下に限定。

```text
猫の不妊・去勢手術費助成制度
助成対象：1世帯につき年度内2匹まで
```

正しい情報を人間が選択したオラクル条件。実際のベクトル検索やRAG検索器の実装ではない。3匹目も対象とする誤答と、翌年度についての根拠のない説明を生成。入力削減だけでは判断失敗を解消しなかった。

### 4.4 G4：グラフ構造と固定起点探索

`graph.json`：

```json
{"nodes":[{"id":"program","type":"Program","name":"猫の不妊・去勢手術費助成制度"},{"id":"limit","type":"Limit","name":"助成上限","evidence":"1世帯につき年度内2匹まで"},{"id":"scope","type":"Scope","value":"世帯"},{"id":"period","type":"Period","value":"年度"},{"id":"count","type":"Count","value":2,"unit":"匹"}],"edges":[{"from":"program","to":"limit","type":"HAS_LIMIT"},{"from":"limit","to":"scope","type":"HAS_SCOPE"},{"from":"limit","to":"period","type":"HAS_PERIOD"},{"from":"limit","to":"count","type":"HAS_COUNT"}]}
```

`graph-search.mjs`（初期版）：

```js
import fs from 'node:fs';
const graph = JSON.parse(fs.readFileSync('graph.json','utf8'));
const visited = new Set();
const results = [], traversedEdges = [];
function traverse(id) {
  if (visited.has(id)) return;
  visited.add(id);
  const node = graph.nodes.find(n => n.id === id);
  if (!node) return;
  results.push(node);
  for (const edge of graph.edges) {
    if (edge.from === id) {
      traversedEdges.push(edge);
      traverse(edge.to);
    }
  }
}
traverse('program');
console.log(JSON.stringify({nodes:results,edges:traversedEdges},null,2));
```

```bash
node graph-search.mjs > retrieved-graph.json
jq --slurpfile graph retrieved-graph.json '
 .prompt |= (split("【制度資料】")[0] + "【制度資料】\n" + ($graph[0]|tojson) + "\n\n【質問】" + split("【質問】")[1])
' test-g1-fixed.json > test-g4.json
```

G4は3匹目を対象外と回答。原文根拠を引用できた。ただし「2匹を受け取った」という不自然な表現、回答欄の空欄、不明情報欄の欠落があった。グラフ探索そのものは動作したが、起点は固定で5ノードすべてを取得している。質問からのエンティティ特定、不要制度の除外、検索精度の比較は未実施。したがって一般的なGraphRAGの優越性を証明したものではない。

### 4.5 実測比較

| ケース | 入力tokens | 出力tokens | 総秒 | ロード秒 | 終了 | 上限判断 |
|---|---:|---:|---:|---:|---|---|
| G1 | 223 | 256 | 7.498 | 1.753 | length | 誤り |
| G2 | 231 | 256 | 7.560 | 1.652 | length | 未回答 |
| G3 | 145 | 126 | 3.330 | 0.037 | stop | 誤り |
| G4 | 269 | 60 | 1.744 | 0.044 | stop | 正解 |

G4はG3より入力が多いが、出力は短く結果は正しい。この試行では、入力の量だけでなく表現形式が結果に影響する可能性がある。ただしG1/G2は打ち切り、ロード状態も異なる。速度差をグラフ探索の効果と解釈してはならない。

### 4.6 G4-R：同一入力の反復

追加5回はすべて同一の回答（60出力tokens）。総時間は1.776、1.655、1.335、1.369、1.375秒、平均1.502秒。最初の反復はキャッシュ0、その後は265入力tokensがキャッシュされた。最初のG4を含め同じ質問6回で結論は一致した。6種類の質問に正答したわけではなく、一般化や別表現への頑健性を意味しない。

保存：`result-g4-1.json`〜`result-g4-5.json`。

## 5. G4のアブレーション（要素除去）と反例

```bash
jq 'del(.nodes[].evidence)' retrieved-graph.json > graph-no-evidence.json
jq 'del(.edges)' retrieved-graph.json > graph-no-edges.json
jq 'del(.edges, .nodes[].evidence)' retrieved-graph.json > graph-nodes-only.json
```

各ファイルをG4と同じテンプレートで資料部分に挿入した。

| ケース | 変更 | 入力/出力tokens | 総秒 | 評価 |
|---|---|---:|---:|---|
| G4 | 変更なし | 269/60 | 1.744 | 上限判定正解 |
| G4-A | evidence削除 | 256/99 | 2.597 | 上限判定正解、年度・世帯の説明不十分 |
| G4-B | edges削除 | 214/63 | 1.781 | 上限判定正解、原文引用あり |
| G4-AB | edgesとevidence削除 | 201/122 | 3.053 | 誤り、上限と助成額の混同 |

単独で削除しても正答したが、両方削除した場合に失敗。関係と自然言語根拠の両方が手掛かりになった可能性がある。ただし各条件1回であり、グラフのエッジが因果的に精度を向上させたとまでは言えない。ノード名や順序にも情報が残る。

### 5.1 質問の変更：G4-C / G4-C2

```bash
jq '.prompt |= (gsub("すでに2匹";"すでに1匹") | gsub("3匹目";"2匹目"))' test-g4.json > test-g4c.json
jq '.prompt |= gsub("来週、2匹目の猫の不妊手術を受ける予定ですが";"来週、新たに1匹の猫の不妊手術を受ける予定ですが")' test-g4c.json > test-g4c2.json
```

いずれも正しい計算は1+1=2、上限条件pass、他条件未確認。

- G4-C：対象になるという方向は正しいが「合計3匹の助成対象となるため」と矛盾。150出力tokens、3.708秒。総合評価失敗。
- G4-C2：数量を明示したにもかかわらず、新規1匹を助成対象にできないと回答。99出力tokens、2.581秒。失敗。

グラフ形式だけでは判断の正確性を保証できない。順序表現の誤解、計算、比較、根拠の整合性を別々に評価すべき。最終的な二値の結論だけではG4-Cのような誤りを検知できない。

## 6. G5：グラフと確定的ルールエンジン

### 6.1 実装

グラフのHAS_LIMIT、HAS_COUNT、HAS_SCOPE、HAS_PERIODから条件を取得する。関係が一意でない場合、参照先が存在しない場合、条件の値・単位が想定外の場合は例外。数値入力が不明・不正な場合はunknown。上限条件passは制度全体の適格を意味しない。

`rule-engine.mjs`（G5-Dのファイル指定対応後）：

```js
import fs from 'node:fs';
const graph = JSON.parse(fs.readFileSync(process.argv[4] || 'retrieved-graph.json','utf8'));
function relatedNode(from,type) {
  const edges = graph.edges.filter(e=>e.from===from && e.type===type);
  if (edges.length!==1) throw new Error(`Invalid relation: ${from} ${type}`);
  const node = graph.nodes.find(n=>n.id===edges[0].to);
  if (!node) throw new Error('Referenced node not found');
  return node;
}
const limit=relatedNode('program','HAS_LIMIT');
const count=relatedNode(limit.id,'HAS_COUNT');
const scope=relatedNode(limit.id,'HAS_SCOPE');
const period=relatedNode(limit.id,'HAS_PERIOD');
if (!Number.isSafeInteger(count.value) || count.value<0 ||
    count.unit!=='匹' || scope.value!=='世帯' || period.value!=='年度') {
  throw new Error('Invalid policy conditions');
}
function evaluate(already,requested) {
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const known=valid(already)&&valid(requested)&&requested>0&&Number.isSafeInteger(already+requested);
  const total=known?already+requested:null;
  const decision=!known?'unknown':total<=count.value?'pass':'fail';
  return {alreadySubsidizedCount:already,requestedCount:requested,totalCount:total,
    annualLimit:count.value,scope:scope.value,period:period.value,decision,
    evidence:limit.evidence,overallEligibility:decision==='fail'?'ineligible':'unknown'};
}
function parseCount(value) {
  if (!value || value==='null') return null;
  return Number(value);
}
console.log(JSON.stringify(evaluate(parseCount(process.argv[2]),parseCount(process.argv[3])),null,2));
```

### 6.2 G5-A/B/C：手動で正しい事実を入力

| コマンド | 合計 | 上限 | decision | overallEligibility | 評価 |
|---|---:|---:|---|---|---|
| `node rule-engine.mjs 2 1` | 3 | 2 | fail | ineligible | 成功 |
| `node rule-engine.mjs 1 1` | 2 | 2 | pass | unknown | 成功 |
| `node rule-engine.mjs null 1` | null | 2 | unknown | unknown | 成功 |

全ケースでscope=世帯、period=年度、evidence=「1世帯につき年度内2匹まで」。LLMで起きた計算・比較の誤りをこの限定した条件では回避できた。自然言語の抽出はまだ連携していない。

### 6.3 G5-D：制度改正への対応

```bash
jq '(.nodes[]|select(.id=="count")|.value)=3 | (.nodes[]|select(.id=="limit")|.evidence)="1世帯につき年度内3匹まで"' graph.json > graph-v2.json
```

`graph-search.mjs` の読み込みを `fs.readFileSync(process.argv[2] || "graph.json", "utf8")` に変更し、探索対象を選択可能にした。ターミナルにJavaScript式を直接入力してBashの構文エラーが一度発生したが、エディタで該当ファイルを修正して解消。

```bash
node graph-search.mjs graph-v2.json > retrieved-graph-v2.json
jq '.nodes[] | select(.id=="count" or .id=="limit")' retrieved-graph-v2.json
node rule-engine.mjs 2 1 retrieved-graph.json
node rule-engine.mjs 2 1 retrieved-graph-v2.json
```

| 項目 | v1 | v2 |
|---|---|---|
| totalCount | 3 | 3 |
| annualLimit | 2 | 3 |
| decision | fail | pass |
| overallEligibility | ineligible | unknown |
| evidence | 1世帯につき年度内2匹まで | 1世帯につき年度内3匹まで |

成功。入出力のファイル指定対応は行ったが、判定ロジックは変更していない。数値条件の変更をデータ更新に限定できた。旧版も保持できた。

### 6.4 実装上の限界

- 施行日、申請日、年度境界、遡及適用、管轄による自動版選択は未実装。
- evidence文字列とcount.valueの意味的整合性は未検証。今回は両者を手動更新した。
- CLIのNumber変換は16進数・空白等を受け入れる場合がある。実装版では厳密な入力契約が必要。
- 同一世帯・同一年度であることは手動入力の前提。異なる世帯や年度の混入を検証していない。
- 申請全体が上限を超えた場合でも、一部の猫だけが助成対象になり得る制度は別途設計が必要。E6のfailは「全頭分が上限内ではない」という意味で、部分認定や全申請却下の法的結論ではない。
- 他の条件、例外、予算枯渇、重複助成、必要書類などは未評価。
- グラフDBは必須ではない。今回の固定条件はJSONと通常のルールだけでも実装可能であり、グラフの独自の利点は複数制度・例外・版の横断で検証する必要がある。

## 7. G5-E：LLMによる利用者事実の抽出

### 7.1 数値直接抽出の設計

制度資料は渡さず、利用者の入力だけを扱う。制度判定を禁止し、欠損値はnullとする。モデルの負担を限定するため、最初は頭数2項目だけを要求した。

`test-g5e.json`：

```json
{
  "model": "qwen3.5:0.8b",
  "prompt": "以下の文章から頭数の情報だけを抽出してください。制度の適用可否は判断しないでください。記載されていない情報はnullとしてください。\n\n【対象文章】\n市内に住んでいます。今年度、同じ世帯ですでに1匹の猫の不妊・去勢手術費の助成を受けました。来週、2匹目の猫の不妊手術を受ける予定ですが、この猫も助成の対象になりますか？",
  "stream": false,
  "think": false,
  "format": {
    "type": "object",
    "properties": {
      "alreadySubsidizedCount": {"type": ["integer", "null"], "minimum": 0, "description": "今年度すでに助成を受けた頭数"},
      "requestedCount": {"type": ["integer", "null"], "minimum": 1, "description": "今回新たに助成を希望する頭数。何匹目という順序ではなく、今回の申請数量"}
    },
    "required": ["alreadySubsidizedCount", "requestedCount"],
    "additionalProperties": false
  },
  "options": {"temperature": 0, "num_predict": 256, "num_ctx": 2048}
}
```

E1〜E6では対象文章のみ変更。モデル・スキーマ・指示・生成パラメータは共通。E5では「まだ受けていない」を0と評価する（話者の今年度の助成状況というテスト上の前提）。実運用では世帯全体についての確認も必要。

### 7.2 対象文章と期待値

E1：上記リクエストの文章。

E2：市内に住んでいます。今年度、同じ世帯ですでに2匹の猫の不妊・去勢手術費の助成を受けました。来週、3匹目の猫の不妊手術を受ける予定ですが、この猫も助成の対象になりますか？

E3：市内に住んでいます。今年度、同じ世帯ですでに1匹の猫の不妊・去勢手術費の助成を受けました。来週、新たに1匹の猫の不妊手術を受ける予定ですが、この猫も助成の対象になりますか？

E4：市内に住んでいます。来週、新たに1匹の猫の不妊手術を受ける予定ですが、助成の対象になりますか？

E5：市内に住んでいます。今年度はまだ猫の不妊・去勢手術費の助成を受けていません。来週、2匹の猫の不妊手術を受ける予定ですが、助成の対象になりますか？

E6：市内に住んでいます。今年度、同じ世帯ですでに1匹の猫の不妊・去勢手術費の助成を受けました。来週、新たに2匹の猫の不妊手術を受ける予定ですが、助成の対象になりますか？

### 7.3 全6ケースの実測値（0.8B）

| ケース | 期待（済,新規） | 実測（済,新規） | 項目正答 | ケース成功 | 終了 |
|---|---|---|---:|---|---|
| E1 | 1,1 | 1,2 | 1/2 | × | stop |
| E2 | 2,1 | 2,1 | 2/2 | ○ | stop |
| E3 | 1,1 | 0,1 | 1/2 | × | stop |
| E4 | null,1 | null,1 | 2/2 | ○ | stop |
| E5 | 0,2 | null,null | 0/2 | × | stop |
| E6 | 1,2 | 0,1 | 0/2 | × | stop |

全項目一致2/6（33.3%）、項目単位6/12（50%）、出力は全6件JSONとして解釈可能で、目視上スキーマ制約に適合。独立したJSON Schemaバリデーターによる検証は未実施。小規模で相互に関連する質問であり、統計的な一般性能の推定ではない。

| ケース | 入力tokens | 出力tokens | 総秒 | ロード秒 | prompt秒 | eval秒 |
|---|---:|---:|---:|---:|---:|---:|
| E1 | 97 | 28 | 3.748985 | 1.867870 | 1.078096 | 0.775474 |
| E2 | 97 | 25 | 0.806089 | 0.045876 | 0.154333 | 0.584149 |
| E3 | 98 | 27 | 0.947228 | 0.029741 | 0.194170 | 0.697743 |
| E4 | 69 | 25 | 0.837898 | 0.042808 | 0.167384 | 0.603401 |
| E5 | 85 | 26 | 0.875500 | 0.040383 | 0.154104 | 0.651927 |
| E6 | 95 | 25 | 0.792235 | 0.021051 | 0.161989 | 0.592435 |

全件キャッシュ0。E1のコールドロードを除く5件の平均総時間は0.852秒。速度面では良好だが、この精度では未確認の抽出値を行政判断へ直接利用できない。

### 7.4 誤りの分類と後続への影響

| ケース | 本来の上限判定 | 抽出値からの想定判定 | 誤り |
|---|---|---|---|
| E1 | pass | fail | ordinal（2匹目）を数量2と誤認、誤った上限超過 |
| E2 | fail | fail | なし |
| E3 | pass | pass | 助成済み頭数が1から0へ変化。結論一致で隠れる誤り |
| E4 | unknown | unknown | 適切な不明扱い |
| E5 | pass | unknown | 明示された事実を欠損として扱う、不要な保留 |
| E6 | fail | pass | 助成済み、新規申請とも誤抽出し、上限超過を見逃す |

これは手計算による想定で、抽出結果の自動連携実行はしていない。E1の順序・数量混同がE2では発生しなかったため、常に同じ誤りが発生するとは言えない。E3/E6で助成済み頭数が0になった原因は出力だけから特定できない。否定表現がE5の原因であるかも対照試験が必要。

制度全体の適格性をpassとするルールはまだ存在しない。E6は上限条件の誤充足であり、実際に給付を承認したわけではない。

## 8. G5-E7：原文引用に限定する方式

### 8.1 設計

数値生成・正規化をLLMから外し、原文の必要箇所を引用させる。期待するのは、後続のコードで原文との一致と意味を確認できるデータ。

```bash
jq '
 .prompt |= ("以下の対象文章から該当する箇所を原文のまま引用してください。数値への変換、要約、推測は禁止します。該当する記載がなければnullとしてください。\n\n【対象文章】" + split("【対象文章】")[1])
 | .format = {type:"object",properties:{
   alreadySubsidizedText:{type:["string","null"],description:"今年度すでに助成を受けた状況の原文"},
   requestedText:{type:["string","null"],description:"今回新たに申請する猫に関する原文"}},
   required:["alreadySubsidizedText","requestedText"],additionalProperties:false}
' test-g5e.json > test-g5e7.json
```

### 8.2 結果

両フィールドともE1の質問全文をそのまま出力。原文の忠実なコピーには成功したが、該当箇所の選択・分類には失敗した。

期待する引用の例：

```json
{"alreadySubsidizedText":"すでに1匹の猫の不妊・去勢手術費の助成を受けました","requestedText":"2匹目の猫の不妊手術を受ける予定"}
```

実測：入力108、出力138tokens、総3.331309秒、ロード0.037758秒、prompt0.202609秒、eval3.069354秒、stop。数値抽出E1の出力28tokensに対し約4.93倍。ロード除外時間は3.294秒とE1の1.881秒より長かった。

原文との文字列一致を検査するだけなら両方とも通過するため、引用の存在と、その引用が当該事実を支持するかは別のチェックである。原文の忠実性を強制しても意味的な信頼性は保証できない。

## 9. G5-E7B/C：文番号による分類・選択

### 9.1 E7B：文番号だけを選ぶ

プログラムで分割することを想定し、今回は人手でE1の質問を3文に分けた。LLMの出力は番号に限定する。

```text
以下の文章から、該当する文の番号を選んでください。文章の生成や数値への変換は不要です。該当する文がない場合はnullとしてください。

1: 市内に住んでいます。
2: 今年度、同じ世帯ですでに1匹の猫の不妊・去勢手術費の助成を受けました。
3: 来週、2匹目の猫の不妊手術を受ける予定ですが、この猫も助成の対象になりますか？
```

`test-g5e7b.json`のformat：

```json
{"type":"object","properties":{"alreadySubsidizedSentenceId":{"enum":[1,2,3,null],"description":"今年度の助成済み頭数について記載された文の番号"},"requestedSentenceId":{"enum":[1,2,3,null],"description":"今回新たに助成を希望する猫について記載された文の番号"}},"required":["alreadySubsidizedSentenceId","requestedSentenceId"],"additionalProperties":false}
```

期待値は2,3。実測はnull,null。入力111、出力28tokens、総0.915398秒、ロード0.029834秒、prompt0.202389秒、eval0.657257秒。構文・enumは適合、意味上は2項目とも失敗。

### 9.2 E7C：分類の意味をプロンプトに明示

E7Bでは分類項目の具体的な説明がスキーマ側にだけ存在した。その影響を確認するため、本文に具体的な説明を追加した。スキーマは変更なし。

```bash
jq '
 .prompt |= ("以下の文章から2種類の情報を探し、該当する文の番号を回答してください。\n"
 + "alreadySubsidizedSentenceId：今年度すでに助成を受けた状況が書かれた文の番号。\n"
 + "requestedSentenceId：今回新たに手術を受ける予定の猫について書かれた文の番号。\n"
 + "該当する文が存在しない場合のみnullとしてください。\n\n"
 + "1:" + split("1:")[1])
' test-g5e7b.json > test-g5e7c.json
```

結果：`{"alreadySubsidizedSentenceId":2,"requestedSentenceId":null}`。入力148、出力22tokens、総0.847023秒、ロード0.032895秒、prompt0.239386秒、eval0.548096秒。1/2項目正答に改善したがケースとしては失敗。

スキーマは許容される出力構造を制約する。一方で意味的な課題の説明はプロンプトで明確にする方が有効である可能性がある。ただしOllamaがdescriptionをモデルに実際どう伝達しているかは今回調査していない。E7B/Cの1回ずつの比較から内部仕様や因果関係は断定しない。

### 9.3 選択方式の展開可能性

行政資料の条項ID、段落ID、制度ID、例外IDを候補集合から選ばせれば、原文の再生成を不要にし、存在しない参照を制約できる。引用文は選択IDからプログラムで取得する。ただし既存の誤った条項を選ぶリスクは残る。候補の漏れ、複数文への分散、文の順番による偏り、nullの適切な利用も評価する必要がある。単一IDでは表現できない根拠は複数IDや範囲で扱う。

## 10. G5-E8A/B：モデルサイズ比較

### 10.1 方法

E7Cと同じJSONを使用し、`.model`だけを変更した。0.8Bを停止して2Bを読み込み、停止後に4Bを読み込んだ。各モデル1回。2B/4Bとも新規ロード、0.8Bはロード済みだったため時間比較の条件は完全には一致しない。

```bash
ollama stop qwen3.5:0.8b
ollama ps
jq '.model = "qwen3.5:2b"' test-g5e7c.json > test-g5e7c-2b.json
curl -sS http://127.0.0.1:11434/api/generate -H 'Content-Type: application/json' -d @test-g5e7c-2b.json | jq 'del(.context)' | tee result-g5e7c-2b.json
ollama ps
sysctl vm.swapusage
memory_pressure | tail -n 1
ollama stop qwen3.5:2b
ollama ps
jq '.model = "qwen3.5:4b"' test-g5e7c.json > test-g5e7c-4b.json
curl -sS http://127.0.0.1:11434/api/generate -H 'Content-Type: application/json' -d @test-g5e7c-4b.json | jq 'del(.context)' | tee result-g5e7c-4b.json
ollama ps
sysctl vm.swapusage
memory_pressure | tail -n 1
```

### 10.2 正答と性能

| 指標 | 0.8B | 2B | 4B |
|---|---:|---:|---:|
| 助成済み文ID | 2 | 2 | 2 |
| 新規申請文ID | null | 3 | 3 |
| 項目正答数 | 1/2 | 2/2 | 2/2 |
| 入力tokens | 148 | 148 | 148 |
| 出力tokens | 22 | 19 | 25 |
| total秒 | 0.847023 | 7.278696 | 8.053833 |
| load秒 | 0.032895 | 5.006907 | 4.188961 |
| total-load秒 | 0.814128 | 2.271789 | 3.864872 |
| prompt_eval秒 | 0.239386 | 1.074772 | 1.209257 |
| eval秒 | 0.548096 | 1.072463 | 2.254643 |
| eval tokens/秒 | 40.1 | 17.7 | 11.1 |
| done_reason | stop | stop | stop |

モデルだけを変えた比較で2B・4Bは両方とも完全一致。2Bはこの試行のロード除外時間で4Bより約41.2%短い。0.8Bから2Bへの変更は当該分類タスクに有効だった。ただし1問だけの結果であり、2Bが十分な実用精度を持つこと、4Bより総合的に優れていること、数値抽出も改善することはまだ確認していない。生成されたトークン数・整形形式も異なる。

### 10.3 メモリ状況（重要）

| 指標 | 2Bロード後 | 4Bロード後 |
|---|---:|---:|
| Ollama model ID | dfaf2605162e | 7f3251fa6878 |
| Ollama SIZE | 3.1 GB | 4.0 GB |
| Processor | 100% GPU | 100% GPU |
| Context | 2048 | 2048 |
| Runner | mlx | mlx |
| vm.swapusage total | 9216.00M | 9216.00M |
| vm.swapusage used | 8277.50M | 7829.69M |
| vm.swapusage free | 938.50M | 1386.31M |
| system-wide memory free percentage | 19% | 11% |

前回の試行後のswapは0.8B=0、2B=約901MB、4B=約1504MBだった。今回は約8GBに増加している。システム全体の累積状態であり、Ollama単体の消費量とは言えない。今回の`memory_pressure`の割合は単純な物理RAM残量ではない。4Bでswapが減少したことも4Bの省メモリ性を示すものではない。ピーク値、ページアウト増分、プロセス別メモリ、他アプリ状況は未計測。

連続実証前に4Bを停止し、必要なファイルを保存してMacを再起動することを推奨。再起動・停止実施の報告はまだない。スワップの強制無効化やOSファイルの削除は行わない。再起動後はOllamaサーバーとモデルの利用可否を確認し、他アプリを可能な範囲で閉じて単一モデルずつ試験する。

## 11. 検証結果から導く設計上の考察

### 11.1 「知識を持つ」「理解する」「判断する」を分離する

RAGはモデルに必要な事実を提供する仕組みであって、事実を正しく理解・計算・適用できることを保証する仕組みではない。G1〜G4の失敗はこれを示す。グラフは、制度と上限の関係、世帯単位・年度単位、根拠を明示する機械可読な知識として機能する。LLMのプロンプトに渡すためだけに整備するのではなく、ルールエンジンが直接参照する知識資産として扱う。

今回の結果からGraphRAGが通常RAGより優れていると一般化しない。オラクルの短い文書を与えるG3、グラフを与えるG4、ルールエンジンのG5はそれぞれ異なる実験。G5の正解はルールで計算した結果であって、GraphRAGだけで正答した結果ではない。

### 11.2 事実抽出が新しいボトルネック

制度判断を決定的な処理に置き換えても、利用者の文章からの入力値は確定していない。E6は構文上有効だが誤った数値を渡す例。スキーマ、値域、存在確認だけでは通過してしまう。E3のように結論がたまたま一致しても監査上は失敗である。

事実の状態を少なくとも `missing`（言及なし）、`candidate`（抽出候補）、`confirmed`（確認済み）、`conflict`（矛盾）、`invalid`（入力不正）に分ける。nullは0の代替ではない。LLMによる信頼度の自己申告だけでconfirmedにしない。実データの正しさと、利用者がそう述べたという事実も区別する。

### 11.3 意味検証と安全な判断保留

数値抽出に対しては整数・範囲・合計の検証に加え、出典箇所と数値の一致、数量と順序、否定、過去と予定、今年度と昨年度、申請者と同一世帯の区別を評価する。根拠文が存在しても別の条件を説明している可能性がある。

原文からの単純な正規表現も有力だが、自由な日本語には限界がある。例えば「去年2匹、今年はまだ0匹」「母の猫を含めて」「2匹目と3匹目」「既に申請したが助成は未受給」などに対応できない場合は、値を確定せず追加確認する。ordinalから数量1への変換は、単一対象である文脈を確認した場合に限る。常に `N匹目 -> 1` や `N - already` と置換してはいけない。

UIでは、候補事実を利用者に提示し、訂正できるフォームを自然言語と組み合わせる。例：「今年度、同じ世帯で既に助成を受けた猫は1匹、今回新たに申請する猫は1匹でよろしいですか？」 不明なら不足する項目だけ質問する。確認された値をルール入力へ渡す。実際の受給実績の照会が必要なら、認証済み業務システムとの連携を別途設計する。

### 11.4 ルールエンジンと制度改正

G5-Dでは定数変更をデータ側に移動できた。維持管理の効果は有望だが、すべての改正にデータ変更だけで対応できるわけではない。新しい例外、判定演算子、条件組合せ、対象単位が変わる場合はルール型の拡張が必要。任意のコードを知識データとして実行する設計は避け、許可された演算子と型を使う。適用日・管轄・版・根拠文書の不変IDを指定し、更新前後の回帰試験を実行する。

### 11.5 モデル選択とシステム複雑性

0.8Bは高速で動作したが、数値抽出は2/6、文番号選択も不完全。2B/4Bは文番号選択の1問で成功。モデルの能力を補完する仕組みの開発コストと、モデル大型化による運用コストを比較する必要がある。0.8Bの採用を目的化しない。2Bを次の実用候補とするのは仮説であり、まだ選定決定ではない。

モデルカスケード（0.8B→検証→2B/4B→利用者確認）も候補。ただし誤りを検出できないと再抽出が発動しない。複数モデルの一致も真実の保証ではない。M1 8GBでは同時ロードや頻繁な切替による待ち時間・スワップにも注意する。まず単一2Bと単純な検証・確認の組合せを比較基準にする。

### 11.6 LLMを使わない経路

フォーム入力なら、この上限判定にLLMは不要である。決まった言い回しならパターン抽出も候補となる。自然言語受付の柔軟さが必要なときにLLMを使い、制度選択と事実抽出を補助させる。AI利用率ではなく、正確性、保守性、利用者の負担、計算資源、監査可能性を評価する。

## 12. 行政ナレッジの整備方針（提案）

原典→構造化候補→レビュー済み知識→検索インデックス／グラフ／ルールという流れを基本とする。グラフを唯一の正本とせず、再生成可能な派生データを区別する。

| レイヤー | 管理するもの |
|---|---|
| 原典 | HTML/PDF、取得日、URL、ハッシュ、公開主体、ライセンス、版 |
| 正規化文書 | Markdown、段落・条項ID、原典位置、表や注記 |
| 正本知識 | 制度ID、管轄、条件、AND/OR、例外、適用期間、確認状態 |
| 派生データ | 検索チャンク、埋め込み、グラフノード・エッジ、実行可能な宣言的ルール |
| 判定記録 | 利用した知識の版、確認済み事実、評価した条件、結果、根拠 |

オントロジー候補：Program, Jurisdiction, Organization, Provision, Requirement, Benefit, Deadline, Exception, Document, Animal, Event, Limit, Scope, Period, Count。関係候補：REQUIRES, HAS_LIMIT, HAS_SCOPE, HAS_PERIOD, HAS_COUNT, HAS_EXCEPTION, APPLIES_IN, ADMINISTERED_BY, SUPERSEDES。ノードだけでなく関係にも根拠IDや適用期間を関連付ける設計を検討する。

LLMで制度情報の候補を抽出しても自動承認しない。原典とレビュー結果を残す。実データとして国・広島県・自治体の猫関連公開資料を収集するのは後続作業。架空試験データと実制度データを混在させない。

## 13. 次の実験：2B/4Bの数値抽出6ケース

**未実施。** 直近の次タスク。まず2B、メモリ状態を確認してから4Bに進む。今回のスワップ状況では、保存と再起動を優先する。

```bash
ollama stop qwen3.5:4b
# ファイルを保存し、必要に応じMacを再起動（手動）
cd ~/git/nekogov/tmp
ollama ps
sysctl vm.swapusage
memory_pressure | tail -n 1
curl -sS http://127.0.0.1:11434/api/tags | jq '.models[].name'
```

サーバーが停止している場合は先行実証の起動手順を確認する。実行時は既存の0.8B結果を上書きしない。以下は失敗時にループを止めるため、以前提示したループにエラー確認を追加した案（未実行）。

```bash
(
  set -e
  set -o pipefail
  for case in g5e g5e2 g5e3 g5e4 g5e5 g5e6; do
    echo "===== ${case} : 2B ====="
    jq '.model = "qwen3.5:2b"' "test-${case}.json" > "test-${case}-2b.json"
    curl -fsS http://127.0.0.1:11434/api/generate \
      -H 'Content-Type: application/json' -d @"test-${case}-2b.json" \
      | jq -e 'select(.done == true and (.response | type == "string")) | del(.context)' \
      | tee "result-${case}-2b.json"
    jq -e '.response | fromjson | type == "object"' "result-${case}-2b.json" >/dev/null
  done
)
ollama ps
sysctl vm.swapusage
memory_pressure | tail -n 1
```

集計：

```bash
jq -s 'map({model,extracted:(.response|fromjson),total_seconds:(.total_duration/1e9),load_seconds:(.load_duration/1e9),output_tokens:.eval_count,done_reason})' \
  result-g5e-2b.json result-g5e2-2b.json result-g5e3-2b.json \
  result-g5e4-2b.json result-g5e5-2b.json result-g5e6-2b.json
```

2Bを停止後、状態が許せば同じ手順でモデル名・出力ファイル末尾を4bへ変更して実行。元の指示、スキーマ、質問、生成設定を変更しない。モデル比較後、両モデルのロード済み条件も反復測定する。最初の実験6問は開発セット扱いとし、後で独立した評価セットを作る。

## 14. 追加の実験計画と評価指標

| 優先 | 検証 | 内容 |
|---|---|---|
| 1 | G5-E8C/D | 2B/4Bで数値抽出6問、誤充足・誤超過を確認 |
| 2 | E7系追加 | 文番号・原文引用を同じ6問で比較、欠損・文順変更も追加 |
| 3 | Few-shot | 0.8B/2Bで例示なし対あり、独立評価質問で効果確認 |
| 4 | 非LLM抽出 | パターン抽出、フォーム入力、数値正規化、棄却率 |
| 5 | 意味検証 | 引用の存在、役割、否定、順序、世帯・年度の整合性 |
| 6 | G5-E9 | 確認済み事実とルールを連携。不明・矛盾時に判定保留 |
| 7 | G5-F | 判定済みJSONをテンプレートで説明。LLM説明との忠実性比較 |
| 8 | G6 | 複数制度、異なる管轄、旧版、例外、複数ホップの探索 |
| 9 | 実公開データ | 原典収集、レビュー、版管理、実際の制度で再評価 |

評価軸：全項目一致、項目ごとの正答、欠損と明示ゼロの識別、誤った上限充足・誤った超過、不要な保留、判断根拠の一致、出力形式、検索recall/precision、ルール結果、説明の忠実性、ロード・検索・生成時間、端末負荷、利用者確認回数。検索評価では正解ノード・条項・経路を独立に定義する。通常のキーワード検索やベクトル検索とも比較する。LLMを使わない基準を必ず用意する。

テストの追加例：年度違い、世帯違い、既申請・未受給、対象が複数、漢数字、全角数字、文順変更、複数の数字が紛れ込む、否定、訂正、矛盾、欠損、上限ちょうど、上限ゼロ、例外、無効なJSON、悪意のある文章による指示の上書き。テストデータの根拠と期待値は実装とは独立にレビューする。

## 15. Claude Codeへの引き継ぎ・実装方針

最初に既存リポジトリの構成、README、既存のテスト・スキーマ、今回のtmp内ファイルを確認する。本書のファイル名・場所は対話で使ったものを記録しており、実ファイルの有無は確認してから作業すること。前回レポート、コンセプト、ロードマップを合わせて読む。既存コードを不用意に上書きしない。

推奨する責務分割（パスは提案であり、既存構成に合わせる）：

```text
nekogov/
  docs/          実証報告、設計、運用前提、意思決定記録
  data/          原典・架空fixture・正本知識・派生データの区別
  schemas/       知識、抽出候補、確認済み事実、判定結果
  src/
    retrieval/   質問と制度の対応付け、検索、グラフ探索
    extraction/  LLM抽出・非LLM抽出、原文ID選択
    validation/  型、意味、出典、確認状態の検証
    rules/       確認済み事実と知識による確定的判定
    response/    テンプレートと説明の検証
  benchmarks/    開発用と独立評価用の質問・期待値
  results/       生ログ、集計、環境情報
  tests/         unit、integration、regression
  tmp/           今回の手動実験（移行前に保全）
```

提案する処理フロー：

```mermaid
flowchart TD
  U[利用者入力] --> E[事実抽出候補]
  U --> S[対象制度検索]
  E --> V{意味・出典・確認状態}
  V -->|不足・矛盾| C[利用者への追加確認]
  C --> V
  V -->|確認済み| R[ルールエンジン]
  S --> K[管轄・適用版・根拠の確定]
  K --> R
  R --> O[構造化された条件判定]
  O --> T[説明テンプレート]
  T --> A[利用者への案内]
```

実装は小さく始める。まず現在の6質問とG5-A/B/C/Dをfixture化し、正答・不明・誤判定を回帰試験として保存する。実装したバリデーターがE1/E3/E6を通さないかを確認する。ただし汎用的な意味検証が完成する前は、人間確認を必須にする。E5のような過剰保留を減らすことは、誤った充足を確定させないことより優先しない。

記録すべき情報：run ID、実験ID、時刻、モデルタグとID、ランタイム版、プロンプトとスキーマのハッシュ、知識版、期待値、実出力、正答評価、処理時間、キャッシュ、停止理由、メモリ計測条件。実験で誤った回答も削除せず保持する。結果表の生成はスクリプトで行い、元ログへの追跡性を確保する。

## 16. ファイルの対応表

以下は会話上の生成・使用ファイル。ローカルで再確認が必要。

| 種類 | ファイル |
|---|---|
| 初期比較 | `test-g1-fixed.json`, `policy.json`, `test-g2.json`, `test-g3.json` |
| グラフ | `graph.json`, `graph-search.mjs`, `retrieved-graph.json`, `test-g4.json` |
| 反復 | `result-g4-1.json`〜`result-g4-5.json` |
| 要素除去 | `graph-no-evidence.json`, `graph-no-edges.json`, `graph-nodes-only.json`, `test-g4a.json`, `test-g4b.json`, `test-g4ab.json`, 対応するresult |
| 表現変更 | `test-g4c.json`, `test-g4c2.json`, 対応するresult |
| ルール | `rule-engine.mjs`, `graph-v2.json`, `retrieved-graph-v2.json` |
| 数値抽出 | `test-g5e.json`, `test-g5e2.json`〜`test-g5e6.json`, 対応するresult |
| 原文引用 | `test-g5e7.json`, `result-g5e7.json` |
| 文番号 | `test-g5e7b.json`, `test-g5e7c.json`, 対応するresult |
| モデル比較 | `test-g5e7c-2b.json`, `test-g5e7c-4b.json`, 対応するresult |
| これから生成 | `test-g5e*-2b.json`, `test-g5e*-4b.json`（数値抽出6ケース。既存E7C比較を混同しない） |

## 17. 結論・現在地

今回の基礎実証で確認できたことは、固定起点のグラフ探索、限定した上限ルールの確定的判断、正しく入力した事実に対する不明処理、条件値変更に伴う判定変更である。グラフ形式の情報提供は一部のLLM回答を改善したが、質問の言い換えによって再び誤判断が発生した。0.8Bの数値直接抽出は2/6ケースにとどまり、原文引用、文番号選択でも課題が残った。2B・4Bは同一の文番号選択1問に正答した。

次はモデル別6ケース比較を実施し、モデルの能力とシステム設計の寄与を分離する。並行して、正規表現・構造化入力などLLM不使用の比較、確認済み事実の契約、知識の正本管理を進める。複数制度の実際の探索と適用版選択はその後の重要な検証課題である。

NekoGovの目的は、最小モデルを動作させることそれ自体ではない。行政情報の信頼性を保ちながら、必要な計算資源と保守コストを抑えることにある。AIの誤りを完全になくせるという前提に立たず、誤りが発生した場合にも未確認の事実を確定的な行政判断へ流さない構造を作る。
