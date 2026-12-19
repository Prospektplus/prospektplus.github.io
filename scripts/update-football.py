import csv, io, json, datetime, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
now=datetime.datetime.now(ZoneInfo("Europe/Berlin"))
season=now.year-(now.month<7)
yr=f"{season%100:02d}{(season+1)%100:02d}"
codes={"ita1":"ITA_1_serie-a","esp1":"ESP_1_la-liga","fra1":"FRA_1_ligue-1"}
path=Path(f"football-international-{yr}.json")
out=json.loads(path.read_text()) if path.exists() else {}
for code,folder in codes.items():
    try:
        matches={}
        for kind in ("results","fixtures"):
            url=f"https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/{folder}/{kind}_{yr}.csv"
            with urllib.request.urlopen(url,timeout=30) as res:
                rows=list(csv.DictReader(io.StringIO(res.read().decode("utf-8-sig"))))
            for row in rows:
                home,away=row["home"],row["away"]
                h,a=row.get("ft_home",""),row.get("ft_away","")
                done=kind=="results" and h.isdigit() and a.isdigit()
                key=(home,away)
                if key in matches: continue
                matches[key]={"group":{"groupOrderID":int(row["gw"])},"team1":{"teamId":home,"teamName":home},"team2":{"teamId":away,"teamName":away},"matchDateTimeUTC":row["date"]+"T12:00:00","unknownTime":True,"matchIsFinished":done,"matchResults":[{"resultTypeID":2,"pointsTeam1":int(h),"pointsTeam2":int(a)}] if done else [],"openfootball":True}
        data=list(matches.values())
        if len(data)<(306 if code=="fra1" else 380): raise ValueError("Incomplete season")
        if sum(m["matchIsFinished"] for m in data)<sum(m["matchIsFinished"] for m in out.get(code,[])): raise ValueError("Results regressed")
        out[code]=data
        print(code,len(data))
    except Exception as exc:
        print(code,exc)
if out: path.write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
