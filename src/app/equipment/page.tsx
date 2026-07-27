import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";
import EquipmentForm from "./EquipmentForm";

export const dynamic = "force-dynamic";

async function getEquipmentList() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("equipment")
    .select("*, check_items(count)")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export default async function EquipmentPage() {
  const equipmentList = await getEquipmentList();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">設備・チェック項目</h1>
        <p className="mt-1 text-sm text-zinc-500">
          設備を登録し、各設備のチェック項目を管理します。
        </p>
      </div>

      <EquipmentForm />

      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        {equipmentList.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">登録済みの設備がありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {equipmentList.map((equipment) => (
              <li key={equipment.id}>
                <Link
                  href={`/equipment/${equipment.id}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <div>
                    <p className="font-medium">{equipment.name}</p>
                    <p className="text-xs text-zinc-500">
                      {equipment.category ?? "カテゴリ未設定"} ・{" "}
                      {equipment.location ?? "場所未設定"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-zinc-500">
                    チェック項目 {equipment.check_items?.[0]?.count ?? 0} 件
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
