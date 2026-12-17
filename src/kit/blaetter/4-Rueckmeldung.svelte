<script>
  import Hinweis from "../../lib/Hinweis.svelte";
  import Kurzmeldung from "../../lib/Kurzmeldung.svelte";
  import Blase from "../../lib/Blase.svelte";
  import Fenster from "../../lib/Fenster.svelte";
  import Feld from "../../lib/Feld.svelte";
  import Knopf from "../../lib/Knopf.svelte";
  import Verweis from "../../lib/Verweis.svelte";
  import Ladelinie from "../../lib/Ladelinie.svelte";
  import Geruest from "../../lib/Geruest.svelte";
  import Leer from "../../lib/Leer.svelte";

  let teilen = $state(false);
  let eigenerText = $state("");
  let kopiert = $state(false);
  let uhr;

  function kopieren() {
    kopiert = true;
    clearTimeout(uhr);
    uhr = setTimeout(() => (kopiert = false), 1600);
  }
</script>

<h3>Hinweise</h3>
<div class="zeile satz"><span class="was">Zur Sache</span><div class="probe">
  <Hinweis>Für heute liegen Daten bis 14 Uhr vor. Der Rest kommt im Lauf des Tages.</Hinweis>
</div></div>
<div class="zeile satz"><span class="was">Vorsicht</span><div class="probe">
  <Hinweis art="vorsicht">Nur 4 von 10 Halten in Trier hatten gestern Echtzeit. Die Zahlen sind deshalb unsicher.</Hinweis>
</div></div>
<div class="zeile satz"><span class="was">Fehler</span><div class="probe">
  <Hinweis art="fehler">Die Abfahrten ließen sich nicht laden, weil der Server nicht geantwortet hat. <Verweis href="#rueckmeldung">Noch einmal versuchen</Verweis></Hinweis>
</div></div>
<div class="zeile"><span class="was">Kurzmeldung</span><div class="probe">
  <Kurzmeldung>Link kopiert</Kurzmeldung>
</div></div>
<div class="zeile blase"><span class="was">Beim Zeigen</span><div class="probe">
  <Blase>17 Uhr: 79 % pünktlich</Blase>
</div></div>

<h3>Fenster</h3>
<div class="zeile"><span class="was">Teilen</span><div class="probe">
  <Knopf art="zweit" symbol="teilen" onclick={() => (teilen = true)}>Teilen</Knopf>
</div></div>
<Fenster bind:offen={teilen} titel="Ansicht teilen" onzu={() => (kopiert = false)}>
  <p class="leise">Der Link zeigt Köln Hbf am 16. Dezember.</p>
  <Feld name="Eigener Text auf dem Vorschaubild" platzhalter="Zum Beispiel: Mein Arbeitsweg" bind:wert={eigenerText} />
  {#snippet knoepfe()}
    <Knopf art="zweit" onclick={() => (teilen = false)}>Schließen</Knopf>
    <Knopf symbol={kopiert ? "haken" : ""} onclick={kopieren}>{kopiert ? "Kopiert" : "Link kopieren"}</Knopf>
  {/snippet}
</Fenster>

<h3>Laden, leer, Fehler</h3>
<div class="zeile"><span class="was">Lädt länger als eine Sekunde</span><div class="probe hoch laden">
  <Ladelinie name="Abfahrten laden" />
  <div class="platz"><Geruest kopf zeilen={3} /></div>
</div></div>
<div class="zeile"><span class="was">Wie weit es ist</span><div class="probe breit">
  <Ladelinie name="Tag laden" anteil={0.62} />
</div></div>
<div class="zeile titel"><span class="was">Nichts da</span><div class="probe">
  <Leer titel="Für den 3. Oktober gibt es keine Aufzeichnung.">
    oepnv.net zeichnet seit dem 6. Oktober 2026 auf.
    {#snippet aktion()}<Knopf>Zum 6. Oktober</Knopf>{/snippet}
  </Leer>
</div></div>
<div class="zeile titel"><span class="was">Ganze Seite fehlt</span><div class="probe">
  <Leer fehler titel="Die Seite ließ sich nicht laden, weil die Verbindung abgebrochen ist.">
    Prüfe dein Netz und lade neu. Deine Auswahl bleibt erhalten.
    {#snippet aktion()}<Knopf onclick={() => location.reload()}>Neu laden</Knopf>{/snippet}
  </Leer>
</div></div>

<style>
  /* Grundlinie der Beschriftung links auf die erste Zeile der Probe: Text 15, Blase, Titel 18 */
  @media (min-width: 641px) {
    .satz > .was { padding-top: 3px; }
    .blase > .was { padding-top: 5.5px; }
    .titel > .was { padding-top: 5px; }
  }
  .laden { width: 100%; max-width: 640px; gap: var(--a-3); justify-items: stretch; }
  .platz { max-width: 420px; }
</style>
