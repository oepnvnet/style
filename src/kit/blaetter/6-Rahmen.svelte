<script lang="ts">
  import Kopf from "../../lib/Kopf.svelte";
  import Bahnhofsuhr from "../../lib/Bahnhofsuhr.svelte";
  import Linie from "../../lib/Linie.svelte";
  import Zaehler from "../../lib/Zaehler.svelte";
  import Rundknopf from "../../lib/Rundknopf.svelte";

  const HALTE = [
    { wert: "ueberblick", name: "Überblick", href: "#rahmen" },
    { wert: "reise", name: "Reise", href: "#rahmen" },
    { wert: "zahlen", name: "Zahlen", href: "#rahmen" },
  ];

  const SEITEN = [
    { wert: "ueberblick", name: "Überblick", href: "#rahmen" },
    { wert: "karte", name: "Karte", href: "#rahmen" },
    { wert: "reise", name: "Reise", href: "#rahmen" },
    { wert: "zahlen", name: "Zahlen", href: "#rahmen" },
  ];
  const MEHR = [
    { wert: "lage", name: "Lage", href: "#rahmen" },
    { wert: "erkunden", name: "Erkunden", href: "#rahmen" },
    { wert: "abfrage", name: "Abfrage", href: "#rahmen" },
    { wert: "quellcode", name: "Quellcode", href: "https://github.com/oepnvnet", extern: true },
  ];
  // Viele Einträge: was nicht in die Leiste passt, wandert nach „Mehr“
  const VIELE = [...SEITEN, { wert: "bahnhoefe", name: "Bahnhöfe", href: "#rahmen" }, { wert: "linien", name: "Linien", href: "#rahmen" },
    { wert: "zuege", name: "Züge", href: "#rahmen" }, { wert: "stoerungen", name: "Störungen", href: "#rahmen" }, { wert: "wetter", name: "Wetter", href: "#rahmen" }];

  // Beispieldaten für die Suche
  const ALLE = [
    { name: "Halte", eintraege: [
      { wert: "koeln-hbf", name: "Köln Hbf", zusatz: "Köln" },
      { wert: "koblenz-hbf", name: "Koblenz Hbf", zusatz: "Koblenz" },
    ] },
    { name: "Orte", eintraege: [{ wert: "koeln", name: "Köln", zusatz: "Nordrhein-Westfalen" }, { wert: "koblenz", name: "Koblenz", zusatz: "Rheinland-Pfalz" }] },
    { name: "Linien", eintraege: [{ wert: "re-5", name: "RE 5", zusatz: "Wesel nach Koblenz" }] },
    { name: "Züge", eintraege: [{ wert: "ice-123", name: "ICE 123", zusatz: "Amsterdam nach Frankfurt" }] },
  ];
  let text = $state("");
  const gruppen = $derived(text.trim() ? ALLE.map((g) => ({ ...g, eintraege: g.eintraege.filter((e) => e.name.toLowerCase().includes(text.trim().toLowerCase())) })).filter((g) => g.eintraege.length) : []);
</script>

{#snippet teilen()}<Rundknopf symbol="teilen" titel="Ansicht teilen" />{/snippet}

<h3>Kopf</h3>
<div class="zeile voll" id="kopf"><span class="was">Seiten, Mehr, Suche</span><div class="probe breit-ganz">
  <div class="rahmen"><Kopf eintraege={SEITEN} mehr={MEHR} aktuell="reise" {gruppen} onsuche={(t) => (text = t)} hinweis="Nichts gefunden." knoepfe={teilen} /></div>
</div></div>
<div class="zeile voll" id="kopf-mehr"><span class="was">Aktuelle Seite unter Mehr</span><div class="probe breit-ganz">
  <div class="rahmen"><Kopf eintraege={SEITEN} mehr={MEHR} aktuell="erkunden" knoepfe={teilen} /></div>
</div></div>
<div class="zeile voll" id="kopf-viele"><span class="was">Viele Einträge</span><div class="probe breit-ganz">
  <div class="rahmen"><Kopf eintraege={VIELE} mehr={MEHR} aktuell="zahlen" knoepfe={teilen} /></div>
</div></div>

<h3>Fuß</h3>
<div class="zeile" id="fuss-linie"><span class="was">Die Seiten als Linie</span><div class="probe breit">
  <footer class="fuss"><Linie halte={HALTE} aktuell="reise">{#snippet ende()}<Bahnhofsuhr />{/snippet}</Linie>
    <p class="stand"><b><Zaehler wert={4243417000} rate={3557} /></b> Datenpunkte seit dem 6. Oktober 2026.</p></footer>
</div></div>

<style>
  /* Der Kopf braucht die ganze Breite: die Beschriftung steht darüber */
  .zeile.voll { grid-template-columns: minmax(0, 1fr); }
  .zeile.voll > .was { padding-top: 0; }
  .breit-ganz { display: block; }
  .rahmen { border-bottom: 1px solid var(--linie); }
  /* Wie im Fuß der Seiten: ein leicht abgesetzter Grund, die Ringe nehmen ihn als Füllung */
  .fuss { --linie-grund: color-mix(in srgb, var(--flaeche) 60%, var(--grund)); background: var(--linie-grund); padding: var(--a-6) var(--a-5) var(--a-5); }
  .breit { max-width: 1180px; }
  .stand { margin-top: var(--a-4); font-size: var(--t-klein); line-height: 1.6; color: var(--tinte-2); }
  .stand b { color: var(--tinte); }
</style>
