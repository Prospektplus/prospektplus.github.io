import asyncio,json,re
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from playwright.async_api import async_playwright
from icalendar import Calendar
URL="https://www2.bistum-augsburg.de/vList/search-appointment4506?filter_parish%5B0%5D=8101110&filter_parish%5B1%5D=8101119&filter_parish%5B2%5D=8101270&filter_parish%5B3%5D=8101330&filter_parish%5B4%5D=8101470&filter_parish%5B5%5D=8101630&filter_parish%5B6%5D=8101119"
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch()
  page=await browser.new_page(accept_downloads=True)
  response=await page.goto(URL,wait_until="domcontentloaded",timeout=60000)
  print("HTTP",response.status if response else "unknown")
  await page.wait_for_timeout(3000)
  candidates=page.locator('a,button,input[type=button]').filter(has_not_text=re.compile(r'^$'))
  selectors=['a[href*="ics" i]','a[href*="ical" i]','[title*="Kalender" i]','[title*="iCal" i]','[aria-label*="Kalender" i]','[class*="calendar-plus" i]','[class*="calendar-o" i]','[class*="calendar" i] a']
  data=None
  for selector in selectors:
   loc=page.locator(selector)
   for i in range(min(await loc.count(),12)):
    el=loc.nth(i)
    if not await el.is_visible(): continue
    href=await el.get_attribute("href")
    if href and not href.startswith(("javascript:","#")):
     try:
      from urllib.parse import urljoin
      response=await page.request.get(urljoin(page.url,href),timeout=12000)
      body=await response.body()
      if b"BEGIN:VCALENDAR" in body[:200]: data=body;break
     except Exception: pass
    try:
     async with page.expect_download(timeout=5000) as dl:
      await el.click(timeout=3000)
     data=Path(await (await dl.value).path()).read_bytes()
     if b"BEGIN:VCALENDAR" in data[:200]: break
     data=None
    except Exception: pass
   if data: break
  if not data:
   print("PAGE",page.url,await page.title())
   for frame in page.frames:
    print("FRAME",frame.url)
    print((await frame.locator("body").inner_text())[:2500])
    print(await frame.locator("a,button,[onclick],svg").evaluate_all("""els=>els.filter(e=>/kalender|calendar|ical|ics|export|download/i.test(e.outerHTML.slice(0,600))).slice(0,50).map(e=>e.outerHTML.slice(0,700))"""))
   raise RuntimeError("No valid calendar download found")
  cal=Calendar.from_ical(data)
  tz=ZoneInfo("Europe/Berlin")
  events=[]
  for e in cal.walk("VEVENT"):
   if str(e.get("STATUS","")).upper()=="CANCELLED": continue
   dt=e.decoded("DTSTART")
   if not isinstance(dt,datetime): continue
   dt=dt.astimezone(tz) if dt.tzinfo else dt.replace(tzinfo=tz)
   if dt.date()<datetime.now(tz).date(): continue
   place=str(e.get("LOCATION","")).strip()
   if not place: continue
   title=str(e.get("SUMMARY","Gottesdienst")).strip()
   # Do not publish mass intentions or descriptions.
   title=title.split("\\n")[0]
   events.append(dict(start=dt.strftime("%Y-%m-%dT%H:%M"),title=title,place=place))
  if not events: raise RuntimeError("No future events; keeping existing data")
  if not any(re.search(r"Cosmas|Ottilia|Stephan|Johannes|Georg|Himmelfahrt",e["place"],re.I) for e in events): raise RuntimeError("Unexpected calendar")
  events.sort(key=lambda e:(e["start"],e["place"]))
  Path("gottesdienste-burgheim.json").write_text(json.dumps(dict(updated=datetime.now(tz).strftime("%d.%m.%Y"),live=True,events=events),ensure_ascii=False,indent=2)+"\n")
  await browser.close()
asyncio.run(main())
