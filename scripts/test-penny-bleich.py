from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    req=p.request.new_context()
    base="https://www.penny.de/.resources/penny/webresources/js/"
    for path in ["components/handout.JAkZqmMH.js","components/modal-handout.D9tsoSt3.js","chunks/handout.const.CKhmB8xG.js","chunks/marketData.BV03rpu8.js","components/market-finder-select.CMjpYYEg.js"]:
        r=req.get(base+path)
        print("SCRIPT",path,r.status,r.text()[:40000])
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.goto("https://www.penny.de/markt/augsburg/430246/penny-baerenkeller-holzweg-45",wait_until="domcontentloaded")
    page.wait_for_timeout(5000)
    print("TILE",page.locator("a.market-tile__btn-handout").first.evaluate("(e)=>e.closest('.market-tile').outerHTML")[:20000])
    browser.close()
