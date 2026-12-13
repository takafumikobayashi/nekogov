import type { FactDefinition, Rule } from "../schemas/index.ts";
import { applicantFacts } from "./contract.ts";

type JsonSchema = Record<string, unknown>;

/** 事実1つの値の JSON Schema。値がないことを表す null を必ず許す。 */
export function valueSchema(def: FactDefinition): JsonSchema {
  const base: JsonSchema = { description: def.description };
  switch (def.type) {
    case "boolean":
      return { ...base, type: ["boolean", "null"] };
    case "date":
      return { ...base, type: ["string", "null"], pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
    case "string":
      return def.enum !== undefined ? { ...base, enum: [...def.enum, null] } : { ...base, type: ["string", "null"] };
    case "number":
      return {
        ...base,
        type: [def.integer === true ? "integer" : "number", "null"],
        ...(def.minimum !== undefined ? { minimum: def.minimum } : {}),
        ...(def.maximum !== undefined ? { maximum: def.maximum } : {}),
      };
  }
}

/**
 * LLM の構造化出力に渡す抽出スキーマを、ルールの申請者の事実から作る。
 * - values:     事実ごとに値だけ（報告書の方式 M2）
 * - with_quote: 事実ごとに { quote, value }。quote は利用者の原文からの引用（方式 M3）
 * 制度側の状態（program_state）は含めない。抽出値は候補で、ルールには利用者の確認後に渡す。
 */
export function extractionSchema(rule: Rule, variant: "values" | "with_quote" = "values"): JsonSchema {
  const facts = applicantFacts(rule);
  const properties: Record<string, JsonSchema> = {};
  for (const def of facts) {
    properties[def.name] =
      variant === "values"
        ? valueSchema(def)
        : {
            type: "object",
            description: def.description,
            properties: {
              quote: { type: ["string", "null"], description: "根拠となる利用者の原文をそのまま引用する。なければ null" },
              value: valueSchema(def),
            },
            required: ["quote", "value"],
            additionalProperties: false,
          };
  }
  return {
    type: "object",
    properties,
    required: facts.map((f) => f.name),
    additionalProperties: false,
  };
}

export interface FormField {
  name: string;
  label: string;
  input: "yes_no" | "integer" | "number" | "select" | "date" | "text";
  options?: string[];
  min?: number;
  max?: number;
}

/** 利用者が直接入力・確認するフォームの項目。空欄は「未確認」として扱う（既定値を入れない）。 */
export function formFields(rule: Rule): FormField[] {
  return applicantFacts(rule).map((def) => {
    const field: FormField = { name: def.name, label: def.description, input: "text" };
    switch (def.type) {
      case "boolean":
        return { ...field, input: "yes_no" };
      case "date":
        return { ...field, input: "date" };
      case "string":
        return def.enum !== undefined ? { ...field, input: "select", options: def.enum } : field;
      case "number":
        return {
          ...field,
          input: def.integer === true ? "integer" : "number",
          ...(def.minimum !== undefined ? { min: def.minimum } : {}),
          ...(def.maximum !== undefined ? { max: def.maximum } : {}),
        };
    }
  });
}
