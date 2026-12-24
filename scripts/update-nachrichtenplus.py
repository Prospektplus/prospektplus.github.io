import time, urllib.error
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
        if category=="Bayern":
            if source!="BR24": continue
            domain="br.de/nachrichten/bayern"
            query=f"site:{domain} when:2d"
        else: query=f"{topic} site:{domain} when:2d"
        url="https://news.google.com/rss/search?"+urllib.parse.urlencode({"q":query,"hl":"de","gl":"DE","ceid":"DE:de"})
        try:
            for attempt in range(2):
                try:
                    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=15) as res: root=ET.fromstring(res.read())
                    break
                except (urllib.error.URLError, TimeoutError):
                    if attempt: raise
                    time.sleep(3)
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
            if category=="Bayern" and not re.search(r"\b(Bayern\w*|bayerisch\w*|Münch\w*|Augsburg\w*|Nürnberg\w*|Fürth|Regensburg\w*|Ingolstadt\w*|Würzburg\w*|Bamberg\w*|Bayreuth\w*|Passau\w*|Deggendorf\w*|Burghausen\w*|Kempten\w*|Rosenheim\w*|Landshut\w*|Schwaben|Oberbayern|Niederbayern|Oberpfalz|Oberfranken|Mittelfranken|Unterfranken|Allgäu\w*|Aschaffenburg\w*|Memmingen\w*|Schweinfurt\w*)\b",title,re.I): continue
            key=(source,re.sub(r"\W+"," ",title.casefold()).strip())
            if key in items:
                if category not in items[key]["categories"]: items[key]["categories"].append(category)
            else: items[key]={"title":title,"source":source,"url":link,"date":date.isoformat(),"categories":[category]}
if not success or not items:
    if old:
        print("::warning::News provider unavailable or empty; preserving previous feed and timestamp")
        raise SystemExit(0)
    raise SystemExit("No fresh news and no previous feed available")
for e in old:
    try:
        if dt.datetime.fromisoformat(e["date"])>=now-dt.timedelta(days=2):
            key=(e["source"],re.sub(r"\W+"," ",e["title"].casefold()).strip())
            e["categories"]=[c for c in e["categories"] if c!="Bayern" or not any("Bayern" in v["categories"] for v in items.values())]
            if e["categories"]: items.setdefault(key,e)
    except Exception: pass
regional=sorted((e for e in items.values() if "Bayern" in e["categories"]),key=lambda e:e["date"],reverse=True)[:60]
other=sorted((e for e in items.values() if "Bayern" not in e["categories"]),key=lambda e:e["date"],reverse=True)[:300-len(regional)]
rows=sorted(regional+other,key=lambda e:e["date"],reverse=True)
print("Bavaria headlines:",len(regional))
out.write_text(json.dumps({"updated":now.isoformat(),"items":rows},ensure_ascii=False,indent=2))
print("News:",len(rows))
