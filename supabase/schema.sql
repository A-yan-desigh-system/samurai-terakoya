-- 病院CM基本構想支援アプリ用スキーマ
-- Supabase の SQL Editor でそのまま実行してください。
-- (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY を設定した場合のみ使用されます。
--  未設定の場合はアプリ内蔵のインメモリストアで動作するため、このスキーマは不要です。)

create extension if not exists "pgcrypto";

-- 案件(建設プロジェクト)
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  project_name text not null,
  hospital_type text not null check (
    hospital_type in ('急性期病院', '地域医療支援病院', '災害拠点病院')
  ),
  beds integer,
  floor_area numeric,
  structure text,
  floors integer,
  location text,
  budget text,
  construction_period text,
  disaster_base_hospital boolean not null default false,
  zeb boolean not null default false,
  memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- チェック項目マスタ (AI分析の基準となる病院建設チェックリスト)
create table if not exists check_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  subcategory text,
  item text not null,
  importance smallint not null check (importance between 1 and 5),
  reason text not null,
  question text not null,
  law text,
  building_type text not null default '共通' check (
    building_type in ('共通', '急性期病院', '地域医療支援病院', '災害拠点病院', 'ZEB')
  ),
  -- カンマ区切りのキーワード。AIキー無し(フォールバック解析)時の照合に使用。
  keywords text not null default '',
  created_at timestamptz not null default now()
);

-- AI分析結果(打合せメモ1回の分析につき、未確認項目の数だけ行を保存)
create table if not exists analysis_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  check_item_id uuid references check_items (id) on delete set null,
  missing_item text not null,
  category text not null,
  importance smallint not null check (importance between 1 and 5),
  reason text not null,
  question text not null,
  risk text not null,
  created_at timestamptz not null default now()
);

create index if not exists check_items_category_idx on check_items (category);
create index if not exists check_items_building_type_idx on check_items (building_type);
create index if not exists analysis_results_project_id_idx on analysis_results (project_id);

-- この API はすべて Next.js のサーバー側 (service role key) からのみアクセスする想定のため、
-- RLS を有効化してクライアントからの直接アクセスを遮断する。
alter table projects enable row level security;
alter table check_items enable row level security;
alter table analysis_results enable row level security;
