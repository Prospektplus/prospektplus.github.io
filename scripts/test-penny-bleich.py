from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if any(x in r.url.lower() for x in ["prospekt","flyer","leaflet","publication","catalog","publitas","yumpu","handout","market"]) else None)
    page.goto("https://www.penny.de/markt/augsburg/430246/penny-baerenkeller-holzweg-45",wait_until="domcontentloaded",timeout=60000)
    el=page.locator("a.market-tile__btn-handout").first
    print("BUTTON",el.evaluate("(e)=>e.outerHTML"))
    el.evaluate("(e)=>e.click()")
    page.wait_for_timeout(8000)
    print("PAGE",page.url,page.title())
    for el in page.locator("a,button,iframe,[data-js-handout]").all():
        h=el.evaluate("(e)=>e.outerHTML")
        if any(x in h.lower() for x in ["prospekt","flyer","leaflet","handout","nächste woche","iframe"]): print("ELEMENT",h[:2500])
    browser.close()
