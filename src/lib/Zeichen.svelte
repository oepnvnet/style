<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import { ZEICHEN } from "./daten/zeichen.ts";

  interface Props extends SVGAttributes<SVGSVGElement> {
    groesse?: number;
    allein?: boolean;
    aufGelb?: boolean;
  }

  /**
   * Das Zeichen von oepnv.net. Der Ring ist der Fahrplan, die Scheibe dahinter das, was wirklich war.
   * groesse: Schriftgröße der Wortmarke in Pixeln; bei `allein` die Kantenlänge des Zeichens.
   * allein: nur Ring und Scheibe, ohne Namen. aufGelb: weiße Scheibe für gelben Grund.
   */
  let { groesse = 25, allein = false, aufGelb = false, ...rest }: Props = $props();

  const z = ZEICHEN;
  const breite = $derived(allein ? groesse : (z.breite / 1000) * groesse);
  const hoehe = $derived(allein ? groesse : (z.hoehe / 1000) * groesse);
</script>

{#if allein}
  <svg class="zeichen" class:aufGelb width={breite} height={hoehe} viewBox="0 0 {z.allein.feld} {z.allein.feld}" role="img" aria-label="oepnv.net" {...rest}>
    <circle class="scheibe" cx={z.allein.scheibe.cx} cy={z.allein.scheibe.cy} r={z.allein.scheibe.r} />
    <circle class="ring" cx={z.allein.ring.cx} cy={z.allein.ring.cy} r={z.allein.ring.r} stroke-width={z.allein.ring.strich} />
  </svg>
{:else}
  <svg class="zeichen" class:aufGelb width={breite} height={hoehe} viewBox="0 0 {z.breite} {z.hoehe}" role="img" aria-label="oepnv.net" {...rest}>
    <circle class="scheibe" cx={z.scheibe.cx} cy={z.scheibe.cy} r={z.scheibe.r} />
    <circle class="ring" cx={z.ring.cx} cy={z.ring.cy} r={z.ring.r} stroke-width={z.ring.strich} />
    <path class="schrift" d={z.schrift} />
  </svg>
{/if}

<style>
  .zeichen { display: block; flex: none; overflow: visible; }
  .scheibe { fill: var(--gelb); }
  .ring { fill: none; stroke: var(--tinte); }
  .schrift { fill: var(--tinte); }
  .aufGelb .scheibe { fill: #ffffff; }
  .aufGelb .ring { stroke: var(--auf-gelb); }
  .aufGelb .schrift { fill: var(--auf-gelb); }
</style>
