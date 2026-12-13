/**
 * 構造化出力の検査に使う、JSON Schema の小さな部分集合の検証器。
 * 抽出スキーマで使うキーワードだけに対応する。対応しないキーワードがあれば例外にする
 * （黙って無視すると、検査したつもりで通してしまうため）。
 * Ollama がスキーマで出力を制約しても、ここで独立に検査する。
 */
const SUPPORTED = new Set([
  "type",
  "enum",
  "properties",
  "required",
  "additionalProperties",
  "minimum",
  "maximum",
  "pattern",
  "description",
]);

type Schema = Record<string, unknown>;

/** スキーマが対応範囲内か。範囲外のキーワードを返す。 */
export function unsupportedKeywords(schema: unknown, path = "$"): string[] {
  if (typeof schema !== "object" || schema === null) return [`${path}: スキーマがオブジェクトではない`];
  const out: string[] = [];
  const s = schema as Schema;
  for (const k of Object.keys(s)) if (!SUPPORTED.has(k)) out.push(`${path}.${k}`);
  if (s.additionalProperties !== undefined && s.additionalProperties !== false) {
    out.push(`${path}.additionalProperties（false 以外）`);
  }
  if (typeof s.properties === "object" && s.properties !== null) {
    for (const [k, v] of Object.entries(s.properties)) out.push(...unsupportedKeywords(v, `${path}.${k}`));
  }
  return out;
}

/** 値をスキーマで検査し、違反の説明を返す（空なら適合）。 */
export function checkJsonSchema(schema: Schema, value: unknown, path = "$"): string[] {
  const errors: string[] = [];
  if (schema.enum !== undefined) {
    const allowed = schema.enum as unknown[];
    if (!allowed.some((a) => a === value)) errors.push(`${path}: 許可された値（${JSON.stringify(allowed)}）ではない`);
    return errors;
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? (schema.type as string[]) : [schema.type as string];
    if (!types.some((t) => isType(t, value))) {
      errors.push(`${path}: 型が ${types.join(" / ")} ではない`);
      return errors;
    }
  }
  if (typeof value === "number") {
    if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${path}: ${schema.minimum} 未満`);
    if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${path}: ${schema.maximum} を超える`);
  }
  if (typeof value === "string" && typeof schema.pattern === "string" && !new RegExp(schema.pattern, "u").test(value)) {
    errors.push(`${path}: パターン ${schema.pattern} に合わない`);
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const props = (schema.properties ?? {}) as Record<string, Schema>;
    for (const k of (schema.required ?? []) as string[]) if (!(k in obj)) errors.push(`${path}.${k}: 必須の項目がない`);
    for (const [k, v] of Object.entries(obj)) {
      if (k in props) errors.push(...checkJsonSchema(props[k]!, v, `${path}.${k}`));
      else if (schema.additionalProperties === false) errors.push(`${path}.${k}: 定義にない項目`);
    }
  }
  return errors;
}

function isType(t: string, v: unknown): boolean {
  switch (t) {
    case "null":
      return v === null;
    case "boolean":
      return typeof v === "boolean";
    case "string":
      return typeof v === "string";
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "integer":
      return typeof v === "number" && Number.isSafeInteger(v);
    case "object":
      return typeof v === "object" && v !== null && !Array.isArray(v);
    case "array":
      return Array.isArray(v);
    default:
      return false;
  }
}
