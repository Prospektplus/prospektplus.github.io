import json, datetime as dt, re
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.request import urlopen
mapping=json.loads('{"86150":"830795","86153":"430246","86156":"430246","86199":"830795","86316":"830795","86356":"430246","86462":"430427","86666":"430318","86356-neusaess":"430246"}')
mapping["86368"]="430246"
mapping["86459"]="430399"
mapping["86641"]="430318"
today=dt.datetime.now(ZoneInfo("Europe/Berlin")).date()
monday=today-dt.timedelta(days=today.weekday())
with urlopen("https://www.penny.de/.rest/market",timeout=60) as r:
    markets={m["wwIdent"]:m for m in json.load(r)}
out={}
for region,id in mapping.items():
    m=markets[id]
    rows={}
    for offset,key in [(0,"flippingBookURL"),(7,"nextWeekFlippingBookURL")]:
        url=m.get(key) or ""
        if re.fullmatch(r"https://penny-publish\.blaetterkatalog\.de/frontend/getcatalog\.do\?catalogId=\d+",url):
            rows[(monday+dt.timedelta(days=offset)).isoformat()]=url
    if not rows: raise ValueError("No flyers for "+id)
    out[region]=rows
    print(region,m["marketName"],rows)
Path("penny-regions.json").write_text(json.dumps(out,indent=2,sort_keys=True)+"\n")
