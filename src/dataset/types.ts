import type {
  BenchmarkQuestion,
  GraphEdge,
  GraphNode,
  Program,
  Rule,
  SourceDocument,
} from "../schemas/index.ts";

/** 読み込んだ値と、その出どころ（ファイルパス、JSONLなら行番号付き）。 */
export interface Entry<T> {
  file: string;
  data: T;
}

export interface Dataset {
  documents: Entry<SourceDocument>[];
  programs: Entry<Program>[];
  nodes: Entry<GraphNode>[];
  edges: Entry<GraphEdge>[];
  rules: Entry<Rule>[];
  questions: Entry<BenchmarkQuestion>[];
}

export interface Issue {
  level: "error" | "warning";
  code: string;
  message: string;
  file: string;
}

export function emptyDataset(): Dataset {
  return { documents: [], programs: [], nodes: [], edges: [], rules: [], questions: [] };
}
