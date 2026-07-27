import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";
import MemoForm from "./MemoForm";

export const dynamic = "force-dynamic";

async function getData() {
  const supabase = getSupabaseClient();
  const [{ data: equipmentOptions }, { data: memos }] = await Promise.all([
    supabase.from("equipment").select("id, name").order("name"),
    supabase
      .from("meeting_memos")
      .select("*, equipment(name), unconfirmed_items(count)")
      .order("created_at", { ascending: false }),
  ]);

  return { equipmentOptions: equipmentOptions ?? [], memos: memos ?? [] };
}

export default async function MemosPage() {
  const { equipmentOptions, memos } = await getData();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">打合せメモ</h1>
        <p className="mt-1 text-sm text-zinc-500">
          打合せメモを登録すると、OpenAI が未確認事項を自動抽出します。
        </p>
      </div>

      <MemoForm equipmentOptions={equipmentOptions} />

      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="border-b border-zinc-100 p-4 font-semibold dark:border-zinc-800">
          登録済みメモ
        </h2>
        {memos.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">まだ打合せメモがありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {memos.map((memo) => (
              <li key={memo.id}>
                <Link
                  href={`/memos/${memo.id}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <div>
                    <p className="font-medium">{memo.title || "(無題)"}</p>
                    <p className="text-xs text-zinc-500">
                      {memo.equipment?.name ?? "設備未指定"} ・{" "}
                      {memo.meeting_date ?? new Date(memo.created_at).toLocaleDateString("ja-JP")}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-zinc-500">
                    未確認事項 {memo.unconfirmed_items?.[0]?.count ?? 0} 件
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
