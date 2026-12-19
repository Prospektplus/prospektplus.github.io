from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if any(s in r.url.lower() for s in ["prospekt","flyer","leaflet","storeid"]) else None)
    page.goto("https://www.netto-online.de/ueber-netto/Online-Prospekte.chtm?stores_id=8503",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(8000)
    print("PAGE",page.url,page.title())
    print(page.locator("body").inner_text()[:15000])
    for el in page.locator("a,iframe,button").all():
        html=el.evaluate("(e)=>e.outerHTML")
        if any(s in html.lower() for s in ["prospekt","blättern","flyer","8503","iframe"]):
            print(html[:4000])
    browser.close()
