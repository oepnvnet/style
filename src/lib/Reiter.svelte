<script lang="ts" generics="W extends string | number">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Option } from "./typen.ts";

  interface Props extends HTMLAttributes<HTMLElement> {
    seiten?: (Option<W> & { href?: string })[];
    wert?: W;
    name?: string;
    onwahl?: (wert: W) => void;
  }

  /**
   * Reiter für die Seiten einer Ansicht, etwa Überblick, Reise, Zahlen.
   * seiten: Liste aus { wert, name, href? }; mit `href` wird der Reiter ein Verweis.
   * wert: die aktuelle Seite, bindbar. name: Name der Leiste für Vorleser. onwahl(wert) läuft nach jedem Wechsel.
   */
  let { seiten = [], wert = $bindable(), name = "", onwahl, ...rest }: Props = $props();

  function waehle(s: Option<W>) {
    if (s.wert === wert) return;
    wert = s.wert;
    onwahl?.(s.wert);
  }
</script>

<nav class="reiter" aria-label={name || undefined} {...rest}>
  {#each seiten as s (s.wert)}
    {#if s.href}
      <a href={s.href} aria-current={s.wert === wert ? "page" : undefined} onclick={() => waehle(s)}><span data-name={s.name}>{s.name}</span></a>
    {:else}
      <button type="button" aria-current={s.wert === wert ? "page" : undefined} onclick={() => waehle(s)}><span data-name={s.name}>{s.name}</span></button>
    {/if}
  {/each}
</nav>

<style>
  .reiter { display: flex; gap: var(--a-5); height: var(--h); }
  .reiter a, .reiter button { position: relative; height: var(--h); display: inline-flex; align-items: center; border: 0; padding: 0; background: none;
    color: var(--tinte-2); font-weight: 500; text-decoration: none; white-space: nowrap; cursor: pointer; transition: color .12s; }
  .reiter a:hover, .reiter button:hover { color: var(--tinte); }
  .reiter [aria-current] { color: var(--tinte); font-weight: 600; }
  .reiter [aria-current]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 4px; height: 3px; border-radius: 2px; background: var(--gelb); }
  /* Hält die Breite des fetten Schnitts frei, damit nichts springt, wenn die Seite wechselt */
  .reiter span { display: inline-grid; }
  .reiter span::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }
</style>
