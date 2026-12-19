from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(locale="de-DE")
    page.on("response",lambda r: print("RESPONSE",r.status,r.url) if r.request.resource_type in ["xhr","fetch","document"] else None)
    page.goto("https://www.mueller.de/prospekte/",wait_until="domcontentloaded",timeout=60000)
    page.wait_for_timeout(8000)
    print("PAGE",page.url,page.title())
    print("BODY",page.locator("body").inner_text()[:10000])
    for e in page.locator("a,iframe,button").all():
        h=e.evaluate("(e)=>e.outerHTML")
        if any(x in h.lower() for x in [".pdf","blätter","blaetter","prospekt","flyer","catalog"]): print("ELEMENT",h[:3000])
    browser.close()
