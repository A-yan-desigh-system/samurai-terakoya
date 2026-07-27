import "server-only";
import OpenAI from "openai";
import { z } from "zod";
import type { AnalysisResult, CheckItem, ExtractedContext, Project } from "@/lib/types";

export interface AnalyzeMemoResult {
  missingItems: Omit<AnalysisResult, "id" | "created_at" | "project_id">[];
  extractedContext: ExtractedContext | null;
  usedAI: boolean;
}

/** 案件の属性(病院種別・災害拠点病院・ZEB)に合致するチェック項目だけを分析対象にする。 */
export function selectRelevantCheckItems(project: Project, checkItems: CheckItem[]): CheckItem[] {
  return checkItems.filter((item) => {
    if (item.building_type === "共通") return true;
    if (item.building_type === project.hospital_type) return true;
    if (item.building_type === "災害拠点病院" && project.disaster_base_hospital) return true;
    if (item.building_type === "ZEB" && project.zeb) return true;
    return false;
  });
}

function fallbackAnalyze(memo: string, candidates: CheckItem[]): AnalyzeMemoResult {
  const normalizedMemo = memo.toLowerCase();

  const missingItems = candidates
    .filter((item) => {
      const terms = [item.item, ...item.keywords].map((t) => t.toLowerCase());
      const mentioned = terms.some((term) => term.length > 0 && normalizedMemo.includes(term));
      return !mentioned;
    })
    .map((item) => ({
      check_item_id: item.id,
      missing_item: item.item,
      category: item.category,
      importance: item.importance,
      reason: item.reason,
      question: item.question,
      risk: item.reason,
    }))
    .sort((a, b) => b.importance - a.importance);

  return { missingItems, extractedContext: null, usedAI: false };
}

const extractedContextSchema = z.object({
  hospital_use: z.string(),
  requirements: z.string(),
  equipment_conditions: z.string(),
  bcp: z.string(),
  zeb: z.string(),
  medical_equipment: z.string(),
  disaster_response: z.string(),
});

const aiResultSchema = z.object({
  extracted_context: extractedContextSchema,
  missing_check_item_ids: z.array(z.string()),
  risks: z.array(z.object({ check_item_id: z.string(), risk: z.string() })),
});

const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    extracted_context: {
      type: "object",
      description: "打合せメモから読み取れる情報の要約(該当なしは空文字)",
      properties: {
        hospital_use: { type: "string", description: "病院用途に関する記載" },
        requirements: { type: "string", description: "発注者からの要求事項" },
        equipment_conditions: { type: "string", description: "設備条件に関する記載" },
        bcp: { type: "string", description: "BCP(事業継続計画)に関する記載" },
        zeb: { type: "string", description: "ZEB・省エネに関する記載" },
        medical_equipment: { type: "string", description: "医療機器に関する記載" },
        disaster_response: { type: "string", description: "災害対策に関する記載" },
      },
      required: [
        "hospital_use",
        "requirements",
        "equipment_conditions",
        "bcp",
        "zeb",
        "medical_equipment",
        "disaster_response",
      ],
      additionalProperties: false,
    },
    missing_check_item_ids: {
      type: "array",
      description: "打合せメモの中で十分に触れられていない、または未確定と判断されるチェック項目のID一覧",
      items: { type: "string" },
    },
    risks: {
      type: "array",
      description: "missing_check_item_ids に含めた項目それぞれについて、この案件固有のリスクを一文で",
      items: {
        type: "object",
        properties: {
          check_item_id: { type: "string" },
          risk: { type: "string" },
        },
        required: ["check_item_id", "risk"],
        additionalProperties: false,
      },
    },
  },
  required: ["extracted_context", "missing_check_item_ids", "risks"],
  additionalProperties: false,
} as const;

function buildInstructions(): string {
  return `あなたは病院建築のコンストラクションマネジメント(CM)を支援する専門アシスタントです。
発注者との打合せメモを読み、以下7項目の観点で内容を要約してください。
- 病院用途 / 要求事項 / 設備条件 / BCP / ZEB / 医療機器 / 災害対策

続いて、与えられた「チェック項目一覧」の中から、打合せメモで
・明確に言及されていない
・言及はあるが結論(具体的な数値や方針)が確定していない
項目を選び、その ID を missing_check_item_ids に列挙してください。
選んだ項目それぞれについて、この案件の状況を踏まえた具体的なリスクを risks に1文で記述してください。

既に打合せメモの中で具体的な結論とともに確認が取れている項目は含めないでください。`;
}

export async function analyzeMemo({
  project,
  memo,
  checkItems,
}: {
  project: Project;
  memo: string;
  checkItems: CheckItem[];
}): Promise<AnalyzeMemoResult> {
  const candidates = selectRelevantCheckItems(project, checkItems);
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey || memo.trim().length === 0) {
    return fallbackAnalyze(memo, candidates);
  }

  try {
    const client = new OpenAI({ apiKey });
    const model = process.env.OPENAI_MODEL || "gpt-5.5";

    const projectSummary = [
      `案件名: ${project.project_name}`,
      `病院種別: ${project.hospital_type}`,
      project.beds ? `病床数: ${project.beds}床` : null,
      `災害拠点病院: ${project.disaster_base_hospital ? "はい" : "いいえ"}`,
      `ZEB: ${project.zeb ? "はい" : "いいえ"}`,
    ]
      .filter(Boolean)
      .join("\n");

    const checklistText = candidates
      .map((c) => `- id:${c.id} [${c.category}] ${c.item}`)
      .join("\n");

    const input = [
      "【案件情報】",
      projectSummary,
      "",
      "【チェック項目一覧】",
      checklistText,
      "",
      "【打合せメモ】",
      memo,
    ].join("\n");

    const response = await client.responses.create({
      model,
      instructions: buildInstructions(),
      input,
      text: {
        format: {
          type: "json_schema",
          name: "hospital_cm_analysis",
          schema: RESPONSE_JSON_SCHEMA,
          strict: true,
        },
      },
    });

    const parsed = aiResultSchema.parse(JSON.parse(response.output_text));
    const riskMap = new Map(parsed.risks.map((r) => [r.check_item_id, r.risk]));
    const candidateMap = new Map(candidates.map((c) => [c.id, c]));

    const missingItems = parsed.missing_check_item_ids
      .map((id) => candidateMap.get(id))
      .filter((item): item is CheckItem => Boolean(item))
      .map((item) => ({
        check_item_id: item.id,
        missing_item: item.item,
        category: item.category,
        importance: item.importance,
        reason: item.reason,
        question: item.question,
        risk: riskMap.get(item.id) ?? item.reason,
      }))
      .sort((a, b) => b.importance - a.importance);

    return { missingItems, extractedContext: parsed.extracted_context, usedAI: true };
  } catch (err) {
    // OpenAI 呼び出しに失敗した場合はキーワード一致によるフォールバック解析を返す
    console.error("OpenAI analysis failed, falling back to keyword matching:", err);
    return fallbackAnalyze(memo, candidates);
  }
}
