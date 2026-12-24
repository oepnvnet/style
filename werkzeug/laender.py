"""Baut die grobe Deutschlandkarte: src/lib/daten/laender.ts.

Quelle sind die Landesgrenzen VG2500 des Bundesamts für Kartographie und Geodäsie
(© GeoBasis-DE / BKG, Datenlizenz Deutschland Namensnennung 2.0), dieselbe Quelle wie in oepnv.net.
Die Umrisse werden so weit vereinfacht, dass nur die grobe Form bleibt; Inseln fallen weg.

    python werkzeug/laender.py
"""
import io
import json
import math
import os
import urllib.request

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(HIER)
ABLAGE = os.path.join(HIER, "vg2500_lan.json")
QUELLE = ("https://sgx.geodatenzentrum.de/wfs_vg2500?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature"
          "&TYPENAMES=vg2500:vg2500_lan&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326")
GROB = 4.2        # größte Abweichung beim Vereinfachen, in Einheiten des Bildfelds
KLEINSTE = 90     # Flächen darunter (Inseln, Splitter) fallen weg
FELD = (700, 790)

if not os.path.exists(ABLAGE):
    anfrage = urllib.request.Request(QUELLE, headers={"User-Agent": "oepnv-style-build"})
    with urllib.request.urlopen(anfrage, timeout=120) as antwort, open(ABLAGE, "wb") as datei:
        datei.write(antwort.read())

def lage(lon, lat):
    """Länge und Breite ins Bildfeld. Dieselbe Rechnung steht in laender.ts für die Orte."""
    return ((lon - 4.9) * 63, (55.1 - lat) * 100)

def vereinfache(p, grenze):
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    laenge = math.hypot(dx, dy) or 1e-12
    weit, wo = 0, 0
    for k in range(1, len(p) - 1):
        d = abs(dy * (p[k][0] - a[0]) - dx * (p[k][1] - a[1])) / laenge
        if d > weit:
            weit, wo = d, k
    if weit <= grenze:
        return [a, b]
    return vereinfache(p[:wo + 1], grenze)[:-1] + vereinfache(p[wo:], grenze)

def flaeche(r):
    return abs(sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))) / 2

laender = {}
for f in json.load(open(ABLAGE, encoding="utf-8"))["features"]:
    if f["properties"].get("gf") != 9:   # nur Landfläche, ohne Küstengewässer
        continue
    g = f["geometry"]
    vielecke = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    d = laender.get(f["properties"]["gen"], "")
    for vieleck in vielecke:
        ring = [lage(*c[:2]) for c in vieleck[0]]
        if flaeche(ring) < KLEINSTE:
            continue
        mitte = len(ring) // 2
        grob = vereinfache(ring[:mitte + 1], GROB)[:-1] + vereinfache(ring[mitte:], GROB)
        d += "M" + "L".join("%.0f %.0f" % p for p in grob[:-1]) + "Z"
    laender[f["properties"]["gen"]] = d

assert len(laender) == 16, sorted(laender)
zeilen = ",\n".join('  { name: %s, d: "%s" }' % (json.dumps(n, ensure_ascii=False), d) for n, d in sorted(laender.items()))
ziel = os.path.join(WURZEL, "src", "lib", "daten", "laender.ts")
io.open(ziel, "w", encoding="utf-8", newline="\n").write(
    "// Erzeugt von werkzeug/laender.py aus VG2500 (© GeoBasis-DE / BKG, dl-de/by-2-0). Nicht von Hand ändern.\n"
    "export const FELD = { breite: %d, hoehe: %d };\n\n" % FELD
    + "/** Länge und Breite in Grad ins Bildfeld der Karte. */\n"
    "export const lage = (lon: number, lat: number): [number, number] => [(lon - 4.9) * 63, (55.1 - lat) * 100];\n\n"
    "export const LAENDER = [\n" + zeilen + ",\n];\n")
print(len(laender), "Länder,", sum(d.count("L") + d.count("M") for d in laender.values()), "Punkte")
