# NationFlow – technische Dokumentation

NationFlow ist eine eigenständige, offlinefähige, smartphoneorientierte Staatssimulation für SpielePlus. Keine Abhängigkeiten von npm, APIs, Anmeldung oder Fremdservern.

## Architektur
- `engine.js`: deterministisches, versioniertes Weltmodell mit Monatsrunden. Neun souveräne Staaten, Güterbestände, Staats- und Privatfinanzen, globales Order-Matching, öffentliche Infrastruktur, Arbeitsmarkt, Bevölkerungswachstum, Forschung, Umwelteinflüsse, KI und Bank.
- `app.js`: UI und Controller; Entscheidungen ändern das eigene Weltmodell. Regierungsaufträge werden nach einer Bauzeit abgeschlossen. Die Policy-Prognose simuliert zwei Kopien der Welt mit identischem Zufallszustand für den folgenden Monat.
- `map.js`: eigenständige, schematische geografische Darstellung mit ortsabhängigem Terrain, wachsender Stadt, Anlagen und Kartenwahl. Standortlimits sind Bestandteil der Simulation, nicht die Bildgeometrie; keine Einzelgebäudesimulation.
- `style.css`: responsives Design, Hell-/Dunkelmodus des Systems, mobile Bottom Navigation, Desktop-Sidebar.
- `engine.test.cjs`: automatisierte Tests mit Node.js (`node nationflow/engine.test.cjs`).
- `tutorial.test.cjs`: Controller-Tests des geführten Tutorials im DOM-Testharness (`node nationflow/tutorial.test.cjs`).
- Autosave: ausschließlich eigener LocalStorage-Schlüssel `prospektplus:nationflow:v1`. Keine Offline-Fortschreibung; App im Hintergrund oder mit offenem Dialog pausiert. Das bestehende ProspektPlus-Service-Worker-Caching ermöglicht erneutes Offline-Laden.

## Geführter Einstieg
- Ein sechsstufiges Tutorial startet beim ersten Regierungsantritt, erklärt anhand live berechneter Kennzahlen den Haushalt, Steuern, Energie, Bauprojekte, Handel und Monatswechsel. Änderungen sind freiwillig; die regulären Entscheidungsdialoge sind vollständig mit dem Spiel verbunden.
- Die Simulation pausiert im Tutorial, außer beim expliziten Ein-Monat-Schritt. Fortschritt und Abschlussstatus werden lokal im selben Spielstand gespeichert. Überspringen ist auch innerhalb der Übungsdialoge möglich. Über das Spielmenü lässt sich die Einführung wiederholen. Bestehende Spielstände ohne Tutorialstatus werden beim nächsten Fortsetzen einmalig eingeführt, ohne ihre Spielwelt zurückzusetzen.

## Spielregeln
- Jeder Staat hat eine Insel und kann alle Waren produzieren. Flachland, Gebirge, Küste haben unterschiedlich viele geeignete Standorte und Ertragsboni. Staatsbetriebe kosten Gold und verbrauchen Holz/Stein; private Unternehmen wachsen automatisch aus Nachfrage, Arbeitskräften, Steuern, Infrastruktur und Liquidität.
- Zehn Handelswaren, Gold als Währung. Privatwaren und staatliche Reserven sind getrennt. Weltweiter Handel findet nur mit vorhandenen Waren, Geld, Hafenleistung und einem passenden Handelspartner statt. Private Käufer zahlen gegebenenfalls Zoll; die eigenen Staatsimporte sind zollfrei. Staatsreserven werden bei privatwirtschaftlichem Mangel auch im Inland zum spielinternen Marktpreis verkauft. Keine Einzelsteuerung von Transportmitteln.
- Einkommens- und Unternehmenssteuern, Mehrwertsteuer, Sozialleistungen, Mindestlohn, Förderungen, Tarife und Budgets sind aktive Spielparameter. Effektive Versorgung entsteht aus dem Bestand an Anlagen und Betriebsvoraussetzungen. Finanzzahlen sind Spielwerte, keine reale volkswirtschaftliche Prognose.
- Bei wiederholten Zahlungsausfällen folgt ein Sanierungsmodus mit Umschuldung, vorübergehendem Baustopp und reduzierten Ausgaben/Leistungen. Kein automatisches Spielende. Bankanlagen und Kredite sind voll nutzbar. Kredite zwischen Staaten und Militär bleiben spätere Erweiterungen.
- Flaggeneditor: ausschließlich freigegebene Muster, Farben und neutrale Symbole, kein Upload, Schriftzug oder Freihandelement. Eingabefilter für Staatsnamen. Bekannte problematische Kombinationen werden abgewiesen. Vollständige Erkennung von Anspielungen ist nicht garantierbar.
- Ein Spielmonat dauert bei 1× 30 reale Sekunden. Standardmäßig pausiert nach Neustart.
- Alle Beträge, Kapazitäten und Wirkungskoeffizienten sind zu Spielzwecken abstrahiert; Langzeittests prüfen Stabilität, nicht abschließende Spielbalance.

## Erweiterbarkeit
Neue Anlagen werden als Katalogeinträge definiert, neue Politikmaßnahmen im Policy-Katalog sowie Modellgleichungen. Staatseigentum und bilaterale Beziehungen sind getrennt modelliert, damit Diplomatie und optionale Konflikte später ergänzt werden können. Der wirtschaftliche Endlosmodus bleibt unabhängig davon spielbar.
