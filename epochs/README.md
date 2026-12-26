# Epochs – Rise of Civilizations

Entwicklungsstand 0.2 für PC. Das Verzeichnis unverändert über HTTP bereitstellen und /epochs/ öffnen. Die Menükachel in der übergeordneten index.html lädt keine Spielmodule. Das Menü kennzeichnet den spielbaren Entwicklungsstand als PC-Alpha.

## Entwurf

- world.js erzeugt Flussfurten oder einen See. Unpassierbare Felder und Gebäude sperren Laufwege. Zielbezogene Distanzfelder werden gemeinsam verwendet und nach Änderungen der Hindernisse verworfen.
- view.js bietet eine Canvas-Alternative für Browser ohne WebGL 2 und zeichnet im Standardmodus prozedurale Volumen in einem instanzierten WebGL-2-Aufruf mit orthografischer Kamera. main.js koordiniert Eingaben, Kriegsnebel, Minikarte und lokale JSON-Spielstände. Simulation mit 10 Schritten pro Spielsekunde, KI in separaten Entscheidungsintervallen.
- sim.js hält Regeln und Weltzustand. Ein Arbeiter trägt seine Ladung physisch zu Lager oder Zentrum. Felder verbrauchen Holz und liefern eine endliche Ernte. Gebäude und Forschung konkurrieren um Vorräte. Werkzeuge und Kaserne schalten den Übergang in die Metallzeit frei. Danach steht die Schmiede zur Verfügung.
- combat.js berechnet Reichweite, Trefferfolge, Rüstung und Konter. ai.js verwendet dieselben Bau- und Produktionsfunktionen. Die KI kennt Startpositionen und lokale Vorkommen, entscheidet über Bedrohungen im Nahbereich und besitzt noch keine eigene vollständige Erkundungskarte.
- outcome.js wertet Zentrumverlust und optional 120 Sekunden Monumentbesitz aus. Bei freiem Gefecht scheiden Fraktionen mit ihrem Zentrum aus.

## Tests

Node 24 im Projektstamm

    node epochs/test.mjs
    node epochs/bench.mjs

    node epochs/bench.mjs 500
    node epochs/bench.mjs 1000

Der Lasttest startet standardmäßig mit 360 beweglichen Figuren und misst ausschließlich die Simulation. Er erlaubt keine Aussage zur Bildrate. ## Stand der Überprüfung

Die Vorschau wurde in Chromium mit Canvas getestet. Überprüft wurden der Einstieg über das Spielemenü, Auswahl, Ernte, Bau, Produktion, Technologieübersicht, Diplomatieanzeige und Wiederherstellung lokaler Vorräte. Die WebGL-Shader und ein instanzierter Frame wurden separat mit OpenGL ES geprüft. Noch offen bleiben der hardwarebeschleunigte WebGL-Browsertest und lange Partien auf Zielgeräten.

## Regeln und Grenzen

- eras.js definiert 14 eigenständige Entwicklungsstufen mit einer neuen Spezialeinheit pro Stufe. Die Ausbildung bleibt auch nach dem Aufstieg möglich. Drei Startboni sind verfügbar. Die Modelle teilen Grundformen.
- Für den Sieg müssen alle feindlichen Zentren fallen. Im optionalen Monumentmodus gewinnt auch, wer 120 Spielsekunden ein fertiggestelltes Monument hält.
- Schiffe bewegen sich auf eigenen Wasserwegen. Fischerboote liefern Fisch zum Hafen. Luftfahrzeuge können Hindernisse überfliegen. Bodentruppen müssen Flussfurten benutzen. Es gibt keine Transportboote.
- grid.js begrenzt die Gegnerauswahl auf benachbarte Zellen und trennt Einheiten weich. Enge Gruppen können sich zeitweise überlagern. Formationen bestimmen die Zielplätze.
- Die KI erschließt neue Vorkommen und errichtet Lager. Marineplanung, Helden, freie Kombination von Zivilisationsboni und umfassende Balance über lange Partien sind offen.
- Lokale Speicherplätze liegen pro Browser und Ursprung unter epochs2Manuell und epochs2Automatisch. Ein Löschen der Websitedaten entfernt sie.

## Recherche

[Handbuch des ersten Empire Earth](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/254760/manuals/EE_Manual.pdf) als Referenz für klassische RTS-Bedienung, Zufallskarten, Wirtschaftsabläufe, Entwicklungsentscheidungen und alternative Siegziele. Epochs verwendet eigene Regeln, Kosten, Grafik und Quelltexte.
