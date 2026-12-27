#!/usr/bin/env python3
"""Refresh the public Burgheim event index from the Heimat-Info municipal listing."""
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
from lxml import html

SOURCE = "https://www.heimat-info.de/gemeinden/burgheim/veranstaltungen"
TZ = ZoneInfo("Europe/Berlin")
OUT = Path(__file__).resolve().parents[1] / "burgheim-events.json"
EVENT_URL = re.compile(r"^https://www\.heimat-info\.de/veranstaltungen/[\w-]+/?$")

def clean(node):
    if node is None:
        return ""
    return " ".join(node.text_content().split())

def first(nodes):
    return nodes[0] if nodes else None

def cls(name):
    return f"contains(concat(' ',normalize-space(@class),' '),' {name} ')"

def parse_page(markup, url):
    tree = html.fromstring(markup)
    cards = tree.xpath(f"//article[{cls('event')}]")
    rows = []
    for card in cards:
        t = first(card.xpath(".//time[@datetime]"))
        a = first(card.xpath(".//h3/a[@href]"))
        if t is None or a is None:
            raise ValueError("Unvollständige Veranstaltungskarte")
        href = urljoin(url, a.get("href"))
        if not EVENT_URL.fullmatch(href):
            raise ValueError("Unerwarteter Veranstaltungslink")
        date = datetime.fromisoformat(t.get("datetime").replace("Z", "+00:00"))
        if date.tzinfo is None:
            date = date.replace(tzinfo=TZ)
        date = date.astimezone(TZ)
        clock = clean(first(card.xpath(f".//span[{cls('mdi-clock-outline')}]/following-sibling::span[1]")))
        time = re.search(r"\b([0-2]?\d:[0-5]\d)\s*Uhr\b", clock)
        place = clean(first(card.xpath(f".//span[{cls('mdi-map-marker-outline')}]/following-sibling::span[1]")))
        organizer = clean(first(card.xpath(f".//a[contains(@href,'/organisationen/')]//div[{cls('break-words')}]")))
        title = clean(a)
        if not title:
            raise ValueError("Leerer Veranstaltungstitel")
        rows.append({"date": date.strftime("%Y-%m-%d"), "time": time.group(1).zfill(5) if time else "",
                     "title": title, "place": place, "organizer": organizer, "url": href})
    if not cards:
        page_text = clean(tree).casefold()
        if not re.search(r"(keine|0)\s+(kommenden\s+|aktuellen\s+|bevorstehenden\s+)?veranstaltung", page_text):
            raise ValueError("Quellenstruktur nicht erkannt. Alter Datenstand bleibt bestehen.")
    pages = []
    nav = first(tree.xpath("//nav[@aria-label='Pagination']"))
    if nav is not None:
        for a in nav.xpath(".//a[@href]"):
            candidate = urljoin(url, a.get("href"))
            u = urlsplit(candidate)
            if u.scheme == "https" and u.hostname == "www.heimat-info.de" and u.path.rstrip("/") == urlsplit(SOURCE).path:
                pages.append(candidate)
        nums = [int(clean(n)) for n in nav.xpath(f".//*[{cls('paginator-item')}]") if clean(n).isdigit()]
        if nums and max(nums) > 1 and not pages:
            raise ValueError("Weitere Ergebnisse vorhanden, aber keine öffentlichen Seitenlinks erkannt")
    return rows, pages

def fetch(url):
    request = Request(url, headers={"User-Agent": "ProspektPlus/1.0 (public local event calendar)", "Accept": "text/html"})
    with urlopen(request, timeout=30) as response:
        if urlsplit(response.geturl()).hostname != "www.heimat-info.de":
            raise ValueError("Unerwartete Weiterleitung")
        return response.read().decode(response.headers.get_content_charset() or "utf-8", errors="replace")

def update():
    pending = [SOURCE]
    seen = set()
    unique = {}
    while pending:
        url = pending.pop(0)
        if url in seen:
            continue
        if len(seen) >= 30:
            raise ValueError("Zu viele Ergebnisseiten")
        seen.add(url)
        rows, links = parse_page(fetch(url), url)
        for row in rows:
            unique[(row["url"], row["date"])] = row
        pending.extend(link for link in links if link not in seen and link not in pending)
    data = {"updated": datetime.now(TZ).isoformat(timespec="seconds"), "source": SOURCE,
            "events": sorted(unique.values(), key=lambda row: (row["date"], row["time"], row["title"]))}
    temporary = OUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(OUT)
    print(f"{len(data['events'])} Veranstaltungen aus {len(seen)} Seite(n) übernommen.")

if __name__ == "__main__":
    update()
