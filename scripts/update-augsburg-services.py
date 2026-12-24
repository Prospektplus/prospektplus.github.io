import json
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.request import urlopen, Request
from icalendar import Calendar
sources=[
 ("max","Katholisch","https://bistum-augsburg-portal.de/vList/search-appointment208"),
 ("georg","Katholisch","https://bistum-augsburg-portal.de/vList/search-appointment4263"),
]
tz=ZoneInfo("Europe/Berlin")
now=datetime.now(tz)
path=Path("gottesdienste-augsburg.json")
previous=json.loads(path.read_text()) if path.exists() else {}
saved=previous.get("sources",{})
failed=[]
for key, denomination, url in sources:
    try:
        with urlopen(Request(url,headers={"Accept":"text/calendar, */*;q=0.1","User-Agent":"ProspektPlus calendar subscription"}),timeout=45) as r:
            data=r.read(5000001)
        if len(data)>5000000 or not data.strip().startswith(b"BEGIN:VCALENDAR") or not data.strip().endswith(b"END:VCALENDAR"):
            raise ValueError("Invalid calendar")
        events={}
        for e in Calendar.from_ical(data).walk("VEVENT"):
            uid=str(e.get("UID",""))
            if not uid: continue
            if str(e.get("STATUS","")).upper()=="CANCELLED":
                events.pop(uid,None)
                continue
            dt=e.decoded("DTSTART")
            if not isinstance(dt,datetime): continue
            dt=dt.astimezone(tz) if dt.tzinfo else dt.replace(tzinfo=tz)
            if dt.date()<now.date(): continue
            place=str(e.get("LOCATION","")).split(",")[0].strip()
            if not place: continue
            events[uid]=dict(id=uid,start=dt.strftime("%Y-%m-%dT%H:%M"),title=str(e.get("SUMMARY","Gottesdienst")).splitlines()[0],place=place,denomination=denomination)
        if not events: raise ValueError("No future events")
        saved[key]=dict(updated=now.strftime("%d.%m.%Y %H:%M"),events=list(events.values()))
        print(key,"imported",len(events))
    except Exception as exc:
        failed.append(key)
        print(key,"failed:",exc)
if not saved: raise RuntimeError("No calendar data available")
events={e["id"]:e for source in saved.values() for e in source["events"]}
out=dict(updated=min(s["updated"] for s in saved.values()),live=not failed,failed=failed,sources=saved,events=sorted(events.values(),key=lambda e:(e["start"],e["place"])))
tmp=path.with_suffix(".tmp")
tmp.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
tmp.replace(path)
