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


# Manchester United memorial: use provider's league table, not a reconstruction
# from individual match results (deductions and tiebreakers are already included).
def update_manutd():
    leagues = {"eng.1":"Premier League", "eng.2":"Championship",
               "eng.3":"League One", "eng.4":"League Two", "eng.5":"National League"}
    def groups(node):
        entries = node.get("standings", {}).get("entries", [])
        if entries:
            yield entries
        for child in node.get("children", []):
            yield from groups(child)
    for code, league in leagues.items():
        try:
            url = f"https://site.api.espn.com/apis/v2/sports/soccer/{code}/standings?season={season}"
            request = urllib.request.Request(url, headers={"User-Agent":"ProspektPlus/1.0", "Accept":"application/json"})
            with urllib.request.urlopen(request, timeout=15) as response:
                data = json.load(response)
            if str(data.get("season", {}).get("year")) != str(season):
                continue
            for entries in groups(data):
                if len(entries) < 10:
                    continue
                for index, entry in enumerate(entries, 1):
                    team = entry.get("team", {})
                    if str(team.get("id")) != "360":
                        continue
                    stats = {stat.get("name"): stat for stat in entry.get("stats", [])}
                    rank_stat = stats.get("rank") or stats.get("position") or {}
                    rank = rank_stat.get("value", rank_stat.get("displayValue", entry.get("rank", index)))
                    rank = int(rank)
                    if not 1 <= rank <= len(entries):
                        raise ValueError("Invalid rank")
                    target = Path("football-international-manutd.json")
                    new = {"league":league,"rank":rank,"season":season,
                           "updatedAt":datetime.datetime.now(datetime.timezone.utc).isoformat(),
                           "source":"ESPN"}
                    target.write_text(json.dumps(new, ensure_ascii=False, separators=(",",":"))+"\n", encoding="utf-8")
                    print("Manchester United:", league, rank)
                    return
        except Exception as exc:
            print("Manchester United", code, exc)
    print("Manchester United: no matching current-season table; preserving last successful snapshot")

update_manutd()
