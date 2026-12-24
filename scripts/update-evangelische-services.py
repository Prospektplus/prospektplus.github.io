import json,re
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.request import urlopen,Request
now=datetime.now(ZoneInfo("Europe/Berlin"))
regions={"86150":[],"86153":[],"86152-jakobervorstadt":[],"86199":[],"86156":[],"86167":[],"86462":[],"86456":[],"86356":[],"86356-neusaess":[],"86316":[],"86666":[]}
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
        p=place.lower()
        keys=set()
        if zip in regions: keys.add(zip)
        if zip=="86152":
            if "jakob" in p: keys.update(["86153","86152-jakobervorstadt"])
            else: keys.add("86150")
        if zip=="86150" and ("kreuz" in p): keys.add("86153")
        if zip=="86356": keys.add("86356-neusaess")
        if zip=="86368": keys.update(["86462","86456"])
        if "gablingen" in p: keys.add("86456")
        if zip=="86156" and "erlöser" in p: keys.add("86356")
        for key in keys:
            regions[key].append(dict(id="ev-"+e["ID"],start=start,title=title,place=place,denomination="Ökumenisch" if re.search("ökumen",title,re.I) else "Evangelisch"))
churches={"86150":"St. Anna Kirche","86153":"Heilig Kreuz Kirche","86156":"Erlöserkirche","86167":"St. Petrus","86199":"Dreifaltigkeitskirche","86316":"Der Gute Hirte","86356":"Philippuskirche","86462":"Bekenntniskirche Gersthofen","86152-jakobervorstadt":"Evang. Kirche St. Jakob","86356-neusaess":"Emmauskirche"}
all_events={e["id"]:e for events in regions.values() for e in events}
gablingen=regions["86456"][:]
for key in regions:
    regions[key]=[e for e in all_events.values() if key in churches and e["place"]==churches[key]]
regions["86456"]=[e for e in gablingen if e["place"]=="Bekenntniskirche Gersthofen" or "gablingen" in e["place"].lower()]
if not any(regions.values()): raise ValueError("No matching services")
for key,events in regions.items():
    regions[key]=sorted({e["id"]:e for e in events}.values(),key=lambda e:e["start"])
    print(key,len(regions[key]))
p=Path("gottesdienste-evangelisch.json")
tmp=p.with_suffix(".tmp")
tmp.write_text(json.dumps(dict(updated=now.strftime("%d.%m.%Y %H:%M"),live=True,regions=regions),ensure_ascii=False,indent=2),encoding="utf-8")
tmp.replace(p)
