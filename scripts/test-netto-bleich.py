from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    req=p.request.new_context()
    for store in ["8503","3216"]:
        r=req.get("https://services.publitas.com/netto/stores?storeid="+store,timeout=30000)
        print("STORE",store,r.status,r.text()[:24000])
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    def response(r):
        if "publitas.com" in r.url and r.request.resource_type in ["xhr","fetch"]:
            try: print("DATA",r.status,r.url,r.text()[:12000])
            except Exception: pass
    page.on("response",response)
    r=page.goto("https://wochenprospekt.netto-online.de/?storeid=8503",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(5000)
    print("PAGE",r.status,page.url,page.title())
    browser.close()
