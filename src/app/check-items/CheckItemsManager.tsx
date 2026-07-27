"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import ImportanceStars from "@/components/ImportanceStars";
import type { CheckItem, CheckItemInput } from "@/lib/types";
import CheckItemForm from "./CheckItemForm";

export default function CheckItemsManager({ initialItems }: { initialItems: CheckItem[] }) {
  const [items, setItems] = useState<CheckItem[]>(initialItems);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((i) => {
      if (categoryFilter && i.category !== categoryFilter) return false;
      if (!needle) return true;
      const haystack = [i.category, i.subcategory ?? "", i.item, i.reason, i.question, i.law ?? "", ...i.keywords]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [items, search, categoryFilter]);

  async function refetch() {
    const res = await fetch("/api/check-items");
    const body = await res.json();
    setItems(body.checkItems ?? []);
  }

  async function handleAdd(input: CheckItemInput): Promise<string | null> {
    const res = await fetch("/api/check-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return body.error ?? "登録に失敗しました";
    }
    await refetch();
    setShowAddForm(false);
    return null;
  }

  async function handleUpdate(id: string, input: CheckItemInput): Promise<string | null> {
    const res = await fetch(`/api/check-items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return body.error ?? "更新に失敗しました";
    }
    await refetch();
    setEditingId(null);
    return null;
  }

  async function handleDelete(id: string) {
    if (!confirm("このチェック項目を削除しますか？")) return;
    await fetch(`/api/check-items/${id}`, { method: "DELETE" });
    await refetch();
  }

  async function handleImport(file: File) {
    setImporting(true);
    setImportMessage(null);
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/check-items/import", { method: "POST", body: formData });
    const body = await res.json().catch(() => ({}));
    setImporting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!res.ok) {
      setImportMessage(`エラー: ${body.error ?? "インポートに失敗しました"}`);
      return;
    }
    await refetch();
    const errCount = body.errors?.length ?? 0;
    setImportMessage(
      `${body.imported}件をインポートしました${errCount > 0 ? `(スキップ ${errCount}件)` : ""}`,
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <input
          className="input min-w-48 flex-1"
          placeholder="検索 (項目名・理由・質問・キーワード等)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">すべてのカテゴリ</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            setShowAddForm((v) => !v);
            setEditingId(null);
          }}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-zinc-900"
        >
          + チェック項目追加
        </button>
        <Link
          href="/api/check-items/export"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
        >
          CSVエクスポート
        </Link>
        <label className="rounded-md border border-zinc-300 px-4 py-2 text-sm cursor-pointer dark:border-zinc-600">
          {importing ? "インポート中..." : "CSVインポート"}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
            }}
          />
        </label>
      </div>

      {importMessage && (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">{importMessage}</p>
      )}

      {showAddForm && (
        <CheckItemForm onCancel={() => setShowAddForm(false)} onSubmit={handleAdd} />
      )}

      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-100 p-4 text-sm text-zinc-500 dark:border-zinc-800">
          <span>{filtered.length} 件表示中 (全{items.length}件)</span>
        </div>
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {filtered.map((checkItem) =>
            editingId === checkItem.id ? (
              <li key={checkItem.id} className="p-4">
                <CheckItemForm
                  initial={checkItem}
                  onCancel={() => setEditingId(null)}
                  onSubmit={(input) => handleUpdate(checkItem.id, input)}
                />
              </li>
            ) : (
              <li key={checkItem.id} className="flex items-start justify-between gap-4 p-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {checkItem.category}
                      {checkItem.subcategory ? ` / ${checkItem.subcategory}` : ""}
                    </span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {checkItem.building_type}
                    </span>
                    <ImportanceStars importance={checkItem.importance} />
                  </div>
                  <p className="mt-1 font-medium">{checkItem.item}</p>
                  <p className="mt-1 text-xs text-zinc-500">理由: {checkItem.reason}</p>
                  <p className="text-xs text-zinc-500">質問: {checkItem.question}</p>
                  {checkItem.law && (
                    <p className="text-xs text-zinc-400">根拠法令: {checkItem.law}</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  <button
                    onClick={() => {
                      setEditingId(checkItem.id);
                      setShowAddForm(false);
                    }}
                    className="rounded-md border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-600"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => handleDelete(checkItem.id)}
                    className="rounded-md border border-red-300 px-3 py-1 text-xs text-red-600 dark:border-red-900"
                  >
                    削除
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}
