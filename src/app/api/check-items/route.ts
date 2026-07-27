import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";

const createSchema = z.object({
  equipment_id: z.string().uuid(),
  title: z.string().min(1, "チェック項目名は必須です"),
  description: z.string().optional(),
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

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("check_items")
    .insert({
      equipment_id: parsed.data.equipment_id,
      title: parsed.data.title,
      description: parsed.data.description || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ checkItem: data }, { status: 201 });
}
