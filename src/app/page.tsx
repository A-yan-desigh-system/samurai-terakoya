import Link from "next/link";
import { getRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

const HOSPITAL_TYPE_BADGE: Record<string, string> = {
  急性期病院: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  地域医療支援病院: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  災害拠点病院: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

export default async function ProjectListPage() {
  const repo = getRepository();
  const projects = await repo.listProjects();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">案件一覧</h1>
          <p className="mt-1 text-sm text-zinc-500">
            病院建設プロジェクトの基本構想フェーズを管理します。
          </p>
        </div>
        <Link
          href="/projects/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-zinc-900"
        >
          + 案件登録
        </Link>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        {projects.length === 0 ? (
          <p className="p-5 text-sm text-zinc-500">登録済みの案件がありません。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {projects.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex flex-col gap-2 p-4 hover:bg-zinc-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-zinc-800"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{project.project_name}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          HOSPITAL_TYPE_BADGE[project.hospital_type] ??
                          "bg-zinc-100 text-zinc-600 dark:bg-zinc-800"
                        }`}
                      >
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
                    <p className="mt-1 text-xs text-zinc-500">
                      {project.location ?? "建設地未設定"} ・{" "}
                      {project.beds ? `${project.beds}床` : "病床数未設定"} ・{" "}
                      {project.floor_area ? `${project.floor_area}m²` : "延床面積未設定"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {project.construction_period ?? "工期未設定"}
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
