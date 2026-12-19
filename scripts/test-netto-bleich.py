from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    req=p.request.new_context()
    for group in ["regionale-hz","netto-online","wochenprospekte"]:
        url="https://api.publitas.com/v1/groups/"+group+"/publications.json"
        try:
            r=req.get(url,timeout=20000)
            print("GROUP",group,r.status,r.text()[:30000])
        except Exception as e: print("ERROR",group,e)
