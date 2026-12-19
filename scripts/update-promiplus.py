import json, datetime, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from pathlib import Path
from email.utils import parsedate_to_datetime
items=[]
seen=set()
for query in ["Promi News when:3d","Stars Unterhaltung Deutschland when:3d"]:
    url="https://news.google.com/rss/search?"+urllib.parse.urlencode({"q":query,"hl":"de","gl":"DE","ceid":"DE:de"})
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req,timeout=30) as res: root=ET.fromstring(res.read())
    for e in root.findall(".//item"):
        link=e.findtext("link","")
        title=e.findtext("title","")
        source=e.findtext("source","")
        if urllib.parse.urlparse(link).hostname!="news.google.com" or not title or not source: continue
        if title.endswith(" - "+source): title=title[:-len(source)-3]
        key=title.casefold()
        if key in seen: continue
        try: date=parsedate_to_datetime(e.findtext("pubDate",""))
        except Exception: continue
        if date.tzinfo is None: continue
        seen.add(key)
        items.append({"title":title,"source":source,"url":link,"date":date.isoformat()})
items.sort(key=lambda e:e["date"],reverse=True)
if not items: raise SystemExit("No Google News results")
Path("promiplus-news.json").write_text(json.dumps({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items[:14]},ensure_ascii=False,indent=2),encoding="utf-8")
print("Google News links:",min(14,len(items)))
