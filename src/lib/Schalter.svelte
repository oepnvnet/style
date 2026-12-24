<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";

  interface Props extends HTMLButtonAttributes {
    an?: boolean;
    onwechsel?: (an: boolean) => void;
  }

  /**
   * Schalter für An und Aus, wirkt sofort.
   * an: der Zustand, bindbar. children: die Beschriftung. onwechsel(an) läuft nach jedem Umschalten.
   */
  let { an = $bindable(false), disabled = false, children, onwechsel, onclick, ...rest }: Props = $props();

  function wechsle(e: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    an = !an;
    onwechsel?.(an);
    onclick?.(e);
  }
</script>

<button type="button" class="schalter" role="switch" {...rest} aria-checked={an} {disabled} onclick={wechsle}>
  <i aria-hidden="true"></i>
  {@render children?.()}
</button>

<style>
  .schalter { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-2); border: 0; padding: 0; background: none; color: var(--tinte);
    font-weight: 500; white-space: nowrap; cursor: pointer; }
  i { position: relative; flex: none; width: 46px; height: 28px; border-radius: 14px; background: var(--linie-2); transition: background-color .15s; }
  /* Der Knauf bleibt in beiden Modi hell, solange der Schalter aus ist */
  i::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: light-dark(var(--grund), var(--tinte));
    transition: transform .15s, background-color .15s; }
  [aria-checked="true"] i { background: var(--tinte); }
  [aria-checked="true"] i::after { transform: translateX(18px); background: var(--grund); }

  .schalter:disabled { color: var(--tinte-3); cursor: default; }
  .schalter:disabled i { background: var(--linie); }
  .schalter:disabled i::after { background: light-dark(var(--grund), var(--tinte-3)); }
  .schalter:disabled[aria-checked="true"] i { background: var(--tinte-3); }
  .schalter:disabled[aria-checked="true"] i::after { background: var(--grund); }
  @media (prefers-reduced-motion: reduce) { i, i::after { transition: none; } }
</style>
