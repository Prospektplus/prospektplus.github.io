from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    req=p.request.new_context()
    r=req.get("https://www.penny.de/.rest/market",timeout=60000)
    print("STATUS",r.status)
    data=r.json()
    def walk(x):
        if isinstance(x,dict):
            if any(k in x for k in ["flippingBookURL","nextWeekFlippingBookURL"]):
                if any(str(v) in ["430246","430427","430318","830795"] for v in x.values()): print("MARKET",json.dumps(x,ensure_ascii=False))
            for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    print("SHAPE",str(data)[:2500])
    walk(data)
