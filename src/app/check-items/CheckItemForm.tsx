"use client";

import { useState } from "react";
import type { BuildingTypeTag, CheckItem, CheckItemInput } from "@/lib/types";

const BUILDING_TYPES: BuildingTypeTag[] = [
  "共通",
  "急性期病院",
  "地域医療支援病院",
  "災害拠点病院",
  "ZEB",
];

interface Props {
  initial?: CheckItem;
  onCancel: () => void;
  onSubmit: (input: CheckItemInput) => Promise<string | null>;
}

export default function CheckItemForm({ initial, onCancel, onSubmit }: Props) {
  const [category, setCategory] = useState(initial?.category ?? "");
  const [subcategory, setSubcategory] = useState(initial?.subcategory ?? "");
  const [item, setItem] = useState(initial?.item ?? "");
  const [importance, setImportance] = useState<1 | 2 | 3 | 4 | 5>(initial?.importance ?? 3);
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [law, setLaw] = useState(initial?.law ?? "");
  const [buildingType, setBuildingType] = useState<BuildingTypeTag>(
    initial?.building_type ?? "共通",
  );
  const [keywords, setKeywords] = useState(initial?.keywords.join(",") ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const err = await onSubmit({
      category,
      subcategory: subcategory || null,
      item,
      importance,
      reason,
      question,
      law: law || null,
      building_type: buildingType,
      keywords: keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
    });

    setSubmitting(false);
    if (err) setError(err);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800/50"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          className="input"
          placeholder="カテゴリ (必須)"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        />
        <input
          className="input"
          placeholder="サブカテゴリ"
          value={subcategory}
          onChange={(e) => setSubcategory(e.target.value)}
        />
        <select
          className="input"
          value={buildingType}
          onChange={(e) => setBuildingType(e.target.value as BuildingTypeTag)}
        >
          {BUILDING_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <input
        className="input"
        placeholder="チェック項目名 (必須)"
        value={item}
        onChange={(e) => setItem(e.target.value)}
        required
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <textarea
          className="input min-h-20"
          placeholder="重要な理由 (必須)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
        <textarea
          className="input min-h-20"
          placeholder="次回質問 (必須)"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-zinc-500">重要度</span>
          <select
            className="input"
            value={importance}
            onChange={(e) => setImportance(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
                {"☆".repeat(5 - n)}
              </option>
            ))}
          </select>
        </label>
        <input
          className="input"
          placeholder="根拠法令"
          value={law}
          onChange={(e) => setLaw(e.target.value)}
        />
        <input
          className="input"
          placeholder="キーワード (カンマ区切り)"
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {submitting ? "保存中..." : "保存"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
        >
          キャンセル
        </button>
      </div>
    </form>
  );
}
