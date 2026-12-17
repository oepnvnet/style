<script>
  import { prozent } from "./stufe.js";
  import { rangliste } from "./vergleich.js";

  /**
   * Alle Orte auf einem Strahl von Prozent: jeder Ort ein Strich, wo viele liegen, wird es dunkel.
   * Benannt sind der gewählte Ort (schwarz, lang), der schlechteste und der beste. Wer auf den Strahl zeigt, sieht den
   * nächsten Ort mit Namen; ein Klick meldet ihn mit onwahl(ort).
   * orte: [{ name, anteil }]. gewaehlt: Name des eigenen Orts.
   */
  let { orte = [], gewaehlt = null, onwahl, ...rest } = $props();

  // Das Feld ist so breit wie sein Platz, damit Schrift und Striche überall gleich groß sind; ohne Messung 640
  let svg = $state();
  let gemessen = $state(0);
  $effect(() => {
    if (!svg || typeof ResizeObserver === "undefined") return;
    const waechter = new ResizeObserver(([e]) => (gemessen = e.contentRect.width));
    waechter.observe(svg);
    return () => waechter.disconnect();
  });
  const breite = $derived(Math.round(gemessen) || 640);
  const RAND = 2, SCHRIFT = 13, HOEHE = 84;
  // Lage in der Höhe: Namen oben, darunter die Striche auf der Achse, unten die Marken
  const Y = { name: 15, oben: 26, strich: 32, achse: 56, marke: 76 };

  const liste = $derived(rangliste(orte));
  const achse = $derived.by(() => {
    const tiefst = liste.length ? liste.at(-1).ort.anteil : 80;
    const schritt = 100 - tiefst > 40 ? 20 : 10;
    const von = Math.max(0, Math.min(100 - schritt, Math.floor(tiefst / schritt) * schritt));
    const marken = [];
    for (let m = von; m <= 100; m += schritt) marken.push(m);
    return { von, marken };
  });
  const x = (anteil) => RAND + ((anteil - achse.von) / (100 - achse.von)) * (breite - 2 * RAND);

  let zeiger = $state(null);

  // Namen über dem Strahl: gewählter Ort zuerst, dann der zuletzt gezeigte, dann der schlechteste und der beste.
  // Was sich mit einem schon gesetzten Namen überschnitte, entfällt.
  const namen = $derived.by(() => {
    const wer = [];
    const dazu = (ort, art) => ort && !wer.some((w) => w.ort === ort) && wer.push({ ort, art });
    dazu(liste.find((z) => z.ort.name === gewaehlt)?.ort, "an");
    dazu(zeiger, "zeiger");
    dazu(liste.at(-1)?.ort, "rand");
    dazu(liste[0]?.ort, "rand");
    const gesetzt = [];
    for (const w of wer) {
      const text = `${w.ort.name} ${prozent(w.ort.anteil)}`;
      const b = text.length * SCHRIFT * 0.6;
      const mitte = x(w.ort.anteil);
      const links = Math.max(0, Math.min(breite - b, mitte - b / 2));
      if (gesetzt.some((g) => links < g.rechts + 8 && links + b + 8 > g.links)) continue;
      gesetzt.push({ ...w, links, rechts: links + b, mitte });
    }
    return gesetzt;
  });

  function naechster(e) {
    const rahmen = svg.getBoundingClientRect();
    const px = ((e.clientX - rahmen.left) / rahmen.width) * breite;
    let best = null, abstand = Infinity;
    for (const z of liste) {
      const d = Math.abs(x(z.ort.anteil) - px);
      if (d < abstand) [best, abstand] = [z.ort, d];
    }
    return abstand <= 12 ? best : null;
  }

  const vorgelesen = $derived.by(() => {
    if (!liste.length) return "Keine Orte";
    const g = liste.find((z) => z.ort.name === gewaehlt);
    const spanne = `${liste.length} Orte zwischen ${prozent(liste.at(-1).ort.anteil)} (${liste.at(-1).ort.name}) und ${prozent(liste[0].ort.anteil)} (${liste[0].ort.name}) pünktlich`;
    return g ? `${g.ort.name}: ${prozent(g.ort.anteil)} pünktlich, Platz ${g.platz} von ${liste.length}. ${spanne}.` : `${spanne}.`;
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<svg
  bind:this={svg}
  class="strahl"
  class:wahlbar={onwahl}
  viewBox="0 0 {breite} {HOEHE}"
  width="100%"
  role="img"
  aria-label={vorgelesen}
  onpointermove={(e) => (zeiger = naechster(e))}
  onpointerleave={() => (zeiger = null)}
  onclick={(e) => { const o = naechster(e); if (o) onwahl?.(o); }}
  {...rest}
>
  {#each liste as z (z.ort.name)}
    <line class="ort" x1={x(z.ort.anteil)} x2={x(z.ort.anteil)} y1={Y.strich} y2={Y.achse} />
  {/each}
  <path class="achse" d="M0 {Y.achse}H{breite}" />
  {#each namen as n (n.ort.name)}
    <line class="benannt {n.art}" x1={n.mitte} x2={n.mitte} y1={Y.oben} y2={Y.achse} />
    <text class="name {n.art}" x={n.links} y={Y.name}>{n.ort.name} <tspan>{prozent(n.ort.anteil)}</tspan></text>
  {/each}
  {#each achse.marken as m, i}
    <text class="marke" x={i === 0 ? 0 : m === 100 ? breite : x(m)} y={Y.marke} text-anchor={i === 0 ? "start" : m === 100 ? "end" : "middle"}>{prozent(m)}</text>
  {/each}
</svg>

<style>
  .strahl { display: block; width: 100%; height: auto; overflow: visible; font-family: inherit; font-variant-numeric: tabular-nums; }
  .wahlbar { cursor: pointer; }
  /* Jeder Ort ein dünner Strich; übereinander werden sie dunkel, so zeigt sich, wo die meisten liegen */
  .ort { stroke: var(--tinte); stroke-opacity: .22; stroke-width: 2; }
  .achse { stroke: var(--linie-2); stroke-width: 1; }
  .benannt { stroke: var(--tinte-2); stroke-width: 2; }
  .benannt.an { stroke: var(--tinte); stroke-width: 3; }
  .name { font-size: 13px; font-weight: 600; fill: var(--tinte-2); }
  .name.an, .name.zeiger { fill: var(--tinte); }
  .name tspan { font-weight: 400; }
  .marke { font-size: 12px; fill: var(--tinte-3); }
</style>
