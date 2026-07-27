import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = getSupabaseClient();

  const [{ data: memo, error: memoError }, { data: unconfirmedItems, error: itemsError }] =
    await Promise.all([
      supabase.from("meeting_memos").select("*, equipment(name)").eq("id", id).single(),
      supabase
        .from("unconfirmed_items")
        .select("*")
        .eq("memo_id", id)
        .order("created_at", { ascending: true }),
    ]);

  if (memoError) {
    return NextResponse.json({ error: memoError.message }, { status: 404 });
  }
  if (itemsError) {
    return NextResponse.json({ error: itemsError.message }, { status: 500 });
  }

  return NextResponse.json({ memo, unconfirmedItems });
}
