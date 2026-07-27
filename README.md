# 設備CM管理アプリ

設備の構成管理(CM)向け Web アプリです。設備ごとのチェック項目を Supabase に保存し、
打合せメモを OpenAI API に送信して未確認事項を自動抽出・一覧表示します。

## 主な機能

- 設備マスタの登録・一覧表示
- 設備ごとのチェック項目の登録とステータス管理 (未確認 / OK / NG)
- 打合せメモの登録 → OpenAI API による未確認事項の自動抽出 → Supabase への保存
- 未確認事項の一覧表示・フィルタ (未解決 / 解決済み / すべて) と解決済みへの更新

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Supabase のセットアップ

1. [Supabase](https://supabase.com) でプロジェクトを作成します。
2. SQL Editor で `supabase/schema.sql` の内容を実行し、テーブルを作成します。
3. プロジェクト設定から `Project URL` と `service_role` キーを取得します。

### 3. 環境変数の設定

`.env.example` を `.env.local` にコピーして値を設定してください。

```bash
cp .env.example .env.local
```

| 変数名                      | 説明                                                             |
| ---------------------------- | ------------------------------------------------------------------ |
| `SUPABASE_URL`                | Supabase プロジェクトの URL                                       |
| `SUPABASE_SERVICE_ROLE_KEY`   | Supabase の service role キー (サーバー専用・公開しないこと)       |
| `OPENAI_API_KEY`              | OpenAI API キー                                                    |
| `OPENAI_MODEL`                | 使用するモデル名 (任意, デフォルト: `gpt-5.5`)                      |

`SUPABASE_SERVICE_ROLE_KEY` と `OPENAI_API_KEY` はサーバー側 (API Routes / Server
Components) からのみ使用され、クライアントに露出しません。

### 4. 開発サーバーの起動

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開いてください。

## 画面構成

- `/` : ダッシュボード (登録設備数・未完了チェック項目・未解決の未確認事項の概況)
- `/equipment` : 設備一覧・追加
- `/equipment/[id]` : 設備詳細・チェック項目の追加とステータス更新
- `/memos` : 打合せメモの登録・一覧
- `/memos/[id]` : 打合せメモの詳細と抽出された未確認事項
- `/unconfirmed` : 未確認事項一覧 (未解決 / 解決済み / すべて でフィルタ可能)

## データモデル

`supabase/schema.sql` を参照してください。

- `equipment` : 設備マスタ
- `check_items` : 設備ごとのチェック項目
- `meeting_memos` : 打合せメモ本文
- `unconfirmed_items` : 打合せメモから抽出された未確認事項

## 技術スタック

- [Next.js](https://nextjs.org) (App Router, TypeScript)
- [Tailwind CSS](https://tailwindcss.com)
- [Supabase](https://supabase.com) (PostgreSQL)
- [OpenAI API](https://platform.openai.com/docs) (Responses API + Structured Outputs)
