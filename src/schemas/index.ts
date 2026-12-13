export * from "./common.ts";
export * from "./document.ts";
export * from "./program.ts";
export * from "./graph.ts";
export * from "./rule.ts";
export * from "./question.ts";
export * from "./fact.ts";
export * from "./benchmark.ts";

import { SourceDocument } from "./document.ts";
import { Program } from "./program.ts";
import { GraphEdge, GraphNode } from "./graph.ts";
import { Rule, RuleResult } from "./rule.ts";
import { BenchmarkQuestion } from "./question.ts";
import { ExtractionCase, UserFact } from "./fact.ts";
import { MethodSet, RunRecord } from "./benchmark.ts";

/** JSON Schema として書き出す対象。ファイル名 → スキーマ。 */
export const exportedSchemas = {
  "source-document": SourceDocument,
  program: Program,
  "graph-node": GraphNode,
  "graph-edge": GraphEdge,
  rule: Rule,
  "rule-result": RuleResult,
  "benchmark-question": BenchmarkQuestion,
  "user-fact": UserFact,
  "extraction-case": ExtractionCase,
  "extraction-methods": MethodSet,
  "run-record": RunRecord,
} as const;
