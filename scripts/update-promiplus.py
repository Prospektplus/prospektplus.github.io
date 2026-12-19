# Only publish independently authored, reviewed entries from an editorial file.
# No automatic copying of publisher headlines, excerpts or images.
import json, datetime
from pathlib import Path
from urllib.parse import urlparse
p=Path("promiplus-editorial.json")
entries=json.loads(p.read_text(encoding="utf-8")) if p.exists() else []
items=[]
for e in entries:
    if e.get("reviewed") is not True or urlparse(e.get("url","")).scheme!="https": continue
    items.append({**{k:e[k] for k in ("title","summary","source","url","date")}, "reviewed": True})
Path("promiplus-news.json").write_text(json.dumps({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items},ensure_ascii=False,indent=2),encoding="utf-8")
