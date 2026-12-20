import json, datetime as dt, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path
out=Path("football-news.json")
now=dt.datetime.now(dt.timezone.utc)
rows={}
try:
    for x in json.loads(out.read_text())["items"]:
        rows[x["url"]]=x
except (OSError, ValueError, KeyError):
    pass
for source,url in [("Sportschau","https://www.sportschau.de/fussball/index~rss2.xml"),("kicker","https://newsfeed.kicker.de/news/fussball")]:
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"ProspektPlus RSS reader/1.0"})
        with urllib.request.urlopen(req,timeout=25) as response:
            root=ET.fromstring(response.read(4000000))
        for item in root.findall(".//item"):
            try:
                title=item.findtext("title","").strip()
                link=item.findtext("link","").strip()
                date=parsedate_to_datetime(item.findtext("pubDate",""))
                if date.tzinfo is None: date=date.replace(tzinfo=dt.timezone.utc)
                host=urllib.parse.urlparse(link).hostname or ""
                if not title or not link.startswith("https://") or not (host in ("sportschau.de","www.sportschau.de","kicker.de","www.kicker.de") or host.endswith(".kicker.de")): continue
                rows[link]={"title":title,"url":link,"source":source,"date":date.isoformat()}
            except (ValueError,TypeError): continue
    except Exception as e:
        print(source, str(e))
items=sorted((x for x in rows.values() if now-dt.datetime.fromisoformat(x["date"])<dt.timedelta(days=7)),key=lambda x:dt.datetime.fromisoformat(x["date"]),reverse=True)
if items:
    out.write_text(json.dumps({"items":items[:150]},ensure_ascii=False),encoding="utf-8")
elif not out.exists():
    out.write_text('{"items":[]}',encoding="utf-8")
