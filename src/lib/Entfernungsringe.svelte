<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Vergleichsring } from "./typen.ts";
  import { satzHundert, vonHundert } from "./hundert.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    werte: Vergleichsring[];
    name: string;
  }

  /**
   * Ein Anteil nach Entfernung von einem Punkt (dem Stadion), von oben gesehen: je Schritt ein Ring, umso gelber, je mehr zu
   * später Fahrten dazukommen. In jedem Ring steht seine Zahl von 100, in der Mitte die des ersten Schritts, nach unten die
   * Entfernung (marke).
   * werte: [{ name: "0 bis 1 km", marke: "1 km", mit, ohne }] von innen nach außen, in Prozent. name: was die Ringe zeigen,
   * für Vorleser; danach folgen alle Werte.
   */
  let { werte, name, ...rest }: Props = $props();

  let kasten = $state<HTMLElement>();
  let breite = $state(0);
  $effect(() => {
    if (!kasten) return;
    breite = kasten.clientWidth;
    if (typeof ResizeObserver !== "function") return;
    const beobachter = new ResizeObserver(([e]) => (breite = e.contentRect.width));
    beobachter.observe(kasten);
    return () => beobachter.disconnect();
  });
  // Gezeichnet in echten Pixeln, damit die Schrift auf jedem Schirm gleich groß ist
  const B = $derived(breite || 400);
  const ringe = $derived.by(() => {
    const mehr = werte.map((w) => Math.max(0, w.mit - w.ohne)), groesstes = Math.max(...mehr, 0.1);
    const dicke = B / 2 / werte.length;
    return werte.map((w, i) => {
      const gelb = Math.min(1, 0.16 + (0.84 * mehr[i]) / groesstes);
      return { ...w, r: dicke * (i + 1), mitte: dicke * (i + 0.5), gelb, aufGelb: gelb > 0.55, zahl: vonHundert(w).mit };
    });
  });
  const satz = $derived(`${name}. ${werte.map((w) => `${w.name}: ${satzHundert(w)}`).join("; ")}`);
  const klein = $derived(B < 380);
</script>

<div class="ringe" bind:this={kasten} {...rest}>
  <svg viewBox="0 0 {B} {B}" role="img" aria-label={satz}>
    <g transform="translate({B / 2} {B / 2})">
      {#each [...ringe].reverse() as r}
        <circle class="grund" r={r.r} />
        <circle class="ring" r={r.r} fill-opacity={r.gelb}><title>{r.name}: {satzHundert(r)}</title></circle>
      {/each}
      {#each ringe as r, i}
        {#if i === 0}
          <text class="mitte" class:klein y={klein ? 6 : 8}>{r.zahl}</text>
        {:else}
          <text class="zahl" class:klein class:auf={r.aufGelb} x={r.mitte} y="5">{r.zahl}</text>
          {#if r.marke && i % 2 === 1}<text class="marke" class:auf={r.aufGelb} y={r.mitte + 4}>{r.marke}</text>{/if}
        {/if}
      {/each}
    </g>
  </svg>
</div>

<style>
  .ringe { width: 100%; aspect-ratio: 1; }
  svg { display: block; width: 100%; height: 100%; font-variant-numeric: tabular-nums; }
  circle { stroke: var(--grund); stroke-width: 1.5; }
  .grund { fill: var(--grund); }
  .ring { fill: var(--gelb); }
  text { text-anchor: middle; fill: var(--tinte); pointer-events: none; }
  .auf, .mitte { fill: var(--auf-gelb); }
  .mitte { font-size: 22px; font-weight: 600; letter-spacing: -.02em; }
  .mitte.klein { font-size: 17px; }
  .zahl { font-size: 15px; font-weight: 600; }
  .zahl.klein { font-size: 12px; }
  .marke { font-size: 12px; }
</style>
