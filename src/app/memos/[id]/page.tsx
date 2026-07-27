import { notFound } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import type { Importance } from "@/lib/types";

export const dynamic = "force-dynamic";

const IMPORTANCE_LABEL: Record<Importance, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

async function getMemoDetail(id: string) {
  const supabase = getSupabaseClient();
  const [{ data: memo }, { data: unconfirmedItems }] = await Promise.all([
    supabase.from("meeting_memos").select("*, equipment(name)").eq("id", id).single(),
    supabase
      .from("unconfirmed_items")
      .select("*")
      .eq("memo_id", id)
      .order("created_at", { ascending: true }),
  ]);

  return { memo, unconfirmedItems: unconfirmedItems ?? [] };
}

export default async function MemoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { memo, unconfirmedItems } = await getMemoDetail(id);

  if (!memo) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">{memo.title || "(無題)"}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {memo.equipment?.name ?? "設備未指定"} ・{" "}
          {memo.meeting_date ?? new Date(memo.created_at).toLocaleDateString("ja-JP")}
        </p>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">メモ本文</h2>
        <p className="whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
          {memo.content}
        </p>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">AIが抽出した未確認事項</h2>
        {unconfirmedItems.length === 0 ? (
          <p className="text-sm text-zinc-500">未確認事項はありません。</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {unconfirmedItems.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm">{item.content}</p>
                  {item.category && (
                    <p className="mt-0.5 text-xs text-zinc-500">{item.category}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                    重要度: {IMPORTANCE_LABEL[item.importance as Importance] ?? item.importance}
                  </span>
                  {item.resolved && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700 dark:bg-green-900 dark:text-green-300">
                      解決済み
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
