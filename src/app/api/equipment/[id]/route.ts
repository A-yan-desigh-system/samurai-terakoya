import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = getSupabaseClient();

  const [{ data: equipment, error: equipmentError }, { data: checkItems, error: checkItemsError }] =
    await Promise.all([
      supabase.from("equipment").select("*").eq("id", id).single(),
      supabase
        .from("check_items")
        .select("*")
        .eq("equipment_id", id)
        .order("created_at", { ascending: true }),
    ]);

  if (equipmentError) {
    return NextResponse.json({ error: equipmentError.message }, { status: 404 });
  }
  if (checkItemsError) {
    return NextResponse.json({ error: checkItemsError.message }, { status: 500 });
  }

  return NextResponse.json({ equipment, checkItems });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("equipment").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
