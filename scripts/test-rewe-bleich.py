from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if any(x in r.url.lower() for x in ["prospekt","flyer","leaflet","publication","catalog","offer","publitas","yumpu"]) else None)
    r=page.goto("https://www.rewe.de/angebote/augsburg/461642/rewe-jakoberwallstr-9/",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(6000)
    print("PAGE",r.status,page.url,page.title())
    for el in page.locator("a,button,iframe").all():
        h=el.evaluate("(e)=>e.outerHTML")
        if any(x in h.lower() for x in ["prospekt","flyer","leaflet","nächste woche","diese woche","iframe"]): print("ELEMENT",h[:2500])
    browser.close()
