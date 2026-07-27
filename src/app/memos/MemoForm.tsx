"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Importance } from "@/lib/types";

interface ExtractedItem {
  id: string;
  content: string;
  category: string | null;
  importance: Importance;
}

const IMPORTANCE_LABEL: Record<Importance, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export default function MemoForm({
  equipmentOptions,
}: {
  equipmentOptions: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedItem[] | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    const res = await fetch("/api/memos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        content,
        equipment_id: equipmentId || null,
        meeting_date: meetingDate || null,
      }),
    });

    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "解析に失敗しました");
      return;
    }

    const body = await res.json();
    setResult(body.unconfirmedItems ?? []);
    setTitle("");
    setContent("");
    setMeetingDate("");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="font-semibold">打合せメモを登録</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            placeholder="タイトル"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            value={equipmentId}
            onChange={(e) => setEquipmentId(e.target.value)}
          >
            <option value="">対象設備 (任意)</option>
            {equipmentOptions.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            value={meetingDate}
            onChange={(e) => setMeetingDate(e.target.value)}
          />
        </div>
        <textarea
          className="min-h-40 rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          placeholder="打合せメモの内容を貼り付けてください"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-fit rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {submitting ? "AIが解析中..." : "登録してAIで解析"}
        </button>
      </form>

      {result && (
        <div className="rounded-md border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
          <p className="mb-2 text-sm font-medium">
            抽出された未確認事項 ({result.length} 件)
          </p>
          {result.length === 0 ? (
            <p className="text-sm text-zinc-500">未確認事項は見つかりませんでした。</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {result.map((item) => (
                <li key={item.id} className="text-sm">
                  <span className="mr-2 rounded-full bg-white px-2 py-0.5 text-xs dark:bg-zinc-800">
                    {IMPORTANCE_LABEL[item.importance]}
                  </span>
                  {item.content}
                  {item.category && (
                    <span className="ml-2 text-xs text-zinc-500">({item.category})</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
