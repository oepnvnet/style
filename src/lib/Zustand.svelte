<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Stufe } from "./typen.ts";

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    stufe?: Stufe;
  }

  /** Ein Wort mit einem Punkt in der Farbe seiner Stufe. stufe: "gut", "zaeh" oder "schlecht". */
  let { stufe = "gut", children, ...rest }: Props = $props();
</script>

<span class="zustand {stufe}" {...rest}>{@render children?.()}</span>

<style>
  /* Der Punkt sitzt auf der Grundlinie, so steht er mittig zu den kleinen Buchstaben */
  .zustand { font-weight: 600; white-space: nowrap; }
  .zustand::before { content: ""; display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: currentColor; margin-right: var(--a-2); }
  .gut { color: var(--gut); }
  .zaeh { color: var(--zaeh); }
  .schlecht { color: var(--schlecht); }
</style>
