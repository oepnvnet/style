<script>
  import { stufe, prozent } from "./stufe.js";

  /**
   * Jeder Ort ein Punkt über seinem Anteil, gestapelt je ganzem Prozent. Große Orte liegen unten.
   * orte: wie bei der Karte. von und bis: Ausschnitt der Achse in Prozent. onwahl(ort) meldet Klick, Enter und Leertaste.
   */
  let { orte = [], von = 78, bis = 98, onwahl, ...rest } = $props();

  // Das Feld ist so breit wie sein Platz, damit Punkte und Schrift auf jedem Bildschirm gleich groß sind.
  // Ohne Messung (beim ersten Zeichnen, in Tests) ist es 640 breit. Punkte im Raster von 16, darunter Achse und Marken.
  const RAND = 8, ABSTAND = 16, R = 6.5;
  let svg = $state();
  let gemessen = $state(0);
  $effect(() => {
    if (!svg || typeof ResizeObserver === "undefined") return;
    const waechter = new ResizeObserver(([e]) => (gemessen = e.contentRect.width));
    waechter.observe(svg);
    return () => waechter.disconnect();
  });
  const breite = $derived(Math.round(gemessen) || 640);
  const x = (anteil) => RAND + ((Math.max(von, Math.min(bis, anteil)) - von) / (bis - von)) * (breite - 2 * RAND);

  const lage = $derived.by(() => {
    const stapel = {};
    const punkte = [...orte]
      .sort((a, b) => (b.gewicht ?? 1) - (a.gewicht ?? 1))
      .map((ort) => {
        const prozentGanz = Math.round(ort.anteil);
        const platz = (stapel[prozentGanz] = (stapel[prozentGanz] ?? 0) + 1) - 1;
        return { ort, platz, x: x(prozentGanz), stufe: stufe(ort.anteil), titel: `${ort.name}: ${prozent(ort.anteil)} pünktlich` };
      });
    const achse = Math.max(1, ...Object.values(stapel)) * ABSTAND + 8;
    return { punkte: punkte.map((p) => ({ ...p, y: achse - 12 - p.platz * ABSTAND })), achse, hoehe: achse + 32 };
  });
  const marken = $derived([80, 85, 90, 95].filter((m) => m >= von && m <= bis));

  function taste(e, ort) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onwahl?.(ort);
  }
</script>

<svg bind:this={svg} class="verteilung" viewBox="0 0 {breite} {lage.hoehe}" width="100%" role="group" aria-label="Orte nach Pünktlichkeit" {...rest}>
  {#each lage.punkte as p (p.ort.name)}
    <g class="ort" role="button" tabindex="0" aria-label={p.titel} onclick={() => onwahl?.(p.ort)} onkeydown={(e) => taste(e, p.ort)}>
      <title>{p.titel}</title>
      <circle class="punkt {p.stufe}" cx={p.x} cy={p.y} r={R} />
      <circle class="fokus" cx={p.x} cy={p.y} r={R + 3.5} />
    </g>
  {/each}
  <path class="achse" d="M0 {lage.achse}H{breite}" />
  {#each marken as m}<text x={x(m)} y={lage.hoehe - 8} text-anchor="middle" aria-hidden="true">{prozent(m)}</text>{/each}
</svg>

<style>
  .verteilung { display: block; width: 100%; height: auto; overflow: visible; font-family: inherit; }
  .ort { cursor: pointer; outline: none; }
  .punkt.gut { fill: var(--f-gut); }
  .punkt.zaeh { fill: var(--f-zaeh); }
  .punkt.schlecht { fill: var(--f-schlecht); }
  .fokus { fill: none; stroke: var(--fokus); stroke-width: 2; display: none; }
  .ort:focus-visible .fokus { display: inline; }
  .achse { stroke: var(--linie); stroke-width: 1; }
  text { font-size: 13px; fill: var(--tinte-2); font-variant-numeric: tabular-nums; }
</style>
