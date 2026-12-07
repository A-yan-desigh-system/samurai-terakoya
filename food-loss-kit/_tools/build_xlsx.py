"""01_冷蔵庫記録シート / 無料版 を生成するスクリプト（openpyxl）。

使い方:
  python3 build_xlsx.py OUTDIR            # 製品版・無料版を作る（空の状態）
  python3 build_xlsx.py OUTDIR --test     # 自己点検用：架空データを入力した版も作る

マクロは使わない。数式は IF / SUM / SUMIFS / COUNTIF(S) / SMALL / MATCH / INDEX 程度。
"""
import sys
import datetime as dt
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.properties import PageSetupProperties

FONT_NAME = "游ゴシック"
F_INPUT = PatternFill("solid", fgColor="FFF2CC")   # 入力するセル（うすい黄）
F_AUTO = PatternFill("solid", fgColor="DDEBF7")    # 自動計算のセル（うすい青）
F_HEAD = PatternFill("solid", fgColor="E2EFDA")    # 見出し（うすい緑）
F_NEAR = PatternFill("solid", fgColor="FCE4D6")    # 期限の日付まで2日以内（目安）
F_PAST = PatternFill("solid", fgColor="F4B084")    # 期限の日付を過ぎている（目安）
F_EX = PatternFill("solid", fgColor="E7E6E6")      # 記入例（架空）の行（うすい灰色。無料版のみ）
THIN = Side(style="thin", color="A6A6A6")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
DATE_FMT = "yyyy/m/d"
YEN_FMT = "#,##0"

LINE_RULE = ("この道具とAIが出す献立は「案」です。作るかどうか、どの材料をどれだけ使うかを"
             "決めるのは、使う方ご自身です。")
SAFETY = ("期限の日付は目安として表示しているだけで、食べられるかどうかは判断しません。"
          "迷ったら食べないでください。公的な情報と原材料表示・期限表示を、ご自身で確認してください。")

# 在庫リストの行数など
INV_FIRST, INV_LAST = 5, 204         # 200行
SEA_FIRST, SEA_LAST = 5, 44          # 40行
MAS_FIRST, MAS_LAST = 5, 54          # 50行
WASTE_FIRST, WASTE_LAST = 14, 213    # 200行
MENU_DAY_FIRST = 7                   # 7日分 7..13
MAT_FIRST, MAT_LAST = 25, 54         # 献立の材料 30行
CHK_FIRST, CHK_LAST = 7, 106         # 棚卸し 100行（在庫が100件を超えたら注意表示）
SORT_N = 100                         # 期限が近い順に表示する件数
F_FIXED = PatternFill("solid", fgColor="FFC7CE")  # 基準日を固定しているときの目印


def q(name):
    return "'" + name + "'"


def setup_font(wb):
    wb._named_styles["Normal"].font = Font(name=FONT_NAME, size=10)


def cell(ws, ref, value=None, fill=None, bold=False, fmt=None, wrap=False, size=None,
         border=False, align=None, color=None):
    c = ws[ref]
    if value is not None:
        c.value = value
    c.font = Font(name=FONT_NAME, size=size or 10, bold=bold, color=color)
    if fill:
        c.fill = fill
    if fmt:
        c.number_format = fmt
    c.alignment = Alignment(wrap_text=wrap, vertical="center", horizontal=align)
    if border:
        c.border = BORDER
    return c


def title(ws, text, sub=None, last_col="H"):
    cell(ws, "A1", text, bold=True, size=14)
    ws.row_dimensions[1].height = 24
    if sub:
        ws.merge_cells(f"A2:{last_col}2")
        cell(ws, "A2", sub, wrap=True, size=9)
        ws.row_dimensions[2].height = 30


def header_row(ws, row, headers, widths=None):
    for i, h in enumerate(headers):
        col = chr(ord("A") + i)
        cell(ws, f"{col}{row}", h, fill=F_HEAD, bold=True, wrap=True, border=True, align="center")
        if widths:
            ws.column_dimensions[col].width = widths[i]
    ws.row_dimensions[row].height = 30


def body(ws, r1, r2, cols_input, cols_auto, fmts=None):
    fmts = fmts or {}
    for r in range(r1, r2 + 1):
        for col in cols_input:
            cell(ws, f"{col}{r}", fill=F_INPUT, border=True, fmt=fmts.get(col))
        for col in cols_auto:
            cell(ws, f"{col}{r}", fill=F_AUTO, border=True, fmt=fmts.get(col))


def dv_list(ws, items, ref, strict=True, prompt=None):
    dv = DataValidation(type="list", formula1='"' + ",".join(items) + '"', allow_blank=True)
    dv.showErrorMessage = strict
    if strict:
        dv.errorTitle = "選んでください"
        dv.error = "一覧から選んでください：" + "／".join(items)
    if prompt:
        dv.promptTitle = "入力のヒント"
        dv.prompt = prompt
        dv.showInputMessage = True
    ws.add_data_validation(dv)
    dv.add(ref)


def dv_ref(ws, formula, ref):
    dv = DataValidation(type="list", formula1=formula, allow_blank=True)
    dv.showErrorMessage = False   # マスタにない材料も書ける
    ws.add_data_validation(dv)
    dv.add(ref)


def dv_date(ws, ref):
    dv = DataValidation(type="date", operator="greaterThan", formula1="36526", allow_blank=True)
    dv.errorTitle = "日付を入れてください"
    dv.error = "2026/12/7 のように日付で入れてください。"
    ws.add_data_validation(dv)
    dv.add(ref)


def print_setup(ws, area, landscape=False, one_page=False, title_rows=None):
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = "landscape" if landscape else "portrait"
    ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1 if one_page else 0
    ws.print_area = area
    if title_rows:
        ws.print_title_rows = title_rows
    ws.page_margins.left = ws.page_margins.right = 0.4
    ws.page_margins.top = ws.page_margins.bottom = 0.5
    ws.print_options.horizontalCentered = True
    ws.oddFooter.center.text = "&A　&P / &N"
    ws.oddFooter.center.size = 8


# ---------------------------------------------------------------- 各シート

def sheet_intro(wb, name, free=False, names=None):
    ws = wb.create_sheet(name)
    ws.column_dimensions["A"].width = 4
    ws.column_dimensions["B"].width = 24
    ws.column_dimensions["C"].width = 80
    kind = "無料版（簡易版）" if free else ""
    cell(ws, "A1", f"【商品名：未決定】 冷蔵庫記録シート{kind}　はじめに", bold=True, size=14)
    r = 3
    if free:
        cell(ws, f"A{r}", "■ このシートですること", bold=True, size=11); r += 1
        for t in ["買ったもの・いただいたものを「在庫リスト」に書き、捨ててしまったものを「今週捨てたもの記録」に書きます。",
                  "期限の日付までの日数と、週ごと・月ごとの合計は、自動で計算されます。"]:
            cell(ws, f"B{r}", t); r += 1
        r += 1
    cell(ws, f"A{r}", "■ 色の見分け方（凡例）", bold=True, size=11); r += 1
    for label, fill, text in [
            ("入力", F_INPUT, "うすい黄色：あなたが入力するセル"),
            ("自動計算", F_AUTO, "うすい青色：自動で計算・表示されるセル（入力しないでください。数式が消えます）"),
            ("見出し", F_HEAD, "うすい緑色：見出し"),
            ("2日以内", F_NEAR, "うすいオレンジ：期限の日付まで2日以内（あなたが書いた日付から計算した目安です）"),
            ("過ぎている", F_PAST, "濃いオレンジ：期限の日付を過ぎている（日付の事実だけを示します）")]:
        cell(ws, f"B{r}", label, fill=fill, border=True, align="center")
        cell(ws, f"C{r}", text); r += 1
    r += 1

    cell(ws, f"A{r}", "■ 入力のルール", bold=True, size=11); r += 1
    rules = [
        ("日付", "2026/12/7 のように「年/月/日」で入れます。"),
        ("量の目安", "目安でかまいません（「1パック」「半分くらい」のような書き方で大丈夫です）。"),
        ("一部を使った", "量の目安を書き換えます（例：ヨーグルト「4個」→「2個」）。状態は「在庫」のままです。"
                        "捨てた分があれば、「今週捨てたもの記録」にも1行書きます。"),
        ("材料名", "毎回同じ書き方にします（例：「たまご」と「卵」を混ぜない）。家族で書き方を決めておくと、ゆれにくくなります（例：卵、鶏もも肉）。"
                  + ("" if free else "「2_材料マスタ」に書いた名前を使うと、在庫あり／なしの照合がずれません。")),
        ("期限の日付", "袋や箱に書いてある日付をそのまま写します。表示がない野菜などは、「自分の目安」として日付を入れるのがおすすめです"
                      "（日付がないと、期限まで日数と色が出ません）。入れなくてもかまいません。"),
        ("保存場所", "冷蔵庫・冷凍庫のどちらかを選びます（常温のものは" + ("調味料リストだけで扱います）。" if not free else "この簡易版では扱いません）。")),
        ("状態", "空欄は「在庫」とみなします。使い切ったら「使い切った」、捨てたら「捨てた」を選びます。行の削除はしません（中身を消して使い回すのはかまいません。「行の上限」を参照）。"),
        ("金額", "自分が払った金額を書きます（任意）。いただきものや、金額がわからない捨てたもの（キャベツの外葉など）は空欄でかまいません。合計は、書いた分だけの合計です。"),
        ("基準日", "在庫リストの基準日は、過去の日で見直したいときだけ入れます。入っている間は、ピンク色で「基準日が固定されています」と表示されます。見終わったら空欄に戻してください。"),
        ("週・月の合計", "「今週捨てたもの記録」の集計する日付を空欄にしておくと、今週（月曜はじまり）と今月を自動で集計します。"
                       "過去の週・月を見たいときだけ、日付や年・月を入れてください。"),
        ("行の上限", "入力できるのは、在庫リスト・今週捨てたもの記録ともNo.1〜200の行までです（それより下に書いても計算されません）。"
                    "在庫リストの「使い切った」「捨てた」の行は、週1回の棚卸しのときに中身を消して、空き行として使い回してかまいません"
                    "（捨てたものは「今週捨てたもの記録」に残るので、合計は変わりません）。行の挿入・削除はしないでください（自動計算の範囲がずれます）。"
                    "買った記録を残したいときは、月ごとにファイルをコピーしてください。"),
    ]
    if free:
        rules.append(("記入例", "在庫リストと今週捨てたもの記録の、うすい灰色の行（「【例】」で始まる行）は記入例（架空）です。"
                              "入力する行とは分けてあり、並べ替え・合計には入りません。日付は開いた日を基準に自動で決まる例です。"
                              "見本として残しておいてかまいません。消すときは、行は削除せず中身だけを消してください。"))
    for k, v in rules:
        cell(ws, f"B{r}", k, bold=True, wrap=True)
        cell(ws, f"C{r}", v, wrap=True)
        ws.row_dimensions[r].height = 30 if len(v) <= 80 else (45 if len(v) <= 130 else 75)
        r += 1
    r += 1

    cell(ws, f"A{r}", "■ シートの順番", bold=True, size=11); r += 1
    for n in names:
        cell(ws, f"B{r}", n)
        r += 1
    r += 1

    cell(ws, f"A{r}", "■ 大事な注意", bold=True, size=11); r += 1
    notes = [
        ("安全", SAFETY),
        ("アレルギー", "避けたい材料は、使う方ご自身が原材料表示で確認してください。この道具は完全な除去を保証しません。"
                    "調味料や加工品の中に含まれる形までは追いきれません。"),
        ("金額", "表示される合計は、あなたの記録を足し合わせたものです。節約できる金額や減らせる量を示すものではありません。"),
    ]
    if not free:
        notes.insert(2, ("献立", LINE_RULE))
    notes.append(("動作環境", "計算の確認はLibreOfficeで行っています。Microsoft Excel・Googleスプレッドシート・"
                           "スマートフォンでの動作は未確認です。マクロは入っていません。"))
    if free:
        notes.append(("この簡易版", "在庫リストと今週捨てたもの記録だけが入っています。シートの列の並びは製品版と同じです。"
                                 "期限が近い順に自動で並べる画面、材料マスタ、献立表・買い物リストは製品版にあります。"))
    for k, v in notes:
        cell(ws, f"B{r}", k, bold=True, wrap=True)
        cell(ws, f"C{r}", v, wrap=True)
        ws.row_dimensions[r].height = 45
        r += 1
    print_setup(ws, f"A1:C{r}", one_page=True)
    return ws


def sheet_master(wb, name):
    ws = wb.create_sheet(name)
    title(ws, "材料マスタ（よく買う材料の登録）",
          "最初は5件くらいからで十分です。ここに書いた名前は、在庫リストの材料名で選べるようになります（一覧にない名前も手で書けます）。",
          "F")
    header_row(ws, 4, ["No", "材料名", "分類", "いつもの保存場所", "よく買う量の目安", "メモ"],
               [5, 22, 12, 14, 18, 30])
    for r in range(MAS_FIRST, MAS_LAST + 1):
        cell(ws, f"A{r}", r - MAS_FIRST + 1, border=True, align="center")
    body(ws, MAS_FIRST, MAS_LAST, "BCDEF", "")
    dv_list(ws, ["野菜・くだもの", "肉", "魚", "卵・乳製品", "豆腐・大豆", "加工品", "その他"],
            f"C{MAS_FIRST}:C{MAS_LAST}")
    dv_list(ws, ["冷蔵庫", "冷凍庫"], f"D{MAS_FIRST}:D{MAS_LAST}")
    ws.freeze_panes = "A5"
    print_setup(ws, f"A1:F{MAS_LAST}", title_rows="4:4")
    return ws


def sheet_inventory(wb, name, master_name=None, examples=False):
    """examples=True（無料版）：見出し行の下に記入例（架空）3行を置き、入力行は10行目から。
    記入例は計算範囲（入力行）の外なので、並べ替え用・棚卸し用・集計に入らない。"""
    f0, l0 = (10, 209) if examples else (INV_FIRST, INV_LAST)
    ws = wb.create_sheet(name)
    title(ws, "在庫リスト（冷蔵庫・冷凍庫）",
          "買ったもの・いただいたものを1行に1つ書きます。期限の日付は表示を写した目安です。"
          "迷ったら食べないでください。食べられるかどうかは、この表では判断しません。", "K")
    cell(ws, "A3", "基準日（空欄なら今日）", bold=True)
    ws.merge_cells("A3:B3")
    cell(ws, "C3", None, fill=F_INPUT, fmt=DATE_FMT, border=True)
    cell(ws, "D3", "使う基準日", bold=True, align="right")
    cell(ws, "E3", '=IF(C3="",TODAY(),C3)', fill=F_AUTO, fmt=DATE_FMT, border=True)
    cell(ws, "F3", '=IF(C3="","←「期限まで日数」はこの日（今日）から数えます",'
                   '"※基準日が固定されています。空欄に戻すと今日に戻ります")', size=9)
    for ref in ("E3", "F3"):
        ws.conditional_formatting.add(ref, FormulaRule(formula=['$C$3<>""'], fill=F_FIXED))
    header_row(ws, 4, ["No", "材料名", "量の目安", "入った日", "期限の日付", "期限の種類", "保存場所",
                       "入手方法", "入手元メモ（どこから・誰から）", "金額（円・任意）", "状態",
                       "期限まで日数", "並べ替え用（自動）", "棚卸し用（自動）", "メモ"],
               [5, 18, 10, 11, 11, 11, 9, 12, 18, 10, 11, 9, 8, 8, 20])
    for r in range(f0, l0 + 1):
        cell(ws, f"A{r}", r - f0 + 1, border=True, align="center")
        instock = f'AND($B{r}<>"",OR($K{r}="",$K{r}="在庫"))'
        ws[f"L{r}"] = f'=IF(AND({instock},$E{r}<>""),$E{r}-$E$3,"")'
        ws[f"M{r}"] = f'=IF($L{r}="","",$E{r}+ROW()/1000)'
        ws[f"N{r}"] = f'=IF({instock},ROW(),"")'
    body(ws, f0, l0, "BCDEFGHIJKO", "LMN",
         {"D": DATE_FMT, "E": DATE_FMT, "J": YEN_FMT, "L": "0"})
    ws.column_dimensions["M"].hidden = True
    ws.column_dimensions["N"].hidden = True
    rng = lambda c: f"{c}{f0}:{c}{l0}"
    if master_name:
        dv_ref(ws, f"{q(master_name)}!$B${MAS_FIRST}:$B${MAS_LAST}", rng("B"))
    dv_date(ws, rng("D"))
    dv_date(ws, rng("E"))
    dv_list(ws, ["賞味期限", "消費期限", "自分の目安", "表示なし"], rng("F"))
    dv_list(ws, ["冷蔵庫", "冷凍庫"], rng("G"))
    dv_list(ws, ["購入", "いただきもの", "返礼品", "家庭菜園", "その他"], rng("H"),
            prompt="レシート以外で入ったもの（いただきもの・返礼品・家庭菜園）もここで選べます。")
    dv_list(ws, ["在庫", "使い切った", "捨てた"], rng("K"),
            prompt="空欄は「在庫」とみなします。行は消さずに状態を変えてください。")
    add_cf_days(ws, f"L{f0}:L{l0}", f"L{f0}")
    if examples:
        inventory_examples(ws)
    ws.freeze_panes = "C5"
    print_setup(ws, f"A1:O{l0}", landscape=True, title_rows="4:4")
    return ws


def ex_row(ws, r, values, fmts):
    for col, v in values.items():
        c = cell(ws, f"{col}{r}", v, fill=F_EX, border=True, fmt=fmts.get(col))
        if col == "A":
            c.alignment = Alignment(horizontal="center", vertical="center")


def ex_heading(ws, r, text, last_col):
    ws.merge_cells(f"A{r}:{last_col}{r}")
    cell(ws, f"A{r}", text, bold=True, size=9, fill=F_EX)


def inventory_examples(ws):
    ex_heading(ws, 5, "▼ 記入例（架空）：灰色の3行は見本です。並べ替え用・棚卸し用の計算には入りません。"
                      "日付は「使う基準日」から自動で決まる例です。", "O")
    fm = {"D": DATE_FMT, "E": DATE_FMT, "J": YEN_FMT, "L": "0"}
    rows = [
        {"A": "例1", "B": "【例】鶏むね肉", "C": "300g", "D": "=$E$3-1", "E": "=$E$3+2", "F": "消費期限",
         "G": "冷蔵庫", "H": "購入", "I": "Aスーパー（架空）", "J": 398, "K": "在庫",
         "O": "買った生鮮品の例"},
        {"A": "例2", "B": "【例】みかん", "C": "6個", "D": "=$E$3-2", "E": None, "F": "表示なし",
         "G": "冷蔵庫", "H": "いただきもの", "I": "近所の方から（架空）", "J": None, "K": "在庫",
         "O": "金額・期限は空欄可"},
        {"A": "例3", "B": "【例】ほうれん草", "C": "1束", "D": "=$E$3-5", "E": "=$E$3-1", "F": "自分の目安",
         "G": "冷蔵庫", "H": "購入", "I": "Aスーパー（架空）", "J": 158, "K": "使い切った",
         "O": "使い切ったら状態変更"},
    ]
    for i, v in enumerate(rows):
        r = 6 + i
        v = dict(v)
        v["L"] = f'=IF(AND($B{r}<>"",OR($K{r}="",$K{r}="在庫"),$E{r}<>""),$E{r}-$E$3,"")'
        for col in "MN":
            v[col] = None
        ex_row(ws, r, v, fm)
    add_cf_days(ws, "L6:L8", "L6")
    ex_heading(ws, 9, "▼ ここから入力してください（No.1〜200。この範囲の外に書くと計算されません）", "O")
    ws["A9"].fill = F_HEAD


def add_cf_days(ws, rng, first):
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f'AND({first}<>"",{first}<0)'], fill=F_PAST))
    ws.conditional_formatting.add(rng, FormulaRule(formula=[f'AND({first}<>"",{first}<=2)'], fill=F_NEAR))


def warn_fixed_base(ws, ref, inv):
    ws.conditional_formatting.add(ref, FormulaRule(formula=[f'{q(inv)}!$C$3<>""'], fill=F_FIXED))


def sheet_sorted(wb, name, inv):
    ws = wb.create_sheet(name)
    title(ws, "期限が近い順リスト（自動）",
          "在庫リストで状態が「在庫」かつ期限の日付が書いてあるものを、期限の日付が近い順に並べています。"
          "使い切る順番を考えるときの目安です。色は日付の事実だけを示します。迷ったら食べないでください。", "H")
    I = q(inv)
    cell(ws, "A3", "期限の日付が空欄の在庫（この一覧には出ません）", bold=True)
    ws.merge_cells("A3:E3")
    cell(ws, "F3", f"=COUNT({I}!$N${INV_FIRST}:$N${INV_LAST})-COUNT({I}!$M${INV_FIRST}:$M${INV_LAST})",
         fill=F_AUTO, border=True, fmt='0"件"')
    cell(ws, "G3", "基準日", bold=True, align="right")
    cell(ws, "H3", f"={I}!$E$3", fill=F_AUTO, fmt=DATE_FMT, border=True)
    warn_fixed_base(ws, "H3", inv)
    header_row(ws, 5, ["順番", "材料名", "量の目安", "期限の日付", "期限の種類", "期限まで日数",
                       "保存場所", "日付の目安", "行（自動）"],
               [6, 20, 11, 12, 11, 9, 9, 24, 6])
    keys = f"{I}!$M${INV_FIRST}:$M${INV_LAST}"
    first = 6
    ws.merge_cells("A4:H4")
    cell(ws, "A4", f'=IF(COUNT({keys})>{SORT_N},"※期限の日付がある在庫が{SORT_N}件を超えています。'
                   f'{SORT_N+1}件目からはこの一覧に出ません。使い切った・捨てた行の中身を消してください","")',
         size=9, bold=True, color="C00000")
    for n in range(1, SORT_N + 1):
        r = first + n - 1
        cell(ws, f"A{r}", n, border=True, align="center")
        ws[f"I{r}"] = f'=IFERROR(MATCH(SMALL({keys},A{r}),{keys},0),"")'

        def pick(col):
            src = f"INDEX({I}!${col}${INV_FIRST}:${col}${INV_LAST},$I{r})"
            return f'=IF($I{r}="","",IF({src}="","",{src}))'
        ws[f"B{r}"] = pick("B")
        ws[f"C{r}"] = pick("C")
        ws[f"D{r}"] = pick("E")
        ws[f"E{r}"] = pick("F")
        ws[f"F{r}"] = f'=IF($I{r}="","",INDEX({I}!$L${INV_FIRST}:$L${INV_LAST},$I{r}))'
        ws[f"G{r}"] = pick("G")
        ws[f"H{r}"] = (f'=IF(F{r}="","",IF(F{r}<0,"期限の日付を過ぎています",'
                       f'IF(F{r}<=2,"期限の日付まで2日以内","")))')
    last = first + SORT_N - 1
    body(ws, first, last, "", "BCDEFGHI", {"D": DATE_FMT, "F": "0"})
    ws.column_dimensions["I"].hidden = True
    add_cf_days(ws, f"F{first}:F{last}", f"F{first}")
    ws.freeze_panes = "A6"
    print_setup(ws, f"A1:H{last}", title_rows="5:5")
    return ws


def sheet_seasoning(wb, name):
    ws = wb.create_sheet(name)
    title(ws, "調味料リスト（食材と分けた棚卸し用）",
          "しょうゆ・みそ・油などを書きます。常温のものはこのリストだけで扱います。"
          "「次に買う」に○をつけると、買い物リストに自動で出ます。", "H")
    cell(ws, "A3", "次に買う（○の数）", bold=True)
    ws.merge_cells("A3:B3")
    cell(ws, "C3", f'=COUNTIF(G{SEA_FIRST}:G{SEA_LAST},"○")', fill=F_AUTO, border=True, fmt='0"件"')
    header_row(ws, 4, ["No", "調味料名", "保存場所", "残りの目安", "開けた日", "期限の日付", "次に買う",
                       "メモ", "行（自動）"],
               [5, 20, 10, 12, 11, 11, 9, 24, 6])
    for r in range(SEA_FIRST, SEA_LAST + 1):
        cell(ws, f"A{r}", r - SEA_FIRST + 1, border=True, align="center")
        ws[f"I{r}"] = f'=IF(AND($B{r}<>"",$G{r}="○"),ROW(),"")'
    body(ws, SEA_FIRST, SEA_LAST, "BCDEFGH", "I", {"E": DATE_FMT, "F": DATE_FMT})
    ws.column_dimensions["I"].hidden = True
    rng = lambda c: f"{c}{SEA_FIRST}:{c}{SEA_LAST}"
    dv_list(ws, ["常温", "冷蔵庫"], rng("C"))
    dv_list(ws, ["たっぷり", "半分くらい", "少ない", "なし"], rng("D"))
    dv_date(ws, rng("E"))
    dv_date(ws, rng("F"))
    dv_list(ws, ["○"], rng("G"))
    ws.freeze_panes = "A5"
    print_setup(ws, f"A1:H{SEA_LAST}", title_rows="4:4")
    return ws


def sheet_menu(wb, name, inv):
    ws = wb.create_sheet(name)
    I = q(inv)
    cell(ws, "A1", "1週間の献立表（AIの案を貼る場所）", bold=True, size=14)
    ws.merge_cells("A2:H2")
    cell(ws, "A2", "※" + LINE_RULE, wrap=True, bold=True, size=9)
    ws.row_dimensions[2].height = 30
    cell(ws, "A3", "週の始まりの日", bold=True)
    ws.merge_cells("A3:B3")
    cell(ws, "C3", None, fill=F_INPUT, fmt=DATE_FMT, border=True)
    cell(ws, "A4", "避けたい材料（AIに伝える用メモ）", bold=True, wrap=True)
    ws.merge_cells("A4:B4")
    ws.merge_cells("C4:H4")
    cell(ws, "C4", None, fill=F_INPUT, border=True, wrap=True)
    ws.row_dimensions[4].height = 30
    ws.merge_cells("A5:H5")
    cell(ws, "A5", "避けたい材料は、AIの案に入っていないか、使う方ご自身が原材料表示で確認してください。"
                   "調味料や加工品の中に含まれる形までは、この表では追いきれません。", size=9, wrap=True)
    ws.row_dimensions[5].height = 26

    header_row(ws, 6, ["日付", "曜日", "主菜（案）", "主菜の種類", "副菜・汁物（案）", "使う在庫の材料",
                       "作った？", "メモ"],
               [11, 12, 24, 12, 24, 24, 11, 20])
    for i in range(7):
        r = MENU_DAY_FIRST + i
        ws[f"A{r}"] = f'=IF($C$3="","",$C$3+{i})'
        ws[f"B{r}"] = f'=IF(A{r}="","",CHOOSE(WEEKDAY(A{r}),"日","月","火","水","木","金","土"))'
        ws.row_dimensions[r].height = 28
    d1, d7 = MENU_DAY_FIRST, MENU_DAY_FIRST + 6
    body(ws, d1, d7, "CDEFGH", "AB", {"A": DATE_FMT})
    for r in range(d1, d7 + 1):
        for c in "CEFH":
            ws[f"{c}{r}"].alignment = Alignment(wrap_text=True, vertical="center")
    types = ["肉", "魚", "卵", "大豆・豆腐", "その他"]
    dv_list(ws, types, f"D{d1}:D{d7}")
    dv_list(ws, ["作った", "変えた", "作らなかった"], f"G{d1}:G{d7}")

    # 偏りを見る欄
    r0 = 15
    cell(ws, f"A{r0}", "主菜の種類の偏りを見る欄（自動）", bold=True, size=11)
    header_row(ws, r0 + 1, ["主菜の種類", "", "回数", "目安"])
    ws.merge_cells(f"A{r0+1}:B{r0+1}")
    for i, t in enumerate(types):
        r = r0 + 2 + i
        ws.merge_cells(f"A{r}:B{r}")
        cell(ws, f"A{r}", t, border=True)
        cell(ws, f"C{r}", f'=COUNTIF($D${d1}:$D${d7},"{t}")', fill=F_AUTO, border=True, fmt='0"回"')
        cell(ws, f"D{r}", f'=IF(C{r}>=4,"7日のうち4回以上","")', fill=F_AUTO, border=True)
    cell(ws, f"E{r0+2}", "同じ種類が続くかどうかを見るための目安です。栄養や健康の評価ではありません。",
         size=9, wrap=True)
    ws.merge_cells(f"E{r0+2}:H{r0+3}")

    # 使う材料
    m0 = MAT_FIRST - 2
    cell(ws, f"A{m0}", "この週に使う材料（献立の案から書き出す → 在庫にないものが買い物リストに出ます）",
         bold=True, size=11)
    header_row(ws, MAT_FIRST - 1, ["No", "材料名", "使う日・料理", "必要な量の目安", "在庫の記録（自動）",
                                   "買う？（変えたいときだけ）", "買い物リストへ（自動）", "メモ"])
    for r in range(MAT_FIRST, MAT_LAST + 1):
        cell(ws, f"A{r}", r - MAT_FIRST + 1, border=True, align="center")
        ws[f"E{r}"] = (f'=IF(B{r}="","",IF(COUNTIFS({I}!$B${INV_FIRST}:$B${INV_LAST},B{r},'
                       f'{I}!$N${INV_FIRST}:$N${INV_LAST},">0")>0,"在庫あり","在庫なし"))')
        ws[f"G{r}"] = f'=IF(B{r}="","",IF(F{r}<>"",F{r},IF(E{r}="在庫あり","買わない","買う")))'
        ws[f"I{r}"] = f'=IF(G{r}="買う",ROW(),"")'
    body(ws, MAT_FIRST, MAT_LAST, "BCDFH", "EGI")
    ws.column_dimensions["I"].hidden = True
    dv_list(ws, ["買う", "買わない"], f"F{MAT_FIRST}:F{MAT_LAST}",
            prompt="空欄なら在庫の記録で自動判定します。量が足りない・なくても作る、などのときだけ選んでください。")
    p0 = MAT_LAST + 2
    cell(ws, f"A{p0}", "AIの案の貼り付け場所（下の黄色の欄に、AIの答えをそのまま貼ってかまいません）",
         bold=True, size=11)
    ws.merge_cells(f"A{p0+1}:H{p0+15}")
    cell(ws, f"A{p0+1}", None, fill=F_INPUT, border=True, wrap=True)
    ws[f"A{p0+1}"].alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "A7"
    print_setup(ws, f"A1:H{p0+15}", landscape=True)
    return ws


def sheet_shopping(wb, name, menu, sea):
    ws = wb.create_sheet(name)
    M, S = q(menu), q(sea)
    for col, w in zip("ABCDE", [5, 26, 16, 30, 5]):
        ws.column_dimensions[col].width = w
    cell(ws, "A1", "買い物リスト", bold=True, size=16)
    cell(ws, "C1", "表示した日", bold=True, align="right")
    cell(ws, "D1", "=TODAY()", fill=F_AUTO, fmt=DATE_FMT)
    ws.merge_cells("A2:D2")
    cell(ws, "A2", "献立表の「この週に使う材料」のうち、在庫の記録にないもの（または「買う」にしたもの）と、"
                   "調味料リストで○をつけたものを集めています。A4縦で印刷できます。", size=9, wrap=True)
    ws.row_dimensions[2].height = 28

    def section(r_title, label, src_rows, src_sheet, cols, n):
        cell(ws, f"A{r_title}", label, bold=True, size=11)
        header_row(ws, r_title + 1, ["✓", "材料名", "量の目安", "メモ"])
        r1 = r_title + 2
        for i in range(n):
            r = r1 + i
            if src_rows:
                ws[f"E{r}"] = f'=IFERROR(SMALL({src_sheet}!${src_rows},{i+1}),"")'
                for col, scol in zip("BCD", cols):
                    if scol is None:
                        continue
                    src = f"INDEX({src_sheet}!${scol}$1:${scol}$200,$E{r})"
                    ws[f"{col}{r}"] = f'=IF($E{r}="","",IF({src}="","",{src}))'
                ws[f"A{r}"] = f'=IF(B{r}="","","□")'
            for col in "ABCD":
                c = ws[f"{col}{r}"]
                c.border = BORDER
                c.fill = F_AUTO if src_rows else F_INPUT
                c.font = Font(name=FONT_NAME, size=11)
                c.alignment = Alignment(vertical="center", horizontal="center" if col == "A" else None,
                                        wrap_text=True)
            if not src_rows:
                ws[f"A{r}"] = "□"
            ws.row_dimensions[r].height = 20
        return r1 + n - 1

    end_a = section(4, "A. 献立の案から（在庫の記録にないもの）",
                    f"I${MAT_FIRST}:$I${MAT_LAST}", M, ["B", "D", "C"], 20)
    end_b = section(end_a + 2, "B. 調味料リストで「次に買う」に○をつけたもの",
                    f"I${SEA_FIRST}:$I${SEA_LAST}", S, ["B", "D", "H"], 8)
    end_c = section(end_b + 2, "C. 自分で足すもの（手書き・入力）", None, None, None, 8)
    ws.column_dimensions["E"].hidden = True
    ws.merge_cells(f"A{end_c+1}:D{end_c+1}")
    cell(ws, f"A{end_c+1}", "避けたい材料がある場合は、お店で原材料表示をご自身で確認してください。", size=9)
    print_setup(ws, f"A1:D{end_c+1}", one_page=True)
    return ws


def sheet_waste(wb, name, examples=False):
    """examples=True（無料版）：見出し行の下に記入例（架空）2行を置き、入力行は18行目から。
    記入例は集計範囲の外なので、週合計・月合計・理由別に入らない。"""
    f0, l0 = (18, 217) if examples else (WASTE_FIRST, WASTE_LAST)
    ws = wb.create_sheet(name)
    cell(ws, "A1", "今週捨てたもの記録", bold=True, size=14)
    ws.merge_cells("A2:G2")
    cell(ws, "A2", "金額は、自分が買ったときに払った金額をもとに書く目安です（一部だけ捨てたときは、だいたいの割合で）。"
                   "いただきものなどは0か空欄でかまいません。合計は記録を足したもので、節約できる金額を示すものではありません。",
         size=9, wrap=True)
    ws.row_dimensions[2].height = 30
    for col, w in zip("ABCDEFG", [5, 12, 20, 12, 12, 12, 28]):
        ws.column_dimensions[col].width = w
    W = f"$B${f0}:$B${l0}"
    E = f"$E${f0}:$E${l0}"
    F = f"$F${f0}:$F${l0}"
    # H4＝集計に使う週の始まり、H5＝集計に使う月の1日（H列は非表示の補助）
    ws["H4"] = '=IF(C4="",TODAY()-WEEKDAY(TODAY(),2)+1,C4)'
    ws["H5"] = '=IF(OR(C5="",D5=""),DATE(YEAR(TODAY()),MONTH(TODAY()),1),DATE(C5,D5,1))'
    ws["H4"].number_format = ws["H5"].number_format = DATE_FMT
    ws.column_dimensions["H"].hidden = True
    cell(ws, "A4", "集計する週の始まりの日（空欄なら今週）", bold=True, wrap=True)
    ws.merge_cells("A4:B4")
    ws.row_dimensions[4].height = 28
    cell(ws, "C4", None, fill=F_INPUT, fmt=DATE_FMT, border=True)
    cell(ws, "D4", '=TEXT($H$4,"m/d")&"〜"&TEXT($H$4+6,"m/d")', fill=F_AUTO, border=True)
    cell(ws, "E4", "週合計（円）", bold=True, align="right")
    cell(ws, "F4", f'=SUMIFS({E},{W},">="&$H$4,{W},"<"&($H$4+7))', fill=F_AUTO, fmt=YEN_FMT, border=True)
    cell(ws, "G4", f'=COUNTIFS({W},">="&$H$4,{W},"<"&($H$4+7))&"件"', fill=F_AUTO, border=True)
    cell(ws, "A5", "集計する月（空欄なら今月）", bold=True, wrap=True)
    ws.merge_cells("A5:B5")
    ws.row_dimensions[5].height = 28
    cell(ws, "C5", None, fill=F_INPUT, fmt="0\"年\"", border=True)
    cell(ws, "D5", None, fill=F_INPUT, fmt="0\"月\"", border=True)
    cell(ws, "E5", "月合計（円）", bold=True, align="right")
    mstart = "$H$5"
    mend = "DATE(YEAR($H$5),MONTH($H$5)+1,1)"
    cell(ws, "F5", f'=SUMIFS({E},{W},">="&{mstart},{W},"<"&{mend})', fill=F_AUTO, fmt=YEN_FMT, border=True)
    cell(ws, "G5", f'=COUNTIFS({W},">="&{mstart},{W},"<"&{mend})&"件"', fill=F_AUTO, border=True)
    ws.merge_cells("A6:G6")
    cell(ws, "A6", '="集計中："&TEXT($H$4,"m/d")&"〜"&TEXT($H$4+6,"m/d")&" の週／"&YEAR($H$5)&"年"&MONTH($H$5)&"月'
                   '（日付や年・月を入れると、過去の週・月も見られます。年と月は両方入れてください）"', size=9, fill=F_AUTO)

    cell(ws, "A7", "理由別（集計中の月）", bold=True, size=11)
    header_row(ws, 8, ["", "理由", "件数", "金額（円）"])
    for i, reason in enumerate(["期限切れ", "余った", "傷んだ"]):
        r = 9 + i
        cell(ws, f"B{r}", reason, border=True)
        cell(ws, f"C{r}", f'=COUNTIFS({W},">="&{mstart},{W},"<"&{mend},{F},B{r})',
             fill=F_AUTO, border=True)
        cell(ws, f"D{r}", f'=SUMIFS({E},{W},">="&{mstart},{W},"<"&{mend},{F},B{r})',
             fill=F_AUTO, border=True, fmt=YEN_FMT)
    header_row(ws, 13, ["No", "日付", "捨てた物", "量の目安", "金額（円）", "理由", "メモ"])
    for r in range(f0, l0 + 1):
        cell(ws, f"A{r}", r - f0 + 1, border=True, align="center")
    body(ws, f0, l0, "BCDEFG", "", {"B": DATE_FMT, "E": YEN_FMT})
    dv_date(ws, f"B{f0}:B{l0}")
    dv_list(ws, ["期限切れ", "余った", "傷んだ"], f"F{f0}:F{l0}")
    if examples:
        ex_heading(ws, 14, "▼ 記入例（架空）：灰色の2行は見本です。週合計・月合計・理由別の集計には入りません。"
                           "日付は開いた日から自動で決まる例です。", "G")
        fm = {"B": DATE_FMT, "E": YEN_FMT}
        ex_row(ws, 15, {"A": "例1", "B": "=TODAY()-1", "C": "【例】ヨーグルト", "D": "1個", "E": 40, "F": "期限切れ",
                        "G": "158円の4個入りの1個分"}, fm)
        ex_row(ws, 16, {"A": "例2", "B": "=TODAY()-3", "C": "【例】キャベツの外葉", "D": "数枚", "E": None, "F": "傷んだ",
                        "G": "金額がわからなければ空欄"}, fm)
        ex_heading(ws, 17, "▼ ここから入力してください（No.1〜200。この範囲の外に書くと集計されません）", "G")
        ws["A17"].fill = F_HEAD
    ws.freeze_panes = "A14"
    print_setup(ws, f"A1:G{l0}", title_rows="13:13")
    return ws


def sheet_check(wb, name, inv):
    ws = wb.create_sheet(name)
    I = q(inv)
    title(ws, "週1回の棚卸しチェック",
          "在庫リストで「在庫」になっているものが自動で並びます。印刷してペンでチェックし、最後にまとめて在庫リストを直すと、"
          "並びがずれずに進められます（在庫リストを直すと、この一覧の並びが変わります）。", "H")
    cell(ws, "A3", "棚卸しした日", bold=True)
    ws.merge_cells("A3:B3")
    cell(ws, "C3", None, fill=F_INPUT, fmt=DATE_FMT, border=True)
    cell(ws, "D3", "見た場所", bold=True, align="right")
    cell(ws, "E3", "□冷蔵庫　□冷凍庫　□調味料", border=True)
    cell(ws, "A4", "記録と実物のずれ", bold=True)
    ws.merge_cells("A4:B4")
    cell(ws, "C4", f'=COUNTIF(F{CHK_FIRST}:F{CHK_LAST},"ない")+COUNTIF(F{CHK_FIRST}:F{CHK_LAST},"量がちがう")',
         fill=F_AUTO, border=True, fmt='0"件"')
    cell(ws, "D4", "直した", bold=True, align="right")
    cell(ws, "E4", f'=COUNTIF(G{CHK_FIRST}:G{CHK_LAST},"○")&"件"', fill=F_AUTO, border=True)
    ws.merge_cells("A5:H5")
    n_chk = CHK_LAST - CHK_FIRST + 1
    cell(ws, "A5", f'=IF(COUNT({I}!$N${INV_FIRST}:$N${INV_LAST})>{n_chk},"※在庫が{n_chk}件を超えています。'
                   f'{n_chk+1}件目からはこの一覧に出ません。使い切った・捨てた行の中身を消してください","")',
         size=9, bold=True, color="C00000")
    header_row(ws, 6, ["No", "材料名（自動）", "記録の量の目安", "保存場所", "期限の日付", "実物は？",
                       "在庫リストを直した", "メモ", "行（自動）"],
               [5, 20, 12, 9, 11, 12, 10, 22, 6])
    for r in range(CHK_FIRST, CHK_LAST + 1):
        n = r - CHK_FIRST + 1
        cell(ws, f"A{r}", n, border=True, align="center")
        ws[f"I{r}"] = f'=IFERROR(SMALL({I}!$N${INV_FIRST}:$N${INV_LAST},{n}),"")'
        for col, scol in zip("BCDE", "BCGE"):
            src = f"INDEX({I}!${scol}$1:${scol}${INV_LAST},$I{r})"
            ws[f"{col}{r}"] = f'=IF($I{r}="","",IF({src}="","",{src}))'
    body(ws, CHK_FIRST, CHK_LAST, "FGH", "BCDEI", {"E": DATE_FMT})
    ws.column_dimensions["I"].hidden = True
    dv_list(ws, ["ある", "ない", "量がちがう"], f"F{CHK_FIRST}:F{CHK_LAST}")
    dv_list(ws, ["○"], f"G{CHK_FIRST}:G{CHK_LAST}")
    r = CHK_LAST + 2
    cell(ws, f"A{r}", "記録にないものが冷蔵庫・冷凍庫にあったら（ここに書いて、あとで在庫リストに足す）",
         bold=True, size=11)
    header_row(ws, r + 1, ["No", "材料名", "量の目安", "保存場所", "期限の日付", "", "在庫リストに足した", "メモ"])
    for i in range(10):
        rr = r + 2 + i
        cell(ws, f"A{rr}", i + 1, border=True, align="center")
    body(ws, r + 2, r + 11, "BCDEGH", "", {"E": DATE_FMT})
    ws.freeze_panes = "A7"
    print_setup(ws, f"A1:H{r+11}", title_rows="6:6")
    return ws


# ---------------------------------------------------------------- 架空データ

D = dt.date
EX_WEEK = D(2026, 12, 7)
EX_BASE = D(2026, 12, 11)
EX_MASTER = [("卵", "卵・乳製品", "冷蔵庫", "10個パック"), ("牛乳", "卵・乳製品", "冷蔵庫", "1本"),
             ("鶏もも肉", "肉", "冷蔵庫", "300g前後"), ("豆腐", "豆腐・大豆", "冷蔵庫", "1丁"),
             ("ねぎ", "野菜・くだもの", "冷蔵庫", "1本")]
# 材料名, 量, 入った日, 期限, 種類, 場所, 入手, 入手元, 金額, 状態, メモ
EX_INV = [
    ("卵", "10個", D(2026, 12, 7), D(2026, 12, 21), "賞味期限", "冷蔵庫", "購入", "Aスーパー", 258, "在庫", ""),
    ("牛乳", "1本", D(2026, 12, 7), D(2026, 12, 12), "賞味期限", "冷蔵庫", "購入", "Aスーパー", 228, "在庫", ""),
    ("鶏もも肉", "300g", D(2026, 12, 7), D(2026, 12, 9), "消費期限", "冷蔵庫", "購入", "Aスーパー", 486, "使い切った", ""),
    ("冷凍うどん", "3玉", D(2026, 12, 7), D(2027, 3, 31), "賞味期限", "冷凍庫", "購入", "Aスーパー", 198, "在庫", ""),
    ("もやし", "1袋", D(2026, 12, 7), D(2026, 12, 9), "消費期限", "冷蔵庫", "購入", "Aスーパー", 38, "捨てた", ""),
    ("ヨーグルト", "4個", D(2026, 12, 7), D(2026, 12, 10), "賞味期限", "冷蔵庫", "購入", "Aスーパー", 158, "捨てた", "3個食べて1個捨てた"),
    ("ほうれん草", "1束", D(2026, 12, 7), D(2026, 12, 10), "自分の目安", "冷蔵庫", "購入", "Aスーパー", 158, "使い切った", ""),
    ("ねぎ", "1本", D(2026, 12, 7), D(2026, 12, 14), "自分の目安", "冷蔵庫", "購入", "Aスーパー", 98, "在庫", ""),
    ("白菜", "1/2個", D(2026, 12, 8), None, "表示なし", "冷蔵庫", "いただきもの", "実家から", None, "在庫", ""),
    ("豆腐", "1丁", D(2026, 12, 10), D(2026, 12, 15), "消費期限", "冷蔵庫", "購入", "Bスーパー", 88, "在庫", ""),
    ("鮭切り身", "2切れ", D(2026, 12, 10), D(2026, 12, 12), "消費期限", "冷蔵庫", "購入", "Bスーパー", 398, "在庫", ""),
    ("にんじん", "2本", D(2026, 12, 10), D(2026, 12, 17), "自分の目安", "冷蔵庫", "購入", "Bスーパー", 128, "", ""),
]
EX_SEA = [("しょうゆ", "常温", "半分くらい", D(2026, 11, 1), D(2027, 6, 30), "", ""),
          ("みそ", "冷蔵庫", "少ない", D(2026, 10, 20), D(2027, 2, 28), "○", ""),
          ("マヨネーズ", "冷蔵庫", "なし", D(2026, 11, 5), D(2027, 1, 31), "○", ""),
          ("砂糖", "常温", "たっぷり", None, None, "", "")]
EX_MENU = [("鶏もも肉の照り焼き", "肉", "ほうれん草のおひたし／みそ汁", "鶏もも肉・ほうれん草", "作った"),
           ("白菜と豚こまの重ね蒸し", "肉", "卵スープ", "白菜・卵", "作った"),
           ("卵とじうどん", "卵", "もやしのナムル", "冷凍うどん・卵・ねぎ", "変えた"),
           ("鮭のホイル焼き", "魚", "にんじんのきんぴら", "鮭切り身・にんじん", "作った"),
           ("麻婆豆腐風", "大豆・豆腐", "白菜のスープ", "豆腐・ねぎ・白菜", ""),
           ("白菜と鮭のクリーム煮", "魚", "にんじんサラダ", "白菜・牛乳・鮭切り身", ""),
           ("親子丼", "肉", "豆腐のみそ汁", "卵・ねぎ", "")]
EX_MAT = [("豆腐", "12/11 麻婆豆腐風", "1丁", ""), ("ひき肉", "12/11 麻婆豆腐風", "150g", ""),
          ("ねぎ", "12/11 麻婆豆腐風", "1/2本", ""), ("白菜", "12/12 クリーム煮", "1/4個", ""),
          ("牛乳", "12/12 クリーム煮", "300ml", "買う"), ("鶏もも肉", "12/13 親子丼", "250g", ""),
          ("卵", "12/13 親子丼", "3個", ""), ("玉ねぎ", "12/13 親子丼", "1個", ""),
          ("しめじ", "12/12 クリーム煮", "1袋", "買わない")]
EX_WASTE = [(D(2026, 11, 28), "ちくわ", "2本", 50, "期限切れ", "先月の記録（月合計の確認用）"),
            (D(2026, 12, 2), "にんじん", "1/2本", 30, "余った", "先週の記録（週合計の確認用）"),
            (D(2026, 12, 9), "もやし", "1袋", 38, "傷んだ", ""),
            (D(2026, 12, 11), "ヨーグルト", "1個", 40, "期限切れ", "4個158円のうち1個分のおよその金額")]
EX_CHECK = {"牛乳": ("量がちがう", "○", "残り半分"), "ねぎ": ("ない", "○", "記録し忘れで使っていた")}


def fill_test(wb, names):
    m, inv, sea, menu, waste, chk = (wb[names[i]] for i in (1, 2, 4, 5, 7, 8))
    for i, row in enumerate(EX_MASTER):
        for col, v in zip("BCDE", row):
            m[f"{col}{MAS_FIRST+i}"] = v
    inv["C3"] = EX_BASE
    for i, row in enumerate(EX_INV):
        for col, v in zip("BCDEFGHIJKO", row):
            if v not in (None, ""):
                inv[f"{col}{INV_FIRST+i}"] = v
    for i, row in enumerate(EX_SEA):
        for col, v in zip("BCDEFGH", row):
            if v not in (None, ""):
                sea[f"{col}{SEA_FIRST+i}"] = v
    menu["C3"] = EX_WEEK
    menu["C4"] = "（例）なし。※架空の記入です"
    for i, row in enumerate(EX_MENU):
        for col, v in zip("CDEFG", row):
            if v:
                menu[f"{col}{MENU_DAY_FIRST+i}"] = v
    for i, row in enumerate(EX_MAT):
        for col, v in zip("BCDF", row):
            if v:
                menu[f"{col}{MAT_FIRST+i}"] = v
    shop = wb[names[6]]
    shop["B40"] = "ラップ"  # C欄（自分で足すもの）の1行目
    waste["C4"] = EX_WEEK
    waste["C5"] = 2026
    waste["D5"] = 12
    for i, row in enumerate(EX_WASTE):
        for col, v in zip("BCDEFG", row):
            if v not in (None, ""):
                waste[f"{col}{WASTE_FIRST+i}"] = v
    chk["C3"] = EX_BASE
    # 棚卸し：在庫の並び順（在庫リストの行順）に入力
    instock = [r[0] for r in EX_INV if r[9] in ("在庫", "")]
    for i, nm in enumerate(instock):
        r = CHK_FIRST + i
        f, g, h = EX_CHECK.get(nm, ("ある", "", ""))
        chk[f"F{r}"] = f
        if g:
            chk[f"G{r}"] = g
        if h:
            chk[f"H{r}"] = h


def sheet_example(wb, name):
    """記入例（すべて架空データ。値のみ）"""
    ws = wb.create_sheet(name)
    for col, w in zip("ABCDEFGHIJK", [5, 16, 10, 11, 11, 11, 9, 12, 14, 10, 12]):
        ws.column_dimensions[col].width = w
    cell(ws, "A1", "記入例（架空の世帯の1週間分）", bold=True, size=14)
    ws.merge_cells("A2:K2")
    cell(ws, "A2", "※このシートの内容は、すべて架空の世帯（大人2人・子ども1人）の架空データです。"
                   "実在の人物・お店・商品・価格とは関係ありません。お店の名前も架空です。",
         bold=True, color="C00000", wrap=True)
    ws.row_dimensions[2].height = 30
    ws.merge_cells("A3:K3")
    cell(ws, "A3", "この1週間の流れ：12/7(月) Aスーパーで買い物1回目 → 12/8(火) 実家から白菜をいただく（いただきもの）"
                   " → 12/10(木) Bスーパーで買い物2回目 → 捨てたもの2件（12/9 もやし、12/11 ヨーグルト1個）。"
                   "基準日は 2026/12/11 としています。", wrap=True, size=9)
    ws.row_dimensions[3].height = 30
    r = 5
    cell(ws, f"A{r}", "■ 在庫リストの書き方（例）", bold=True, size=11); r += 1
    header_row(ws, r, ["No", "材料名", "量の目安", "入った日", "期限の日付", "期限の種類", "保存場所",
                       "入手方法", "入手元メモ", "金額（円）", "状態"])
    for i, row in enumerate(EX_INV):
        r += 1
        cell(ws, f"A{r}", i + 1, border=True, align="center")
        for col, v in zip("BCDEFGHIJK", row[:10]):
            fmt = DATE_FMT if col in "DE" else (YEN_FMT if col == "J" else None)
            cell(ws, f"{col}{r}", v if v not in (None,) else "", border=True, fmt=fmt)
    r += 2
    cell(ws, f"A{r}", "■ 期限が近い順リストの表示（例：基準日 2026/12/11）", bold=True, size=11); r += 1
    header_row(ws, r, ["順番", "材料名", "期限の日付", "期限まで日数", "保存場所"])
    inst = [x for x in EX_INV if x[9] in ("在庫", "") and x[3] is not None]
    inst_sorted = sorted(enumerate(inst), key=lambda t: (t[1][3], t[0]))
    for n, (_, x) in enumerate(inst_sorted, 1):
        r += 1
        vals = [n, x[0], x[3], (x[3] - EX_BASE).days, x[5]]
        for col, v in zip("ABCDE", vals):
            cell(ws, f"{col}{r}", v, border=True, fmt=DATE_FMT if col == "C" else None)
    r += 1
    cell(ws, f"A{r}", "期限の日付が空欄の在庫：1件（白菜・いただきもの）。この一覧には出ません。", size=9)
    r += 2
    cell(ws, f"A{r}", "■ 1週間の献立表（例：AIの案を本人が選んで書いたもの）", bold=True, size=11); r += 1
    ws.merge_cells(f"A{r}:K{r}")
    cell(ws, f"A{r}", "※" + LINE_RULE, size=9, wrap=True); r += 1
    header_row(ws, r, ["日付", "曜日", "主菜（案）", "", "主菜の種類", "副菜・汁物（案）", "", "", "作った？"])
    wd = "月火水木金土日"
    for i, row in enumerate(EX_MENU):
        r += 1
        cell(ws, f"A{r}", EX_WEEK + dt.timedelta(days=i), border=True, fmt=DATE_FMT)
        cell(ws, f"B{r}", wd[i], border=True, align="center")
        ws.merge_cells(f"C{r}:D{r}")
        cell(ws, f"C{r}", row[0], border=True)
        cell(ws, f"E{r}", row[1], border=True)
        ws.merge_cells(f"F{r}:H{r}")
        cell(ws, f"F{r}", row[2], border=True)
        cell(ws, f"I{r}", row[4], border=True)
    r += 1
    cell(ws, f"A{r}", "主菜の種類：肉3回・魚2回・卵1回・大豆・豆腐1回（4回以上の種類はなし）", size=9)
    r += 2
    cell(ws, f"A{r}", "■ 買い物リスト（例）", bold=True, size=11); r += 1
    for t in ["A. 献立の案から：ひき肉 150g／牛乳 300ml（「買う」に変更）／鶏もも肉 250g／玉ねぎ 1個",
              "　（しめじは「買わない」に変更。豆腐・ねぎ・白菜・卵は在庫の記録があるので出ない）",
              "B. 調味料：みそ／マヨネーズ",
              "C. 自分で足すもの：ラップ"]:
        cell(ws, f"A{r}", t); r += 1
    r += 1
    cell(ws, f"A{r}", "■ 今週捨てたもの記録（例）", bold=True, size=11); r += 1
    header_row(ws, r, ["No", "日付", "捨てた物", "量の目安", "金額（円）", "理由", "メモ"])
    ws.merge_cells(f"G{r}:K{r}")
    for i, row in enumerate(EX_WASTE):
        r += 1
        cell(ws, f"A{r}", i + 1, border=True, align="center")
        for col, v in zip("BCDEFG", row):
            cell(ws, f"{col}{r}", v, border=True, fmt=DATE_FMT if col == "B" else (YEN_FMT if col == "E" else None))
        ws.merge_cells(f"G{r}:K{r}")
    r += 1
    cell(ws, f"A{r}", "週合計（12/7〜12/13）：78円・2件　／　月合計（2026年12月）：108円・3件"
                      "（期限切れ 1件40円・余った 1件30円・傷んだ 1件38円）", bold=True)
    r += 1
    cell(ws, f"A{r}", "※金額は、この架空の世帯が払った金額をもとにした記録の合計です。節約できる金額を示すものではありません。", size=9)
    r += 2
    cell(ws, f"A{r}", "■ 週1回の棚卸し（例）", bold=True, size=11); r += 1
    cell(ws, f"A{r}", "牛乳：記録は1本 → 実物は残り半分（量がちがう）→ 在庫リストの量の目安を「1/2本」に直した。"); r += 1
    cell(ws, f"A{r}", "ねぎ：記録にあるが実物がない（使っていた）→ 在庫リストの状態を「使い切った」に直した。"); r += 1
    print_setup(ws, f"A1:K{r}", landscape=False)
    return ws


# ---------------------------------------------------------------- 組み立て

PAID_NAMES = ["1_はじめに", "2_材料マスタ", "3_在庫リスト", "4_期限が近い順", "5_調味料リスト",
              "6_1週間の献立表", "7_買い物リスト", "8_今週捨てたもの記録", "9_週1回の棚卸しチェック", "10_記入例"]
FREE_NAMES = ["はじめに", "在庫リスト", "今週捨てたもの記録"]


def build_paid(test=False):
    wb = Workbook()
    setup_font(wb)
    wb.remove(wb.active)
    n = PAID_NAMES
    sheet_intro(wb, n[0], names=n)
    sheet_master(wb, n[1])
    sheet_inventory(wb, n[2], master_name=n[1])
    sheet_sorted(wb, n[3], n[2])
    sheet_seasoning(wb, n[4])
    sheet_menu(wb, n[5], n[2])
    sheet_shopping(wb, n[6], n[5], n[4])
    sheet_waste(wb, n[7])
    sheet_check(wb, n[8], n[2])
    sheet_example(wb, n[9])
    if test:
        fill_test(wb, n)
    wb.active = 0
    return wb


def build_free():
    wb = Workbook()
    setup_font(wb)
    wb.remove(wb.active)
    n = FREE_NAMES
    sheet_intro(wb, n[0], free=True, names=n)
    sheet_inventory(wb, n[1], examples=True)
    sheet_waste(wb, n[2], examples=True)
    wb.active = 0
    return wb


if __name__ == "__main__":
    out = Path(sys.argv[1])
    test = "--test" in sys.argv
    if test:
        build_paid(test=True).save(out / "01_冷蔵庫記録シート_点検入力版.xlsx")
    elif "--free-only" in sys.argv:
        build_free().save(out / "無料版_冷蔵庫記録シート_簡易版.xlsx")
    else:
        build_paid().save(out / "01_冷蔵庫記録シート.xlsx")
        build_free().save(out / "無料版_冷蔵庫記録シート_簡易版.xlsx")
    print("ok")
