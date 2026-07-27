-- 設備CM(構成管理)アプリ用スキーマ
-- Supabase の SQL Editor でそのまま実行してください。

create extension if not exists "pgcrypto";

-- 設備マスタ
create table if not exists equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  location text,
  created_at timestamptz not null default now()
);

-- 設備ごとのチェック項目
create table if not exists check_items (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references equipment (id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'pending' check (status in ('pending', 'ok', 'ng')),
  checked_by text,
  checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 打合せメモ
create table if not exists meeting_memos (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid references equipment (id) on delete set null,
  title text,
  content text not null,
  meeting_date date,
  created_at timestamptz not null default now()
);

-- OpenAI が打合せメモから抽出した未確認事項
create table if not exists unconfirmed_items (
  id uuid primary key default gen_random_uuid(),
  memo_id uuid not null references meeting_memos (id) on delete cascade,
  equipment_id uuid references equipment (id) on delete set null,
  content text not null,
  category text,
  importance text not null default 'medium' check (importance in ('low', 'medium', 'high')),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists check_items_equipment_id_idx on check_items (equipment_id);
create index if not exists meeting_memos_equipment_id_idx on meeting_memos (equipment_id);
create index if not exists unconfirmed_items_memo_id_idx on unconfirmed_items (memo_id);
create index if not exists unconfirmed_items_resolved_idx on unconfirmed_items (resolved);

-- この API はすべて Next.js のサーバー側 (service role key) からのみアクセスする想定のため、
-- RLS を有効化してクライアントからの直接アクセスを遮断します。
alter table equipment enable row level security;
alter table check_items enable row level security;
alter table meeting_memos enable row level security;
alter table unconfirmed_items enable row level security;
