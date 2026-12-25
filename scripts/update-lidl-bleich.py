import re,json,datetime,html
from pathlib import Path
from urllib.parse import urljoin,urlparse
from playwright.sync_api import sync_playwright
branches=json.loads("{\"86150\":\"https://www.lidl.de/s/de-DE/filialen/augsburg/reichenberger-strasse-45/\",\"86153\":\"https://www.lidl.de/s/de-DE/filialen/augsburg/heinrich-von-buz-str-4/\",\"86156\":\"https://www.lidl.de/s/de-DE/filialen/augsburg/auerstr-57/\",\"86199\":\"https://www.lidl.de/s/de-DE/filialen/augsburg/eichleitnerstr-10/\",\"86316\":\"https://www.lidl.de/s/de-DE/filialen/friedberg/augsburger-str-8/\",\"86356\":\"https://www.lidl.de/s/de-DE/filialen/neusaess/lohwaldstr-60/\",\"86462\":\"https://www.lidl.de/s/de-DE/filialen/meitingen-herbertshofen/ulrichstrasse-24/\",\"86666\":\"https://www.lidl.de/s/de-DE/filialen/rain-am-lech/unterer-kirschbaumweg/\",\"86356-neusaess\":\"https://www.lidl.de/s/de-DE/filialen/neusaess/lohwaldstr-60/\"}")
branches["86368"]="https://www.lidl.de/s/de-DE/filialen/gersthofen/senefelder-str-14/"
branches["86459"]="https://www.lidl.de/s/de-DE/filialen/diedorf/am-strassfeld-2/"
branches["86641"]="https://www.lidl.de/s/de-DE/filialen/rain-am-lech/unterer-kirschbaumweg/"
output=Path("lidl-regions.json")
try: results=json.loads(output.read_text())
except (OSError,ValueError): results={}
def collect(source):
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
    return links
success=0
seen={}
for region,source in branches.items():
    try:
        if source not in seen: seen[source]=collect(source)
        links=seen[source]
        if not links: raise ValueError("No dated links")
        results[region]=links
        success+=1
        print(region, len(links), "links")
    except Exception as exc: print(region, str(exc))
if not success: raise SystemExit("No regions updated")
output.write_text(json.dumps(results,indent=2,sort_keys=True)+"\n")
