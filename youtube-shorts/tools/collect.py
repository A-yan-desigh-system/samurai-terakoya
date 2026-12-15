import sys,json,re,base64,time,statistics,urllib.parse
sys.path.insert(0,sys.argv[0].rsplit('/',1)[0])
from yt import get,initial,walk
Q=json.load(open(sys.argv[1]))
out=[];chan={}
def parse_views(s):
    m=re.search(r"([\d\.,]+)\s*(万|億)?\s*回視聴",s)
    if not m: return None
    return int(float(m.group(1).replace(",",""))*{"万":1e4,"億":1e8}.get(m.group(2),1))
def age_days(s):
    m=re.search(r"(\d+)\s*(分|時間|日|週間|か月|ヶ月|年)\s*前",s)
    if not m: return None
    n=int(m.group(1));u=m.group(2)
    return {"分":0,"時間":0,"日":n,"週間":n*7,"か月":n*30,"ヶ月":n*30,"年":n*365}[u] if u not in("分","時間") else 0
for genre,qs in Q.items():
    for q in qs:
        try:
            t=get("https://www.youtube.com/results?search_query="+urllib.parse.quote(q)+"&sp=EgIYAQ%253D%253D")
        except Exception as e:
            print("ERR",q,e,file=sys.stderr);continue
        d=initial(t,"var ytInitialData")
        seen=set()
        for v in walk(d,"shortsLockupViewModel"):
            vid=v["onTap"]["innertubeCommand"]["reelWatchEndpoint"]["videoId"]
            if vid in seen: continue
            seen.add(vid)
            acc=v.get("accessibilityText","")
            p=v["onTap"]["innertubeCommand"]["reelWatchEndpoint"].get("params","")
            p=urllib.parse.unquote(p);p+="="*(-len(p)%4)
            try: cid=re.findall(rb'UC[\w-]{22}',base64.urlsafe_b64decode(p))[0].decode()
            except Exception: cid=None
            title=re.sub(r",\s*[\d\.,]+\s*(万|億)?\s*回視聴.*$","",acc)
            agem=re.search(r"回視聴,\s*(.+?)\s*-\s*ショート",acc)
            out.append(dict(genre=genre,query=q,id=vid,url="https://www.youtube.com/shorts/"+vid,title=title,
                views=parse_views(acc),age=agem.group(1) if agem else "未確認",age_days=age_days(acc),channelId=cid))
        time.sleep(1)
for r in out:
    c=r["channelId"]
    if c and c not in chan and (r["age_days"] is not None and r["age_days"]<=30):
        try:
            t=get("https://www.youtube.com/channel/"+c+"/shorts")
            name=re.search(r'<meta property="og:title" content="([^"]*)"',t)
            d=initial(t,"var ytInitialData");vs=[]
            for a in walk(d,"accessibilityText"):
                if isinstance(a,str):
                    x=parse_views(a)
                    if x is not None: vs.append(x)
            chan[c]=dict(name=name.group(1) if name else "未確認",n=len(vs),median=int(statistics.median(vs)) if vs else None)
        except Exception as e:
            chan[c]=dict(name="未確認",n=0,median=None)
        time.sleep(0.7)
for r in out:
    c=chan.get(r["channelId"])
    r["channel"]=c["name"] if c else "未取得"
    r["chan_median"]=c["median"] if c else None
    r["chan_n"]=c["n"] if c else 0
    r["ratio"]=round(r["views"]/c["median"],1) if c and c["median"] and r["views"] is not None else None
json.dump(out,open(sys.argv[2],"w"),ensure_ascii=False,indent=1)
print(len(out),"videos",len(chan),"channels")
