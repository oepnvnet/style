<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    titel: string;
    fehler?: boolean;
    aktion?: Snippet;
  }

  /**
   * Für einen ganzen Bereich, wenn nichts da ist oder nichts geladen werden konnte.
   * titel: ein Satz, was fehlt und warum. children: ein leiserer Satz, was jetzt geht. aktion: ein Knopf, der weiterhilft.
   * fehler: es ging etwas schief; dann wird der Bereich vorgelesen, sobald er erscheint.
   */
  let { titel, fehler = false, children, aktion, ...rest }: Props = $props();
</script>

<div class="leer" role={fehler ? "alert" : undefined} {...rest}>
  <p class="titel">{titel}</p>
  {#if children}<div class="text">{@render children()}</div>{/if}
  {#if aktion}<div class="aktion">{@render aktion()}</div>{/if}
</div>

<style>
  .leer { display: grid; gap: var(--a-2); justify-items: start; max-width: 440px; }
  .titel { font-size: var(--t-abschnitt); line-height: 1.3; font-weight: 600; letter-spacing: -.01em; text-wrap: balance; }
  .text { color: var(--tinte-2); }
  .aktion { display: flex; flex-wrap: wrap; gap: var(--a-2); margin-top: var(--a-2); }
</style>
