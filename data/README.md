# data/

制度データの原本です。実在する一次情報に由来するものだけを置きます。
記録のしかたは [docs/data-policy.md](../docs/data-policy.md) を参照し、追加・変更したら `npm run validate` を実行してください。

| パス | 内容 |
|---|---|
| `sources/<document_id>.json` | 原典メタデータ（1文書1ファイル） |
| `sources/text/<document_id>.md` | 再配布可能な原典の抽出テキスト |
| `programs/<id>.json` | 制度（1制度1ファイル） |
| `graph/nodes.json`, `graph/edges.json` | ナレッジグラフ |
| `rules/<id>.json` | 業務ルール（1ルール1ファイル） |

架空の例示データは `tests/fixtures/example-dataset/` にあります。
