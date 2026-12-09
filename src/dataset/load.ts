import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";
import {
  BenchmarkQuestion,
  GraphEdge,
  GraphNode,
  Program,
  QuestionSplit,
  Rule,
  SourceDocument,
} from "../schemas/index.ts";
import { emptyDataset, type Dataset, type Entry, type Issue } from "./types.ts";

/**
 * データセットの配置（ルートからの相対パス）。
 * - data/sources/<document_id>.json   文書メタデータ（1ファイル1文書）
 * - data/sources/text/<id>.md         再配布可能な抽出テキスト
 * - data/programs/<id>.json           制度（1ファイル1制度）
 * - data/graph/nodes.json, edges.json ノード・エッジ（配列）
 * - data/rules/<id>.json              業務ルール（1ファイル1ルール）
 * - benchmarks/<split>/*.jsonl        評価質問（1行1問）
 */
export async function loadDataset(root: string): Promise<{ dataset: Dataset; issues: Issue[] }> {
  const dataset = emptyDataset();
  const issues: Issue[] = [];
  const rel = (p: string) => path.relative(root, p) || p;

  const parseInto = <T>(schema: z.ZodType<T>, value: unknown, file: string): T | undefined => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      const where = issue.path.length > 0 ? issue.path.join(".") : "(root)";
      issues.push({ level: "error", code: "schema", message: `${where}: ${issue.message}`, file });
    }
    return undefined;
  };

  const readJson = async (absPath: string): Promise<unknown> => {
    const file = rel(absPath);
    try {
      return JSON.parse(await readFile(absPath, "utf8"));
    } catch (err) {
      issues.push({ level: "error", code: "json", message: String(err), file });
      return undefined;
    }
  };

  /** 1ファイル1エンティティのディレクトリを読む。ファイル名とIDの一致も確認する。 */
  const loadPerFile = async <T>(
    dir: string,
    schema: z.ZodType<T>,
    idOf: (v: T) => string,
    out: Entry<T>[],
  ) => {
    for (const name of await listFiles(path.join(root, dir), ".json")) {
      const abs = path.join(root, dir, name);
      const file = rel(abs);
      const raw = await readJson(abs);
      if (raw === undefined) continue;
      const data = parseInto(schema, raw, file);
      if (data === undefined) continue;
      if (`${idOf(data)}.json` !== name) {
        issues.push({
          level: "error",
          code: "filename",
          message: `ファイル名は ${idOf(data)}.json にする`,
          file,
        });
      }
      out.push({ file, data });
    }
  };

  /** 配列を持つJSONファイルを読む。ファイルがなければ0件として扱う。 */
  const loadArray = async <T>(relPath: string, schema: z.ZodType<T>, out: Entry<T>[]) => {
    const abs = path.join(root, relPath);
    if (!(await exists(abs))) return;
    const raw = await readJson(abs);
    if (raw === undefined) return;
    if (!Array.isArray(raw)) {
      issues.push({ level: "error", code: "schema", message: "配列である必要がある", file: relPath });
      return;
    }
    raw.forEach((item, i) => {
      const file = `${relPath}[${i}]`;
      const data = parseInto(schema, item, file);
      if (data !== undefined) out.push({ file, data });
    });
  };

  await loadPerFile("data/sources", SourceDocument, (d) => d.document_id, dataset.documents);
  await loadPerFile("data/programs", Program, (p) => p.id, dataset.programs);
  await loadArray("data/graph/nodes.json", GraphNode, dataset.nodes);
  await loadArray("data/graph/edges.json", GraphEdge, dataset.edges);
  await loadPerFile("data/rules", Rule, (r) => r.id, dataset.rules);

  for (const split of QuestionSplit.options) {
    const dir = path.join(root, "benchmarks", split);
    for (const name of await listFiles(dir, ".jsonl")) {
      const abs = path.join(dir, name);
      const lines = (await readFile(abs, "utf8")).split("\n");
      lines.forEach((line, i) => {
        if (line.trim() === "") return;
        const file = `${rel(abs)}:${i + 1}`;
        let raw: unknown;
        try {
          raw = JSON.parse(line);
        } catch (err) {
          issues.push({ level: "error", code: "json", message: String(err), file });
          return;
        }
        const data = parseInto(BenchmarkQuestion, raw, file);
        if (data === undefined) return;
        if (data.split !== split) {
          issues.push({
            level: "error",
            code: "split-mismatch",
            message: `split "${data.split}" の質問が benchmarks/${split}/ に置かれている`,
            file,
          });
        }
        dataset.questions.push({ file, data });
      });
    }
  }

  // 抽出テキストの実在確認
  for (const { file, data } of dataset.documents) {
    if (data.local_text_path !== null && !(await exists(path.join(root, data.local_text_path)))) {
      issues.push({
        level: "error",
        code: "missing-text",
        message: `local_text_path のファイルがない: ${data.local_text_path}`,
        file,
      });
    }
  }

  return { dataset, issues };
}

async function listFiles(dir: string, ext: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(ext))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}
