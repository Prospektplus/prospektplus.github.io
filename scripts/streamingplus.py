import json, urllib.request, re, unicodedata, datetime, time
from pathlib import Path
def norm(s):
    return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',s.casefold()).encode('ascii','ignore').decode()).strip()
# Editorial shortlist of acclaimed feature films; no scraped ratings.
titles = """Das Leben der Anderen|Good Bye Lenin!|Das Boot|Der Untergang|Lola rennt|Das weiße Band|Toni Erdmann|Systemsprenger|Im Westen nichts Neues|Die Fälscher|Die Welle|Gegen die Wand|Victoria|Oh Boy|Der Himmel über Berlin|Paris Texas|Die Blechtrommel|Der Name der Rose|The King's Speech|Ziemlich beste Freunde|Die fabelhafte Welt der Amélie|Das Konzert|Cinema Paradiso|Der Pianist|Schindlers Liste|Forrest Gump|Die Verurteilten|Green Book|Gran Torino|Million Dollar Baby|Mystic River|The Imitation Game|A Beautiful Mind|Spotlight|The Artist|Babel|Arrival|Interstellar|Inception|Memento|Prestige|Dunkirk|1917|Gladiator|Braveheart|Der englische Patient|Jenseits von Afrika|Rain Man|Good Will Hunting|Dead Poets Society|Der Club der toten Dichter|Philadelphia|Cast Away|Apollo 13|Catch Me If You Can|The Truman Show|Big Fish|Edward mit den Scherenhänden|Little Miss Sunshine|Lost in Translation|Her|La La Land|Whiplash|Birdman|The Grand Budapest Hotel|Moonrise Kingdom|Fantastic Mr Fox|Jojo Rabbit|Three Billboards Outside Ebbing Missouri|No Country for Old Men|Fargo|True Grit|There Will Be Blood|The Big Lebowski|Pulp Fiction|Jackie Brown|Reservoir Dogs|Kill Bill|Inglourious Basterds|Django Unchained|Heat|Collateral|L A Confidential|Chinatown|Der Pate|Die zwölf Geschworenen|Casablanca|Citizen Kane|Vertigo|Psycho|Das Fenster zum Hof|North by Northwest|Der unsichtbare Dritte|Manche mögen's heiß|Das Appartement|Sunset Boulevard|Spiel mir das Lied vom Tod|Zwei glorreiche Halunken|Erbarmungslos|Der mit dem Wolf tanzt|Die Brücken am Fluss|The Straight Story|Mulholland Drive|Blue Velvet|Amadeus|Gandhi|Lawrence von Arabien|Doktor Schiwago|Ben Hur|Spartacus|Der dritte Mann|Der große Diktator|Moderne Zeiten|Lichter der Großstadt|Metropolis|M Eine Stadt sucht einen Mörder|Nosferatu|Das Cabinet des Dr Caligari|Die Brücke|Die Feuerzangenbowle|Der Hauptmann von Köpenick|Die Ehe der Maria Braun|Angst essen Seele auf|Aguirre der Zorn Gottes|Fitzcarraldo|Stroszek|Das Experiment|Die fetten Jahre sind vorbei|Kirschblüten Hanami|Barbara|Phoenix|Transit|Undine|Roter Himmel|Das Lehrerzimmer|Die Wannseekonferenz|Der Staat gegen Fritz Bauer|Werk ohne Autor|Ballon|Gundermann|In den Gängen|Almanya Willkommen in Deutschland|Soul Kitchen|Gegenüber|Wer früher stirbt ist länger tot|Drei Haselnüsse für Aschenbrödel|Die Kinder des Monsieur Mathieu|Willkommen bei den Sch'tis|Monsieur Claude und seine Töchter|Ein Prophet|La Haine|Hass|Die Unschuld|Anatomie eines Falls|Porträt einer jungen Frau in Flammen|Brennende Tage|Parasite|Memories of Murder|Oldboy|Shoplifters|Drive My Car|Perfect Days|Das wandelnde Schloss|Chihiros Reise ins Zauberland|Prinzessin Mononoke|Mein Nachbar Totoro|Das Schloss im Himmel|Die letzten Glühwürmchen|Das Meer in mir|Pans Labyrinth|Volver|Alles über meine Mutter|Sprich mit ihr|Wild Tales|In ihren Augen|Central Station|City of God|Der Motorradfahrer|Die Reise des jungen Che|Das Fest|Die Jagd|Der Rausch|In einer besseren Welt|Adams Äpfel|Babettes Fest|Fanny und Alexander|Das siebente Siegel|Wilde Erdbeeren|Persona|The Father|Aftersun|The Banshees of Inisherin|In Bruges|Brügge sehen und sterben|Once|Sing Street|Billy Elliot|Trainspotting|Slumdog Millionär|28 Days Later|The Full Monty|Ganz oder gar nicht|Pride|I Daniel Blake|Sorry We Missed You|Secrets and Lies|Geheimnisse und Lügen|Another Year|Mr Turner|The Queen|Philomena|Atonement|Abbitte|Stolz und Vorurteil|Sinn und Sinnlichkeit|Little Women|Brooklyn|Carol|Manchester by the Sea|Moonlight|Nomadland|Sound of Metal|The Wrestler|Black Swan|Requiem for a Dream|The Social Network|Moneyball|Die Kunst zu gewinnen|Zodiac|Sieben|Fight Club|Gone Girl|Prisoners|Sicario|Blade Runner|Blade Runner 2049|Alien|Aliens|Terminator|Terminator 2|Matrix|Gattaca|Children of Men|District 9|Ex Machina|Moon|Sunshine|Contact|E T|Jurassic Park|Der weiße Hai|Indiana Jones und der letzte Kreuzzug|Jäger des verlorenen Schatzes|Zurück in die Zukunft|Stand by Me|Die Goonies|Die Braut des Prinzen|Groundhog Day|Und täglich grüßt das Murmeltier|Ghostbusters|Die nackte Kanone|Das Leben des Brian|Die Ritter der Kokosnuss|Ein Fisch namens Wanda|Tatsächlich Liebe|Notting Hill|Vier Hochzeiten und ein Todesfall""".split('|')
def query(title):
    data=dict(queries=[dict(fields=['title'],query=title)],sortBy='timestamp',sortOrder='desc',future=False,offset=0,size=15,duration_min=4500)
    req=urllib.request.Request('https://mediathekviewweb.de/api/query',data=json.dumps(data).encode(),headers={'Content-Type':'text/plain','User-Agent':'ProspektPlus/1.0'})
    with urllib.request.urlopen(req,timeout=20) as res: return json.load(res)['result']['results']
# Batch by film topics to avoid hundreds of individual requests.
allowed={norm(t):t for t in titles}
found={}
for topic in ['Spielfilm','Filme','Film','Kino','Fernsehfilm','Film im rbb','Film und Serie']:
    for offset in range(0,2000,200):
        data=dict(queries=[dict(fields=['topic'],query=topic)],sortBy='timestamp',sortOrder='desc',future=False,offset=offset,size=200,duration_min=4500)
        req=urllib.request.Request('https://mediathekviewweb.de/api/query',data=json.dumps(data).encode(),headers={'Content-Type':'text/plain','User-Agent':'ProspektPlus/1.0'})
        with urllib.request.urlopen(req,timeout=30) as res: rows=json.load(res)['result']['results']
        for row in rows:
            title=norm(row.get('title',''))
            if title not in allowed: continue
            url=row.get('url_website','')
            channel=row.get('channel','')
            if not url.startswith('https://') or channel.upper() in ('ORF','SRF') or not row.get('url_video') or row.get('duration',0)<4500: continue
            # Reject obvious expired or future entries when the API supplies those fields.
            now=time.time()
            if isinstance(row.get('timestamp'),(int,float)) and row['timestamp']>now: continue
            try:
                check=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
                with urllib.request.urlopen(check,timeout=12) as response:
                    if response.status!=200: continue
                    url=response.geturl()
            except Exception:
                continue
            found.setdefault(title,dict(title=allowed[title],channel=channel,minutes=round(row['duration']/60),url=url))
        if len(rows)<200: break
        time.sleep(.5)
Path('streamingplus.json').write_text(json.dumps(dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(),films=list(found.values())[:30]),ensure_ascii=False,indent=2),encoding='utf-8')
print('Films:',len(found))
