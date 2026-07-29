import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SEED_CHECK_ITEMS } from "@/lib/data/seedCheckItems";
import type {
  AnalysisResult,
  CheckItem,
  CheckItemInput,
  Project,
  ProjectInput,
} from "@/lib/types";
import type { CheckItemFilter, Repository } from "./repository";

let client: SupabaseClient | null = null;
let seedChecked = false;

function getClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY が設定されていません");
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** check_items テーブルが空の場合、病院向けサンプルチェック項目100件を投入する。 */
async function ensureCheckItemsSeeded(): Promise<void> {
  if (seedChecked) return;
  seedChecked = true;

  const supabase = getClient();
  const { count, error } = await supabase
    .from("check_items")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  if (count && count > 0) return;

  const rows = SEED_CHECK_ITEMS.map((input) => ({ ...input, keywords: input.keywords.join(",") }));
  const { error: insertError } = await supabase.from("check_items").insert(rows);
  if (insertError) throw new Error(insertError.message);
}

function toKeywordsArray(value: unknown): string[] {
  if (Array.isArray(value)) return value as string[];
  if (typeof value === "string" && value.length > 0) return value.split(",").map((s) => s.trim());
  return [];
}

export class SupabaseRepository implements Repository {
  readonly backend = "supabase" as const;

  async listProjects(): Promise<Project[]> {
    const { data, error } = await getClient()
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as Project[];
  }

  async getProject(id: string): Promise<Project | null> {
    const { data, error } = await getClient().from("projects").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Project) ?? null;
  }

  async createProject(input: ProjectInput): Promise<Project> {
    const { data, error } = await getClient()
      .from("projects")
      .insert({ ...input, memo: "" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Project;
  }

  async updateProjectMemo(id: string, memo: string): Promise<Project> {
    const { data, error } = await getClient()
      .from("projects")
      .update({ memo, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Project;
  }

  async deleteProject(id: string): Promise<void> {
    const { error } = await getClient().from("projects").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listCheckItems(filter?: CheckItemFilter): Promise<CheckItem[]> {
    await ensureCheckItemsSeeded();
    let query = getClient().from("check_items").select("*");
    if (filter?.category) query = query.eq("category", filter.category);
    if (filter?.buildingType) query = query.eq("building_type", filter.buildingType);
    if (filter?.search) {
      const s = filter.search.replace(/[%,]/g, "");
      query = query.or(
        `item.ilike.%${s}%,category.ilike.%${s}%,subcategory.ilike.%${s}%,reason.ilike.%${s}%,question.ilike.%${s}%`,
      );
    }
    const { data, error } = await query.order("importance", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({ ...row, keywords: toKeywordsArray(row.keywords) })) as CheckItem[];
  }

  async createCheckItem(input: CheckItemInput): Promise<CheckItem> {
    const { data, error } = await getClient()
      .from("check_items")
      .insert({ ...input, keywords: input.keywords.join(",") })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return { ...data, keywords: toKeywordsArray(data.keywords) } as CheckItem;
  }

  async updateCheckItem(id: string, patch: Partial<CheckItemInput>): Promise<CheckItem> {
    const payload: Record<string, unknown> = { ...patch };
    if (patch.keywords) payload.keywords = patch.keywords.join(",");
    const { data, error } = await getClient()
      .from("check_items")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return { ...data, keywords: toKeywordsArray(data.keywords) } as CheckItem;
  }

  async deleteCheckItem(id: string): Promise<void> {
    const { error } = await getClient().from("check_items").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async bulkInsertCheckItems(inputs: CheckItemInput[]): Promise<CheckItem[]> {
    const rows = inputs.map((input) => ({ ...input, keywords: input.keywords.join(",") }));
    const { data, error } = await getClient().from("check_items").insert(rows).select("*");
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({ ...row, keywords: toKeywordsArray(row.keywords) })) as CheckItem[];
  }

  async listAnalysisResults(projectId: string): Promise<AnalysisResult[]> {
    const { data, error } = await getClient()
      .from("analysis_results")
      .select("*")
      .eq("project_id", projectId)
      .order("importance", { ascending: false });
    if (error) throw new Error(error.message);
    return data as AnalysisResult[];
  }

  async replaceAnalysisResults(
    projectId: string,
    results: Omit<AnalysisResult, "id" | "created_at" | "project_id">[],
  ): Promise<AnalysisResult[]> {
    const supabase = getClient();
    const { error: deleteError } = await supabase
      .from("analysis_results")
      .delete()
      .eq("project_id", projectId);
    if (deleteError) throw new Error(deleteError.message);

    if (results.length === 0) return [];

    const { data, error } = await supabase
      .from("analysis_results")
      .insert(results.map((r) => ({ ...r, project_id: projectId })))
      .select("*");
    if (error) throw new Error(error.message);
    return data as AnalysisResult[];
  }
}
