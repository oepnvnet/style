<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import Symbol from "./Symbol.svelte";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    art?: "sache" | "vorsicht" | "fehler";
  }

  /**
   * Hinweis im Fluss des Textes: Symbol und Satz, ohne Kasten.
   * art: "sache" (zur Sache), "vorsicht" (Zahlen unsicher) oder "fehler" (etwas ging schief; wird vorgelesen).
   * Ein Fehler sagt, warum es scheiterte und was jetzt hilft.
   */
  let { art = "sache", children, ...rest }: Props = $props();
</script>

<div class="hinweis {art}" role={art === "fehler" ? "alert" : undefined} {...rest}>
  <span class="zeichen"><Symbol name={art === "sache" ? "info" : "warnung"} /></span>
  <div class="text">{@render children?.()}</div>
</div>

<style>
  .hinweis { display: flex; gap: var(--a-2); align-items: flex-start; max-width: 460px; line-height: 1.45; color: var(--tinte); }
  /* Mitte des Symbols auf Mitte der ersten Zeile */
  .zeichen { margin-top: calc((1.45em - 20px) / 2); }
  .text { min-width: 0; }
  .sache .zeichen { color: var(--tinte); }
  .vorsicht .zeichen { color: var(--zaeh); }
  .fehler .zeichen { color: var(--schlecht); }
</style>
