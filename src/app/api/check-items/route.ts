import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const repo = getRepository();
  const checkItems = await repo.listCheckItems({
    search: searchParams.get("search") || undefined,
    category: searchParams.get("category") || undefined,
    buildingType: searchParams.get("buildingType") || undefined,
  });
  return NextResponse.json({ checkItems });
}

const createSchema = z.object({
  category: z.string().min(1, "カテゴリは必須です"),
  subcategory: z.string().nullable().optional(),
  item: z.string().min(1, "チェック項目名は必須です"),
  importance: z.coerce.number().int().min(1).max(5),
  reason: z.string().min(1, "重要な理由は必須です"),
  question: z.string().min(1, "次回質問は必須です"),
  law: z.string().nullable().optional(),
  building_type: z.enum(["共通", "急性期病院", "地域医療支援病院", "災害拠点病院", "ZEB"]),
  keywords: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力が不正です" },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const checkItem = await repo.createCheckItem({
    category: parsed.data.category,
    subcategory: parsed.data.subcategory || null,
    item: parsed.data.item,
    importance: parsed.data.importance as 1 | 2 | 3 | 4 | 5,
    reason: parsed.data.reason,
    question: parsed.data.question,
    law: parsed.data.law || null,
    building_type: parsed.data.building_type,
    keywords: parsed.data.keywords ?? [],
  });

  return NextResponse.json({ checkItem }, { status: 201 });
}
