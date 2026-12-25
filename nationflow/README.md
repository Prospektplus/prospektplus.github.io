# NationFlow – technische Dokumentation

NationFlow ist eine eigenständige, offlinefähige, smartphoneorientierte Staatssimulation für SpielePlus. Keine Abhängigkeiten von npm, APIs, Anmeldung oder Fremdservern.

## Architektur
- `engine.js`: deterministisches, versioniertes Weltmodell mit täglichen Simulationsschritten. Neun souveräne Staaten, Güterbestände, Staats- und Privatfinanzen, globales Order-Matching, öffentliche Infrastruktur, Arbeitsmarkt, Bevölkerungswachstum, Forschung, Umwelteinflüsse, KI und Bank.
- `app.js`: UI und Controller; Entscheidungen ändern das eigene Weltmodell. Regierungsaufträge werden nach einer Bauzeit abgeschlossen. Die Policy-Prognose simuliert zwei Kopien der Welt mit identischem Zufallszustand für die folgenden Spieltage.
- `map.js`: eigenständige, schematische geografische Darstellung mit ortsabhängigem Terrain, wachsender Stadt, Anlagen und Kartenwahl. Standortlimits sind Bestandteil der Simulation, nicht die Bildgeometrie; keine Einzelgebäudesimulation.
- `style.css`: responsives Design, Hell-/Dunkelmodus des Systems, mobile Bottom Navigation, Desktop-Sidebar.
- `engine.test.cjs`: automatisierte Tests mit Node.js (`node nationflow/engine.test.cjs`).
- `tutorial.test.cjs`: Controller-Tests des geführten Tutorials im DOM-Testharness (`node nationflow/tutorial.test.cjs`).
- Autosave: ausschließlich eigener LocalStorage-Schlüssel `prospektplus:nationflow:v1`. Keine Offline-Fortschreibung; App im Hintergrund oder mit offenem Dialog pausiert. Das bestehende ProspektPlus-Service-Worker-Caching ermöglicht erneutes Offline-Laden.

## Regierung und Live-Zeit (Standard)
- Vier Hauptbereiche: Übersicht, Regierung (Politik/Ausbau), Finanzen und Handel. Die Übersicht zeigt neutrale Zustandsmeldungen, keinen vorgegebenen Bau- oder Entwicklungspfad.
- Die Zeit startet beim Regierungsantritt mit 1×. Ein Spieltag dauert bei 1× 1,25 reale Sekunden; 30 Spieltage bilden einen Abrechnungsmonat. 1×, 3×, 8× und Pause; im Hintergrund, auf dem Startbildschirm und in Entscheidungsdialogen gibt es keine Zeitfortschreibung. Kein Nachholen verstrichener Realzeit.
- **Tatsächliche tägliche Simulation**: Produktion, Warenverbrauch, Handel, Marktpreise, laufende Staats- und Privatfinanzen, Tilgung, Zinsen, Zufriedenheit, Bevölkerung (mit fractional carry), Bildung, Umwelt, Forschung und Baufortschritt werden pro Tag gerechnet. KI-Regierungsentscheidungen und private Betriebsschließungen erfolgen monatlich; Investitions- und Einstellungsentscheidungen erfolgen alle fünf Spieltage. Historische Kennzahlen werden monatlich aufgezeichnet.
- Die Monatsrate im Haushalt ist eine Hochrechnung der letzten bis zu sieben tatsächlichen Spieltage. Die Tagesbilanz entspricht den an diesem Tag verbuchten laufenden Einnahmen und Ausgaben; einmalige Bauaufträge und Kreditaufnahmen sind zusätzliche Kontobewegungen.
- **Arbeitsmarkt**: Privatunternehmen gründen und erweitern Betriebe automatisch, abhängig von verfügbaren Arbeitskräften, Nachfrage, Liquidität, Infrastruktur, Stromversorgung und Standortbedingungen. Erweiterungen bestehender Dienstleistungsbetriebe nutzen vorhandene Standorte. Zusätzliche Stellen verursachen Lohn-, Strom- und Investitionskosten; Wirtschaftsförderung belastet den Staatshaushalt. Hohe Arbeitslosigkeit bremst den Zuzug. Anklicken der Arbeitslosigkeitsanzeige zeigt Ursachen, private Arbeitsplätze, jüngste Neueinstellungen und passende bestehende Maßnahmen.
- Sechs zentrale politische Stellschrauben (Einkommensteuer, Unternehmenssteuer, Soziales, Bildung, Strompreis und Wirtschaftsförderung) sowie Handelszoll/Abkommen. Steuerlast, Kaufkraft, Sozialleistungen, Bildung, Standortbedingungen und Kapital beeinflussen Migration, Zufriedenheit, private Investitionen und Staatshaushalt.
- Entscheidungsdialoge vergleichen zwei Kopien derselben Welt mit identischem Zufallszustand für sieben Spieltage. Die kurzfristige Haushaltsrate und die direkt berechneten Wirkungen auf Kaufkraft, Zufriedenheitsziel, Bildungsentwicklung oder Standortattraktivität werden gezeigt. Prognosen sind keine garantierten Resultate.
- Bauprojekte werden mit Gesamtpreis, Leistung, Bauzeit in Tagen und laufenden Kosten angeboten; Materialien und Standorte werden automatisch organisiert. Die automatische Warenreserve nutzt echte Marktaufträge auf Basis des Warenbedarfs, der Staatskasse und der verfügbaren Bestände. Bei fehlendem Angebot kann ein Projekt warten müssen.
- Die bisherige Detailansicht bleibt freiwillig im Spielmenü verfügbar. Nur in dieser Ansicht sind individuelle staatliche Handelsaufträge aktiv; deren Werte bleiben beim Wechsel unverändert gespeichert. Spielstände aus der Monatsversion werden übernommen (fehlender Tagesindex wird als Monatsbeginn interpretiert; Vermögen, Anlagen, Politik und Bevölkerung werden nicht zurückgesetzt).

## Geführter Einstieg
- Drei kurze, überspringbare Schritte erklären Aufgabe, wichtigste Kennzahlen und die kontinuierliche Zeit. Der Spieler kann optional einen echten Spieltag ausprobieren.
- Die Simulation pausiert im Tutorial, außer beim expliziten Ein-Tag-Schritt; anschließend läuft sie automatisch. Fortschritt und Abschlussstatus werden lokal im selben Spielstand gespeichert. Alte laufende Tutorials starten im neuen Ablauf; abgeschlossene bleiben abgeschlossen. Über das Spielmenü lässt sich die Einführung wiederholen.

## Spielregeln
- Jeder Staat hat eine Insel und kann alle Waren produzieren. Flachland, Gebirge, Küste haben unterschiedlich viele geeignete Standorte und Ertragsboni. Staatsbetriebe kosten Gold und verbrauchen Holz/Stein; private Unternehmen wachsen automatisch aus Nachfrage, Arbeitskräften, Steuern, Infrastruktur und Liquidität.
- Zehn Handelswaren, Gold als Währung. Privatwaren und staatliche Reserven sind getrennt. Weltweiter Handel findet nur mit vorhandenen Waren, Geld, Hafenleistung und einem passenden Handelspartner statt. Private Käufer zahlen gegebenenfalls Zoll; die eigenen Staatsimporte sind zollfrei. Staatsreserven werden bei privatwirtschaftlichem Mangel auch im Inland zum spielinternen Marktpreis verkauft. Keine Einzelsteuerung von Transportmitteln.
- Einkommens- und Unternehmenssteuern, Mehrwertsteuer, Sozialleistungen, Mindestlohn, Förderungen, Tarife und Budgets sind aktive Spielparameter. Effektive Versorgung entsteht aus dem Bestand an Anlagen und Betriebsvoraussetzungen. Finanzzahlen sind Spielwerte, keine reale volkswirtschaftliche Prognose.
- Bei wiederholten Zahlungsausfällen folgt ein Sanierungsmodus mit Umschuldung, vorübergehendem Baustopp und reduzierten Ausgaben/Leistungen. Kein automatisches Spielende. Bankanlagen und Kredite sind voll nutzbar. Kredite zwischen Staaten und Militär bleiben spätere Erweiterungen.
- Flaggeneditor: ausschließlich freigegebene Muster, Farben und neutrale Symbole, kein Upload, Schriftzug oder Freihandelement. Eingabefilter für Staatsnamen. Bekannte problematische Kombinationen werden abgewiesen. Vollständige Erkennung von Anspielungen ist nicht garantierbar.
- Ein Spielmonat hat 30 Spieltage (37,5 reale Sekunden bei 1×); kein Offline-Fortschritt.
- Alle Beträge, Kapazitäten und Wirkungskoeffizienten sind zu Spielzwecken abstrahiert; Langzeittests prüfen Stabilität, nicht abschließende Spielbalance.

## Erweiterbarkeit
Neue Anlagen werden als Katalogeinträge definiert, neue Politikmaßnahmen im Policy-Katalog sowie Modellgleichungen. Staatseigentum und bilaterale Beziehungen sind getrennt modelliert, damit Diplomatie und optionale Konflikte später ergänzt werden können. Der wirtschaftliche Endlosmodus bleibt unabhängig davon spielbar.
