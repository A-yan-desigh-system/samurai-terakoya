import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function getSummary() {
  const supabase = getSupabaseClient();
  const [equipmentCount, pendingCheckItems, openUnconfirmedItems, recentUnconfirmed] =
    await Promise.all([
      supabase.from("equipment").select("id", { count: "exact", head: true }),
      supabase
        .from("check_items")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("unconfirmed_items")
        .select("id", { count: "exact", head: true })
        .eq("resolved", false),
      supabase
        .from("unconfirmed_items")
        .select("*, equipment(name)")
        .eq("resolved", false)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  return {
    equipmentCount: equipmentCount.count ?? 0,
    pendingCheckItems: pendingCheckItems.count ?? 0,
    openUnconfirmedItems: openUnconfirmedItems.count ?? 0,
    recentUnconfirmed: recentUnconfirmed.data ?? [],
  };
}

const IMPORTANCE_LABEL: Record<string, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export default async function Home() {
  const summary = await getSummary();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold">ダッシュボード</h1>
        <p className="mt-1 text-sm text-zinc-500">
          設備のチェック項目状況と、打合せメモから抽出された未確認事項を確認できます。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard label="登録設備数" value={summary.equipmentCount} href="/equipment" />
        <SummaryCard
          label="未完了チェック項目"
          value={summary.pendingCheckItems}
          href="/equipment"
        />
        <SummaryCard
          label="未解決の未確認事項"
          value={summary.openUnconfirmedItems}
          href="/unconfirmed"
        />
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">直近の未確認事項</h2>
          <Link href="/unconfirmed" className="text-sm text-blue-600 hover:underline">
            すべて見る →
          </Link>
        </div>
        {summary.recentUnconfirmed.length === 0 ? (
          <p className="text-sm text-zinc-500">未解決の未確認事項はありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {summary.recentUnconfirmed.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="text-sm">{item.content}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {item.equipment?.name ?? "設備未指定"} ・ {item.category ?? "分類なし"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  重要度: {IMPORTANCE_LABEL[item.importance] ?? item.importance}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </Link>
  );
}
