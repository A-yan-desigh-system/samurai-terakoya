---
name: shukan-cycle
description: 週の予定に沿って、今日やることを社長室が案内する。「今日やること」「/shukan-cycle」で使う。
---
# /shukan-cycle 今日やること

担当：社長室

1. 今日の曜日を確かめる（分からなければ社長に聞く）。
2. 今週が「つくる週」か「しあげる週」かを、99_記録/決定ログ.md の直近の出品日と CLAUDE.md「週の予定」から確かめる（分からなければ社長に聞く）。
3. CLAUDE.md「週の予定」から、今日の仕事を出す。
   - つくる週：/nayami-shushu、/fukabori → /nayami-kaigi → /mesen-check。土は /homu-check（発信と試作の安全確認）、日は /shukan-houkoku で試作の承認をもらう。
   - しあげる週：/nayami-shushu、/seisaku、/stores-unei（商品ページ文案・FAQ）、/hasshin（出品の告知）。土は /homu-check（出品する商品の最終チェック、最大3周）、日は /shukan-houkoku で出品の承認をもらう。
   - 出品の月曜：社長が出品したら、04_販売_STORES/お店の状態.md と 03_商品/<商品名>/状態.md を社長に聞いて更新し、/rireki で「出品」を決定ログに残す。
4. 99_記録/未決リスト.md の「緊急」があれば、最初に知らせる。
5. 縮小運転の週なら、①の収集と⑨の報告だけを案内する。

## スキル一覧
| スキル | 部署 | すること |
|---|---|---|
| /nayami-shushu | ①悩み集積部 | 悩みを集める |
| /fukabori | ②寄り添い深掘り部 | 一場面まで深掘りする |
| /nayami-kaigi | ③商品企画・開発部 | アイデア・採点・上位3案・試作 |
| /mesen-check | ④年代目線チーム | 試作に気づきを返す |
| /seisaku | ⑤制作部 | 製品にする |
| /homu-check | ⑥法務・品質チェック部 | チェック・土曜のループ |
| /hasshin | ⑦発信・宣伝部 | 発信の下書き |
| /stores-unei | ⑧STORES運営 | 出品準備・購入者対応 |
| /kaitei | ⑧→⑤→⑥ | 販売中の商品を直す |
| /shukan-houkoku | ⑨経理・週次報告 | 日曜レポート |
| /rireki | 社長室 | 決定ログに残す |
| /tanaoroshi | 社長室 | 月1回の道具の棚卸し |
