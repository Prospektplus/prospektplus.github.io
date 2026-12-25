"""Refresh public branch editions. Columns: Kaufland, Netto, REWE, EDEKA."""
import datetime as dt, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup
from urllib.parse import urljoin

branches = {
  "86641": ["4490","4038","440609","031600"],
  "86459": ["2520","4442","865778","030202"],
  "86368": ["6010","2852","461833","031778"],
  "86456": [
    "2520",
    "4473",
    "440876",
    "035130"
  ],
  "86462": [
    "6010",
    "4079",
    "440876",
    "035130"
  ],
  "86666": [
    "4490",
    "3255",
    "461903",
    "031600"
  ],
  "86356-neusaess": [
    "2520",
    "4473",
    "461740",
    "030741"
  ],
  "86356": [
    "2520",
    "4473",
    "461740",
    "030741"
  ],
  "86156": [
    "6010",
    "4473",
    "461740",
    "030332"
  ],
  "86199": [
    "3380",
    "9046",
    "431080",
    "030192"
  ],
  "86150": [
    "3380",
    "8457",
    "562341",
    "035208"
  ],
  "86165": [
    "6150",
    "8387",
    "865730",
    "233789"
  ],
  "86152-jakobervorstadt": [
    "6150",
    "8503",
    "461642",
    "035204"
  ],
  "86153": [
    "6150",
    "8503",
    "461642",
    "035204"
  ],
  "86316": [
    "5030",
    "8457",
    "440810",
    "035123"
  ]
}
today=dt.datetime.now(ZoneInfo("Europe/Berlin")).date()
monday=today-dt.timedelta(days=today.weekday())
weeks=[monday,monday+dt.timedelta(days=7)]
path=Path("regional-flyers.json")
old=json.loads(path.read_text()) if path.exists() else {}
def get(url):
    res=subprocess.run(["curl","-fsSL","--proto","=https","--max-time","30","-w","\n%{url_effective}",url],capture_output=True)
    if res.returncode: raise ValueError(f"HTTP failure {res.returncode} {url}")
    return res.stdout.decode("utf8","replace").rsplit("\n",1)
def date(s):
    d,m=map(int,s.split(".")[:2])
    return min((dt.date(y,m,d) for y in range(today.year-1,today.year+2)),key=lambda x:abs(x-today))
def row(start,end,url,name):
    return dict(start=str(start),end=str(end),url=url,name=name)
def kaufland(i):
    body,_=get("https://filiale.kaufland.de/service/filiale.storeName%3DDE"+i+".html")
    rows=[]
    for a in BeautifulSoup(body,"html.parser").select("a[href]"):
        url=a["href"]
        if not re.fullmatch(r"https://leaflets\.kaufland\.com/de-DE/[^/]+/ar/"+i,url):continue
        dates=re.findall(r"\d{1,2}\.\d{1,2}\.",a.get_text(" ",strip=True))
        if len(dates)!=2: continue
        start,end=map(date,dates)
        if start<=end and end>=today:
            rows.append(row(start,end,url,"Wochenprospekt" if "_KDZ" in url else "Aktionsprospekt"))
    return rows
def edeka(i):
    if i=="035208":return []
    base=f"https://www.edeka.de/maerkte/{i}/"
    body,_=get(base)
    soup=BeautifulSoup(body,"html.parser")
    block=soup.find(id="angebote-der-woche") or soup
    dates=re.search(r"Gültig vom (\d{2}\.\d{2}\.\d{4}) bis zum (\d{2}\.\d{2}\.\d{4})",block.get_text(" ",strip=True))
    if not dates:return []
    start,end=[dt.datetime.strptime(d,"%d.%m.%Y").date() for d in dates.groups()]
    rows=[]
    for a in soup.select('a[href*="/prospekte/"],a[href*="blaetterkatalog.edeka.de"]'):
        link=urljoin(base,a["href"])
        if not (link.startswith(base+"prospekte/") or link.startswith("https://blaetterkatalog.edeka.de/")):continue
        if link.startswith(base):
            viewer,final=get(link)
            if not final.startswith(base+"prospekte/") or "blaetterkatalog" not in viewer:continue
        rows.append(row(start,end,link,"Wochenprospekt"))
    return rows
def rewe(i,start):
    y,w,_=start.isocalendar()
    body,url=get(f"https://services.publitas.com/rewe/publications?week={w}&wwident={i}&feature=download")
    if url.startswith("https://view.publitas.com/") and re.search(fr"_{y}_wk0?{w}_{i}(?:_|/)",url,re.I) and "Reader.Bootstrap" in body:
        return [row(start,start+dt.timedelta(days=5),url,"Wochenprospekt")]
    return []
def netmap(start):
    w=start.isocalendar().week
    try:return json.loads(get(f"https://scripts.publitas.com/netto-online/custom-routing/hz{w:02}.json")[0])
    except (ValueError,subprocess.SubprocessError):return {}
def netto(i,start):
    y,w,_=start.isocalendar()
    mapping=routes[start]
    # Regional editions are often live before the store-specific routing file.
    areas={"2852":"desy","3255":"deby","4079":"desy","4473":"desy","8387":"desy",
           "8457":"desy","8503":"desy","9046":"desy"}
    if i not in mapping and i not in areas:return []
    slug=mapping.get(i,f"hz{w:02}_{areas.get(i,'')}")
    if not re.fullmatch(fr"hz0?{w}_[a-zA-Z0-9_]+",slug):return []
    url=f"https://wochenprospekt.netto-online.de/{slug}/page/1?storeid={i}"
    body,final=get(url)
    if final.startswith("https://wochenprospekt.netto-online.de/") and re.search(fr'"collectionTitle":"{y}_KW0?{w}[_"]',body) and "Reader.Bootstrap" in body:
        return [row(start,start+dt.timedelta(days=5),url,"Wochenprospekt" if i in mapping else "Regionalprospekt")]
    return []
def refresh(arg):
    name,i,func=arg
    result=[]
    for args in ([(i,s) for s in weeks] if func in (rewe,netto) else [(i,)]):
        try:result.extend(func(*args))
        except Exception as exc:print(name,i,exc,flush=True)
    return name,i,result
names=["Kaufland","Netto","REWE","EDEKA"]
jobs=[(names[col],i,func) for col,func in enumerate([kaufland,netto,rewe,edeka]) for i in sorted({v[col] for v in branches.values()})]
with ThreadPoolExecutor(6) as pool:
    routes=dict(zip(weeks,pool.map(netmap,weeks)))
    result={(n,i):v for n,i,v in pool.map(refresh,jobs)}
# Only use public shop listings, never fetch viewer pages.
import time
locations=json.loads(Path("scripts/branches.json").read_text())
listings={}
def parse_listing(body):
    tag=BeautifulSoup(body,"html.parser").find("script",id="__NEXT_DATA__")
    return json.loads(tag.string)["props"]["pageProps"]["pageInformation"]["brochures"]
def brochures(i,group,brands):
    rows=[]
    for b in listings.get(i,{}).get(group,[]) or []:
        try:
            if b["publisher"]["name"] not in brands or b["type"]!="BROCHURE" or b["pageCount"]<6:continue
            key=b["contentId"]
            if not re.fullmatch("[0-9a-f-]{36}",key):continue
            start,end=[dt.datetime.fromisoformat(b[v]).astimezone(ZoneInfo("Europe/Berlin")).date() for v in ("validFrom","validUntil")]
            if end<today or start>end or (end-start).days>10: continue
            url="https://www.kaufda.de/contentViewer/static/"+key+"?page=1"
            rows.append(row(start,end,url,"Wochenprospekt" if group=="viewer" else "Regionalprospekt"))
        except (ValueError,TypeError,KeyError):continue
    return rows
for i,url in locations.items():
    try:
        listings[i]=parse_listing(get(url)[0])
    except Exception as exc:print("Listing unavailable",i,exc)
    time.sleep(2.1)
for region,ids in branches.items():
    for n,i in zip(names[1:],ids[1:]):
        brands={"Netto":["Netto Marken-Discount","Netto City"],"REWE":["REWE","REWE Center"],"EDEKA":["E center","EDEKA center"] if i=="233789" else ["EDEKA"]}[n]
        direct=list(result[n,i])
        # A temporary outage should not displace a verified original with an aggregator.
        for saved in old.get(region,{}).get(n,[]):
            if saved["end"]<str(today) or "www.kaufda.de/" in saved["url"]:continue
            if not any(x["start"]<=saved["end"] and saved["start"]<=x["end"] for x in direct):
                direct.append(saved)
        extra=brochures(i,"viewer",brands)
        if n=="EDEKA" and not extra and not direct:
            # Distinct regional editions must never be presented as a branch match.
            for nearby in [ids[2],ids[1],i]:
                candidates=brochures(nearby,"sector",brands)
                if len(candidates)==1:
                    extra=candidates
                    break
        for item in extra:
            if any(x["start"]<=item["end"] and item["start"]<=x["end"] for x in direct):continue
            direct.append(item)
        result[n,i]=direct

data={}
for region,ids in branches.items():
    data[region]={}
    for n,i in zip(names,ids):
        rows=result[n,i]
        prior=old.get(region,{}).get(n,[])
        current={r["url"]:r for r in rows}
        for r in prior:
            if r["end"]>=str(today) and not any(x["start"]<=r["end"] and r["start"]<=x["end"] for x in rows):
                current.setdefault(r["url"],r)
        data[region][n]=sorted([r for r in current.values() if r["end"]>=str(today)],key=lambda r:r["start"])
    print(region,[len(v) for v in data[region].values()])
if not any(result.values()):raise RuntimeError("No verified editions")
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
