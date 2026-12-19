import json, datetime, urllib.request, urllib.parse, xml.etree.ElementTree as ET, re, html, time
from pathlib import Path
from email.utils import parsedate_to_datetime
items=[]
seen=set()
for query in ["Promi News when:3d (site:bunte.de OR site:gala.de OR site:promiflash.de)","Stars when:3d (site:viply.de OR site:ok-magazin.de OR site:abendzeitung-muenchen.de)","Prominente Schauspieler Sänger when:3d","Royal News when:3d","Schlager Promis when:3d","Hollywood Stars when:3d","Fernsehen Prominente when:3d"]:
    url="https://news.google.com/rss/search?"+urllib.parse.urlencode({"q":query,"hl":"de","gl":"DE","ceid":"DE:de"})
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req,timeout=30) as res: root=ET.fromstring(res.read())
    for e in root.findall(".//item"):
        link=e.findtext("link","")
        title=e.findtext("title","")
        source=e.findtext("source","")
        if urllib.parse.urlparse(link).hostname!="news.google.com" or not title or not source: continue
        if re.search(r"SPD-Ticker|Nachrichten zur Partei|Avenue of Stars",title,re.I): continue
        if title.endswith(" - "+source): title=title[:-len(source)-3]
        key=title.casefold()
        if key in seen: continue
        try: date=parsedate_to_datetime(e.findtext("pubDate",""))
        except Exception: continue
        if date.tzinfo is None: continue
        seen.add(key)
        items.append({"title":title,"source":source,"url":link,"date":date.isoformat()})
items.sort(key=lambda e:e["date"],reverse=True)
if not items: raise SystemExit("No Google News results")
# Conservative exact-name matching, no guessed image searches.
names=["Céline Dion","Dieter Bohlen","Uwe Ochsenknecht","Thomas Müller","Prinz Harry","Lily Collins","Helene Fischer","Katy Karrenbauer","Giovanni Zarrella","Roland Kaiser","Barbara Schöneberger","Heidi Klum","Günther Jauch","Thomas Gottschalk","Florian Silbereisen","Andrea Berg","Taylor Swift","Lady Gaga","Brad Pitt","Angelina Jolie","George Clooney","Tom Cruise","Jennifer Lopez","Robbie Williams","Michael Bully Herbig","Anke Engelke","Oliver Pocher","Michelle Hunziker","Palina Rojinski","Joko Winterscheidt","Klaas Heufer-Umlauf","Mark Forster","Sarah Connor","Peter Maffay","Nena","Nick Cannon","Bert Wollersheim"]
def api(host,params):
    req=urllib.request.Request("https://"+host+"/w/api.php?"+urllib.parse.urlencode({**params,"format":"json"}),headers={"User-Agent":"ProspektPlus/1.0 (https://prospektplus.github.io/)"} )
    with urllib.request.urlopen(req,timeout=12) as res: return json.load(res)
def plain(s): return " ".join(html.unescape(re.sub(r"<[^>]*>"," ",s)).split())
def portrait(name):
    data=api("de.wikipedia.org",{"action":"query","titles":name,"prop":"pageprops","redirects":1})
    page=next(iter(data["query"]["pages"].values()))
    q=page["pageprops"]["wikibase_item"]
    data=api("www.wikidata.org",{"action":"wbgetentities","ids":q,"props":"claims"})
    claims=data["entities"][q]["claims"]
    if not any(x["mainsnak"].get("datavalue",{}).get("value",{}).get("id")=="Q5" for x in claims.get("P31",[])): return
    file=claims["P18"][0]["mainsnak"]["datavalue"]["value"]
    data=api("commons.wikimedia.org",{"action":"query","titles":"File:"+file,"prop":"imageinfo","iiprop":"url|extmetadata|mime","iiurlwidth":640})
    info=next(iter(data["query"]["pages"].values()))["imageinfo"][0]
    meta=info["extmetadata"]
    def val(k): return plain(meta.get(k,{}).get("value",""))
    license=val("LicenseShortName")
    url=val("LicenseUrl")
    author=val("Artist")
    if license not in ["CC BY 4.0","CC BY-SA 4.0","CC BY 3.0","CC BY-SA 3.0","CC BY-SA 2.0","CC BY 2.0","CC BY-SA 2.5","CC BY 2.5"]: 
        print("Rejected license",name,license); return
    if url.startswith("http://creativecommons.org/"): url="https://"+url[7:]
    if not author or not url.startswith("https://creativecommons.org/licenses/") or (val("Restrictions") and val("Restrictions").lower() not in ["personality","personality rights","personality rights warning"]):
        print("Rejected metadata",name,license,url,val("Restrictions")); return
    if info.get("mime") not in ["image/jpeg","image/png"]: print("Rejected MIME",name,info.get("mime")); return
    if urllib.parse.urlparse(info.get("thumburl","")).hostname!="upload.wikimedia.org": print("Rejected thumb",name,info.get("thumburl")); return
    if urllib.parse.urlparse(info.get("descriptionurl","")).hostname!="commons.wikimedia.org": print("Rejected page",name,info.get("descriptionurl")); return
    return {"person":name,"url":info["thumburl"],"page":info["descriptionurl"],"author":author,"license":license,"license_url":url}
cache={}
for item in items[:180]:
    title=item["title"]
    if re.search(r"tod|gestorben|krank|verhaft|gericht|skandal|missbrauch|trennung|getrennte wege|ehe-aus|operation|blutvergiftung|unfall|vorwurf|trauma|krebs|gewalt|mer z|merz",title,re.I): continue
    matches=[n for n in names if re.search(r"(?<!\w)"+re.escape(n)+r"(?!\w)",title,re.I)]
    if not matches:
        matches=re.findall(r"(?<!\w)[A-ZÄÖÜ][a-zäöüéèß]+(?:[- ][A-ZÄÖÜ][a-zäöüéèß]+){1,2}(?!\w)",title)
    for name in matches[:4]:
        try:
            if name not in cache:
                cache[name]=portrait(name)
                time.sleep(0.3)
            if cache[name]:
                item["photo"]=cache[name]
                break
        except Exception as exc:
            cache[name]=None
            print("Portrait unavailable:",name,type(exc).__name__)
    if sum("photo" in x for x in items[:180])>=30: break
selected=[]
people=set()
for item in sorted(items[:180],key=lambda x: ("photo" in x,x["date"]),reverse=True):
    person=item.get("photo",{}).get("person")
    if person and person in people: continue
    words=set(re.findall(r"\w+",item["title"].lower()))
    if any(len(words & old)/max(1,len(words | old))>.55 for _,old in selected): continue
    selected.append((item,words))
    if person: people.add(person)
    if len(selected)>=20: break
items=[item for item,_ in selected]
items.sort(key=lambda x:x["date"],reverse=True)
print("Licensed portraits:",sum("photo" in x for x in items[:20]))
Path("promiplus-news.json").write_text(json.dumps({"updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"items":items[:20]},ensure_ascii=False,indent=2),encoding="utf-8")
print("Google News links:",min(20,len(items)))
