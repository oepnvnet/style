<script lang="ts">
  import type { HTMLAnchorAttributes, HTMLButtonAttributes, MouseEventHandler } from "svelte/elements";
  import Symbol from "./Symbol.svelte";

  interface Props extends Omit<HTMLAnchorAttributes & HTMLButtonAttributes, "type" | "onclick"> {
    onclick?: MouseEventHandler<HTMLElement>;
  }

  /**
   * Weg zurück zur übergeordneten Seite, steht über der Überschrift.
   * href: das Ziel; ohne `href` ist es ein Knopf, der `onclick` ruft. children: wohin es zurückgeht, etwa „Deutschland“.
   */
  let { href = "", children, onclick, ...rest }: Props = $props();
</script>

{#if href}
  <a class="zurueck" {href} {onclick} {...rest}><Symbol name="zurueck" />{@render children?.()}</a>
{:else}
  <button type="button" class="zurueck" {onclick} {...rest}><Symbol name="zurueck" />{@render children?.()}</button>
{/if}

<style>
  .zurueck { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-1); border: 0; padding: 0; background: none; color: var(--tinte-2);
    font-weight: 500; white-space: nowrap; text-decoration: none; cursor: pointer; transition: color .12s; }
  .zurueck:hover { color: var(--tinte); }
</style>
