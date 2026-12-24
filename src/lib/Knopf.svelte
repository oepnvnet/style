<script lang="ts">
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
  import type { SymbolName } from "./symbole.ts";
  import Symbol from "./Symbol.svelte";

  interface Props extends Omit<HTMLButtonAttributes & HTMLAnchorAttributes, "type"> {
    art?: "haupt" | "zweit" | "text";
    symbol?: SymbolName | "";
    laedt?: boolean;
    type?: HTMLButtonAttributes["type"];
  }

  /**
   * art: "haupt" (gelb, höchstens einer je Ansicht), "zweit" (Rahmen) oder "text" (unterstrichen).
   * symbol: Name aus symbole.ts, steht vor dem Text.
   * laedt: zeigt den Drehring und nimmt keine Klicks an. `href` macht aus dem Knopf einen Verweis.
   */
  let { art = "haupt", symbol = "", laedt = false, disabled = false, href = "", type = "button", children, ...rest }: Props = $props();
</script>

{#if href && !disabled}
  <a class="knopf {art}" {href} aria-busy={laedt || undefined} {...rest}>
    {#if laedt}<span class="dreh"><Symbol name="laden" /></span>{:else if symbol}<Symbol name={symbol} />{/if}
    {@render children?.()}
  </a>
{:else}
  <button class="knopf {art}" {type} disabled={disabled || laedt} class:laedt aria-busy={laedt || undefined} {...rest}>
    {#if laedt}<span class="dreh"><Symbol name="laden" /></span>{:else if symbol}<Symbol name={symbol} />{/if}
    {@render children?.()}
  </button>
{/if}

<style>
  .knopf { height: var(--h); padding: 0 22px; border-radius: var(--r); border: 0; display: inline-flex; align-items: center; justify-content: center; gap: var(--a-2);
    font: inherit; font-weight: 600; white-space: nowrap; text-decoration: none; cursor: pointer; transition: background-color .12s, box-shadow .12s; }

  .haupt { background: var(--gelb); color: var(--auf-gelb); }
  .haupt:hover { background: var(--gelb-2); }

  .zweit { background: none; color: var(--tinte); box-shadow: inset 0 0 0 1.5px var(--linie-2); }
  .zweit:hover { box-shadow: inset 0 0 0 1.5px var(--tinte); }

  .text { background: none; color: var(--tinte); padding: 0 6px; text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); }
  .text:hover { text-decoration-color: var(--tinte); }

  .knopf:disabled { cursor: default; }
  .knopf:disabled:not(.laedt) { background: var(--flaeche); color: var(--tinte-3); box-shadow: none; text-decoration-color: transparent; }

  .dreh { display: block; animation: dreh .8s linear infinite; }
  @keyframes dreh { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
</style>
