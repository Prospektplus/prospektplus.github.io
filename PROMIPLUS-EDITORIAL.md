# PromiPlus – Redaktion ohne API-Kosten

Die automatische Recherche sammelt Quellenlinks. Keine kostenpflichtige API ist eingerichtet.
Für Entwürfe können überprüfte Fakten manuell in ChatGPT verarbeitet werden oder optional lokal mit Ollama (Stromkosten möglich). Keine fremden Volltexte oder Bilder in das öffentliche Repository aufnehmen.

## Lokale Option
Ollama installieren, lokal `ollama pull qwen2.5:3b` ausführen und den lokalen Dienst starten. Eine lokale, nicht veröffentlichte Datei promiplus-facts.json mit einer Liste von Objekten (facts, source, url, date) anlegen. Dann `python scripts/draft-promiplus.py` ausführen. Die Ausgabe promiplus-drafts.json bleibt unveröffentlicht. Keine Cloud-Modelle verwenden.

## Freigabe
Fakten, Persönlichkeitsrechte, eigenständige Formulierung, Quellen und gegebenenfalls Bildrechte prüfen. Nur danach einen Eintrag in promiplus-editorial.json mit title, summary, source, url, date (ISO mit Zeitzone), reviewer, reviewed_at und reviewed:true anlegen. Der bestehende Workflow veröffentlicht freigegebene Einträge. Keine automatische Freigabe.
