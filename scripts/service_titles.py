"""Public service categories only; never republish free-text intentions or personal names."""
import re

RULES = [
    ("Jahresschlussgottesdienst", r"jahresschlussgottesdienst|silvestergottesdienst|altjahresabend.?gottesdienst|pfarrgottesdienst zum jahresschluss"),
    ("Jahresschlussandacht", r"jahresschlussandacht"),
    ("Neujahrsgottesdienst", r"neujahrsgottesdienst"),
    ("Kindergottesdienst", r"kindergottesdienst|bimbambino|kikigo"),
    ("Jugendgottesdienst", r"jugendgottesdienst"),
    ("Familiengottesdienst", r"familiengottesdienst"),
    ("Festgottesdienst", r"festgottesdienst|hochamt|hochfest"),
    ("Vorabendmesse", r"vorabend.*messe|vorabendfestgottesdienst"),
    ("Abendmesse", r"abendmesse"),
    ("Mittagsmesse", r"mittags?messe"),
    ("Pfarrgottesdienst", r"pfarrgottesdienst"),
    ("Heilige Messe", r"heilige messe|hl[.]? messe|eucharistie|herz.mariä.messe|\bmesse\b"),
    ("Wort-Gottes-Feier", r"wort.?gottes.?dienst|wort.?gottes.?feier"),
    ("Rosenkranz", r"rosenkranz"),
    ("Beichtgelegenheit", r"beichtgelegenheit"),
    ("Anbetung", r"anbetung|aussetzung"),
    ("Morgengebet / Laudes", r"laudes|morgengebet|morgenlob"),
    ("Vesper", r"vesper"),
    ("Andacht", r"andacht"),
    ("Liturgie", r"liturgie"),
    ("Gottesdienst mit Abendmahl", r"abendmahl"),
    ("Abendgottesdienst", r"abendgottesdienst"),
    ("Ökumenischer Gottesdienst", r"ökumen.*gottesdienst"),
    ("Gottesdienst", r"gottesdienst|christmette|metten|predigt|gebet"),
    ("Kirchlicher Termin", r"."),
]

def public_title(value):
    value = str(value or "")
    for label, pattern in RULES:
        if re.search(pattern, value, re.I):
            return label
    return "Kirchlicher Termin"

def minimize_titles(node):
    if isinstance(node, dict):
        if isinstance(node.get("title"), str):
            node["title"] = public_title(node["title"])
        for value in node.values():
            minimize_titles(value)
    elif isinstance(node, list):
        for value in node:
            minimize_titles(value)
    return node
