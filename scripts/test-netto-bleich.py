from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if r.request.resource_type in ["document","xhr","fetch","script"] else None)
    for url in ["https://wochenprospekt.netto-online.de/","https://wochenprospekt.netto-online.de/hz51_desy_4_grp4023b95045f22fc98b91/page/1?storeid=3216&_crRouted=1"]:
        try:
            r=page.goto(url,wait_until="domcontentloaded",timeout=60000)
            page.wait_for_timeout(5000)
            print("PAGE",r.status,page.url,page.title())
            print(page.locator("body").inner_text()[:10000])
            for el in page.locator("a,iframe").all()[:100]:
                print(el.evaluate("(e)=>e.outerHTML")[:1000])
        except Exception as e: print("ERROR",e)
    browser.close()
