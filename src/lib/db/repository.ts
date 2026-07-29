import type {
  AnalysisResult,
  CheckItem,
  CheckItemInput,
  Project,
  ProjectInput,
} from "@/lib/types";

export interface CheckItemFilter {
  search?: string;
  category?: string;
  buildingType?: string;
}

export interface Repository {
  readonly backend: "memory" | "supabase";

  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  createProject(input: ProjectInput): Promise<Project>;
  updateProjectMemo(id: string, memo: string): Promise<Project>;
  deleteProject(id: string): Promise<void>;

  listCheckItems(filter?: CheckItemFilter): Promise<CheckItem[]>;
  createCheckItem(input: CheckItemInput): Promise<CheckItem>;
  updateCheckItem(id: string, patch: Partial<CheckItemInput>): Promise<CheckItem>;
  deleteCheckItem(id: string): Promise<void>;
  bulkInsertCheckItems(inputs: CheckItemInput[]): Promise<CheckItem[]>;

  listAnalysisResults(projectId: string): Promise<AnalysisResult[]>;
  replaceAnalysisResults(
    projectId: string,
    results: Omit<AnalysisResult, "id" | "created_at" | "project_id">[],
  ): Promise<AnalysisResult[]>;
}
