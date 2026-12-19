import re,json,datetime,html
from pathlib import Path
from urllib.parse import urljoin,urlparse
from playwright.sync_api import sync_playwright
source="https://www.lidl.de/s/de-DE/filialen/augsburg/heinrich-von-buz-str-4/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    payloads=[]
    def capture(response):
        if "lidl" in (urlparse(response.url).hostname or "") and response.request.resource_type in ("xhr","fetch"):
            try: payloads.append(response.text())
            except Exception: pass
    page.on("response",capture)
    page.goto(source,wait_until="domcontentloaded",timeout=60000)
    for label in ["Alle akzeptieren","Nur notwendige Cookies","Meine Filiale"]:
        try: page.get_by_role("button",name=label,exact=True).first.click(timeout=2500)
        except Exception: pass
    page.wait_for_timeout(5000)
    page.goto("https://www.lidl.de/c/online-prospekte/s10005610",wait_until="domcontentloaded",timeout=60000)
    for i in range(5):
        page.mouse.wheel(0,1200)
        page.wait_for_timeout(1200)
    content=page.content()+"\n"+"\n".join(payloads)
    browser.close()
content=html.unescape(content).replace(r"\/", "/")
links={}
for m in re.finditer(r'(?:https://www\.lidl\.de)?/l/prospekte/aktionsprospekt-(\d{2}-\d{2}-\d{4})-(\d{2}-\d{2}-\d{4})-[a-zA-Z0-9]+(?:/view/flyer/page/\d+)?(?:\?[^"\s<>\\]*)?',content):
    url=urljoin(source,m.group(0))
    if urlparse(url).hostname!="www.lidl.de": continue
    if "/view/flyer/" not in url: url=url.split("?")[0]+"/view/flyer/page/1"
    start=datetime.datetime.strptime(m.group(1),"%d-%m-%Y").date()
    links[start.isoformat()]=url
if not links: raise SystemExit("No dated flyer links found; retaining previous data")
Path("lidl-bleich.json").write_text(json.dumps(links,indent=2,sort_keys=True)+"\n")
