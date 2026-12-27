#!/usr/bin/env python3
"""Read the public City of Augsburg calendar and normalize its dated entries."""
import json
import re
from datetime import datetime, date, timedelta
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
from lxml import html

SOURCE = "https://www.augsburg.de/veranstaltungen"
TZ = ZoneInfo("Europe/Berlin")
OUT = Path(__file__).resolve().parents[1] / "augsburg-events.json"
PATH_RE = re.compile(r"^/detail-kalender/([^/]+)/(\d+)-(\d+)-(\d{8})/?$")
TIME_RE = re.compile(r"\b([01]\d|2[0-3]):([0-5]\d)\s*Uhr\b")
DATE_RE = re.compile(r"\b(\d{2})\.(\d{2})\.(\d{4})\b")

def cls(name):
    return f"contains(concat(' ',normalize-space(@class),' '),' {name} ')"

def first(nodes):
    return nodes[0] if nodes else None

def clean(node):
    if node is None:
        return ""
    return " ".join(node.text_content().split())

def event_link(node):
    a = first(node.xpath(".//a[contains(@href,'/detail-kalender/')]"))
    if a is None:
        return None
    href = urljoin(SOURCE, a.get("href"))
    u = urlsplit(href)
    m = PATH_RE.fullmatch(u.path)
    if u.scheme != "https" or u.hostname not in ("www.augsburg.de","augsburg.de") or not m:
        return None
    try:
        day = datetime.strptime(m.group(4), "%Y%m%d").date()
    except ValueError:
        return None
    return href, m.group(2), day

def normalized(node, name):
    return clean(first(node.xpath(f".//*[{cls(name)}]")))

def cancelled(title):
    return bool(re.match(r"^\s*(abgesagt|entfällt|storniert)\b", title, re.IGNORECASE))

def parse_page(markup, now):
    root = html.fromstring(markup)
    cards = root.xpath(f"//*[{cls('calendar__item')} and @data-filter-year and @data-filter-month and @data-filter-date]")
    details = root.xpath(f"//*[{cls('event__description-container')}]")
    if len(cards) < 10 or len(details) < 5:
        raise ValueError(f"Unerwartete Quellenstruktur: {len(cards)} Kalender-, {len(details)} Detailkarten. Alter Stand bleibt bestehen.")
    start = now.replace(day=1)
    end = now + timedelta(days=400)
    exact = {}
    series = {}
    for card in details:
        link = event_link(card)
        if not link:
            continue
        url, ident, day = link
        title = normalized(card, "event__title")
        if not title:
            continue
        times = normalized(card, "event__times")
        dates = []
        for d,m,y in DATE_RE.findall(times):
            try: dates.append(date(int(y), int(m), int(d)))
            except ValueError: pass
        clocks = [h+":"+m for h,m in TIME_RE.findall(times)]
        span = len(dates)>1 and dates[0]!=dates[-1]
        row = {"date":day.isoformat(),"title":title,"url":url,
               "place":normalized(card,"event__location"),"organizer":normalized(card,"event__organizer"),
               "time":clocks[0] if clocks and not span else "",
               "endTime":clocks[1] if len(clocks)>1 and not span else ""}
        if span:
            row["timeNote"]="Zeiten siehe Quelle"
        exact[(ident,day)] = row
        series.setdefault(ident,[]).append((day,dates[0] if dates else day,dates[-1] if span else day,row))
    result = {}
    for card in cards:
        link = event_link(card)
        if not link:
            continue
        url,ident,day = link
        try:
            stated = date(int(card.get("data-filter-year")),int(card.get("data-filter-month")),int(card.get("data-filter-date")))
        except ValueError:
            continue
        if day!=stated or not start<=day<=end:
            continue
        title = normalized(card,"calendar-element__header")
        if not title or cancelled(title):
            continue
        category = normalized(card,"calendar-element__subheader")
        row = exact.get((ident,day))
        if row is not None:
            row = dict(row)
        else:
            ranges = series.get(ident, [])
            in_range = next((r for _,first_day,last_day,r in ranges if first_day<=day<=last_day),None)
            if in_range:
                row = {**in_range,"date":day.isoformat(),"url":url,"time":"","endTime":"","timeNote":"Zeiten siehe Quelle"}
            else:
                row = {"date":day.isoformat(),"title":title,"url":url,"place":"","organizer":category,"time":"","endTime":""}
        if not cancelled(row["title"]):
            result[(ident,day)] = row
    # Include detailed dated occurrences even when omitted from the compact calendar.
    for (ident,day),row in exact.items():
        if start<=day<=end and not cancelled(row["title"]):
            result.setdefault((ident,day),row)
    rows=sorted(result.values(),key=lambda r:(r["date"],r["time"] or "99:99",r["title"]))
    if not rows or not any(r["date"]>=now.isoformat() for r in rows):
        raise ValueError("Keine kommenden Termine erkannt; bisherige Daten bleiben erhalten.")
    return rows

def update():
    req=Request(SOURCE,headers={"User-Agent":"ProspektPlus/1.0 (public local event calendar)","Accept":"text/html"})
    with urlopen(req,timeout=60) as res:
        if urlsplit(res.geturl()).hostname not in ("www.augsburg.de","augsburg.de"):
            raise ValueError("Unerwartete Weiterleitung")
        markup=res.read().decode(res.headers.get_content_charset() or "utf-8",errors="replace")
    now=datetime.now(TZ)
    rows=parse_page(markup,now.date())
    payload={"updated":now.isoformat(timespec="seconds"),"source":SOURCE,"events":rows}
    temp=OUT.with_suffix(".tmp")
    temp.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    temp.replace(OUT)
    print(f"{len(rows)} Termine für Augsburg, von {rows[0]['date']} bis {rows[-1]['date']}.")

if __name__=="__main__":
    update()
