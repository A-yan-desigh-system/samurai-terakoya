import { getRepository } from "@/lib/db";
import CheckItemsManager from "./CheckItemsManager";

export const dynamic = "force-dynamic";

export default async function CheckItemsPage() {
  const repo = getRepository();
  const checkItems = await repo.listCheckItems();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">チェック項目管理</h1>
        <p className="mt-1 text-sm text-zinc-500">
          AI分析の基準となる病院建設チェック項目を管理します。CSVでの一括インポート・エクスポートに対応しています。
        </p>
      </div>
      <CheckItemsManager initialItems={checkItems} />
    </div>
  );
}
