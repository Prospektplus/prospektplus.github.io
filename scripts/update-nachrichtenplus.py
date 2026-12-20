import json, datetime as dt, urllib.request, urllib.parse, xml.etree.ElementTree as ET, re
from email.utils import parsedate_to_datetime
from pathlib import Path
now=dt.datetime.now(dt.timezone.utc)
sources={"BR24":"br.de/nachrichten","Tagesschau":"tagesschau.de","ZDFheute":"zdfheute.de"}
categories={"Politik":"Politik Deutschland Bundestag","Bayern":"Bayern","Wirtschaft":"Wirtschaft","Welt":"Internationale Nachrichten"}
out=Path("nachrichtenplus-news.json")
try: old=json.loads(out.read_text()).get("items",[])
except (OSError,ValueError): old=[]
items={}
success=0
for category,topic in categories.items():
    for source,domain in sources.items():
        if category=="Bayern": continue
        query=f"{topic} site:{domain} when:2d"
        url="https://news.google.com/rss/search?"+urllib.parse.urlencode({"q":query,"hl":"de","gl":"DE","ceid":"DE:de"})
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=20) as res: root=ET.fromstring(res.read())
            success+=1
        except Exception as exc:
            print(source,category,exc); continue
        for e in root.findall(".//item"):
            title=e.findtext("title","").strip()
            link=e.findtext("link","")
            publisher=e.find("source")
            if publisher is None: continue
            host=urllib.parse.urlparse(publisher.get("url","")).hostname or ""
            base=domain.split("/")[0]
            if not (host==base or host.endswith("."+base)): continue
            if urllib.parse.urlparse(link).hostname!="news.google.com": continue
            suffix=" - "+(publisher.text or "")
            if title.endswith(suffix): title=title[:-len(suffix)]
            try: date=parsedate_to_datetime(e.findtext("pubDate","")).astimezone(dt.timezone.utc)
            except Exception: continue
            if not title or not now-dt.timedelta(days=2)<=date<=now+dt.timedelta(minutes=10): continue
            if category=="Bayern" and re.match(r"^(Nordrhein-Westfalen|Rheinland-Pfalz|Sachsen-Anhalt|Baden-Württemberg|Hessen|Niedersachsen|Sachsen|Thüringen|Brandenburg|Berlin|Hamburg|Bremen|Saarland|Schleswig-Holstein|Mecklenburg-Vorpommern)\s*:",title,re.I): continue
            key=(source,re.sub(r"\W+"," ",title.casefold()).strip())
            if key in items:
                if category not in items[key]["categories"]: items[key]["categories"].append(category)
            else: items[key]={"title":title,"source":source,"url":link,"date":date.isoformat(),"categories":[category]}
# Bavaria only from the publisher's dedicated regional RSS, with direct article path validation.
regional_count=0
for feed in ["https://www.tagesschau.de/inland/regional/bayern/index~rss2.xml","https://www.tagesschau.de/inland/regional/bayern/index~rss.xml"]:
    try:
        with urllib.request.urlopen(urllib.request.Request(feed,headers={"User-Agent":"Mozilla/5.0"}),timeout=20) as res: root=ET.fromstring(res.read())
        for e in root.findall(".//item"):
            title=e.findtext("title","").strip()
            link=e.findtext("link","").strip()
            u=urllib.parse.urlparse(link)
            if u.scheme!="https" or u.hostname not in ("www.tagesschau.de","tagesschau.de") or not u.path.startswith("/inland/regional/bayern/"): continue
            try: date=parsedate_to_datetime(e.findtext("pubDate","")).astimezone(dt.timezone.utc)
            except Exception: continue
            if not title or not now-dt.timedelta(days=2)<=date<=now+dt.timedelta(minutes=10): continue
            key=("Tagesschau",re.sub(r"\W+"," ",title.casefold()).strip())
            items[key]={"title":title,"source":"Tagesschau","url":link,"date":date.isoformat(),"categories":list(set(items.get(key,{}).get("categories",[])+["Bayern"]))}
            regional_count+=1
        if regional_count: break
    except Exception as exc: print("Bavaria RSS:",exc)
print("Verified regional Bavaria links:",regional_count)
if not success or not items: raise SystemExit("No fresh news; preserving previous feed")
for e in old:
    try:
        if dt.datetime.fromisoformat(e["date"])>=now-dt.timedelta(days=2):
            key=(e["source"],re.sub(r"\W+"," ",e["title"].casefold()).strip())
            e["categories"]=[c for c in e["categories"] if c!="Bayern"]
            if e["categories"]: items.setdefault(key,e)
    except Exception: pass
rows=sorted(items.values(),key=lambda e:e["date"],reverse=True)[:300]
out.write_text(json.dumps({"updated":now.isoformat(),"items":rows},ensure_ascii=False,indent=2))
print("News:",len(rows))
