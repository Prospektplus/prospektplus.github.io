from service_titles import minimize_titles
import json,re
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.request import urlopen,Request
now=datetime.now(ZoneInfo("Europe/Berlin"))
regions={"86368":[],"86150":[],"86153":[],"86152-jakobervorstadt":[],"86199":[],"86156":[],"86167":[],"86462":[],"86456":[],"86356":[],"86356-neusaess":[],"86316":[],"86666":[]}
for district in (201,208):
    url=f"https://www.evangelische-termine.de/json?region={district}&eventtype=1&dest=extern&exp-start=0&exp-period=30&itemsperpage=1000&highlight=all"
    with urlopen(Request(url,headers={"Accept":"application/json","User-Agent":"ProspektPlus"}),timeout=45) as r:
        data=json.load(r)
    if not isinstance(data,list) or not data: raise ValueError(f"Empty or invalid district {district}")
    print(district,len(data))
    for row in data:
        e=row["Veranstaltung"]
        if e.get("_event_STATUS")!="ok": continue
        start=e["START"][:16].replace(" ","T")
        if start<now.strftime("%Y-%m-%dT%H:%M"): continue
        place=e.get("_place_NAME","").strip()
        title=e.get("_event_TITLE","").strip()
        zip=e.get("_place_ZIP","").strip()
        if not place or not title: continue
        if re.match(r"kein(?:e|en)? Gottesdienst",title,re.I): continue
        if zip=="86641" and place=="St. Michaelskirche Rain":
            if "Burgheim" in title:
                place="St. Georgskapelle Burgheim" if "Georgskapelle" in title else "Burgheim"
            elif re.search("Oberndorf|Donauwörth|Mertingen|Christuskirche",title,re.I): continue
        keys = {
            ("86150","St. Anna Kirche"): ["86150"],
            ("86152","Heilig Kreuz Kirche"): ["86153"],
            ("86152","Evang. Kirche St. Jakob"): ["86152-jakobervorstadt"],
            ("86156","Erlöserkirche"): ["86156"],
            ("86167","St. Petrus"): ["86167"],
            ("86199","Dreifaltigkeitskirche"): ["86199"],
            ("86316","Der Gute Hirte"): ["86316"],
            ("86356","Philippuskirche"): ["86356"],
            ("86356","Emmauskirche"): ["86356-neusaess"],
            ("86368","Bekenntniskirche Gersthofen"): ["86462","86456","86368"],
        }.get((zip,place),[])
        if zip=="86666" or (zip=="86641" and place in ("St. Michaelskirche Rain","St. Georgskapelle Burgheim","Burgheim")):
            keys=["86666"]
        if "gablingen" in place.lower(): keys=["86456"]
        for key in keys:
            regions[key].append(dict(id="ev-"+e["ID"],start=start,title=title,place=place,denomination="Ökumenisch" if re.search("ökumen",title,re.I) else "Evangelisch"))
if not any(regions.values()): raise ValueError("No matching services")
for key,events in regions.items():
    regions[key]=sorted({e["id"]:e for e in events}.values(),key=lambda e:e["start"])
    print(key,len(regions[key]))
p=Path("gottesdienste-evangelisch.json")
tmp=p.with_suffix(".tmp")
tmp.write_text(json.dumps(minimize_titles(dict(updated=now.strftime("%d.%m.%Y %H:%M"),live=True,regions=regions)),ensure_ascii=False,indent=2),encoding="utf-8")
tmp.replace(p)
