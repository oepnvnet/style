<script lang="ts">
  import type { HTMLAnchorAttributes } from "svelte/elements";

  /** Verweis im Fließtext. href: das Ziel. children: der Text. */
  let { href, children, ...rest }: HTMLAnchorAttributes = $props();
</script>

<a class="verweis" {href} {...rest}>{@render children?.()}</a>

<style>
  .verweis { color: var(--tinte); font-weight: 500; text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px;
    text-decoration-color: var(--linie-2); transition: text-decoration-color .12s; }
  .verweis:hover { text-decoration-color: var(--tinte); }
</style>
