import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  category: z.string().min(1).optional(),
  subcategory: z.string().nullable().optional(),
  item: z.string().min(1).optional(),
  importance: z.coerce.number().int().min(1).max(5).optional(),
  reason: z.string().min(1).optional(),
  question: z.string().min(1).optional(),
  law: z.string().nullable().optional(),
  building_type: z
    .enum(["共通", "急性期病院", "地域医療支援病院", "災害拠点病院", "ZEB"])
    .optional(),
  keywords: z.array(z.string()).optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力が不正です" },
      { status: 400 },
    );
  }

  const { importance, ...rest } = parsed.data;
  const repo = getRepository();
  const checkItem = await repo.updateCheckItem(id, {
    ...rest,
    ...(importance !== undefined ? { importance: importance as 1 | 2 | 3 | 4 | 5 } : {}),
  });
  return NextResponse.json({ checkItem });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const repo = getRepository();
  await repo.deleteCheckItem(id);
  return NextResponse.json({ ok: true });
}
