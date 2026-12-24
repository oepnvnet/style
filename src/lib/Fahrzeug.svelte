<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import type { Fahrtstufe, Fahrzeugklasse } from "./typen.ts";
  import { halbmesser, RAND } from "./fahrzeug.ts";

  interface Props extends SVGAttributes<SVGSVGElement> {
    stufe?: Fahrtstufe;
    klasse?: Fahrzeugklasse;
    art?: string;
    gewaehlt?: boolean;
  }

  /**
   * Ein Fahrzeug, wie es auf der Karte steht: ein Punkt in der Farbe seiner Verspätung, ohne gemeldete Zeiten nur ein
   * Ring. Für Legende, Fenster und Listen neben der Karte.
   * stufe: "gut", "zaeh", "schlecht" oder "ohne" (stufeVerspaetung). klasse und art bestimmen die Größe wie auf der
   * Karte (halbmesser). gewaehlt: größer und mit dunklem Rand, wie das gewählte Fahrzeug.
   */
  let { stufe = "gut", klasse = "zug", art = "", gewaehlt = false, ...rest }: Props = $props();

  const r = $derived(halbmesser(klasse, art) * (gewaehlt ? 1.6 : 1));
  const aussen = $derived(r + RAND + (gewaehlt ? 1.5 : 0));
  const seite = $derived(Math.ceil(aussen * 2));
</script>

<svg class="fahrzeug {stufe}" class:gewaehlt width={seite} height={seite} viewBox="0 0 {seite} {seite}" aria-hidden="true" {...rest}>
  <circle class="rand" cx={seite / 2} cy={seite / 2} r={aussen} />
  {#if stufe === "ohne"}
    <circle class="ring" cx={seite / 2} cy={seite / 2} r={r - 1} />
  {:else}
    <circle class="punkt" cx={seite / 2} cy={seite / 2} r={r} />
  {/if}
</svg>

<style>
  .fahrzeug { flex: none; display: inline-block; vertical-align: middle; overflow: visible; }
  .rand { fill: var(--grund); }
  .gewaehlt .rand { fill: var(--tinte); }
  .punkt { fill: var(--f); }
  .ring { fill: var(--grund); stroke: var(--tinte-3); stroke-width: 2; }
  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }
</style>
