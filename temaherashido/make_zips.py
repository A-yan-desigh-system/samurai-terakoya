# 本社受付用ZIP（最新版のみ・目録つき）とバックアップ用アーカイブを分けて作る
# 使い方：temaherashido/ で  python3 make_zips.py [--backup]
import zipfile,os,hashlib,subprocess,csv,io,sys,datetime
base="会社フォルダ"; top=os.path.join(base,"てまへらし堂")
EXCL=os.path.join(top,"99_記録","バックアップ")
def git(fp):
    r=subprocess.run(["git","log","-1","--format=%h|%ad","--date=short","--",fp],capture_output=True,text=True).stdout.strip()
    return r.split("|") if r else ["未コミット",""]
files=[]
SKIP=set(a.split("=",1)[1] for a in sys.argv if a.startswith("--skip="))  # 目録から外すファイル（目録のハッシュ値を書くレポート）
for root,dirs,fs in os.walk(top):
    dirs.sort()
    if root.startswith(EXCL): continue
    for f in sorted(fs): files.append(os.path.join(root,f))
rows=[]
for fp in files:
    if os.path.relpath(fp,top) in SKIP: continue
    b=open(fp,"rb").read(); h,d=git(fp)
    rows.append([os.path.relpath(fp,base),h,d,len(b),hashlib.sha256(b).hexdigest()])
buf=io.StringIO(); w=csv.writer(buf,lineterminator="\r\n")
w.writerow(["ファイル名","版（最後のコミット）","更新日","バイト数","SHA-256"]); w.writerows(rows)
with zipfile.ZipFile("てまへらし堂.zip","w",zipfile.ZIP_DEFLATED) as z:
    for fp in files: z.write(fp,os.path.relpath(fp,base))
    mk="\ufeff"+buf.getvalue()  # 見出し行と実ファイルの行だけ（注記行は入れない。範囲の説明はレポートに書く）
    z.writestr("てまへらし堂/目録.csv",mk)
# 読み直して確かめる
z=zipfile.ZipFile("てまへらし堂.zip"); names=z.namelist()
tops=sorted({n.split("/")[0] for n in names})
print("目録から外したファイル：",sorted(SKIP) or "なし")
ok=sum(1 for r in rows if hashlib.sha256(z.read(r[0])).hexdigest()==r[4]); ng=len(rows)-ok
mh=hashlib.sha256(z.read("てまへらし堂/目録.csv")).hexdigest()
size=os.path.getsize("てまへらし堂.zip")
print(f"ZIPファイル名：てまへらし堂.zip／最上位フォルダ：{'・'.join(tops)}／ファイル数：{len(names)}（目録1＋会社フォルダ{len(files)}）／容量：{size}バイト（約{size/1e6:.2f}MB）／目録の行数：{len(rows)}（見出しを除く・目録自身を含まない）／ハッシュ一致：{ok}件・不一致：{ng}件／目録自身のSHA-256：{mh}")
if "--backup" in sys.argv:
    with zipfile.ZipFile("てまへらし堂_バックアップ.zip","w",zipfile.ZIP_DEFLATED) as z:
        k=0
        for root,dirs,fs in os.walk(EXCL):
            dirs.sort()
            for f in sorted(fs):
                fp=os.path.join(root,f); z.write(fp,os.path.relpath(fp,base)); k+=1
    print(f"バックアップ用 てまへらし堂_バックアップ.zip：{k}ファイル・{os.path.getsize('てまへらし堂_バックアップ.zip')}バイト")
