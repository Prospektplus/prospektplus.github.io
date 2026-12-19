import re,json,datetime,urllib.request,html
from pathlib import Path
from urllib.parse import urljoin,urlparse
source="https://www.lidl.de/s/de-DE/filialen/augsburg/heinrich-von-buz-str-4/"
req=urllib.request.Request(source,headers={"User-Agent":"Mozilla/5.0"})
with urllib.request.urlopen(req,timeout=30) as r: page=html.unescape(r.read().decode("utf-8")).replace(r"\/", "/")
links={}
for m in re.finditer(r'(?:https://www\.lidl\.de)?/l/prospekte/aktionsprospekt-(\d{2}-\d{2}-\d{4})-(\d{2}-\d{2}-\d{4})-[a-zA-Z0-9]+/view/flyer/page/1(?:\?[^"\s<>\\]*)?',page):
    url=urljoin(source,m.group(0))
    if urlparse(url).hostname!="www.lidl.de": continue
    start=datetime.datetime.strptime(m.group(1),"%d-%m-%Y").date()
    links[start.isoformat()]=url
if not links: raise SystemExit("No dated flyer links found; retaining previous data")
Path("lidl-bleich.json").write_text(json.dumps(links,indent=2,sort_keys=True)+"\n")
