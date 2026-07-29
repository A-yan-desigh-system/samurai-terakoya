"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { HospitalType } from "@/lib/types";

const HOSPITAL_TYPES: HospitalType[] = ["急性期病院", "地域医療支援病院", "災害拠点病院"];

export default function ProjectForm() {
  const router = useRouter();
  const [projectName, setProjectName] = useState("");
  const [hospitalType, setHospitalType] = useState<HospitalType>("急性期病院");
  const [beds, setBeds] = useState("");
  const [floorArea, setFloorArea] = useState("");
  const [structure, setStructure] = useState("");
  const [floors, setFloors] = useState("");
  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState("");
  const [constructionPeriod, setConstructionPeriod] = useState("");
  const [disasterBaseHospital, setDisasterBaseHospital] = useState(false);
  const [zeb, setZeb] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_name: projectName,
        hospital_type: hospitalType,
        beds: beds || null,
        floor_area: floorArea || null,
        structure: structure || null,
        floors: floors || null,
        location: location || null,
        budget: budget || null,
        construction_period: constructionPeriod || null,
        disaster_base_hospital: disasterBaseHospital,
        zeb,
      }),
    });

    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "登録に失敗しました");
      return;
    }

    const body = await res.json();
    router.push(`/projects/${body.project.id}`);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <Field label="案件名" required>
        <input
          className="input"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          required
        />
      </Field>

      <Field label="病院種別" required>
        <select
          className="input"
          value={hospitalType}
          onChange={(e) => setHospitalType(e.target.value as HospitalType)}
        >
          {HOSPITAL_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="病床数">
          <input
            type="number"
            className="input"
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            placeholder="例: 450"
          />
        </Field>
        <Field label="延床面積 (m²)">
          <input
            type="number"
            className="input"
            value={floorArea}
            onChange={(e) => setFloorArea(e.target.value)}
            placeholder="例: 38000"
          />
        </Field>
        <Field label="構造">
          <input
            className="input"
            value={structure}
            onChange={(e) => setStructure(e.target.value)}
            placeholder="例: S造 一部SRC造"
          />
        </Field>
        <Field label="階数">
          <input
            type="number"
            className="input"
            value={floors}
            onChange={(e) => setFloors(e.target.value)}
            placeholder="例: 9"
          />
        </Field>
        <Field label="建設地">
          <input
            className="input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="例: 〇〇県〇〇市"
          />
        </Field>
        <Field label="予算">
          <input
            className="input"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="例: 180億円"
          />
        </Field>
        <Field label="工期">
          <input
            className="input"
            value={constructionPeriod}
            onChange={(e) => setConstructionPeriod(e.target.value)}
            placeholder="例: 2026年4月〜2029年9月"
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={disasterBaseHospital}
            onChange={(e) => setDisasterBaseHospital(e.target.checked)}
          />
          災害拠点病院
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={zeb} onChange={(e) => setZeb(e.target.checked)} />
          ZEB
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-fit rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
      >
        {submitting ? "登録中..." : "登録する"}
      </button>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-zinc-700 dark:text-zinc-300">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}
