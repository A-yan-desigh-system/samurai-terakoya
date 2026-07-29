export type HospitalType = "急性期病院" | "地域医療支援病院" | "災害拠点病院";

export type BuildingTypeTag = "共通" | HospitalType | "ZEB";

export interface Project {
  id: string;
  project_name: string;
  hospital_type: HospitalType;
  beds: number | null;
  floor_area: number | null;
  structure: string | null;
  floors: number | null;
  location: string | null;
  budget: string | null;
  construction_period: string | null;
  disaster_base_hospital: boolean;
  zeb: boolean;
  memo: string;
  created_at: string;
  updated_at: string;
}

export type ProjectInput = Omit<Project, "id" | "created_at" | "updated_at" | "memo">;

export interface CheckItem {
  id: string;
  category: string;
  subcategory: string | null;
  item: string;
  importance: 1 | 2 | 3 | 4 | 5;
  reason: string;
  question: string;
  law: string | null;
  building_type: BuildingTypeTag;
  keywords: string[];
  created_at: string;
}

export type CheckItemInput = Omit<CheckItem, "id" | "created_at">;

export interface AnalysisResult {
  id: string;
  project_id: string;
  check_item_id: string | null;
  missing_item: string;
  category: string;
  importance: 1 | 2 | 3 | 4 | 5;
  reason: string;
  question: string;
  risk: string;
  created_at: string;
}

export interface AnalysisRun {
  results: AnalysisResult[];
  extractedContext: ExtractedContext | null;
  usedAI: boolean;
  analyzedAt: string;
}

export interface ExtractedContext {
  hospital_use: string;
  requirements: string;
  equipment_conditions: string;
  bcp: string;
  zeb: string;
  medical_equipment: string;
  disaster_response: string;
}
