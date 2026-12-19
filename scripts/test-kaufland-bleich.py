from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.goto("https://filiale.kaufland.de/service/filiale.storeName%3DDE6150.html",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(5000)
    print(page.url, page.title())
    print(page.locator("body").inner_text()[:10000])
    for el in page.locator("a,button,iframe").all():
        try:
            html=el.evaluate("(e)=>e.outerHTML")
            if any(x in html.lower() for x in ["blättern","prospekt","leaflet","flyer","iframe"]):
                print(html[:3000])
        except Exception:
            pass
    browser.close()
