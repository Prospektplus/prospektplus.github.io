import datetime as dt, json, re
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
today=dt.datetime.now(ZoneInfo("Europe/Berlin")).date()
mapping={"86150":"3380","86153":"6150","86156":"6010","86199":"3380","86316":"5030","86356":"2520","86462":"6010","86666":"4490","86356-neusaess":"2520"}
mapping["86459"]="2520"
mapping["86641"]="4490"
out=Path("kaufland-regions.json")
try: data=json.loads(out.read_text())
except (OSError,ValueError): data={}
def date(s):
    d,m=map(int,s.split(".")[:2])
    return min((dt.date(y,m,d) for y in range(today.year-1,today.year+2)),key=lambda x:abs(x-today))
with sync_playwright() as p:
    browser=p.chromium.launch()
    for branch in sorted(set(mapping.values())):
        page=browser.new_page(locale="de-DE")
        rows=[]
        try:
            page.goto("https://filiale.kaufland.de/service/filiale.storeName%3DDE"+branch+".html",wait_until="domcontentloaded",timeout=60000)
            page.locator("a.m-flyer-tile__link").first.wait_for(timeout=20000)
            for el in page.locator("a.m-flyer-tile__link").all():
                url=el.get_attribute("href") or ""
                if not re.fullmatch(r"https://leaflets\.kaufland\.com/de-DE/DE_de_(?:KDZ1|leaflet1)_"+branch+r"_[^/]+/ar/"+branch,url): continue
                dates=re.findall(r"\d{1,2}\.\d{1,2}\.",el.locator(".m-flyer-tile__validity-date").inner_text())
                if len(dates)!=2: continue
                start,end=map(date,dates)
                if start<=end and end>=today and (end-start).days<=8:
                    rows.append(dict(start=start.isoformat(),end=end.isoformat(),url=url))
            if not rows: raise ValueError("No weekly flyers")
            for region,b in mapping.items():
                if b==branch: data[region]=sorted(rows,key=lambda x:x["start"])
            print(branch,rows)
        except Exception as e: print("Branch failed",branch,e)
        finally: page.close()
    browser.close()
if not data: raise SystemExit("No branch flyers found")
out.write_text(json.dumps(data,indent=2,sort_keys=True)+"\n")
