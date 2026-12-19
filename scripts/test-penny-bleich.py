from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    for i in range(2):
        page=browser.new_page(locale="de-DE")
        page.on("response",lambda r: print("RESPONSE",r.status,r.url) if r.request.resource_type in ["document","xhr","fetch"] else None)
        page.goto("https://www.penny.de/markt/augsburg/430246/penny-baerenkeller-holzweg-45",wait_until="domcontentloaded",timeout=60000)
        page.locator("a.market-tile__btn-handout").first.evaluate("(e)=>e.click()")
        page.wait_for_timeout(5000)
        el=page.locator("[data-open-handout]").nth(i)
        print("HANDOUT",i,el.evaluate("(e)=>e.parentElement.parentElement.outerHTML")[:12000])
        el.evaluate("(e)=>e.click()")
        page.wait_for_timeout(6000)
        print("FRAMES",i,[f.url for f in page.frames])
        print("MARKET",page.locator("body").inner_text()[:2500])
        page.close()
    browser.close()
