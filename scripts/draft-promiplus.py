"""Generate unpublished drafts with a locally running Ollama model.
No cloud API, credentials, or paid fallback. Requires human-supplied verified facts.
"""
import json, os, urllib.request
from pathlib import Path
facts=json.loads(Path("promiplus-facts.json").read_text(encoding="utf-8"))
model=os.environ.get("PROMIPLUS_LOCAL_MODEL","qwen2.5:3b")
drafts=[]
for entry in facts:
    if not entry.get("facts") or not entry.get("url"): continue
    prompt="Schreibe eine eigenständige sachliche deutsche Kurzmeldung ausschließlich anhand der folgenden überprüften Fakten. Erfinde nichts. Keine wörtlichen Übernahmen. Gib Überschrift und Text aus. Fakten: "+json.dumps(entry["facts"],ensure_ascii=False)
    payload=json.dumps({"model":model,"prompt":prompt,"stream":False}).encode()
    req=urllib.request.Request("http://127.0.0.1:11434/api/generate",data=payload,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=180) as res: draft=json.load(res)["response"]
    drafts.append({"draft":draft,"source":entry.get("source",""),"url":entry["url"],"date":entry.get("date",""),"reviewed":False})
Path("promiplus-drafts.json").write_text(json.dumps(drafts,ensure_ascii=False,indent=2),encoding="utf-8")
