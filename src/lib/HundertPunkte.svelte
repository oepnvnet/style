<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Vergleichsworte } from "./typen.ts";
  import Vergleichsschluessel from "./Vergleichsschluessel.svelte";
  import { satzHundert, vonHundert } from "./hundert.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    mit: number;
    ohne: number;
    worte: Vergleichsworte;
  }

  /**
   * Ein Anteil als hundert Punkte: grau, was auch sonst zu spät ist, gelb, was dazukommt, leere Ringe der Rest. Fallen welche
   * weg (mit kleiner als ohne), sind sie gestrichelt. Darunter steht, wie viele es je Sorte sind.
   * mit, ohne: Prozent. worte: was sonst, mehr und weniger heißen, etwa { sonst: "auch ohne Spiel", mehr: "mehr am Spieltag" }.
   * Breit stehen 20 Punkte in einer Reihe, schmal zehn.
   */
  let { mit, ohne, worte, ...rest }: Props = $props();

  const v = $derived(vonHundert({ mit, ohne }));
  const art = (i: number) => (i < Math.min(v.mit, v.sonst) ? "sonst" : i < v.mit ? "mehr" : i < v.sonst ? "weniger" : "leer");
</script>

<div class="hundert" {...rest}>
  <div class="punkte" role="img" aria-label={satzHundert({ mit, ohne })}>
    {#each Array(100) as _, i}<i class={art(i)}></i>{/each}
  </div>
  <Vergleichsschluessel {worte} zahlen={v} />
</div>

<style>
  .hundert { container-type: inline-size; display: grid; gap: var(--a-4); }
  .punkte { display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: clamp(5px, 1cqi, 12px); }
  i { aspect-ratio: 1; border-radius: 50%; }
  .sonst { background: var(--tinte-3); }
  .mehr { background: var(--gelb); }
  .weniger { border: 2px dashed var(--tinte-2); }
  .leer { box-shadow: inset 0 0 0 1.5px var(--linie); }
  @container (max-width: 560px) { .punkte { grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 7px; } }
</style>
