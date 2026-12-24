<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import Symbol from "./Symbol.svelte";

  interface Props extends HTMLInputAttributes {
    an?: boolean;
  }

  /**
   * Kästchen mit Beschriftung, für „mehrere von vielen“.
   * an: angehakt, bindbar. children: die Beschriftung. Weitere Angaben wie `name` oder `onchange` gehen an das Kästchen.
   */
  let { an = $bindable(false), disabled = false, children, ...rest }: Props = $props();
</script>

<label class="haken" class:gesperrt={disabled}>
  <span class="kaestchen">
    <input type="checkbox" bind:checked={an} {disabled} {...rest} />
    <Symbol name="haken" groesse="klein" />
  </span>
  {@render children?.()}
</label>

<style>
  .haken { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-2); font-weight: 500; white-space: nowrap; cursor: pointer; }
  input { appearance: none; flex: none; width: 22px; height: 22px; margin: 0; border: 1.5px solid var(--linie-2); border-radius: 7px; background: none;
    cursor: pointer; transition: background-color .12s, border-color .12s; }
  input:checked { background: var(--tinte); border-color: var(--tinte); }
  /* Kästchen und Haken liegen übereinander; der Haken lässt Klicks durch */
  .kaestchen { display: grid; flex: none; }
  .kaestchen > :global(*) { grid-area: 1 / 1; }
  .kaestchen :global(.symbol) { place-self: center; color: var(--grund); pointer-events: none; visibility: hidden; }
  input:checked + :global(.symbol) { visibility: visible; }

  .gesperrt { color: var(--tinte-3); cursor: default; }
  .gesperrt input { border-color: var(--linie); cursor: default; }
  .gesperrt input:checked { background: var(--tinte-3); border-color: var(--tinte-3); }
</style>
