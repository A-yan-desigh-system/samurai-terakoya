import "server-only";
import OpenAI from "openai";
import { z } from "zod";

const extractedItemSchema = z.object({
  content: z.string(),
  category: z.string(),
  importance: z.enum(["low", "medium", "high"]),
});

const extractionResultSchema = z.object({
  items: z.array(extractedItemSchema),
});

export type ExtractedUnconfirmedItem = z.infer<typeof extractedItemSchema>;

const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      description: "打合せメモから抽出した未確認・未解決事項の一覧",
      items: {
        type: "object",
        properties: {
          content: {
            type: "string",
            description: "未確認事項の具体的な内容",
          },
          category: {
            type: "string",
            description: "分類の例: 仕様, 納期, 安全, コスト, 手配, その他",
          },
          importance: {
            type: "string",
            enum: ["low", "medium", "high"],
            description: "対応の緊急度・重要度",
          },
        },
        required: ["content", "category", "importance"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

let client: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (client) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY を環境変数に設定してください。");
  }
  client = new OpenAI({ apiKey });
  return client;
}

const INSTRUCTIONS = `あなたは設備の構成管理(CM)を担当するプロジェクトメンバーを支援するアシスタントです。
入力される打合せメモを読み、その中でまだ結論が出ていない事項・確認が取れていない事項・
持ち帰り(宿題)になっている事項・仕様や納期が未決定の事項を漏れなく抽出してください。

ルール:
- 既に合意/決定済みの事項は含めない。
- 単なる報告や事実の共有は含めない。
- 1つの未確認事項につき1エントリとする。
- content は誰が読んでも状況が分かるように具体的に記述する。
- 該当する事項が無い場合は items を空配列にする。`;

export interface ExtractUnconfirmedItemsInput {
  memoContent: string;
  equipmentName?: string | null;
  pendingCheckItemTitles?: string[];
}

export async function extractUnconfirmedItems({
  memoContent,
  equipmentName,
  pendingCheckItemTitles,
}: ExtractUnconfirmedItemsInput): Promise<ExtractedUnconfirmedItem[]> {
  const openai = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-5.5";

  const contextLines = [
    equipmentName ? `対象設備: ${equipmentName}` : null,
    pendingCheckItemTitles && pendingCheckItemTitles.length > 0
      ? `未完了のチェック項目: ${pendingCheckItemTitles.join(", ")}`
      : null,
  ].filter(Boolean);

  const input = [
    contextLines.length > 0 ? contextLines.join("\n") : null,
    "---",
    "打合せメモ:",
    memoContent,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await openai.responses.create({
    model,
    instructions: INSTRUCTIONS,
    input,
    text: {
      format: {
        type: "json_schema",
        name: "unconfirmed_items",
        schema: RESPONSE_JSON_SCHEMA,
        strict: true,
      },
    },
  });

  const raw = JSON.parse(response.output_text);
  const parsed = extractionResultSchema.parse(raw);
  return parsed.items;
}
