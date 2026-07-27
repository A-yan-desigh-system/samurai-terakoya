import { randomUUID } from "crypto";
import { SEED_CHECK_ITEMS } from "@/lib/data/seedCheckItems";
import type {
  AnalysisResult,
  CheckItem,
  CheckItemInput,
  Project,
  ProjectInput,
} from "@/lib/types";
import type { CheckItemFilter, Repository } from "./repository";

// 開発用のインメモリストア。`npm run dev` のみでアプリを起動できるように、
// Supabase の環境変数が無い場合はこのバックエンドがデフォルトで使われる。
// プロセスを再起動するとデータはリセットされる。

interface Store {
  projects: Project[];
  checkItems: CheckItem[];
  analysisResults: AnalysisResult[];
}

const globalForStore = globalThis as unknown as { __hospitalCmStore?: Store };

function createInitialStore(): Store {
  const now = new Date().toISOString();
  const checkItems: CheckItem[] = SEED_CHECK_ITEMS.map((item) => ({
    id: randomUUID(),
    created_at: now,
    ...item,
  }));

  const sampleProject: Project = {
    id: randomUUID(),
    project_name: "〇〇市立中央病院 建替事業",
    hospital_type: "災害拠点病院",
    beds: 450,
    floor_area: 38000,
    structure: "S造 一部SRC造",
    floors: 9,
    location: "〇〇県〇〇市",
    budget: "180億円",
    construction_period: "2026年4月〜2029年9月",
    disaster_base_hospital: true,
    zeb: true,
    memo: "",
    created_at: now,
    updated_at: now,
  };

  return {
    projects: [sampleProject],
    checkItems,
    analysisResults: [],
  };
}

function getStore(): Store {
  if (!globalForStore.__hospitalCmStore) {
    globalForStore.__hospitalCmStore = createInitialStore();
  }
  return globalForStore.__hospitalCmStore;
}

function matchesFilter(item: CheckItem, filter?: CheckItemFilter): boolean {
  if (!filter) return true;
  if (filter.category && item.category !== filter.category) return false;
  if (filter.buildingType && item.building_type !== filter.buildingType) return false;
  if (filter.search) {
    const needle = filter.search.toLowerCase();
    const haystack = [
      item.category,
      item.subcategory ?? "",
      item.item,
      item.reason,
      item.question,
      item.law ?? "",
      ...item.keywords,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

export class MemoryRepository implements Repository {
  readonly backend = "memory" as const;

  async listProjects(): Promise<Project[]> {
    return [...getStore().projects].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getProject(id: string): Promise<Project | null> {
    return getStore().projects.find((p) => p.id === id) ?? null;
  }

  async createProject(input: ProjectInput): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: randomUUID(),
      memo: "",
      created_at: now,
      updated_at: now,
      ...input,
    };
    getStore().projects.unshift(project);
    return project;
  }

  async updateProjectMemo(id: string, memo: string): Promise<Project> {
    const store = getStore();
    const project = store.projects.find((p) => p.id === id);
    if (!project) throw new Error("案件が見つかりません");
    project.memo = memo;
    project.updated_at = new Date().toISOString();
    return project;
  }

  async deleteProject(id: string): Promise<void> {
    const store = getStore();
    store.projects = store.projects.filter((p) => p.id !== id);
    store.analysisResults = store.analysisResults.filter((r) => r.project_id !== id);
  }

  async listCheckItems(filter?: CheckItemFilter): Promise<CheckItem[]> {
    return getStore()
      .checkItems.filter((item) => matchesFilter(item, filter))
      .sort((a, b) => b.importance - a.importance || a.category.localeCompare(b.category));
  }

  async createCheckItem(input: CheckItemInput): Promise<CheckItem> {
    const item: CheckItem = {
      id: randomUUID(),
      created_at: new Date().toISOString(),
      ...input,
    };
    getStore().checkItems.unshift(item);
    return item;
  }

  async updateCheckItem(id: string, patch: Partial<CheckItemInput>): Promise<CheckItem> {
    const store = getStore();
    const item = store.checkItems.find((c) => c.id === id);
    if (!item) throw new Error("チェック項目が見つかりません");
    Object.assign(item, patch);
    return item;
  }

  async deleteCheckItem(id: string): Promise<void> {
    const store = getStore();
    store.checkItems = store.checkItems.filter((c) => c.id !== id);
  }

  async bulkInsertCheckItems(inputs: CheckItemInput[]): Promise<CheckItem[]> {
    const now = new Date().toISOString();
    const items = inputs.map((input) => ({
      id: randomUUID(),
      created_at: now,
      ...input,
    }));
    getStore().checkItems.unshift(...items);
    return items;
  }

  async listAnalysisResults(projectId: string): Promise<AnalysisResult[]> {
    return getStore()
      .analysisResults.filter((r) => r.project_id === projectId)
      .sort((a, b) => b.importance - a.importance);
  }

  async replaceAnalysisResults(
    projectId: string,
    results: Omit<AnalysisResult, "id" | "created_at" | "project_id">[],
  ): Promise<AnalysisResult[]> {
    const store = getStore();
    const now = new Date().toISOString();
    const created = results.map((r) => ({
      id: randomUUID(),
      project_id: projectId,
      created_at: now,
      ...r,
    }));
    store.analysisResults = [
      ...store.analysisResults.filter((r) => r.project_id !== projectId),
      ...created,
    ];
    return created;
  }
}
