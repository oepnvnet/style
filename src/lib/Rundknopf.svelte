<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import type { SymbolName } from "./symbole.ts";
  import Symbol from "./Symbol.svelte";

  interface Props extends HTMLButtonAttributes {
    symbol: SymbolName;
    titel: string;
  }

  /**
   * Runder Knopf nur mit Symbol.
   * symbol: Name aus symbole.ts. titel: Pflicht, nennt den Knopf für Vorleser und erscheint beim Zeigen.
   */
  let { symbol, titel, disabled = false, type = "button", ...rest }: Props = $props();
</script>

<button class="rundknopf" {type} {disabled} aria-label={titel} title={titel} {...rest}>
  <Symbol name={symbol} />
</button>

<style>
  .rundknopf { width: var(--h); height: var(--h); flex: none; border-radius: 50%; border: 0; padding: 0; background: none; color: var(--tinte);
    display: inline-grid; place-items: center; cursor: pointer; transition: background-color .12s; }
  .rundknopf:hover:not(:disabled) { background: var(--flaeche); }
  .rundknopf:disabled { color: var(--tinte-3); cursor: default; }
</style>
