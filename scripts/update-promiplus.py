import json, datetime as dt, urllib.request, urllib.parse, xml.etree.ElementTree as ET, re
from pathlib import Path
from email.utils import parsedate_to_datetime
out=Path("promiplus-news.json")
now=dt.datetime.now(dt.timezone.utc)
try: old=json.loads(out.read_text()).get("items",[])
except (OSError,ValueError): old=[]
items={}
def add(e):
    try:
        date=dt.datetime.fromisoformat(e["date"])
        if not now-dt.timedelta(days=3)<=date<=now+dt.timedelta(minutes=10): return
        if urllib.parse.urlparse(e["url"]).hostname!="news.google.com": return
        key=re.sub(r"\W+"," ",e["title"].casefold()).strip()
        if key: items.setdefault(key,{k:e[k] for k in ("title","source","url","date")})
    except (ValueError,KeyError,TypeError): pass
for query in ["Promi News when:3d (site:bunte.de OR site:gala.de OR site:promiflash.de)","Royals Stars when:3d (site:bunte.de OR site:gala.de)","Fernsehen Schlager Stars when:3d (site:promiflash.de OR site:ok-magazin.de OR site:viply.de)"]:
    try:
        url="https://news.google.com/rss/search?"+urllib.parse.urlencode({"q":query,"hl":"de","gl":"DE","ceid":"DE:de"})
        with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=25) as res: root=ET.fromstring(res.read())
        for e in root.findall(".//item"):
            try:
                source=e.findtext("source","").strip()
                title=e.findtext("title","").strip()
                if not source or not title: continue
                if title.endswith(" - "+source): title=title[:-len(source)-3]
                date=parsedate_to_datetime(e.findtext("pubDate","")).astimezone(dt.timezone.utc)
                add({"title":title,"source":source,"url":e.findtext("link",""),"date":date.isoformat()})
            except (ValueError,TypeError,AttributeError): continue
    except Exception as exc: print("Feed unavailable:",exc)
if not items:
    print("No new headlines; keeping existing feed")
else:
    for e in old: add(e)
    rows=sorted(items.values(),key=lambda e:e["date"],reverse=True)[:120]
    out.write_text(json.dumps({"updated":now.isoformat(),"items":rows},ensure_ascii=False,indent=2))
    print("Headlines:",len(rows))
