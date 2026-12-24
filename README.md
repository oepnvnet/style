# oepnv.net style

Marke, Farben, Schrift und Bausteine von [oepnv.net](https://oepnv.net). Die Bausteine sind Svelte 5 in TypeScript.

```bash
npm install
npm run dev     # Seite mit allen Bausteinen
npm run check   # Typen prüfen (svelte-check)
npm test        # Tests der Bausteine
npm run build   # dieselbe Seite als statische Dateien in dist/
```

## Benutzen

```bash
npm install github:oepnvnet/style
```

```svelte
<script lang="ts">
  import "@oepnvnet/style/grund.css";
  import { Knopf, Rangliste, Zeichen, ZehnPunkte } from "@oepnvnet/style";
</script>

<Zeichen />
<ZehnPunkte von={9} />
<Knopf onclick={pruefe}>Prüfen</Knopf>
<Rangliste orte={[{ name: "Köln", anteil: 88.4 }, { name: "Bonn", anteil: 91.2 }]} gewaehlt="Köln" onwahl={zumOrt} />
```

`grund.css` bringt Farben, Maße und die Schrift mit. Dunkel wird es mit `data-modus="dunkel"` am `html`-Element, ohne Angabe folgt die Seite dem Gerät.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `src/lib` | Bausteine, `grund.css`, Symbole (Lucide), Schrift |
| `src/kit` | die Seite, die alle Bausteine zeigt |
| `marke/zeichen` | Zeichen und Wortmarke als SVG |
| `marke/social` | Vorlagen für Beiträge, Story, Vorschaubild, Profilbild, Banner für Bluesky |
| `marke/entwurf` | der Entwurf der Seiten, an dem die Bausteine ausgerichtet sind |
| `werkzeug` | erzeugt Zeichen und Deutschlandkarte aus ihren Quellen |

## Regeln

- Alles Bedienbare ist 44 Pixel hoch und ganz rund. Abstände gehen in Schritten von 8.
- Gelb steht für die Marke und für die eine Hauptaktion einer Ansicht. Gelbe Formen sind rund; nur wo eine Zeichnung zeigt, was zu etwas dazukommt (`Vergleichssaeulen`), liegt Gelb auf einer Säule.
- Ausgewählt ist immer schwarz.
- Symbole kommen aus Lucide, nur über `Symbol`, 20 oder 16 Pixel groß. Ein fehlendes Symbol wird in `symbole.ts` aus Lucide ergänzt, nie selbst gezeichnet. Zeichen fremder Marken (Bluesky, Instagram) kommen unverändert aus Simple Icons.
- Farbe trägt nie allein Bedeutung: zu jeder Stufe gehört ein Wort oder eine Zahl.
- Daten werden gezeichnet, wo ein Bild mehr sagt als eine Liste.

## Lizenzen

Der Code steht unter [AGPL-3.0](LICENSE). Die Schrift Poppins steht unter der [SIL Open Font License](src/lib/schrift/OFL.txt). Die Symbole stammen aus [Lucide](https://lucide.dev) unter der [ISC-Lizenz](src/lib/LUCIDE-LICENSE.txt), die Zeichen von Bluesky und Instagram aus [Simple Icons](https://simpleicons.org) (CC0). Die Umrisse der Länder stammen aus VG2500, © GeoBasis-DE / BKG, Datenlizenz Deutschland Namensnennung 2.0.
