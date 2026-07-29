"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ImportanceStars from "@/components/ImportanceStars";
import type { AnalysisResult, ExtractedContext } from "@/lib/types";

interface Props {
  projectId: string;
  initialMemo: string;
  initialResults: AnalysisResult[];
}

const CONTEXT_LABELS: Record<keyof ExtractedContext, string> = {
  hospital_use: "病院用途",
  requirements: "要求事項",
  equipment_conditions: "設備条件",
  bcp: "BCP",
  zeb: "ZEB",
  medical_equipment: "医療機器",
  disaster_response: "災害対策",
};

export default function MemoAnalyzer({ projectId, initialMemo, initialResults }: Props) {
  const router = useRouter();
  const [memo, setMemo] = useState(initialMemo);
  const [results, setResults] = useState<AnalysisResult[]>(initialResults);
  const [extractedContext, setExtractedContext] = useState<ExtractedContext | null>(null);
  const [usedAI, setUsedAI] = useState<boolean | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    setAnalyzing(true);
    setError(null);

    const res = await fetch(`/api/projects/${projectId}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memo }),
    });

    setAnalyzing(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "AI分析に失敗しました");
      return;
    }

    const body = await res.json();
    setResults(body.analysisResults ?? []);
    setExtractedContext(body.extractedContext ?? null);
    setUsedAI(body.usedAI ?? false);
    router.refresh();
  }

  const risks = Array.from(new Set(results.map((r) => r.risk))).filter(Boolean);
  const questions = Array.from(new Set(results.map((r) => r.question))).filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">打合せメモ入力</h2>
        <textarea
          className="input min-h-48"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="発注者との打合せ内容を貼り付けてください"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          onClick={handleAnalyze}
          disabled={analyzing || memo.trim().length === 0}
          className="w-fit rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {analyzing ? "AIが分析中..." : "AIで分析する"}
        </button>
      </section>

      <section className="flex flex-col gap-6 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">AI分析結果</h2>
          {usedAI !== null && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {usedAI ? "OpenAI APIによる分析" : "キーワード照合によるフォールバック分析"}
            </span>
          )}
        </div>

        {results.length === 0 ? (
          <p className="text-sm text-zinc-500">
            まだ分析結果がありません。打合せメモを入力して「AIで分析する」を実行してください。
          </p>
        ) : (
          <>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                ① 未確認事項
              </h3>
              <ul className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                {results.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-4 py-2">
                    <div>
                      <p className="text-sm font-medium">{r.missing_item}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">{r.category}</p>
                    </div>
                    <ImportanceStars importance={r.importance} />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                ② リスク
              </h3>
              <ul className="list-inside list-disc space-y-1 text-sm">
                {risks.map((risk, i) => (
                  <li key={i}>{risk}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                ③ 次回質問
              </h3>
              <ul className="list-inside list-disc space-y-1 text-sm">
                {questions.map((question, i) => (
                  <li key={i}>{question}</li>
                ))}
              </ul>
            </div>

            {extractedContext && (
              <details className="rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-700">
                <summary className="cursor-pointer font-medium text-zinc-600 dark:text-zinc-300">
                  AIが抽出したメモの要約
                </summary>
                <dl className="mt-3 flex flex-col gap-2">
                  {(Object.keys(CONTEXT_LABELS) as (keyof ExtractedContext)[]).map((key) => (
                    <div key={key}>
                      <dt className="text-xs font-semibold text-zinc-500">
                        {CONTEXT_LABELS[key]}
                      </dt>
                      <dd className="text-zinc-700 dark:text-zinc-300">
                        {extractedContext[key] || "(記載なし)"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
