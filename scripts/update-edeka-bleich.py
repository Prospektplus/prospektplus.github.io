import json,re,datetime
from pathlib import Path
from urllib.parse import urljoin,urlparse
from playwright.sync_api import sync_playwright
source="https://www.edeka.de/maerkte/035204/"
out=Path("edeka-bleich.json")
try: links=json.loads(out.read_text())
except (OSError,ValueError): links={}
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.goto(source,wait_until="domcontentloaded",timeout=60000)
    for label in ["Alle akzeptieren","Nur notwendige Cookies"]:
        try: page.get_by_role("button",name=label,exact=True).first.click(timeout=2000)
        except Exception: pass
    page.wait_for_timeout(5000)
    candidates=page.locator("a[href]").evaluate_all("(els)=>els.map(a=>({url:a.href,text:a.innerText+' '+(a.parentElement?.innerText||'')}))")
    for item in candidates:
        if re.search(r'prospekt|flugblatt|handzettel|flyer',item["url"]+" "+item["text"],re.I):
            print(item)
    for item in candidates:
        url=item["url"]
        if not re.search(r'\.pdf(?:\?|$)|/view/flyer/|/leaflet/|/flyer/',url,re.I): continue
        if not url.startswith("https://"): continue
        dates=re.findall(r'\b(\d{1,2})[.\-](\d{1,2})[.\-](\d{4})\b',item["text"]+" "+url)
        if not dates: continue
        day,month,year=map(int,dates[0])
        try: links[datetime.date(year,month,day).isoformat()]=url
        except ValueError: pass
    browser.close()
if not links: raise SystemExit("No dated direct flyers found")
out.write_text(json.dumps(links,indent=2,sort_keys=True)+"\n")
