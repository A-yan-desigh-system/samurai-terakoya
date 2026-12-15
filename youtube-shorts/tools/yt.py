import json, re, sys, urllib.parse, urllib.request, html, datetime
UA={"User-Agent":"Mozilla/5.0","Accept-Language":"ja-JP,ja;q=0.9"}
def get(url):
    req=urllib.request.Request(url,headers=UA)
    return urllib.request.urlopen(req,timeout=40).read().decode("utf-8","replace")
def initial(txt,name):
    m=re.search(name+r"\s*=\s*(\{.+?\});\s*(?:var |</script>)",txt,re.S)
    return json.loads(m.group(1)) if m else None
def walk(o,key):
    if isinstance(o,dict):
        for k,v in o.items():
            if k==key: yield v
            yield from walk(v,key)
    elif isinstance(o,list):
        for v in o: yield from walk(v,key)
def search(q):
    t=get("https://www.youtube.com/results?search_query="+urllib.parse.quote(q)+"&sp=EgIYAQ%253D%253D")
    d=initial(t,"var ytInitialData")
    ids=[]
    for v in walk(d,"videoId"):
        if isinstance(v,str) and v not in ids: ids.append(v)
    return ids
def caption_head(pr,secs=8.0):
    tracks=pr.get("captions",{}).get("playerCaptionsTracklistRenderer",{}).get("captionTracks",[])
    if not tracks: return None,None
    tr=next((x for x in tracks if x.get("languageCode","").startswith("ja")),tracks[0])
    try:
        x=get(tr["baseUrl"]+"&fmt=json3")
        j=json.loads(x)
    except Exception as e:
        return None,tr.get("kind","manual")
    out=[]
    for ev in j.get("events",[]):
        st=ev.get("tStartMs",0)/1000
        if st>secs: break
        s="".join(sg.get("utf8","") for sg in ev.get("segs",[]) or []).strip()
        if s: out.append((round(st,1),s))
    return out,tr.get("kind","manual")
def video(vid):
    t=get("https://www.youtube.com/shorts/"+vid)
    pr=initial(t,"var ytInitialPlayerResponse") or {}
    vd=pr.get("videoDetails",{}); mf=pr.get("microformat",{}).get("playerMicroformatRenderer",{})
    cap,kind=caption_head(pr)
    return dict(id=vid,url="https://www.youtube.com/shorts/"+vid,title=vd.get("title"),
        channel=vd.get("author"),channelId=vd.get("channelId"),views=int(vd.get("viewCount") or 0),
        length=int(vd.get("lengthSeconds") or 0),publish=mf.get("publishDate"),
        desc=(vd.get("shortDescription") or "")[:300],cap=cap,capkind=kind)
def chan_shorts(cid):
    t=get("https://www.youtube.com/channel/"+cid+"/shorts")
    d=initial(t,"var ytInitialData")
    views=[]
    for v in walk(d,"accessibilityText"):
        if isinstance(v,str):
            m=re.search(r"([\d\.,]+)\s*(万|億)?\s*回視聴",v)
            if m:
                n=float(m.group(1).replace(",",""))
                n*= {"万":1e4,"億":1e8}.get(m.group(2),1)
                views.append(int(n))
    return views
if __name__=="__main__":
    cmd=sys.argv[1]
    if cmd=="search": print(json.dumps(search(sys.argv[2])))
    if cmd=="video": print(json.dumps(video(sys.argv[2]),ensure_ascii=False))
    if cmd=="chan": print(json.dumps(chan_shorts(sys.argv[2])))
