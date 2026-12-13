import fs from "node:fs";

const graph = JSON.parse(
  fs.readFileSync(
    process.argv[2] || "graph.json",
    "utf8"
  )
);

const visited = new Set();
const results = [];
const traversedEdges = [];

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

traverse("program");

console.log(JSON.stringify({
  nodes: results,
  edges: traversedEdges
}, null, 2));