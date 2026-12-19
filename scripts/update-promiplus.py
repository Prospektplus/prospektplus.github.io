import json, re, html, datetime, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
feeds = {"GALA":"https://www.gala.de/feed/","BUNTE":"https://www.bunte.de/rss.xml","Promiflash":"https://www.promiflash.de/rss.xml","Google News":"https://news.google.com/rss/search?q=Promi+News+when:2d&hl=de&gl=DE&ceid=DE:de"}
items = []
seen = set()
for source, url in feeds.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"ProspektPlus RSS reader/1.0"})
        root=ET.fromstring(urllib.request.urlopen(req,timeout=25).read())
        for item in root.findall(".//item"):
            title=html.unescape(item.findtext("title","")).strip()
            link=item.findtext("link","")
            if not title or title in seen or urlparse(link).scheme!="https": continue
            date=parsedate_to_datetime(item.findtext("pubDate",""))
            if date.tzinfo is None: date=date.replace(tzinfo=datetime.timezone.utc)
            if date < datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=7): continue
            summary=html.unescape(re.sub(r"<[^>]*>"," ",item.findtext("description","")))
            summary=" ".join(summary.split()) if source!="Google News" else ""
            if len(summary)>160: summary=summary[:157].rsplit(" ",1)[0]+"…"
            image=""
            for node in list(item):
                tag=node.tag.rsplit("}",1)[-1]
                candidate=node.get("url","")
                if tag in ("thumbnail","content","enclosure") and (tag=="thumbnail" or node.get("medium")=="image" or node.get("type","").startswith("image/")) and urlparse(candidate).scheme=="https":
                    image=candidate
                    break
            if not image:
                match=re.search(r'<img\b[^>]*\bsrc=["\'](https://[^"\']+)["\']',item.findtext("description",""),re.I)
                if match: image=html.unescape(match.group(1))
            items.append(dict(title=title,url=link,date=date.isoformat(),source=item.findtext("source",source),summary=summary,image=image))
            seen.add(title)
        print(source,"OK")
    except Exception as e: print(source,type(e).__name__,str(e))
if not items: raise SystemExit("No usable feed items; previous data retained")
items.sort(key=lambda i:datetime.datetime.fromisoformat(i["date"]),reverse=True)
with open("promiplus-news.json","w",encoding="utf-8") as f: json.dump({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items[:60]},f,ensure_ascii=False,indent=2)
