"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Importance } from "@/lib/types";

const IMPORTANCE_LABEL: Record<Importance, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

interface Row {
  id: string;
  content: string;
  category: string | null;
  importance: Importance;
  resolved: boolean;
  equipmentName: string | null;
  memoTitle: string | null;
  memoId: string;
}

export default function UnconfirmedItemRow({ item }: { item: Row }) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  async function toggleResolved() {
    setUpdating(true);
    await fetch(`/api/unconfirmed-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved: !item.resolved }),
    });
    setUpdating(false);
    router.refresh();
  }

  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className={`text-sm ${item.resolved ? "text-zinc-400 line-through" : ""}`}>
          {item.content}
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">
          {item.equipmentName ?? "設備未指定"} ・ {item.category ?? "分類なし"} ・{" "}
          <a href={`/memos/${item.memoId}`} className="hover:underline">
            {item.memoTitle || "打合せメモを見る"}
          </a>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
          重要度: {IMPORTANCE_LABEL[item.importance]}
        </span>
        <button
          onClick={toggleResolved}
          disabled={updating}
          className={`rounded-md px-3 py-1 text-xs font-medium disabled:opacity-50 ${
            item.resolved
              ? "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              : "bg-green-600 text-white"
          }`}
        >
          {item.resolved ? "未解決に戻す" : "解決済みにする"}
        </button>
      </div>
    </li>
  );
}
