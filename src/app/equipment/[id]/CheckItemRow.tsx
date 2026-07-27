"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CheckItem, CheckItemStatus } from "@/lib/types";

const STATUS_LABEL: Record<CheckItemStatus, string> = {
  pending: "未確認",
  ok: "OK",
  ng: "NG",
};

const STATUS_STYLE: Record<CheckItemStatus, string> = {
  pending: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  ok: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  ng: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

export default function CheckItemRow({ item }: { item: CheckItem }) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  async function updateStatus(status: CheckItemStatus) {
    setUpdating(true);
    await fetch(`/api/check-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setUpdating(false);
    router.refresh();
  }

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-xs text-zinc-500">{item.description}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[item.status]}`}>
          {STATUS_LABEL[item.status]}
        </span>
        <select
          className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
          value={item.status}
          disabled={updating}
          onChange={(e) => updateStatus(e.target.value as CheckItemStatus)}
        >
          <option value="pending">未確認</option>
          <option value="ok">OK</option>
          <option value="ng">NG</option>
        </select>
      </div>
    </li>
  );
}
