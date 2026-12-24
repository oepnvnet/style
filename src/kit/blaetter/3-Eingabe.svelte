<script lang="ts">
  import Feld from "../../lib/Feld.svelte";
  import Liste from "../../lib/Liste.svelte";
  import Suche from "../../lib/Suche.svelte";
  import Datumswahl from "../../lib/Datumswahl.svelte";
  import Zeitfenster from "../../lib/Zeitfenster.svelte";

  let von = $state("");
  let ziel = $state("Koblentz");
  let wann = $state("frueh");
  let tag = $state("2026-12-16");
  let ab = $state(6);
  let bisStunde = $state(9);
  let tagVon = $state("2026-12-01");
  let tagBis = $state("2026-12-16");
  // Die Aufzeichnung beginnt am 6. Oktober 2026; zum Zeigen fehlt ein Tag ohne Daten
  const mitDaten = (t: string) => t !== "2026-11-29";

  const zeiten = [
    { wert: "frueh", name: "Werktags, 6 bis 9 Uhr" },
    { wert: "spaet", name: "Werktags, 15 bis 19 Uhr" },
    { wert: "wochenende", name: "Am Wochenende" },
  ];

  interface Eintrag { wert: string; name: string; zusatz: string; ueber?: string }
  // Beispieldaten; `ueber` nennt Halte, über die eine Linie fährt, damit „kobl“ auch die RB 26 findet
  const alle: { name: string; eintraege: Eintrag[] }[] = [
    { name: "Bahnhöfe", eintraege: [
      { wert: "koblenz-hbf", name: "Koblenz Hbf", zusatz: "Rheinland-Pfalz" },
      { wert: "koblenz-stadtmitte", name: "Koblenz Stadtmitte", zusatz: "Rheinland-Pfalz" },
      { wert: "koeln-hbf", name: "Köln Hbf", zusatz: "Nordrhein-Westfalen" },
    ] },
    { name: "Linien", eintraege: [
      { wert: "re-5", name: "RE 5", zusatz: "Wesel nach Koblenz" },
      { wert: "rb-26", name: "RB 26", zusatz: "Köln nach Mainz", ueber: "Bonn Koblenz" },
    ] },
  ];

  let text = $state("kobl");
  let offen = $state(true);
  let gewaehlt = $state<Eintrag | null>(null);
  const passt = (e: Eintrag, t: string) => [e.name, e.zusatz, e.ueber].join(" ").toLowerCase().includes(t.trim().toLowerCase());
  const gruppen = $derived(alle.map((g) => ({ ...g, eintraege: g.eintraege.filter((e) => passt(e, text)) })).filter((g) => g.eintraege.length));
</script>

<h3>Felder</h3>
<div class="zeile mit-name"><span class="was">Feld</span><div class="probe">
  <div class="felder">
    <Feld name="Von" platzhalter="Bahnhof oder Haltestelle" bind:wert={von} />
    <Feld name="Von" wert="Köln Hbf" />
    <Feld name="Von" wert="Köln Hbf" symbol="suche" />
  </div>
</div></div>
<div class="zeile mit-name"><span class="was">Fehler und gesperrt</span><div class="probe">
  <div class="felder mit-fehler">
    <Feld name="Nach" bind:wert={ziel} fehler={ziel === "Koblentz" ? "Diesen Halt kenne ich nicht. Wähle einen Vorschlag aus der Liste." : ""} />
    <Feld name="Wann" wert="Werktags, 6 bis 9 Uhr" disabled />
  </div>
</div></div>
<div class="zeile mit-name"><span class="was">Liste</span><div class="probe">
  <div class="felder">
    <Liste name="Wann" optionen={zeiten} bind:wert={wann} />
    <Liste name="Wann" optionen={zeiten} wert="frueh" disabled />
  </div>
</div></div>

<h3>Datum</h3>
<div class="zeile mit-name"><span class="was">Datumswahl</span><div class="probe">
  <div class="felder">
    <Datumswahl name="Tag" bind:wert={tag} min="2026-10-06" max="2026-12-17" moeglich={mitDaten} />
    <div class="breit"><Datumswahl name="Zeitraum" bereich bind:von={tagVon} bind:bis={tagBis} min="2026-10-06" max="2026-12-17" moeglich={mitDaten} /></div>
  </div>
</div></div>

<h3>Zeitfenster</h3>
<div class="zeile mit-name"><span class="was">Zeitfenster</span><div class="probe">
  <div class="felder">
    <Zeitfenster name="Abfahrt" bind:von={ab} bind:bis={bisStunde} />
    <Zeitfenster name="Abfahrt" von={0} bis={24} disabled />
  </div>
</div></div>

<h3>Suche</h3>
<div class="zeile"><span class="was">Suche mit Vorschlägen</span><div class="probe">
  <div class="suche">
    <Suche name="Ort, Linie oder Verbund" platzhalter="Ort, Linie oder Verbund" bind:wert={text} bind:offen {gruppen}
      onwahl={(e) => (gewaehlt = e)} onsuche={() => (gewaehlt = null)} />
    {#if gewaehlt}<p class="zu">Gewählt: {gewaehlt.name}</p>{/if}
  </div>
</div></div>

<style>
  /* Grundlinie der Beschriftung links auf die Grundlinie des Feldnamens */
  @media (min-width: 641px) { .mit-name > .was { padding-top: 1.5px; } }
  .felder { display: grid; grid-template-columns: repeat(3, 240px); gap: var(--a-4); align-items: start; }
  .mit-fehler { padding-bottom: var(--a-6); }
  .breit { grid-column: span 2; max-width: 296px; }
  @media (max-width: 640px) { .breit { grid-column: auto; max-width: none; } }
  .suche { width: 100%; max-width: 384px; min-height: 288px; }
  .suche .zu { margin: var(--a-3) 0 0 var(--a-4); }
  @media (max-width: 900px) { .felder { grid-template-columns: repeat(2, 240px); } }
  @media (max-width: 640px) { .felder { grid-template-columns: minmax(0, 1fr); width: 100%; } }
</style>
