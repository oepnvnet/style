<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    zeilen?: number;
    kopf?: boolean;
  }

  /**
   * Graue Zeilen als Platzhalter für Inhalt, der länger als eine Sekunde lädt. Ohne Schimmern, für Vorleser unsichtbar;
   * daneben gehört eine Ladelinie, die sagt, dass etwas lädt.
   * zeilen: Zahl der Textzeilen. kopf: eine breitere Zeile für die Überschrift davor.
   */
  let { zeilen = 3, kopf = false, ...rest }: Props = $props();

  // Feste Breiten, damit der Platzhalter nach Text aussieht und nicht springt; die letzte Zeile ist kurz
  const breiten = ["100%", "86%", "94%"];
  const breite = (i: number) => (zeilen > 1 && i === zeilen - 1 ? "52%" : breiten[i % breiten.length]);
</script>

<div class="geruest" aria-hidden="true" {...rest}>
  {#if kopf}<i class="kopf"></i>{/if}
  {#each { length: zeilen }, i}
    <i style:width={breite(i)}></i>
  {/each}
</div>

<style>
  .geruest { display: grid; gap: var(--a-2); width: 100%; }
  i { display: block; height: 16px; border-radius: 8px; background: var(--flaeche); }
  .kopf { width: 70%; height: 24px; border-radius: 12px; }
</style>
