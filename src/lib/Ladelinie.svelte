<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    anteil?: number;
    name?: string;
  }

  /**
   * Dünne Linie, solange etwas lädt. anteil: 0 bis 1, wenn bekannt ist, wie weit es ist;
   * ohne anteil wandert ein Stück ruhig hin und her (bei reduzierter Bewegung steht es still).
   * name: was lädt, für Vorleser.
   */
  let { anteil = undefined, name = "Lädt", ...rest }: Props = $props();

  const bekannt = $derived(typeof anteil === "number" && Number.isFinite(anteil));
  const prozent = $derived(bekannt ? Math.round(Math.min(1, Math.max(0, anteil!)) * 100) : undefined);
</script>

<div class="ladelinie" role="progressbar" aria-label={name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={prozent} {...rest}>
  <i class:unbestimmt={!bekannt} style:width={bekannt ? `${prozent}%` : undefined}></i>
</div>

<style>
  .ladelinie { width: 100%; height: 3px; border-radius: 2px; background: var(--linie); overflow: hidden; }
  i { display: block; height: 100%; border-radius: 2px; background: var(--gelb); transition: width .2s; }
  .unbestimmt { width: 30%; animation: wandern 1.8s ease-in-out infinite alternate; }
  @keyframes wandern { from { transform: translateX(0); } to { transform: translateX(233.33%); } }
  @media (prefers-reduced-motion: reduce) {
    .unbestimmt { animation: none; transform: translateX(116.67%); }
  }
</style>
