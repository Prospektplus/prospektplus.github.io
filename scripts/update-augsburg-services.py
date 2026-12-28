from service_titles import minimize_titles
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
regions = {
    "86368": ["13978"],
    "86153": ["max","georg"],
    "86152-jakobervorstadt": ["max","georg"],
    "86156": ["13681"],  # St. Konrad
    "86199": ["13707","13673"],  # Göggingen
    "86165": ["13672","13690","13698"],  # Lechhausen
    "86356": ["14663"],  # Täfertingen
    "86356-neusaess": ["120791","120792"],
    "86316": ["13953"],  # St. Jakobus
}
for key in sorted({k for keys in regions.values() for k in keys if k.isdigit()}):
    sources.append((key,"Katholisch","https://www2.bistum-augsburg.de/vList/search-appointment8437?filter_organiser%5B0%5D="+key))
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
def regional(keys):
    available = [saved[k] for k in keys if k in saved]
    events = {e["id"]:e for source in available for e in source["events"]}
    missing = [k for k in keys if k in failed]
    dates = [datetime.strptime(s["updated"],"%d.%m.%Y %H:%M") for s in available]
    return dict(updated=min(dates).strftime("%d.%m.%Y %H:%M") if dates else "nicht verfügbar",
                live=not missing, failed=missing,
                events=sorted(events.values(),key=lambda e:(e["start"],e["place"])))
out=regional(regions["86153"])
out.update(sources=saved,regionKeys=regions,failed=failed)
tmp=path.with_suffix(".tmp")
tmp.write_text(json.dumps(minimize_titles(out),ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
tmp.replace(path)
