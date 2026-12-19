import json, datetime
from pathlib import Path
from urllib.parse import urlparse
entries=json.loads(Path("promiplus-editorial.json").read_text(encoding="utf-8"))
items=[]
for e in entries:
    if e.get("reviewed") is not True: continue
    for k in ("title","summary","source","url","date","reviewer","reviewed_at"):
        if not isinstance(e.get(k),str) or not e[k].strip(): raise ValueError("Missing editorial field: "+k)
    if urlparse(e["url"]).scheme!="https" or not urlparse(e["url"]).hostname: raise ValueError("Invalid source URL")
    date=datetime.datetime.fromisoformat(e["date"])
    if date.tzinfo is None: raise ValueError("Date requires timezone")
    if date < datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=14): continue
    items.append({**{k:e[k] for k in ("title","summary","source","url","date")}, "reviewed":True})
items.sort(key=lambda e:datetime.datetime.fromisoformat(e["date"]),reverse=True)
Path("promiplus-news.json").write_text(json.dumps({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items[:60]},ensure_ascii=False,indent=2),encoding="utf-8")
