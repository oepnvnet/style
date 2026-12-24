<script lang="ts">
  import Knopf from "../../lib/Knopf.svelte";
  import Rundknopf from "../../lib/Rundknopf.svelte";
  import Wahl from "../../lib/Wahl.svelte";
  import Datumswahl from "../../lib/Datumswahl.svelte";
  import Reiter from "../../lib/Reiter.svelte";
  import Schalter from "../../lib/Schalter.svelte";
  import Haken from "../../lib/Haken.svelte";
  import Punktwahl from "../../lib/Punktwahl.svelte";
  import Regler from "../../lib/Regler.svelte";
  import Verweis from "../../lib/Verweis.svelte";
  import Zurueck from "../../lib/Zurueck.svelte";

  const tage = [{ wert: "gestern", name: "Gestern" }, { wert: "heute", name: "Heute" }, { wert: "datum", name: "Datum" }];
  const seiten = [{ wert: "ueberblick", name: "Überblick" }, { wert: "reise", name: "Reise" }, { wert: "zahlen", name: "Zahlen" }];

  let tagKurz = $state("gestern");
  let tag = $state("gestern");
  let lageTag = $state("heute");
  let anderer = $state("");
  let wissen = $state("ist");
  let seite = $state("ueberblick");
  let fern = $state(true);
  let busse = $state(false);
  let ice = $state(true);
  let regio = $state(true);
  let sbahn = $state(false);
  let wann = $state("werktags");
  let minuten = $state(5);
</script>

<h3>Ein Maß</h3>
<div class="zeile">
  <span class="was">Alles Bedienbare ist 44 hoch</span>
  <div class="probe mass">
    <Knopf>Prüfen</Knopf>
    <Wahl optionen={tage.slice(0, 2)} bind:wert={tagKurz} name="Tag" />
    <Rundknopf symbol="teilen" titel="Teilen" />
  </div>
</div>

<h3>Knöpfe</h3>
<div class="zeile">
  <span class="was">Hauptknopf</span>
  <div class="probe"><Knopf>Prüfen</Knopf><Knopf laedt>Prüft</Knopf><Knopf disabled>Prüfen</Knopf></div>
</div>
<div class="zeile">
  <span class="was">Zweitknopf</span>
  <div class="probe"><Knopf art="zweit">Später</Knopf><Knopf art="zweit" symbol="teilen">Teilen</Knopf><Knopf art="zweit" disabled>Später</Knopf></div>
</div>
<div class="zeile">
  <span class="was">Textknopf</span>
  <div class="probe"><Knopf art="text">Alle 72 Orte zeigen</Knopf></div>
</div>
<div class="zeile">
  <span class="was">Symbolknopf</span>
  <div class="probe"><Rundknopf symbol="teilen" titel="Teilen" /><Rundknopf symbol="zu" titel="Schließen" /><Rundknopf symbol="plus" titel="Hinzufügen" disabled /></div>
</div>

<h3>Auswahl</h3>
<div class="zeile">
  <span class="was">Eine von wenigen</span>
  <div class="probe"><Wahl optionen={tage} bind:wert={tag} name="Tag" /></div>
</div>
<div class="zeile" id="wahl-lage">
  <span class="was">Neben einem Feld</span>
  <div class="probe wahlen">
    <div class="neben">
      <Wahl optionen={tage.slice(0, 2).map((t) => ({ ...t }))} bind:wert={lageTag} name="Tag" onwahl={() => (anderer = "")} />
      <div class="feld"><Datumswahl bind:wert={anderer} platzhalter="Anderer Tag" min="2026-10-06" max="2026-12-17" onwahl={() => (lageTag = "")} /></div>
    </div>
    <Wahl optionen={[{ wert: "ist", name: "Was geschah" }, { wert: "stand", name: "Wie damals bekannt" }]} bind:wert={wissen} name="Wissen" />
  </div>
</div>
<div class="zeile">
  <span class="was">Seiten</span>
  <div class="probe"><Reiter {seiten} bind:wert={seite} name="Seiten" /></div>
</div>
<div class="zeile">
  <span class="was">An und aus</span>
  <div class="probe">
    <Schalter bind:an={fern}>Fernverkehr zeigen</Schalter>
    <Schalter bind:an={busse}>Busse zeigen</Schalter>
    <Schalter disabled>Fähren zeigen</Schalter>
  </div>
</div>
<div class="zeile">
  <span class="was">Mehrere</span>
  <div class="probe">
    <Haken bind:an={ice}>ICE und IC</Haken>
    <Haken bind:an={regio}>Regionalverkehr</Haken>
    <Haken bind:an={sbahn}>S-Bahn</Haken>
    <Haken an disabled>Fernbusse</Haken>
  </div>
</div>
<div class="zeile">
  <span class="was">Eine von mehreren</span>
  <div class="probe">
    <Punktwahl bind:gruppe={wann} wert="werktags" name="tage">Werktags</Punktwahl>
    <Punktwahl bind:gruppe={wann} wert="wochenende" name="tage">Am Wochenende</Punktwahl>
    <Punktwahl bind:gruppe={wann} wert="feiertags" name="tage" disabled>Feiertags</Punktwahl>
  </div>
</div>
<div class="zeile">
  <span class="was am-text">Wert</span>
  <div class="probe">
    <div class="regler"><Regler bind:wert={minuten} min={0} max={15}>Pünktlich bis <b>{minuten}</b> Minuten später</Regler></div>
  </div>
</div>

<h3>Verweise</h3>
<div class="zeile">
  <span class="was">Im Text</span>
  <div class="probe"><span class="satz">Die Zahlen stammen aus <Verweis href="#bedienen">17 Quellen</Verweis>.</span></div>
</div>
<div class="zeile">
  <span class="was">Zurück</span>
  <div class="probe"><Zurueck href="#bedienen">Deutschland</Zurueck></div>
</div>

<style>
  /* Zwei Linien zeigen, dass alles in der Zeile dieselbe Höhe hat */
  .mass { position: relative; flex-wrap: nowrap; }
  @media (max-width: 400px) { .mass { flex-wrap: wrap; } .mass::before, .mass::after { display: none; } }
  .mass::before, .mass::after { content: ""; position: absolute; left: calc(-1 * var(--a-2)); right: calc(-1 * var(--a-2)); height: 1px; background: var(--schlecht); opacity: .45; }
  .mass::before { top: 0; }
  .mass::after { bottom: 0; }
  /* Die Beschriftung links steht auf einer Grundlinie mit der Beschriftung des Reglers */
  @media (min-width: 641px) { .was.am-text { padding-top: 3px; } }
  .satz { padding: calc((var(--h) - 1.45em) / 2) 0; }
  .regler { width: 272px; max-width: 100%; }
  .wahlen { display: grid; justify-items: start; gap: var(--a-3); min-width: 0; }
  .neben { display: flex; flex-wrap: wrap; gap: var(--a-2); max-width: 100%; }
  .feld { width: 190px; }
  b { font-weight: 600; }
</style>
