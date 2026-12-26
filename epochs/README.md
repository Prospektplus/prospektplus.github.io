# Epochs – Rise of Civilizations

Entwicklungsstand 0.1 für PC. Das Verzeichnis unverändert über HTTP bereitstellen und /epochs/ öffnen. Die Menükachel in der übergeordneten index.html lädt keine Spielmodule. Die Alpha ist noch nicht zur Veröffentlichung freigegeben.

## Entwurf

- world.js erzeugt Flussfurten oder einen See. Unpassierbare Felder und Gebäude sperren Laufwege. Zielbezogene Distanzfelder werden gemeinsam verwendet und nach Änderungen der Hindernisse verworfen.
- view.js zeichnet prozedurale Volumen in einem instanzierten WebGL-2-Aufruf mit orthografischer Kamera. main.js koordiniert Eingaben, Kriegsnebel, Minikarte und lokale JSON-Spielstände. Simulation mit 10 Schritten pro Spielsekunde, KI in separaten Entscheidungsintervallen.
- sim.js hält Regeln und Weltzustand. Ein Arbeiter trägt seine Ladung physisch zu Lager oder Zentrum. Felder verbrauchen Holz und liefern eine endliche Ernte. Gebäude und Forschung konkurrieren um Vorräte. Werkzeuge und Kaserne schalten den Übergang in die Metallzeit frei. Danach steht die Schmiede zur Verfügung.
- combat.js berechnet Reichweite, Trefferfolge, Rüstung und Konter. ai.js verwendet dieselben Bau- und Produktionsfunktionen. Die KI kennt Startpositionen und lokale Vorkommen, entscheidet über Bedrohungen im Nahbereich und besitzt noch keine eigene vollständige Erkundungskarte.
- outcome.js wertet Zentrumverlust und optional 120 Sekunden Monumentbesitz aus. Bei freiem Gefecht scheiden Fraktionen mit ihrem Zentrum aus.

## Tests

Node 24 im Projektstamm

    node epochs/test.mjs
    node epochs/bench.mjs

Der Lasttest startet mit 360 beweglichen Figuren und misst ausschließlich die Simulation. Er erlaubt keine Aussage zur Bildrate. Vor Freigabe müssen Browserstart, WebGL-Ausgabe, Trefferflächen, Maus- und Tastaturabläufe, Speicherwiederherstellung, Spielzählung, Offline-Cache und längere Gefechte auf Zielgeräten geprüft werden.

## Offene Entwicklung

Die zwei Entwicklungsstufen und die kantigen Modelle sind ein erster Spielstand der Entwicklung. Bewegliche Einheiten können sich überlagern. Formationen bestimmen aktuell Zielplätze. Die KI hat keine eigenständige Fernexpansion. Für größere Schlachten sind räumliche Indizes und Tests der Routenplanung bei dynamischen Zielen vorgesehen. Die Modellpalette, Diplomatie, zivile Spezialisierungen, Wasser- und Luftsysteme, weitere Epochen und Statistikverläufe fehlen.

## Recherche

[Handbuch des ersten Empire Earth](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/254760/manuals/EE_Manual.pdf) als Referenz für klassische RTS-Bedienung, Zufallskarten, Wirtschaftsabläufe, Entwicklungsentscheidungen und alternative Siegziele. Epochs verwendet eigene Regeln, Kosten, Grafik und Quelltexte.
