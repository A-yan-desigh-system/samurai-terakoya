import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";
import { extractUnconfirmedItems } from "@/lib/openai";

export async function GET() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("meeting_memos")
    .select("*, equipment(name), unconfirmed_items(count)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ memos: data });
}

const createSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, "打合せメモの内容は必須です"),
  equipment_id: z.string().uuid().optional().nullable(),
  meeting_date: z.string().optional().nullable(),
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
  const { title, content, equipment_id, meeting_date } = parsed.data;

  let equipmentName: string | null = null;
  let pendingCheckItemTitles: string[] = [];

  if (equipment_id) {
    const [{ data: equipment }, { data: pendingItems }] = await Promise.all([
      supabase.from("equipment").select("name").eq("id", equipment_id).single(),
      supabase
        .from("check_items")
        .select("title")
        .eq("equipment_id", equipment_id)
        .eq("status", "pending"),
    ]);
    equipmentName = equipment?.name ?? null;
    pendingCheckItemTitles = (pendingItems ?? []).map((item) => item.title);
  }

  let extractedItems;
  try {
    extractedItems = await extractUnconfirmedItems({
      memoContent: content,
      equipmentName,
      pendingCheckItemTitles,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "OpenAI API の呼び出しに失敗しました";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const { data: memo, error: memoError } = await supabase
    .from("meeting_memos")
    .insert({
      title: title || null,
      content,
      equipment_id: equipment_id || null,
      meeting_date: meeting_date || null,
    })
    .select("*")
    .single();

  if (memoError) {
    return NextResponse.json({ error: memoError.message }, { status: 500 });
  }

  let unconfirmedItems = [];
  if (extractedItems.length > 0) {
    const { data: inserted, error: itemsError } = await supabase
      .from("unconfirmed_items")
      .insert(
        extractedItems.map((item) => ({
          memo_id: memo.id,
          equipment_id: equipment_id || null,
          content: item.content,
          category: item.category,
          importance: item.importance,
        })),
      )
      .select("*");

    if (itemsError) {
      return NextResponse.json({ error: itemsError.message }, { status: 500 });
    }
    unconfirmedItems = inserted ?? [];
  }

  return NextResponse.json({ memo, unconfirmedItems }, { status: 201 });
}
