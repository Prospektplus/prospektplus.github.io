from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    req=p.request.new_context()
    r=req.get("https://scripts.publitas.com/netto-online/custom-routing/redirect.js",timeout=30000)
    print("ROUTING",r.status,r.text()[:45000])
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if r.request.resource_type in ["document","xhr","fetch"] else None)
    r=page.goto("https://wochenprospekt.netto-online.de/hz51_desy_4_grp4023b95045f22fc98b91/page/1?storeid=8503",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(6000)
    print("PAGE",r.status,page.url,page.title())
    browser.close()
