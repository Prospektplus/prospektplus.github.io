from service_titles import minimize_titles
import re,json,io
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
import requests,pdfplumber
from bs4 import BeautifulSoup
from urllib.parse import urljoin
url="https://www.moritzkirche.de/termine"
now=datetime.now(ZoneInfo("Europe/Berlin"))
def get(u):
    r=requests.get(u,timeout=45);r.raise_for_status();return r
soup=BeautifulSoup(get(url).text,"html.parser")
links=list(dict.fromkeys(urljoin(url,a["href"]) for a in soup.select("a[href]") if "kirchenfenster" in a.get_text(" ",strip=True).lower() and ".pdf" in a["href"].lower()))
if not links: raise ValueError("No Kirchenfenster PDFs")
days={}
for link in links:
    with pdfplumber.open(io.BytesIO(get(link).content)) as pdf:
        raw="\n".join(p.crop((0,0,p.width/2,p.height)).extract_text(layout=True) or "" for p in pdf.pages)
    m=re.search(r"Gottesdienste vom\s+(\d{1,2}\.\d{1,2}\.)(?:\s*(\d{4}))?\s+bis\s+(\d{1,2}\.\d{1,2}\.\d{4})",raw)
    if not m: raise ValueError("Missing calendar date range")
    end=datetime.strptime(m[3],"%d.%m.%Y").date()
    start=datetime.strptime(m[1]+(m[2] or str(end.year)),"%d.%m.%Y").date()
    if start>end: start=start.replace(year=start.year-1)
    dates={}
    current=None
    pending=[]
    for line in raw[m.end():].splitlines():
        if re.match(r"\s*(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\b",line):
            current=None;pending=[]
        d=re.match(r"\s*(\d{1,2}\.\d{1,2}\.)\s",line+" ")
        if d:
            current=next((start+timedelta(days=i) for i in range((end-start).days+1) if (start+timedelta(days=i)).strftime("%d.%m.")==d[1].zfill(6)),None)
            if current: dates.setdefault(current,[]).extend(pending)
            pending=[]
        t=re.search(r"\b([012]?\d:[0-5]\d)\s+(.+)",line)
        if t:
            title=re.split(r"\s{2,}|\s+f\.\s|\s+für\s",t[2].strip())[0]
            if re.search(r"Messe|Gottesdienst|Andacht|Morgenlob|Vesper|Christmette|Gebet|Anbetung|Liturgie|Metten|Laudes|Trauermette",title,re.I):
                item=(t[1].zfill(5),title)
                if current: dates.setdefault(current,[]).append(item)
                else: pending.append(item)
    if len(dates)<(end-start).days: raise ValueError("Incomplete PDF extraction")
    for day,items in dates.items():
        if day not in days or start>=days[day][0]: days[day]=(start,items)
    print("Parsed",start,end,sum(len(v) for v in dates.values()))
events=[]
for day,(_,items) in sorted(days.items()):
    if day<now.date(): continue
    for time,title in dict.fromkeys(items):
        stamp=f"{day}T{time}"
        events.append(dict(id="moritz-"+stamp,start=stamp,title=re.split(r"[;:]",title)[0].strip(),place="St. Anna" if re.search(r"St\.\s*Anna",title,re.I) else "St. Moritz",denomination="Ökumenisch" if re.search(r"ökumenisch",title,re.I) else "Katholisch"))
if not events: raise ValueError("No future services")
p=Path("gottesdienste-moritz.json")
tmp=p.with_suffix(".tmp")
tmp.write_text(json.dumps(minimize_titles(dict(updated=now.strftime("%d.%m.%Y %H:%M"),live=True,events=events)),ensure_ascii=False,indent=2),encoding="utf-8")
tmp.replace(p)
print("Imported",len(events))
