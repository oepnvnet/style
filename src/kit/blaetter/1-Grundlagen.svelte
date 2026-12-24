<script lang="ts">
  import Zeichen from "../../lib/Zeichen.svelte";
  import Symbol from "../../lib/Symbol.svelte";
  import { SYMBOLE, type SymbolName } from "../../lib/symbole.ts";

  const farben = [
    ["Gelb", "--gelb"], ["Tinte", "--tinte"], ["Tinte 2", "--tinte-2"], ["Tinte 3", "--tinte-3"], ["Linie", "--linie-2"], ["Fläche", "--flaeche"], ["Grund", "--grund"],
    ["Pünktlich", "--f-gut"], ["Später", "--f-zaeh"], ["Ausgefallen", "--f-schlecht"],
  ];
  const namen: Partial<Record<string, string>> = { suche: "Suche", zurueck: "Zurück", weiter: "Weiter", unten: "Aufklappen", zu: "Schließen", haken: "Erledigt", plus: "Hinzufügen", teilen: "Teilen", kalender: "Datum", uhr: "Zeit",
    filter: "Filter", info: "Hinweis", warnung: "Vorsicht", aufzug: "Aufzug", rolltreppe: "Rolltreppe", sonne: "Hell", mond: "Dunkel", laden: "Lädt" };

  // Die Werte stehen in grund.css; hier werden sie nur abgelesen, damit die Seite nie etwas anderes zeigt als gilt
  let werte = $state<Record<string, string>>({});
  $effect(() => {
    const lies = () => {
      const stil = getComputedStyle(document.documentElement);
      werte = Object.fromEntries(farben.map(([, v]) => [v, stil.getPropertyValue(v).trim()]));
    };
    lies();
    const waechter = new MutationObserver(lies);
    waechter.observe(document.documentElement, { attributes: true, attributeFilter: ["data-modus"] });
    return () => waechter.disconnect();
  });
</script>

<h3>Zeichen</h3>
<div class="zeichen">
  <div><Zeichen groesse={56} /></div>
  <div class="gelb"><Zeichen groesse={56} aufGelb /></div>
  <div class="klein"><Zeichen allein groesse={96} /><Zeichen allein groesse={48} /><Zeichen allein groesse={32} /><Zeichen allein groesse={16} /></div>
</div>

<h3>Farben</h3>
<div class="farben">
  {#each farben as [name, v]}
    <span class="farbe"><i style="background:var({v})"></i>{name}<code>{werte[v]}</code></span>
  {/each}
</div>

<h3>Schrift</h3>
<div class="stufe"><span>Aussage</span><h1>9 von 10 Halten waren pünktlich.</h1></div>
<div class="stufe"><span>Überschrift, 26</span><h2>Wann fahre ich am besten los?</h2></div>
<div class="stufe"><span>Abschnitt, 18</span><h3>Am Nachmittag wurde es zäh, um 17 Uhr am meisten</h3></div>
<div class="stufe"><span>Lesetext, 17</span><p class="lesen"><b>16,2 Millionen</b> Halte hatten Echtzeit. Im Mittel kamen Bus und Bahn <b>1,8 Minuten</b> später an.</p></div>
<div class="stufe"><span>Text, 15</span><p>14:09 RE 5 nach Koblenz Hbf, Gleis 9</p></div>
<div class="stufe"><span>Klein, 13</span><p class="klein-text">Gleis 9, 6 Minuten später</p></div>

<h3>Formen</h3>
<div class="formen">
  <span><i style="width:132px;height:44px;border-radius:22px"></i>Bedienen: 44 hoch, ganz rund</span>
  <span><i style="width:132px;height:72px;border-radius:16px"></i>Ebenen: 16</span>
  <span><i style="width:32px;height:72px;border-radius:3px 3px 0 0"></i>Säulen: 3</span>
  <span><i style="width:72px;height:72px;border-radius:50%;background:var(--gelb)"></i>Gelb: immer rund</span>
</div>

<h3>Symbole</h3>
<div class="symbole">
  {#each Object.keys(SYMBOLE) as SymbolName[] as name}
    <span><Symbol {name} />{namen[name] ?? name}<Symbol {name} groesse="klein" /></span>
  {/each}
</div>
<p class="herkunft">Aus Lucide, ISC-Lizenz, die Zeichen fremder Marken aus Simple Icons. 20 Pixel neben Text und in Knöpfen, 16 in dichten Zeilen.</p>

<style>
  .zeichen { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--a-4); }
  .zeichen > div { min-height: 168px; display: grid; place-items: center; border-radius: var(--r-ebene); box-shadow: inset 0 0 0 1px var(--linie); padding: var(--a-5); }
  .zeichen .gelb { background: var(--gelb); box-shadow: none; }
  .zeichen .klein { display: flex; align-items: flex-end; justify-content: center; gap: var(--a-5); }
  @media (max-width: 760px) { .zeichen { grid-template-columns: minmax(0, 1fr); } }

  .farben { display: flex; flex-wrap: wrap; gap: var(--a-4) var(--a-5); }
  .farbe { display: grid; justify-items: start; gap: var(--a-1); font-size: 12px; line-height: 1.3; width: 80px; }
  .farbe i { width: 56px; height: 56px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--linie); margin-bottom: var(--a-1); }
  .farbe code { font: inherit; color: var(--tinte-2); }

  .stufe { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: var(--a-5); align-items: baseline; padding: var(--a-2) 0; }
  .stufe span { font-size: var(--t-klein); color: var(--tinte-2); }
  .lesen { font-size: var(--t-lesen); line-height: 1.5; color: var(--tinte-2); }
  .lesen b { color: var(--tinte); font-weight: 600; }
  .klein-text { font-size: var(--t-klein); color: var(--tinte-2); }
  @media (max-width: 640px) { .stufe { grid-template-columns: minmax(0, 1fr); gap: 0; } }

  .formen { display: flex; flex-wrap: wrap; gap: var(--a-6); align-items: flex-end; font-size: 12px; color: var(--tinte-2); }
  .formen span { display: grid; gap: var(--a-2); justify-items: start; }
  .formen i { display: block; background: var(--flaeche); }

  .symbole { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0 var(--a-5); }
  .symbole span { height: var(--h); display: grid; grid-template-columns: 20px minmax(0, 1fr) 16px; align-items: center; gap: var(--a-3); color: var(--tinte-2); }
  .symbole span :global(svg) { color: var(--tinte); }
  .herkunft { margin-top: var(--a-3); font-size: var(--t-klein); color: var(--tinte-2); }
</style>
