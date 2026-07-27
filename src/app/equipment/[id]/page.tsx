import { notFound } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import CheckItemForm from "./CheckItemForm";
import CheckItemRow from "./CheckItemRow";

export const dynamic = "force-dynamic";

async function getEquipmentDetail(id: string) {
  const supabase = getSupabaseClient();
  const [{ data: equipment }, { data: checkItems }] = await Promise.all([
    supabase.from("equipment").select("*").eq("id", id).single(),
    supabase
      .from("check_items")
      .select("*")
      .eq("equipment_id", id)
      .order("created_at", { ascending: true }),
  ]);

  return { equipment, checkItems: checkItems ?? [] };
}

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { equipment, checkItems } = await getEquipmentDetail(id);

  if (!equipment) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">{equipment.name}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {equipment.category ?? "カテゴリ未設定"} ・ {equipment.location ?? "場所未設定"}
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">チェック項目</h2>
        <CheckItemForm equipmentId={equipment.id} />
        {checkItems.length === 0 ? (
          <p className="text-sm text-zinc-500">チェック項目がまだありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {checkItems.map((item) => (
              <CheckItemRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
