import json, re, html, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from urllib.parse import quote
feeds = [(name, "https://news.google.com/rss/search?q="+quote("site:"+domain+" when:3d")+"&hl=de&gl=DE&ceid=DE:de") for name,domain in [("GALA","gala.de"),("BUNTE","bunte.de"),("Promiflash","promiflash.de")]]
items = []
for source,url in feeds:
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"ProspektPlus RSS reader/1.0"})
        with urllib.request.urlopen(req,timeout=20) as response:
            root=ET.fromstring(response.read())
        for node in root.findall(".//item")[:20]:
            title=node.findtext("title","").strip()
            link=node.findtext("link","").strip()
            if not title or urlparse(link).scheme!="https": continue
            summary=html.unescape(re.sub(r"<[^>]+>"," ",node.findtext("description","")))
            summary=" ".join(summary.split())[:350]
            try: date=parsedate_to_datetime(node.findtext("pubDate","")).isoformat()
            except Exception: date=""
            items.append(dict(title=title,url=link,source=source,summary=summary,date=date))
        print(source,"OK")
    except Exception as e: print(source,str(e))
if not items: raise SystemExit("No feeds available; existing data retained")
items.sort(key=lambda i:i["date"],reverse=True)
seen=set()
unique=[]
for item in items:
    key=item["title"].casefold()
    if key not in seen:
        seen.add(key)
        unique.append(item)
Path("promi-news.json").write_text(json.dumps({"updated":datetime.now(timezone.utc).isoformat(),"items":unique[:40]},ensure_ascii=False,indent=2),encoding="utf-8")
