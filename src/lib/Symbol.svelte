<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import { SYMBOLE, GROESSEN, STRICH, type SymbolName } from "./symbole.ts";

  interface Props extends SVGAttributes<SVGSVGElement> {
    name: SymbolName;
    groesse?: 20 | 16 | "normal" | "klein";
    titel?: string;
  }

  /**
   * Das eine Symbol von oepnv.net, aus Lucide. name: ein Schlüssel aus symbole.ts, ein unbekannter Name wirft einen Fehler.
   * groesse: 20 (Vorgabe, neben Text und in allem, was 44 hoch ist) oder 16 (dichte Zeilen); "normal" und "klein" gehen auch.
   * Ohne `titel` ist das Symbol Schmuck und für Vorleser unsichtbar.
   */
  let { name, groesse = GROESSEN.normal, titel = "", ...rest }: Props = $props();

  const knoten = $derived.by(() => {
    const k = Object.hasOwn(SYMBOLE, name) ? SYMBOLE[name] : null;
    if (!k) throw new Error(`Symbol "${name}" gibt es nicht. Vorhanden: ${Object.keys(SYMBOLE).join(", ")}`);
    return k;
  });
  const pixel = $derived.by(() => {
    const p = typeof groesse === "string" ? GROESSEN[groesse] : groesse;
    if (!Object.values(GROESSEN).includes(p)) throw new Error(`Symbolgröße ${groesse} gibt es nicht. Vorhanden: 20 (normal), 16 (klein)`);
    return p;
  });
</script>

<svg
  class="symbol"
  xmlns="http://www.w3.org/2000/svg"
  width={pixel}
  height={pixel}
  viewBox="0 0 24 24"
  stroke-width={(STRICH * 24) / pixel}
  data-symbol={name}
  role={titel ? "img" : undefined}
  aria-label={titel || undefined}
  aria-hidden={titel ? undefined : "true"}
  {...rest}
>
  {#each knoten as [element, angaben]}<svelte:element this={element} xmlns="http://www.w3.org/2000/svg" {...angaben} />{/each}
</svg>

<style>
  .symbol { display: block; flex: none; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
</style>
