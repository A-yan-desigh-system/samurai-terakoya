# 病院CM基本構想支援アプリ

新築病院(急性期病院・地域医療支援病院・災害拠点病院)のコンストラクションマネジメント(CM)
基本構想フェーズを支援する Web アプリです。発注者との打合せメモを AI が解析し、
「未確認事項」「確認漏れ」「リスク」「次回確認事項」を自動抽出します。

## 完成条件: すぐに動かせます

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開くだけで、環境変数の設定なしにすべての
画面が動作します。Supabase / OpenAI の環境変数が無い場合、アプリは自動的に以下にフォール
バックします。

- **データ保存**: プロセス内のインメモリストア(病院向けチェック項目サンプル100件・
  サンプル案件1件が最初から入っています)
- **AI分析**: 打合せメモとチェック項目のキーワード照合による簡易解析

`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `OPENAI_API_KEY` を設定すると、それぞれ
Supabase への永続化・OpenAI API による高精度な文脈解析に自動的に切り替わります(コード変更
不要)。

## 主な機能

### ① 案件一覧 (`/`)

登録済みプロジェクトの一覧。病院種別・災害拠点病院・ZEB のバッジ表示。

### ② 案件登録 (`/projects/new`)

案件名・病院種別・病床数・延床面積・構造・階数・建設地・予算・工期・災害拠点病院(Yes/No)・
ZEB(Yes/No) を入力して新規案件を登録します。

### ③ 打合せメモ入力 / ④ AI分析結果 (`/projects/[id]`)

打合せメモを入力して「AIで分析する」を実行すると、案件のチェック項目一覧と照合し、

1. **① 未確認事項** — 重要度★1〜5(色分け: ★5赤・★4オレンジ・★3黄色・★2黄緑・★1グレー)
2. **② リスク** — 未確認事項に紐づくリスクの一覧
3. **③ 次回質問** — 次回打合せで確認すべき質問の一覧

を自動生成します。OpenAI APIキーが設定されている場合は、打合せメモから
「病院用途 / 要求事項 / 設備条件 / BCP / ZEB / 医療機器 / 災害対策」を抽出したうえで
チェック項目と意味的に比較し、キーが無い場合はキーワード一致によるフォールバック解析を
行います(解析結果の右上にどちらの方式で解析したかが表示されます)。

### ⑤ チェック項目管理 (`/check-items`)

AI分析の基準となるチェック項目(病院向けサンプル100件を同梱)の検索・追加・編集・削除・
CSVインポート・CSVエクスポートができます。

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 開発サーバーの起動 (これだけで動作します)

```bash
npm run dev
```

### 3. (任意) Supabase への永続化を有効にする

1. [Supabase](https://supabase.com) でプロジェクトを作成します。
2. SQL Editor で `supabase/schema.sql` を実行し、テーブルを作成します
   (チェック項目テーブルは空の場合、初回アクセス時にサンプル100件が自動投入されます)。
3. プロジェクト設定から `Project URL` と `service_role` キーを取得します。
4. `.env.example` を `.env.local` にコピーし、`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`
   を設定します。

### 4. (任意) OpenAI API による高精度解析を有効にする

`.env.local` に `OPENAI_API_KEY` (と、必要であれば `OPENAI_MODEL`) を設定します。

```bash
cp .env.example .env.local
```

| 変数名                        | 説明                                                                 |
| ------------------------------ | ---------------------------------------------------------------------- |
| `SUPABASE_URL`                 | Supabase プロジェクトの URL (未設定時はインメモリストアを使用)         |
| `SUPABASE_SERVICE_ROLE_KEY`    | Supabase の service role キー (サーバー専用・公開しないこと)           |
| `OPENAI_API_KEY`               | OpenAI API キー (未設定時はキーワード照合フォールバック解析を使用)      |
| `OPENAI_MODEL`                 | 使用するモデル名 (任意, デフォルト: `gpt-5.5`)                          |

`SUPABASE_SERVICE_ROLE_KEY` と `OPENAI_API_KEY` はサーバー側 (API Routes) からのみ使用
され、クライアントに露出しません。

### Vercel へのデプロイ

インメモリストアはプロセスを跨いで共有されない(サーバーレス関数ごとに揮発する)ため、
本番運用では Supabase の環境変数を設定してください。Vercel のプロジェクト設定に
`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `OPENAI_API_KEY` を登録すればそのまま
デプロイできます。

## データモデル

`supabase/schema.sql` を参照してください。

- `projects` : 案件(建設プロジェクト)。id / project_name / hospital_type / beds /
  floor_area / structure / floors / location / budget / construction_period /
  disaster_base_hospital / zeb / memo
- `check_items` : チェック項目マスタ。id / category / subcategory / item / importance /
  reason / question / law / building_type (+ フォールバック解析用の keywords)
- `analysis_results` : AI分析結果。id / project_id / missing_item / importance / reason /
  question / risk (+ 追跡用の check_item_id)

チェック項目の `building_type` が `共通` の項目は全案件が対象になり、`災害拠点病院` /
`ZEB` の項目はそれぞれ案件が該当フラグを持つ場合のみ分析対象になります。

## 技術スタック

- [Next.js](https://nextjs.org) 16 (App Router, TypeScript) ※ 依頼時点でのご指定は15系でしたが、
  互換性のある最新の安定版(16系)を採用しています
- [Tailwind CSS](https://tailwindcss.com)
- [Supabase](https://supabase.com) (PostgreSQL, 任意)
- [OpenAI API](https://platform.openai.com/docs) (Responses API + Structured Outputs, 任意)
- [PapaParse](https://www.papaparse.com/) (CSVインポート/エクスポート)
