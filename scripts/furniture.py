"""Collect dated furniture brochures from the official store listings."""
import json
import re
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit

class Listing(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.links = []
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ('script','style'):
            self.skip = True
        if tag == 'a' and not self.skip:
            self.links.append((len(self.parts), dict(attrs).get('href') or ''))

    def handle_endtag(self, tag):
        if tag in ('script','style'):
            self.skip = False

    def handle_data(self, text):
        if not self.skip and text.strip():
            self.parts.append(' '.join(text.split()))

def parse(url, html, seg):
    page = Listing()
    page.feed(html)
    rows = {}
    for idx, (pos, href) in enumerate(page.links):
        link = urljoin(url, href)
        host = urlsplit(link).netloc
        if seg:
            if host != 'prospekte.segmueller.de' and not link.startswith('https://www.segmueller.de/prospekte/'):
                continue
            end = page.links[idx+1][0] if idx+1 < len(page.links) else pos+6
            context = ' '.join(page.parts[pos:min(end,pos+8)])
            title = next((v for v in page.parts[pos:end] if 3 < len(v) < 60 and 'gültig' not in v.lower() and not re.search(r'\d\d\.',v)), 'Prospekt '+str(len(rows)+1))
        else:
            if host != 'moemax.a.bigcontent.io' or '.pdf' not in link.lower():
                continue
            context = ' '.join(page.parts[max(0,pos-8):pos])
            title = re.split('Gültig von',context)[-2:] 
            title = (title[0].split('Prospekt als PDF')[-1].strip() if len(title)>1 else '')
            if not 2 <= len(title) <= 55:
                title = 'Prospekt '+str(len(rows)+1)
            title += ' · PDF'
        dates = re.findall(r'\b\d{2}\.\d{2}\.(?:\d{4}|\d{2})\b',context)
        if len(dates)<2 or link in rows or not link.startswith('https://'):
            continue
        start, end = [datetime.strptime(d,'%d.%m.%Y' if len(d)==10 else '%d.%m.%y') for d in dates[-2:]]
        if start <= end:
            rows[link] = [title,start.strftime('%d.%m.%Y'),end.strftime('%d.%m.%Y'),link]
    return rows


class XXXLutzListing(HTMLParser):
    """Match the official catalogue links to their preceding title and dates."""
    def __init__(self):
        super().__init__()
        self.heading = False
        self.title = []
        self.details = []
        self.rows = {}

    def handle_starttag(self, tag, attrs):
        if tag == 'h4':
            self.heading = True
            self.title = []
            self.details = []
        if tag != 'a' or not self.title:
            return
        link = urljoin('https://www.xxxlutz.de/', dict(attrs).get('href') or '')
        if not re.fullmatch(r'https://catalog\.xxxlutz\.de/frontend/getcatalog\.do\?catalogId=\d+', link):
            return
        details = ' '.join(self.details)
        dates = re.search(r'Gültig\s+von\s+(\d{2}\.\d{2}\.\d{4})\s+bis\s+(\d{2}\.\d{2}\.\d{4})', details)
        if not dates:
            return
        try:
            start, end = [datetime.strptime(d, '%d.%m.%Y') for d in dates.groups()]
        except ValueError:
            return
        if start > end:
            return
        title = ' '.join(self.title)
        code = re.search(r'\(([A-Z0-9][A-Z0-9-]+)\)', details, re.I)
        self.rows[link] = ([title, start.strftime('%d.%m.%Y'), end.strftime('%d.%m.%Y'), link], code.group(1) if code else '')

    def handle_endtag(self, tag):
        if tag == 'h4':
            self.heading = False

    def handle_data(self, text):
        text = ' '.join(text.split())
        if text:
            (self.title if self.heading else self.details).append(text)

def parse_xxxlutz(html):
    page = XXXLutzListing()
    page.feed(html)
    rows = {}
    counts = {}
    for row, code in page.rows.values():
        counts[row[0]] = counts.get(row[0], 0) + 1
    for link, (row, code) in page.rows.items():
        if counts[row[0]] > 1 and code:
            row[0] += ' · ' + code
        rows[link] = row
    return rows

if __name__ == '__main__':
    path = Path('furniture-flyers.json')
    data = json.loads(path.read_text())
    failures = []
    successes = 0
    fallback = 'https://www.kaufda.de/Augsburg/Moemax/p-r134'
    for name,url in [('SEGMÜLLER','https://www.segmueller.de/prospekte/friedberg-prospekte'),('mömax','https://www.moemax.de/c/prospekte'),('XXXLutz','https://www.xxxlutz.de/c/unsere-prospekte')]:
        try:
            with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; ProspektPlus/1.0)'}),timeout=30) as response:
                html = response.read().decode('utf-8')
                fresh = parse_xxxlutz(html) if name == 'XXXLutz' else parse(url,html,name=='SEGMÜLLER')
            if not fresh:
                raise ValueError('Keine datierten Prospekte gefunden')
            old = {r[3]:r for r in data.get(name, []) if not r[2] or datetime.strptime(r[2],'%d.%m.%Y').date() >= datetime.now().date()}
            old = {k:v for k,v in old.items() if k != fallback}
            data[name] = list(fresh.values()) if name == 'XXXLutz' else list((old | fresh).values())
            successes += 1
        except Exception as error:
            print(f'::warning::{name}: {error}; vorhandene Daten bleiben erhalten')
            failures.append(name)
            if name == 'mömax':
                rows = [r for r in data.get(name, []) if r[3] != fallback]
                rows.append(['Aktuelle Prospekte · kaufDA (Ersatzquelle)', '', '', fallback])
                data[name] = rows
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    if not successes and failures:
        raise SystemExit(1)
    if failures:
        print('Teilaktualisierung: ' + ', '.join(failures))
