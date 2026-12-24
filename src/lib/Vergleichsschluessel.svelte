<script lang="ts">
  import type { Vergleichsworte } from "./typen.ts";

  interface Props {
    worte: Vergleichsworte;
    zahlen?: { sonst: number; mehr: number; weniger: number } | null;
    mehr?: boolean;
    weniger?: boolean;
  }

  /**
   * Was grau, gelb und gestrichelt in den Zeichnungen „mit und ohne“ heißen. zahlen: stehen vor den Worten, dann fehlen
   * Teile mit 0. Ohne Zahlen sagen mehr und weniger, welche Zeichen im Bild vorkommen.
   */
  let { worte, zahlen = null, mehr = false, weniger = false }: Props = $props();
</script>

<p class="schluessel">
  {#if !zahlen || zahlen.sonst > zahlen.weniger}<span><i class="sonst"></i>{zahlen ? `${zahlen.sonst - zahlen.weniger} ` : ""}{worte.sonst}</span>{/if}
  {#if zahlen ? zahlen.mehr : mehr}<span><i class="mehr"></i>{zahlen ? `${zahlen.mehr} ` : ""}{worte.mehr}</span>{/if}
  {#if zahlen ? zahlen.weniger : weniger}<span><i class="weniger"></i>{zahlen ? `${zahlen.weniger} ` : ""}{worte.weniger}</span>{/if}
</p>

<style>
  .schluessel { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-5); font-size: var(--t-text); line-height: 24px; }
  span { display: inline-flex; align-items: center; gap: var(--a-2); }
  i { flex: none; width: 14px; height: 14px; border-radius: 50%; }
  .sonst { background: var(--tinte-3); }
  .mehr { background: var(--gelb); }
  .weniger { border: 2px dashed var(--tinte-2); }
</style>
