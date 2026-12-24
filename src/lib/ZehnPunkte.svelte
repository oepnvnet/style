<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    von: number;
    groesse?: number;
  }

  /** Ein Anteil als zehn Punkte. von: wie viele der zehn gelb sind (0 bis 10). groesse: Punkt in Pixeln. */
  let { von, groesse = 20, ...rest }: Props = $props();

  const voll = $derived(Math.max(0, Math.min(10, Math.round(von))));
</script>

<span class="zehn" role="img" aria-label="{voll} von 10" style:--g="{groesse}px" {...rest}>
  {#each Array(10) as _, i}<i class:leer={i >= voll}></i>{/each}
</span>

<style>
  .zehn { display: flex; gap: calc(var(--g) * .4); }
  i { width: var(--g); height: var(--g); border-radius: 50%; background: var(--gelb); flex: none; }
  i.leer { background: none; box-shadow: inset 0 0 0 calc(var(--g) * .1) var(--linie-2); }
</style>
