"""Baut das Zeichen aus der Schrift: marke/zeichen/*.svg und src/lib/daten/zeichen.js.

Der erste Buchstabe des Namens ist das Zeichen: ein Ring mit den Maßen des o aus Poppins SemiBold
(der Fahrplan) über einer gleich großen Scheibe, die nach links unten versetzt ist (was wirklich war).

    pip install fonttools brotli uharfbuzz
    python werkzeug/zeichen.py
"""
import io
import os

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(HIER)
SCHRIFT = os.path.join(WURZEL, "src", "lib", "schrift", "poppins-600.woff2")
NAME = "oepnv.net"
SPERRUNG = -10     # Tausendstel der Schriftgröße je Buchstabe
VERSATZ = 0.32     # Versatz der Scheibe, Anteil am Durchmesser des o
GELB, TINTE, HELL, WEISS = "#fbd41d", "#161616", "#f3f3f3", "#ffffff"

font = TTFont(SCHRIFT)
glyphen = font.getGlyphSet()

# Maße des o
bp = BoundsPen(glyphen)
glyphen["o"].draw(bp)
x0, y0, x1, y1 = bp.bounds
rp = DecomposingRecordingPen(glyphen)
glyphen["o"].draw(rp)
umrisse, lauf = [], []
for befehl, punkte in rp.value:
    if befehl == "moveTo":
        lauf = [punkte[0]]
    elif befehl in ("closePath", "endPath"):
        umrisse.append(lauf)
    else:
        lauf.extend(punkte)
breiten = sorted(max(p[0] for p in u) - min(p[0] for p in u) for u in umrisse)
strich = (breiten[-1] - breiten[0]) / 2
D = y1 - y0
ab = VERSATZ * D

# Satz mit Unterschneidung: Lage jedes Buchstabens
roh = io.BytesIO()
font.flavor = None   # HarfBuzz liest kein WOFF2, also entpackt übergeben
font.save(roh)
hfont = hb.Font(hb.Face(hb.Blob(roh.getvalue())))
puffer = hb.Buffer()
puffer.add_str(NAME)
puffer.guess_segment_properties()
hb.shape(hfont, puffer, {"kern": True, "liga": False})
namen = font.getGlyphOrder()
x = 0
gesetzt = []
for info, pos in zip(puffer.glyph_infos, puffer.glyph_positions):
    gesetzt.append((namen[info.codepoint], x + pos.x_offset))
    x += pos.x_advance + SPERRUNG
ende = x - SPERRUNG

# Bildfeld: links ragt die Scheibe über, unten ebenso; oben reicht bis zur Oberlänge des t
hoch = 0
tief = y0 - ab
for name, _ in gesetzt[1:]:
    b = BoundsPen(glyphen)
    glyphen[name].draw(b)
    if b.bounds:
        hoch = max(hoch, b.bounds[3])
        tief = min(tief, b.bounds[1])
links = x0 - ab
letzter = BoundsPen(glyphen)
glyphen[gesetzt[-1][0]].draw(letzter)
rechts = gesetzt[-1][1] + letzter.bounds[2]
B, H = rechts - links, hoch - tief

def fx(v):
    return round(v - links, 1)

def fy(v):
    return round(hoch - v, 1)

# Buchstaben nach dem o als ein Pfad
stift = SVGPathPen(glyphen, lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
for name, gx in gesetzt[1:]:
    glyphen[name].draw(TransformPen(stift, (1, 0, 0, -1, gx - links, hoch)))
schrift = stift.getCommands()

ring = {"cx": fx(x0 + D / 2), "cy": fy(y0 + D / 2), "r": round((D - strich) / 2, 1), "strich": round(strich, 1)}
scheibe = {"cx": fx(x0 + D / 2 - ab), "cy": fy(y0 + D / 2 - ab), "r": round(D / 2, 1)}

def wortmarke(tinte, scheibenfarbe):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {B:.1f} {H:.1f}" role="img" aria-label="oepnv.net">'
            f'<circle cx="{scheibe["cx"]}" cy="{scheibe["cy"]}" r="{scheibe["r"]}" fill="{scheibenfarbe}"/>'
            f'<circle cx="{ring["cx"]}" cy="{ring["cy"]}" r="{ring["r"]}" fill="none" stroke="{tinte}" stroke-width="{ring["strich"]}"/>'
            f'<path d="{schrift}" fill="{tinte}"/></svg>\n')

# Zeichen allein: quadratisches Feld, Ring oben rechts, Scheibe unten links
G = D + ab
def zeichen(tinte, scheibenfarbe, stil=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {G:.1f} {G:.1f}" role="img" aria-label="oepnv.net">{stil}'
            f'<circle cx="{D / 2:.1f}" cy="{D / 2 + ab:.1f}" r="{D / 2:.1f}" fill="{scheibenfarbe}"/>'
            f'<circle class="ring" cx="{D / 2 + ab:.1f}" cy="{D / 2:.1f}" r="{(D - strich) / 2:.1f}" fill="none" stroke="{tinte}" stroke-width="{strich:.1f}"/></svg>\n')

def schreibe(pfad, inhalt):
    ziel = os.path.join(WURZEL, pfad)
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    io.open(ziel, "w", encoding="utf-8", newline="\n").write(inhalt)
    print(pfad)

schreibe("marke/zeichen/oepnv-net.svg", wortmarke(TINTE, GELB))
schreibe("marke/zeichen/oepnv-net-dunkel.svg", wortmarke(HELL, GELB))
schreibe("marke/zeichen/oepnv-net-auf-gelb.svg", wortmarke(TINTE, WEISS))
schreibe("marke/zeichen/zeichen.svg", zeichen(TINTE, GELB))
schreibe("marke/zeichen/zeichen-dunkel.svg", zeichen(HELL, GELB))
schreibe("marke/zeichen/zeichen-auf-gelb.svg", zeichen(TINTE, WEISS))
schreibe("marke/zeichen/favicon.svg", zeichen(TINTE, GELB, "<style>@media (prefers-color-scheme: dark) { .ring { stroke: #f3f3f3 } }</style>"))
schreibe("src/lib/daten/zeichen.js",
         "// Erzeugt von werkzeug/zeichen.py aus Poppins SemiBold. Nicht von Hand ändern.\n"
         f"export const ZEICHEN = {{\n  breite: {B:.1f},\n  hoehe: {H:.1f},\n  grundlinie: {fy(0)},\n"
         f"  ring: {{ cx: {ring['cx']}, cy: {ring['cy']}, r: {ring['r']}, strich: {ring['strich']} }},\n"
         f"  scheibe: {{ cx: {scheibe['cx']}, cy: {scheibe['cy']}, r: {scheibe['r']} }},\n"
         f"  schrift: \"{schrift}\",\n"
         f"  allein: {{ feld: {G:.1f}, ring: {{ cx: {D / 2 + ab:.1f}, cy: {D / 2:.1f}, r: {(D - strich) / 2:.1f}, strich: {strich:.1f} }}, scheibe: {{ cx: {D / 2:.1f}, cy: {D / 2 + ab:.1f}, r: {D / 2:.1f} }} }},\n}};\n")
print("o: Durchmesser %.0f, Strich %.0f, Breite/Höhe %.3f" % (D, strich, (x1 - x0) / D))
