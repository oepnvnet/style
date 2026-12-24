<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Fahrtstufe } from "./typen.ts";
  import Fahrzeug from "./Fahrzeug.svelte";

  /**
   * Was die Punkte auf der Karte der Fahrzeuge heißen: eine Zeile, auf schmalen Schirmen zwei.
   * Die Texte folgen stufeVerspaetung: pünktlich, 1 bis 9 Minuten später, ab 10 Minuten, ohne gemeldete Zeiten (das
   * Fahrzeug steht dann da, wo es laut Fahrplan wäre).
   */
  let { ...rest }: HTMLAttributes<HTMLUListElement> = $props();

  const EINTRAEGE: { stufe: Fahrtstufe; text: string }[] = [
    { stufe: "gut", text: "pünktlich" },
    { stufe: "zaeh", text: "bis 9 Minuten später" },
    { stufe: "schlecht", text: "10 Minuten und mehr" },
    { stufe: "ohne", text: "meldet keine Zeiten" },
  ];
</script>

<ul class="legende" {...rest}>
  {#each EINTRAEGE as e}
    <li><Fahrzeug stufe={e.stufe} klasse="zug" />{e.text}</li>
  {/each}
</ul>

<style>
  .legende { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-4); margin: 0; padding: 0; list-style: none; font-size: var(--t-klein); line-height: 20px; color: var(--tinte-2); }
  li { display: inline-flex; align-items: center; gap: var(--a-2); white-space: nowrap; }
</style>
