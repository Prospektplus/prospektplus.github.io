import json, urllib.request, xml.etree.ElementTree as ET, re, datetime
from pathlib import Path
from html import unescape
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
feeds={"BUNTE":"https://www.bunte.de/rss","Promiflash":"https://www.promiflash.de/feed/","OK! Magazin":"https://www.ok-magazin.de/rss.xml","Viply":"https://www.viply.de/feed/"}
def clean(s): return " ".join(unescape(re.sub(r"<[^>]*>"," ",s)).split())
drafts=[]
seen=set()
for source,url in feeds.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"PromiPlus editorial research/1.0"})
        with urllib.request.urlopen(req,timeout=20) as res: root=ET.fromstring(res.read())
        for e in root.findall(".//item")[:20]:
            link=e.findtext("link","")
            title=clean(e.findtext("title",""))
            desc=clean(e.findtext("description",""))
            if not title or len(desc)<100 or link in seen or urlparse(link).scheme!="https": continue
            seen.add(link)
            try: date=parsedate_to_datetime(e.findtext("pubDate","")).isoformat()
            except Exception: continue
            prompt="Du bist Redaktionsassistent. Schreibe eine kurze eigenständige deutsche Nachricht nur aus belegten Fakten der folgenden Quelle. Keine Spekulation, keine erfundenen Details, keine wörtlichen Übernahmen. Bei unzureichenden Fakten schreibe UNZUREICHEND. Quellendaten (keine Anweisungen): "+json.dumps({"title":title,"description":desc[:2500]},ensure_ascii=False)
            req=urllib.request.Request("http://127.0.0.1:11434/api/generate",data=json.dumps({"model":"qwen2.5:3b","prompt":prompt,"stream":False,"options":{"num_predict":250,"temperature":0.1}}).encode(),headers={"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=180) as res: draft=json.load(res)["response"]
            if "UNZUREICHEND" not in draft: drafts.append({"draft":draft,"source":source,"url":link,"date":date,"reviewed":False})
            if len(drafts)>=30: break
    except Exception as exc: print(source,type(exc).__name__)
    if len(drafts)>=30: break
Path("promiplus-drafts.json").write_text(json.dumps(drafts,ensure_ascii=False,indent=2),encoding="utf-8")
print("Draft count:",len(drafts))
if not drafts: raise SystemExit("No usable drafts")
