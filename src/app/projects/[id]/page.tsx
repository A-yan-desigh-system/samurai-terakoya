import { notFound } from "next/navigation";
import { getRepository } from "@/lib/db";
import MemoAnalyzer from "./MemoAnalyzer";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getRepository();
  const project = await repo.getProject(id);

  if (!project) {
    notFound();
  }

  const analysisResults = await repo.listAnalysisResults(id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{project.project_name}</h1>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {project.hospital_type}
          </span>
          {project.disaster_base_hospital && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700 dark:bg-orange-900 dark:text-orange-300">
              災害拠点病院
            </span>
          )}
          {project.zeb && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700 dark:bg-green-900 dark:text-green-300">
              ZEB
            </span>
          )}
        </div>
      </div>

      <section className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border border-zinc-200 bg-white p-5 text-sm sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
        <InfoField label="病床数" value={project.beds ? `${project.beds}床` : "-"} />
        <InfoField
          label="延床面積"
          value={project.floor_area ? `${project.floor_area}m²` : "-"}
        />
        <InfoField label="構造" value={project.structure ?? "-"} />
        <InfoField label="階数" value={project.floors ? `${project.floors}階` : "-"} />
        <InfoField label="建設地" value={project.location ?? "-"} />
        <InfoField label="予算" value={project.budget ?? "-"} />
        <InfoField label="工期" value={project.construction_period ?? "-"} />
      </section>

      <MemoAnalyzer projectId={project.id} initialMemo={project.memo} initialResults={analysisResults} />
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
