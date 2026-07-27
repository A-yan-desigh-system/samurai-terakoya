import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";
import UnconfirmedItemRow from "./UnconfirmedItemRow";

export const dynamic = "force-dynamic";

async function getUnconfirmedItems(filter: "all" | "open" | "resolved") {
  const supabase = getSupabaseClient();
  let query = supabase
    .from("unconfirmed_items")
    .select("*, equipment(name), meeting_memos(title)")
    .order("created_at", { ascending: false });

  if (filter === "open") query = query.eq("resolved", false);
  if (filter === "resolved") query = query.eq("resolved", true);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

const FILTERS = [
  { value: "open", label: "未解決" },
  { value: "resolved", label: "解決済み" },
  { value: "all", label: "すべて" },
] as const;

export default async function UnconfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter: rawFilter } = await searchParams;
  const filter = FILTERS.some((f) => f.value === rawFilter)
    ? (rawFilter as "all" | "open" | "resolved")
    : "open";

  const items = await getUnconfirmedItems(filter);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">未確認事項一覧</h1>
        <p className="mt-1 text-sm text-zinc-500">
          打合せメモから AI が抽出した未確認事項です。対応が終わったら解決済みにしてください。
        </p>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/unconfirmed?filter=${f.value}`}
            className={`rounded-md px-3 py-1.5 text-sm ${
              filter === f.value
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        {items.length === 0 ? (
          <p className="text-sm text-zinc-500">該当する未確認事項はありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {items.map((item) => (
              <UnconfirmedItemRow
                key={item.id}
                item={{
                  id: item.id,
                  content: item.content,
                  category: item.category,
                  importance: item.importance,
                  resolved: item.resolved,
                  equipmentName: item.equipment?.name ?? null,
                  memoTitle: item.meeting_memos?.title ?? null,
                  memoId: item.memo_id,
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
