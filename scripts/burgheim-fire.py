"""Public incident metadata only. Keep the last edition on source errors."""
import datetime as dt
import json
from pathlib import Path
import re
import subprocess
import time
from bs4 import BeautifulSoup

base = "https://feuerwehr-burgheim.de/"
path = Path("burgheim-fire.json")
previous = json.loads(path.read_text()) if path.exists() else []
cache = {item["url"]: item for item in previous}

def page(url):
    html = subprocess.check_output(["curl", "-fsS", "--max-time", "25", "--retry", "1", url])
    return BeautifulSoup(html.decode("utf-8"), "html.parser")

items = {}
for card in page(base + "einsatzberichte.html").select(".mod_newslist article"):
    link = card.select_one('a[href^="detail/"]')
    if not link or not re.fullmatch(r"detail/[a-zA-Z0-9_-]+\.html", link["href"]):
        continue
    url = base + link["href"]
    title = card.select_one("h3")
    title.select_one("i").decompose()
    link.decompose()
    item = dict(url=url, kind=title.get_text(" ",strip=True), topic=card.p.get_text(" ",strip=True)[:110])
    if url in cache and len(items)>=1:
        item.update({k:v for k,v in cache[url].items() if k in ("date","alarm","end","duration")})
    else:
        time.sleep(1)
        detail = page(url).select_one(".layout_full")
        item["date"] = dt.datetime.fromisoformat(detail.select_one("time[datetime]")["datetime"]).date().isoformat()
        line = detail.get_text(" ", strip=True)
        for key,label in (("alarm","Alarmierung"),("end","Einsatzende"),("duration","Dauer")):
            pattern = r"(\d{1,4})\s*min" if key=="duration" else r"(\d{1,2}:\d{2})"
            match = re.search(label+r":\s*"+pattern,line,re.I)
            if match:
                item[key] = match[1]
    items[url] = item
    if len(items)==6: break

if not items or len(items)<min(3,len(previous)):
    raise RuntimeError("Unexpected incident list")
path.write_text(json.dumps(list(items.values()), ensure_ascii=False, indent=2)+"\n")
