<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  /** Kleine Blase beim Zeigen auf einen Wert, etwa „17 Uhr: 79 % pünktlich“. Wo sie steht, bestimmt die Seite. */
  let { children, ...rest }: HTMLAttributes<HTMLSpanElement> = $props();
</script>

<span class="blase" role="tooltip" {...rest}>{@render children?.()}</span>

<style>
  .blase { display: inline-block; padding: var(--a-1) var(--a-3); border-radius: 10px; background: var(--tinte); color: var(--grund);
    font-size: var(--t-klein); line-height: 20px; font-weight: 500; white-space: nowrap; }
</style>
