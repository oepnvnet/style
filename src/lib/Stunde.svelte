<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    stunde: number | string;
    klein?: boolean;
  }

  /**
   * Die gelbe Stundenscheibe der Abfahrtstafel. stunde: 0 bis 23. klein: 48 statt 64 Pixel, für Telefone.
   * Am Rand steht leise ein Zifferblatt; der Strich der Stunde ist länger und dunkel, wie die Spitze des Stundenzeigers.
   */
  let { stunde, klein = false, ...rest }: Props = $props();

  const STRICHE = Array.from({ length: 12 }, (_, i) => i * 30);
  const winkel = $derived((((Number(stunde) % 12) + 12) % 12) * 30);
</script>

<span class="stunde" class:klein {...rest}>
  <svg class="blatt" viewBox="0 0 64 64" aria-hidden="true">
    {#each STRICHE as w (w)}
      {#if w !== winkel}<line class="strich" x1="32" y1="3.5" x2="32" y2="6.5" transform="rotate({w} 32 32)" />{/if}
    {/each}
    <line class="zeiger" x1="32" y1="3.5" x2="32" y2="10" transform="rotate({winkel} 32 32)" />
  </svg>{stunde}<span class="still">{" Uhr"}</span></span>

<style>
  .stunde { width: 64px; height: 64px; border-radius: 50%; background: var(--gelb); color: var(--auf-gelb); display: grid; place-items: center; flex: none; position: relative;
    font-size: 26px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
  .blatt { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: var(--auf-gelb); stroke-linecap: round; pointer-events: none; }
  .strich { stroke-width: 1.5; opacity: .28; }
  .zeiger { stroke-width: 2.5; }
  .klein { width: 48px; height: 48px; font-size: 21px; }
  /* nur für Vorleser */
  .still { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
