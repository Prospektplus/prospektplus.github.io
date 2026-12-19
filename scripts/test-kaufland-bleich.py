import datetime as dt, json, re
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
today=dt.datetime.now(ZoneInfo("Europe/Berlin")).date()
def date(s):
    d,m=map(int,s.split(".")[:2])
    return min((dt.date(y,m,d) for y in range(today.year-1,today.year+2)),key=lambda x:abs(x-today))
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.goto("https://filiale.kaufland.de/service/filiale.storeName%3DDE6150.html",wait_until="domcontentloaded",timeout=60000)
    page.locator("a.m-flyer-tile__link").first.wait_for(timeout=20000)
    for el in page.locator("a.m-flyer-tile__link").all():
        url=el.get_attribute("href") or ""
        if not re.fullmatch(r"https://leaflets\.kaufland\.com/de-DE/DE_de_KDZ1_6150_[^/]+/ar/6150",url): continue
        dates=re.findall(r"\d{1,2}\.\d{1,2}\.",el.locator(".m-flyer-tile__validity-date").inner_text())
        if len(dates)!=2: continue
        start,end=map(date,dates)
        if start<=end and end>=today:
            rows.append(dict(start=start.isoformat(),end=end.isoformat(),url=url))
    browser.close()
if not rows: raise SystemExit("No branch weekly flyers found")
Path("kaufland-bleich.json").write_text(json.dumps(sorted(rows,key=lambda x:x["start"]),indent=2)+"\n")
