# Research links only; do not publish copied headlines or article content.
import json, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
from email.utils import parsedate_to_datetime
feeds={"BUNTE":"https://www.bunte.de/rss","Promiflash":"https://www.promiflash.de/feed/","OK! Magazin":"https://www.ok-magazin.de/rss.xml","Viply":"https://www.viply.de/feed/"}
items=[]
seen=set()
for source,url in feeds.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"PromiPlus editorial research/1.0"})
        with urllib.request.urlopen(req,timeout=20) as res: root=ET.fromstring(res.read())
        for entry in root.findall(".//item")[:15]:
            link=entry.findtext("link","")
            if urlparse(link).scheme!="https" or link in seen: continue
            try: date=parsedate_to_datetime(entry.findtext("pubDate","")).isoformat()
            except Exception: continue
            seen.add(link)
            items.append({"source":source,"url":link,"date":date,"reviewed":False})
        print(source,"OK")
    except Exception as e: print(source,type(e).__name__)
if not items: raise SystemExit("No research links")
Path("promiplus-research.json").write_text(json.dumps(items,ensure_ascii=False,indent=2),encoding="utf-8")
