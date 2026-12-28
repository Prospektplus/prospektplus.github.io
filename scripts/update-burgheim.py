from service_titles import minimize_titles
import json
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.request import urlopen, Request
from icalendar import Calendar

URL = "https://www2.bistum-augsburg.de/vList/search-appointment4506?filter_parish%5B0%5D=8101110&filter_parish%5B1%5D=8101119&filter_parish%5B2%5D=8101270&filter_parish%5B3%5D=8101330&filter_parish%5B4%5D=8101470&filter_parish%5B5%5D=8101630&filter_parish%5B6%5D=8101119"
tz = ZoneInfo("Europe/Berlin")
with urlopen(Request(URL, headers={"Accept":"text/calendar, */*;q=0.1","User-Agent":"ProspektPlus calendar subscription"}), timeout=45) as response:
    print("HTTP", response.status, response.headers.get("Content-Type"))
    data = response.read(5000001)
if len(data)>5000000 or not data.strip().startswith(b"BEGIN:VCALENDAR") or not data.strip().endswith(b"END:VCALENDAR"):
    raise RuntimeError("Invalid calendar response; preserving previous data")
cal = Calendar.from_ical(data)
churches = {"St. Cosmas und Damian","St. Georg","St. Stephan","St. Johannes Baptist","St. Ottilia","Mariä Himmelfahrt"}
events = {}
now = datetime.now(tz)
for e in cal.walk("VEVENT"):
    uid = str(e.get("UID",""))
    if not uid: continue
    if str(e.get("STATUS","")).upper()=="CANCELLED":
        events.pop(uid,None)
        continue
    dt = e.decoded("DTSTART")
    if not isinstance(dt,datetime): continue
    dt = dt.astimezone(tz) if dt.tzinfo else dt.replace(tzinfo=tz)
    place = str(e.get("LOCATION","")).strip()
    if dt.date()<now.date() or place not in churches: continue
    events[uid] = dict(id=uid,start=dt.strftime("%Y-%m-%dT%H:%M"),title=str(e.get("SUMMARY","Gottesdienst")).splitlines()[0],place=place)
if not events:
    raise RuntimeError("No matching future events; preserving previous data")
path = Path("gottesdienste-burgheim.json")
tmp = path.with_suffix(".tmp")
tmp.write_text(json.dumps(minimize_titles(dict(updated=now.strftime("%d.%m.%Y %H:%M"),live=True,events=sorted(events.values(),key=lambda e:(e["start"],e["place"])))),ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
tmp.replace(path)
print("Successfully imported",len(events),"events")
