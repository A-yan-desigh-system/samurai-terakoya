import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const resolvedParam = searchParams.get("resolved");

  const supabase = getSupabaseClient();
  let query = supabase
    .from("unconfirmed_items")
    .select("*, equipment(name), meeting_memos(title, meeting_date)")
    .order("created_at", { ascending: false });

  if (resolvedParam === "true") {
    query = query.eq("resolved", true);
  } else if (resolvedParam === "false") {
    query = query.eq("resolved", false);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ unconfirmedItems: data });
}
