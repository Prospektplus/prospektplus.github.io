"""Discover current fashion issues. Leave the retailer overview available on failure."""
from datetime import date, timedelta
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit, parse_qs
from urllib.request import Request, urlopen

SOURCES = {
    'family': 'https://www.ernstings-family.de/neu-prospekte',
    'nkd': 'https://www.nkd.com/de_de/blaetterkatalog',
}

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
        self.href = None

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.href = dict(attrs).get('href')
            self.text = []

    def handle_data(self, data):
        if self.href:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == 'a' and self.href:
            self.items.append((' '.join(' '.join(self.text).split()), self.href))
            self.href = None

def discover(key, html, today):
    page = Links()
    page.feed(html)
    links = {}
    in_issues = False
    for label, href in page.items:
        url = urljoin(SOURCES[key], href)
        parts = urlsplit(url)
        if parts.scheme != 'https':
            continue
        if key == 'family':
            if parts.netloc != 'www.ernstings-family.de':
                continue
            if parts.path.rstrip('/') == '/neu-prospekte' and label == 'Alles':
                in_issues = True
                continue
            if not in_issues:
                continue
            if not re.fullmatch(r'/[a-z0-9-]+/?', parts.path) or not 2 <= len(label) <= 55 or label in ('Neu im Sortiment','Sale','Prospekte'):
                break
            links[label] = url
        elif parts.netloc == 'www2.nkd.com' and parts.path.startswith('/blaetterkatalog/'):
            issue = parse_qs(parts.query).get('catalog', [''])[0]
            m = re.fullmatch(r'(\d{4})kw(\d{1,2})', issue, re.I)
            if not m:
                continue
            start = date.fromisocalendar(int(m[1]), int(m[2]), 1)
            if today-timedelta(days=6) <= start <= today+timedelta(days=7):
                links['Prospekt vom '+start.strftime('%d.%m.%Y')] = url
        if len(links) >= 4:
            break
    return links

if __name__ == '__main__':
    path = Path('fashion-flyers.json')
    data = json.loads(path.read_text())
    today = date.today()
    errors = []
    for key, url in SOURCES.items():
        try:
            request = Request(url, headers={'User-Agent':'ProspektPlus/1.0 (+https://prospektplus.github.io/)'})
            with urlopen(request, timeout=30) as response:
                html = response.read().decode('utf-8')
            links = discover(key, html, today)
            if not links and (key == 'family' or 'Prospekt' not in html):
                raise ValueError('Keine Prospektliste gefunden')
            data[key] = {'checked':today.isoformat(), 'links':links}
        except Exception as exc:
            print(key, exc)
            errors.append(key)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
    if errors:
        raise SystemExit(1)
