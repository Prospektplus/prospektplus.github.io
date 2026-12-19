import json,re,urllib.request,datetime,html
from zoneinfo import ZoneInfo
from pathlib import Path
today=datetime.datetime.now(ZoneInfo("Europe/Berlin")).date()
y,w,_=today.isocalendar()
monday=today-datetime.timedelta(days=today.weekday())
sources={"Lidl":"https://www.lidl.de/s/de-DE/filialen/meitingen-herbertshofen/ulrichstrasse-24/","Netto":"https://www.netto-online.de/","EDEKA":"https://www.edeka.de/maerkte/035130/prospekte/"}
links={}
for name,url in sources.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Prospekte personal link checker/1.0"})
        with urllib.request.urlopen(req,timeout=25) as r:
            body=html.unescape(r.read(5000000).decode("utf-8","replace")).replace("\\/","/")
        if name=="Lidl":
            prefix=monday.strftime("%d-%m-%Y")
            matches=re.findall(r'https://www\.lidl\.de/l/prospekte/aktionsprospekt-'+prefix+r'-[0-9-]+[a-z0-9]+/view/flyer/page/1',body)
            if matches: links[name]=matches[0]+"?_ab=1&lf=HHZ"
        elif name=="Netto":
            matches=re.findall(r'https://wochenprospekt\.netto-online\.de/hz'+str(w)+r'_[a-zA-Z0-9_]+/page/1\?storeid=3216\b',body)
            if matches: links[name]=matches[0]
        # EDEKA UUID has no reliable date in its URL; retain regional landing page.
    except Exception as e:
        print(name,e)
    print(name,links.get(name,"Regional/default fallback"))
Path("prospects.json").write_text(json.dumps({"week":w,"year":y,"checked":today.isoformat(),"links":links},ensure_ascii=False,indent=2)+"\n")
