<script lang="ts" generics="Z extends Balkenzeile">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Balkenzeile } from "./typen.ts";
  import Knopf from "./Knopf.svelte";
  import { prozent } from "./stufe.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    zeilen?: Z[];
    ordnung?: "absteigend" | "aufsteigend" | "gegeben";
    anzahl?: number;
    menge?: string;
    bis?: number | null;
    format?: (wert: number) => string;
    onwahl?: (zeile: Z) => void;
    breit?: boolean;
    umbruch?: boolean;
  }

  /**
   * Werte als Rangfolge: je Zeile Name, Balken ab 0 (bei Anteilen mit 100-%-Marke) und Wert direkt am Ende des Balkens.
   * Für Minuten, Anzahlen und Anteile, die keine Orte vergleichen (dafür gibt es die Rangliste).
   * zeilen: [{ name, wert, text, href, stufe }]. text: der Wert, wie er dasteht (sonst format(wert)). href: der Name
   *   führt dorthin. stufe ("gut", "zaeh", "schlecht") färbt den Balken; nur für Pünktlichkeit, sonst bleibt er grau.
   * ordnung: "absteigend" (der größte Wert oben, Vorgabe), "aufsteigend" oder "gegeben" (wie die Zeilen kommen).
   * anzahl: so viele Zeilen, bevor der Knopf „Alle … zeigen“ den Rest zeigt. menge: das Wort im Knopf („Linien“).
   * bis: der Wert am rechten Ende der Balken; Vorgabe der größte Wert, für Anteile 100. Werte unter 0 haben keinen Balken.
   * onwahl(zeile): Zeilen ohne href werden Knöpfe und melden die Wahl.
   * breit: lange Namen (Strecken „A → B“, Bahnhöfe mit Zusatz) bekommen bis zu 22 em statt 16 em.
   * umbruch: lange Namen brechen immer an Wortgrenzen um; die Eigenschaft bleibt für Aufrufer erhalten.
   */
  let { zeilen = [], ordnung = "absteigend", anzahl = 8, menge = "Einträge", bis = null, format = zahl, onwahl, breit = false, umbruch = false, ...rest }: Props = $props();

  function zahl(w: number) {
    return Number(w).toLocaleString("de-DE", { maximumFractionDigits: 1 });
  }

  let alle = $state(false);
  const gueltig = $derived(zeilen.filter((z): z is Z & { wert: number } => z && Number.isFinite(z.wert)));
  const sortiert = $derived(
    ordnung === "gegeben" ? gueltig
      : [...gueltig].sort((a, b) => (ordnung === "aufsteigend" ? a.wert - b.wert : b.wert - a.wert) || String(a.name).localeCompare(String(b.name), "de")),
  );
  const ende = $derived(bis ?? Math.max(0, ...sortiert.map((z) => z.wert)));
  const breite = (w: number) => (ende > 0 ? Math.max(0, Math.min(100, (w / ende) * 100)) : 0);
  // Eine einzelne verborgene Zeile zeigt sich selbst; der Knopf lohnt erst ab zweien
  const gekuerzt = $derived(sortiert.length > anzahl + 1);
  const sichtbar = $derived(alle || !gekuerzt ? sortiert : sortiert.slice(0, anzahl));
  const istProzent = $derived(bis === 100);
  // Reserviert rechts neben der 100-%- bzw. End-Marke genau so viel Platz, wie der längste Balkenwert braucht
  const wertCh = $derived.by(() => {
    const laengen = sichtbar.filter((z) => breite(z.wert) > 0).map((z) => String(z.text ?? format(z.wert)).length);
    const max = Math.max(4, ...laengen);
    return Math.min(15, Math.ceil(max * 0.85) + 1);
  });
</script>

<div class="balkenliste" class:breit class:umbruch class:prozent={istProzent} style:--wert-ch="{wertCh}ch" {...rest}>
  <div class="raster">
    <ul>
      {#each sichtbar as z, i (z.name + "\n" + i)}
        {@const text = z.text ?? format(z.wert)}
        {@const w = breite(z.wert)}
        <li>
          {#if z.href}
            <a class="zeile wahl" href={z.href} title={z.name}>
              <span class="name">{z.name}</span>
              <span class="spur"><span class="skala"><span class="bahn" aria-hidden="true"><i class={z.stufe ?? ""} class:leer={w <= 0} style:width="{w}%"></i></span><span class="wert">{text}</span></span></span>
            </a>
          {:else if onwahl}
            <button class="zeile wahl" type="button" onclick={() => onwahl(z)} title={z.name}>
              <span class="name">{z.name}</span>
              <span class="spur"><span class="skala"><span class="bahn" aria-hidden="true"><i class={z.stufe ?? ""} class:leer={w <= 0} style:width="{w}%"></i></span><span class="wert">{text}</span></span></span>
            </button>
          {:else}
            <div class="zeile" title={z.name}>
              <span class="name">{z.name}</span>
              <span class="spur"><span class="skala"><span class="bahn" aria-hidden="true"><i class={z.stufe ?? ""} class:leer={w <= 0} style:width="{w}%"></i></span><span class="wert">{text}</span></span></span>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if istProzent && sichtbar.length}
      <div class="achse" aria-hidden="true">
        <span class="spur"><span class="skala"><span>{prozent(0)}</span><span>{prozent(100)}</span></span></span>
      </div>
    {/if}
  </div>
  {#if gekuerzt}
    <div class="mehr"><Knopf art="text" onclick={() => (alle = !alle)}>{alle ? "Weniger zeigen" : `Alle ${sortiert.length} ${menge} zeigen`}</Knopf></div>
  {/if}
</div>

<style>
  /* Ein gemeinsames Raster für alle Zeilen und die 0-bis-100-%-Achse: kurze Namen lassen den Balken mehr Platz,
     lange brechen bei höchstens 15 em (21 em mit breit) an Wortgrenzen um */
  .balkenliste { width: 100%; font-variant-numeric: tabular-nums; --name-max: 15em; }
  .breit { --name-max: 21em; }
  .raster { display: grid; grid-template-columns: minmax(min(100%, 5.5em), max-content) minmax(120px, 1fr); column-gap: var(--a-3); }
  ul { display: contents; list-style: none; margin: 0; padding: 0; }
  li { display: contents; }
  .zeile { grid-column: 1 / -1; width: 100%; min-height: 40px; padding: var(--a-1) 0; display: grid; grid-template-columns: subgrid;
    align-items: center; border: 0; background: none; color: inherit; font: inherit; text-align: left; text-decoration: none; }
  .wahl { min-height: 44px; cursor: pointer; border-radius: var(--a-2); }
  .wahl:hover .name { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); }
  .wahl:focus-visible { outline: 2px solid var(--fokus); outline-offset: 2px; }

  .name { max-width: var(--name-max); font-weight: 500; line-height: 1.3; overflow-wrap: break-word; }
  .spur { display: block; min-width: 0; padding-right: calc(var(--wert-ch) + var(--a-2)); }
  .skala { position: relative; display: flex; align-items: center; width: 100%; min-height: 24px; border-left: 1px solid var(--linie); }
  .prozent .skala { border-right: 1px dashed var(--linie-2); }
  .bahn { display: contents; }
  .bahn i { display: block; flex: 0 0 auto; height: 8px; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--linie-2); }
  .bahn i.leer { min-width: 0; }
  .bahn i.gut { background: var(--f-gut); }
  .bahn i.zaeh { background: var(--f-zaeh); }
  .bahn i.schlecht { background: var(--f-schlecht); }
  /* Grund hinter der Zahl, damit die gestrichelte 100-%-Linie keine Ziffern schneidet */
  .wert { position: relative; z-index: 1; flex: 0 0 auto; margin-left: var(--a-2); padding: 0 3px; background: var(--grund);
    font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); white-space: nowrap; }

  .achse { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; margin-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-3); }
  .achse .spur { grid-column: 2; }
  .achse .skala { justify-content: space-between; min-height: 16px; border: 0; }

  .mehr { margin-top: var(--a-2); margin-left: -6px; }
  /* Auf schmalen Schirmen Name oben über die ganze Breite, Balken + Wert darunter über die ganze Breite */
  @media (max-width: 560px) {
    .raster { grid-template-columns: minmax(0, 1fr); }
    .zeile, .wahl { padding: var(--a-2) 0; row-gap: var(--a-1); }
    .name { max-width: none; }
    .achse .spur { grid-column: 1; }
  }
</style>
