import fs from "node:fs";

const graph = JSON.parse(
    fs.readFileSync(
      process.argv[4] || "retrieved-graph.json",
      "utf8"
    )
  );

// エッジをたどって関連ノードを取得
function relatedNode(from, type) {
  const edges = graph.edges.filter(
    e => e.from === from && e.type === type
  );

  if (edges.length !== 1) {
    throw new Error(`Invalid relation: ${from} ${type}`);
  }

  const node = graph.nodes.find(
    n => n.id === edges[0].to
  );

  if (!node) {
    throw new Error("Referenced node not found");
  }

  return node;
}

// グラフから制度条件を取得
const limit = relatedNode("program", "HAS_LIMIT");
const count = relatedNode(limit.id, "HAS_COUNT");
const scope = relatedNode(limit.id, "HAS_SCOPE");
const period = relatedNode(limit.id, "HAS_PERIOD");

if (
  !Number.isSafeInteger(count.value) ||
  count.value < 0 ||
  count.unit !== "匹" ||
  scope.value !== "世帯" ||
  period.value !== "年度"
) {
  throw new Error("Invalid policy conditions");
}

// 助成上限の判定
function evaluate(already, requested) {
  const valid = n =>
    Number.isSafeInteger(n) && n >= 0;

  const known =
    valid(already) &&
    valid(requested) &&
    requested > 0 &&
    Number.isSafeInteger(already + requested);

  const total = known
    ? already + requested
    : null;

  const decision = !known
    ? "unknown"
    : total <= count.value
      ? "pass"
      : "fail";

  return {
    alreadySubsidizedCount: already,
    requestedCount: requested,
    totalCount: total,
    annualLimit: count.value,
    scope: scope.value,
    period: period.value,
    decision,
    evidence: limit.evidence,
    overallEligibility:
      decision === "fail"
        ? "ineligible"
        : "unknown"
  };
}

// コマンドラインから入力
function parseCount(value) {
  if (!value || value === "null") return null;
  return Number(value);
}

const already = parseCount(process.argv[2]);
const requested = parseCount(process.argv[3]);

console.log(JSON.stringify(
  evaluate(already, requested),
  null,
  2
));