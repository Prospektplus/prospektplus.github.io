import json,re,urllib.request,datetime,html
from zoneinfo import ZoneInfo
from pathlib import Path
today=datetime.datetime.now(ZoneInfo("Europe/Berlin")).date()
y,w,_=today.isocalendar()
monday=today-datetime.timedelta(days=today.weekday())
sources={"Lidl":"https://www.lidl.de/s/de-DE/filialen/meitingen-herbertshofen/ulrichstrasse-24/","Netto":"https://www.netto-online.de/","EDEKA":"https://www.edeka.de/maerkte/035130/prospekte/"}
links={}
for name,url in sources.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Prospekte personal link checker/1.0"})
        with urllib.request.urlopen(req,timeout=25) as r:
            body=html.unescape(r.read(5000000).decode("utf-8","replace")).replace("\\/","/")
        if name=="Lidl":
            prefix=monday.strftime("%d-%m-%Y")
            matches=re.findall(r'https://www\.lidl\.de/l/prospekte/aktionsprospekt-'+prefix+r'-[0-9-]+[a-z0-9]+/view/flyer/page/1',body)
            if matches: links[name]=matches[0]+"?_ab=1&lf=HHZ"
        elif name=="Netto":
            matches=re.findall(r'https://wochenprospekt\.netto-online\.de/hz'+str(w)+r'_[a-zA-Z0-9_]+/page/1\?storeid=3216\b',body)
            if matches: links[name]=matches[0]
        # EDEKA UUID has no reliable date in its URL; retain regional landing page.
    except Exception as e:
        print(name,e)
    print(name,links.get(name,"Regional/default fallback"))
Path("prospects.json").write_text(json.dumps({"week":w,"year":y,"checked":today.isoformat(),"links":links},ensure_ascii=False,indent=2)+"\n")

# ALDI: only use links published by the official overview, keyed by ISO week.
aldi_path=Path("aldi-weeks.json")
try:
    previous=json.loads(aldi_path.read_text()).get("weeks",{})
except (OSError,ValueError):
    previous={}
wanted={}
for offset in range(3):
    day=monday+datetime.timedelta(weeks=offset)
    year,week,_=day.isocalendar()
    wanted[f"{year}-W{week:02d}"]=offset
weeks={k:v for k,v in previous.items() if k in wanted}
try:
    req=urllib.request.Request("https://www.aldi-sued.de/prospekte",headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req,timeout=25) as response:
        body=html.unescape(response.read(8000000).decode("utf-8","replace")).replace("\\/","/")
    candidates={}
    for match in re.finditer(r'https://prospekt\.aldi-sued\.de/(kw(\d{2})-(\d{2})-[a-z0-9-]+)',body,re.I):
        slug,week,year=match.groups()
        key=f"20{year}-W{week}"
        if key in wanted:
            candidates.setdefault(key,set()).add(slug.lower())
    for key,slugs in candidates.items():
        preferred=["op-mp","op","vop"][wanted[key]]
        ordered=sorted(slugs,key=lambda slug:(not slug.endswith("-"+preferred),slug))
        for slug in ordered:
            try:
                url="https://prospekt.aldi-sued.de/"+slug+"/spreads.json"
                with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=10) as response:
                    data=json.loads(response.read(12000000))
                if not isinstance(data,(dict,list)) or not data:
                    continue
                weeks[key]="https://prospekt.aldi-sued.de/"+slug+"/page/1"
                break
            except Exception as e:
                print("ALDI validation",slug,e)
except Exception as e:
    print("ALDI overview",e)
aldi_path.write_text(json.dumps({"weeks":weeks},indent=2)+"\n")
