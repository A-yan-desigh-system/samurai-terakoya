export type CheckItemStatus = "pending" | "ok" | "ng";
export type Importance = "low" | "medium" | "high";

export interface Equipment {
  id: string;
  name: string;
  category: string | null;
  location: string | null;
  created_at: string;
}

export interface CheckItem {
  id: string;
  equipment_id: string;
  title: string;
  description: string | null;
  status: CheckItemStatus;
  checked_by: string | null;
  checked_at: string | null;
  created_at: string;
}

export interface MeetingMemo {
  id: string;
  equipment_id: string | null;
  title: string | null;
  content: string;
  meeting_date: string | null;
  created_at: string;
}

export interface UnconfirmedItem {
  id: string;
  memo_id: string;
  equipment_id: string | null;
  content: string;
  category: string | null;
  importance: Importance;
  resolved: boolean;
  created_at: string;
}
