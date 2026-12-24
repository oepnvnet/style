<script lang="ts" generics="O extends Ranglistenort">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Ranglistenort } from "./typen.ts";
  import Knopf from "./Knopf.svelte";
  import { prozent, stufe } from "./stufe.ts";
  import { rangliste, ausschnitt } from "./vergleich.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    orte?: O[];
    gewaehlt?: string | null;
    onwahl?: (ort: O) => void;
    menge?: string;
  }

  /**
   * Orte oder Halte nach Pünktlichkeit als Rangliste: Platz, Name, Balken von 0 bis 100 % in der Farbe ihrer Stufe
   * (mit gemeinsamer Nulllinie und sichtbarer 100-%-Marke) und Anteil direkt am Ende des Balkens.
   * orte: [{ name, anteil }]. gewaehlt: Name des eigenen Orts, steht fett und mit seinen Nachbarn da.
   * Gezeigt werden die drei besten, der gewählte Ort mit zwei Nachbarn je Seite und die drei letzten; der Knopf darunter zeigt alle.
   * onwahl(ort) meldet die Wahl eines Orts. menge: Wort für Lücke und Knopf (Vorgabe „Orte“, z. B. „Halte“).
   */
  let { orte = [], gewaehlt = null, onwahl, menge = "Orte", ...rest }: Props = $props();

  let alle = $state(false);
  const liste = $derived(rangliste(orte));
  const zeilen = $derived(alle ? liste : ausschnitt(liste, gewaehlt));
  const gekuerzt = $derived(zeilen.length < liste.length);
  const einzahl = $derived(menge === "Halte" ? "weiterer Halt" : menge === "Orte" ? "weiterer Ort" : `weiterer Eintrag`);
  const mehrzahl = $derived(menge === "Orte" ? "weitere Orte" : `weitere ${menge}`);
</script>

<div class="rangliste" {...rest}>
  <div class="raster">
    <ol>
      {#each zeilen as z, i (z.ort?.name ?? `luecke-${i}`)}
        {#if !z.ort}
          <li class="luecke" aria-hidden="true">{z.luecke} {z.luecke === 1 ? einzahl : mehrzahl}</li>
        {:else}
          {@const ort = z.ort}
          {@const an = ort.name === gewaehlt}
          {@const w = Math.max(0, Math.min(100, z.ort.anteil))}
          <li class="ort" class:an value={z.platz} aria-current={an ? "true" : undefined}>
            {#if onwahl}
              <button class="zeile wahl" type="button" onclick={() => onwahl(ort)} aria-label={`Platz ${z.platz}: ${z.ort.name}, ${prozent(z.ort.anteil)} pünktlich`}>
                <span class="platz">{z.platz}</span>
                <span class="name">{z.ort.name}</span>
                <span class="spur"><span class="skala"><span class="bahn" aria-hidden="true"><i class={stufe(z.ort.anteil)} class:leer={w <= 0} style:width="{w}%"></i></span><span class="wert">{prozent(z.ort.anteil)}</span></span></span>
              </button>
            {:else}
              <div class="zeile">
                <span class="platz">{z.platz}</span>
                <span class="name">{z.ort.name}</span>
                <span class="spur"><span class="skala"><span class="bahn" aria-hidden="true"><i class={stufe(z.ort.anteil)} class:leer={w <= 0} style:width="{w}%"></i></span><span class="wert">{prozent(z.ort.anteil)}</span></span></span>
              </div>
            {/if}
          </li>
        {/if}
      {/each}
    </ol>
    <div class="achse" aria-hidden="true">
      <span class="spur"><span class="skala"><span>{prozent(0)}</span><span>{prozent(100)}</span></span></span>
    </div>
  </div>
  {#if liste.length > 6 && (gekuerzt || alle)}
    <div class="mehr"><Knopf art="text" onclick={() => (alle = !alle)}>{alle ? "Weniger zeigen" : `Alle ${liste.length} ${menge} zeigen`}</Knopf></div>
  {/if}
</div>

<style>
  /* Ein gemeinsames Raster für alle Zeilen und die 0-bis-100-%-Achse */
  .rangliste { width: 100%; font-variant-numeric: tabular-nums; }
  .raster { display: grid; grid-template-columns: 28px minmax(min(100%, 7em), max-content) minmax(120px, 1fr); column-gap: var(--a-3); }
  ol { display: contents; list-style: none; margin: 0; padding: 0; }
  li.ort { display: contents; }

  .zeile { grid-column: 1 / -1; width: 100%; min-height: 40px; padding: var(--a-1) 0; display: grid; grid-template-columns: subgrid; align-items: center;
    border: 0; background: none; color: inherit; font: inherit; text-align: left; }
  .wahl { min-height: 44px; cursor: pointer; border-radius: var(--a-2); }
  .wahl:hover .name { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); }

  .platz { font-size: var(--t-klein); color: var(--tinte-3); text-align: right; }
  .name { max-width: 14em; font-weight: 500; line-height: 1.3; overflow-wrap: break-word; }
  .spur { display: block; min-width: 0; padding-right: calc(6ch + var(--a-2)); }
  .skala { position: relative; display: flex; align-items: center; width: 100%; min-height: 24px;
    border-left: 1px solid var(--linie); border-right: 1px dashed var(--linie-2); }
  .bahn { display: contents; }
  .bahn i { display: block; flex: 0 0 auto; height: 8px; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--linie-2); }
  .bahn i.leer { min-width: 0; }
  .bahn i.gut { background: var(--f-gut); }
  .bahn i.zaeh { background: var(--f-zaeh); }
  .bahn i.schlecht { background: var(--f-schlecht); }
  /* Grund hinter der Zahl, damit die gestrichelte 100-%-Linie keine Ziffern schneidet */
  .wert { position: relative; z-index: 1; flex: 0 0 auto; margin-left: var(--a-2); padding: 0 3px; background: var(--grund);
    font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); white-space: nowrap; }

  .an .name, .an .wert { font-weight: 600; color: var(--tinte); }
  .an .platz { font-weight: 600; color: var(--tinte); }

  .luecke { grid-column: 2 / -1; height: 32px; display: flex; align-items: center; font-size: var(--t-klein); color: var(--tinte-3); }

  .achse { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; font-size: 12px; line-height: 16px; color: var(--tinte-3); margin-top: var(--a-1); }
  .achse .spur { grid-column: 3; }
  .achse .skala { justify-content: space-between; min-height: 16px; border: 0; }

  .mehr { margin-top: var(--a-2); margin-left: calc(28px + var(--a-3) - 6px); }

  @media (max-width: 560px) {
    .raster { grid-template-columns: 28px minmax(0, 1fr); }
    .zeile, .wahl { row-gap: var(--a-1); padding: var(--a-2) 0; }
    .name { max-width: none; }
    .spur { grid-column: 2; }
    .achse .spur { grid-column: 2; }
  }
</style>
