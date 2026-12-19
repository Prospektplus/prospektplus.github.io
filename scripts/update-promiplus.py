import json, re, html, datetime, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
feeds = {"OK! Magazin":"https://www.ok-magazin.de/rss.xml","GALA RSS":"https://www.gala.de/rss","BUNTE RSS":"https://www.bunte.de/rss","Promiflash RSS":"https://www.promiflash.de/feed/","Viply":"https://www.viply.de/feed/","GALA":"https://www.gala.de/feed/","BUNTE":"https://www.bunte.de/rss.xml","Promiflash":"https://www.promiflash.de/rss.xml","Google News":"https://news.google.com/rss/search?q=Promi+News+when:2d&hl=de&gl=DE&ceid=DE:de"}
from html.parser import HTMLParser
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
class Preview(HTMLParser):
    def __init__(self):
        super().__init__()
        self.image=""
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="meta" and (a.get("property") or a.get("name")) in ("og:image","og:image:secure_url","twitter:image"):
            self.image=self.image or a.get("content","")
def preview(item):
    if item.get("image"): return item
    try:
        req=urllib.request.Request(item["url"],headers={"User-Agent":"ProspektPlus RSS reader/1.0"})
        with urllib.request.urlopen(req,timeout=12) as res:
            final=res.geturl()
            if urlparse(final).hostname in ("news.google.com","consent.google.com"): return item
            p=Preview()
            p.feed(res.read(500000).decode("utf-8",errors="replace"))
            if p.image:
                image=urljoin(final,p.image)
                if urlparse(image).scheme=="https": item["image"]=image
    except Exception: pass
    return item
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
            if re.search(r"\b(SPD|CDU|CSU|AfD|Bundestag|Parteiticker)\b",title,re.I): continue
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
with ThreadPoolExecutor(max_workers=8) as pool:
    items=list(pool.map(preview,items[:60]))
print("Images available:",sum(bool(i.get("image")) for i in items))
with open("promiplus-news.json","w",encoding="utf-8") as f: json.dump({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items[:60]},f,ensure_ascii=False,indent=2)
