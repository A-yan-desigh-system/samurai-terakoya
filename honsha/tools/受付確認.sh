#!/usr/bin/env bash
# 本社受付にあって、受付簿にまだ載っていない提出物を一覧にする。
# 使い方：bash honsha/tools/受付確認.sh
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
box="$here/本社受付"
book="$here/registry/子会社登録簿.md"
new=0
while IFS= read -r -d '' f; do
  rel="${f#"$box"/}"
  case "$(basename "$rel")" in README.md|.gitkeep) continue;; esac
  # 会社フォルダ直下の1件（ファイルまたはフォルダ）を提出物の単位にする
  item="$(printf '%s' "$rel" | cut -d/ -f1-2)"
  if ! grep -qF -- "$item" "$book"; then
    echo "未記録: $item"; new=1
  fi
done < <(find "$box" -mindepth 2 -maxdepth 2 -print0 | sort -z)
[ "$new" = 0 ] && echo "新しい提出物はありません"
exit 0
