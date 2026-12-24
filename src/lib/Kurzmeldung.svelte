<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import Symbol from "./Symbol.svelte";

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    sichtbar?: boolean;
  }

  /**
   * Kurze Bestätigung wie „Link kopiert“. Nur die Form; wo sie steht, bestimmt die Seite.
   * sichtbar: zeigt oder versteckt die Meldung. Die Kurzmeldung bleibt eingebunden und nur `sichtbar` wechselt,
   * dann lesen Vorleser sie vor.
   */
  let { sichtbar = true, children, ...rest }: Props = $props();
</script>

<span class="raum" role="status" {...rest}>
  {#if sichtbar}
    <span class="kurz"><Symbol name="haken" />{@render children?.()}</span>
  {/if}
</span>

<style>
  .raum { display: inline-flex; }
  .kurz { display: inline-flex; align-items: center; gap: var(--a-2); height: var(--h); padding: 0 20px 0 var(--a-4); border-radius: var(--r);
    background: var(--tinte); color: var(--grund); font-weight: 500; white-space: nowrap; }
</style>
