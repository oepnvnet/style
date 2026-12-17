<script>
  import { stufe, prozent } from "./stufe.js";

  /**
   * Jeder Ort ein Punkt über seinem Anteil, gestapelt je Prozent. Große Orte liegen unten.
   * orte: wie bei der Karte. onwahl(ort) meldet Klick, Enter und Leertaste.
   * von und bis: Ausschnitt der Achse in Prozent. Ohne sie reicht die Achse vom kleinsten bis zum größten Anteil,
   * auf runde Marken gerundet und mindestens 10 Prozentpunkte weit. Ein Ort außerhalb eines vorgegebenen Ausschnitts
   * steht als Ring am Rand der Achse, nie daneben.
   */
  let { orte = [], von, bis, onwahl, ...rest } = $props();

  // Das Feld ist so breit wie sein Platz, damit Punkte und Schrift auf jedem Bildschirm gleich groß sind.
  // Ohne Messung (beim ersten Zeichnen, in Tests) ist es 640 breit. Punkte im Raster von 16, darunter Achse und Marken.
  const RAND = 8, ABSTAND = 16, R = 6.5, MINDESTENS = 10;
  let svg = $state();
  let gemessen = $state(0);
  $effect(() => {
    if (!svg || typeof ResizeObserver === "undefined") return;
    const waechter = new ResizeObserver(([e]) => (gemessen = e.contentRect.width));
    waechter.observe(svg);
    return () => waechter.disconnect();
  });
  const breite = $derived(Math.round(gemessen) || 640);

  // Abstand der Marken: höchstens fünf Felder auf der Achse, also höchstens sechs Marken
  const schritt = (weite) => [5, 10, 20, 25, 50].find((s) => weite / s <= 5) ?? 50;

  const achse = $derived.by(() => {
    const werte = orte.map((o) => o.anteil).filter(Number.isFinite);
    let a = von, b = bis;
    if (a == null || b == null) {
      let lo = werte.length ? Math.min(...werte) : 80, hi = werte.length ? Math.max(...werte) : 95;
      if (hi - lo < MINDESTENS) [lo, hi] = [(lo + hi - MINDESTENS) / 2, (lo + hi + MINDESTENS) / 2];
      // Auf Marken runden; wird die Achse dabei weiter, gilt deren Schritt, damit beide Enden eine Marke tragen
      for (let s = schritt(hi - lo), vorher = 0; s !== vorher; vorher = s, s = schritt(hi - lo)) {
        lo = Math.max(0, Math.floor(lo / s) * s);
        hi = Math.min(100, Math.ceil(hi / s) * s);
      }
      if (hi - lo < MINDESTENS) lo === 0 ? (hi = lo + MINDESTENS) : (lo = hi - MINDESTENS);
      a ??= lo;
      b ??= hi;
    }
    if (!(b > a)) b = a + MINDESTENS;
    const s = schritt(b - a);
    const marken = [];
    for (let m = Math.ceil(a / s) * s; m <= b; m += s) marken.push(m);
    return { von: a, bis: b, marken };
  });

  const x = (anteil) => RAND + ((Math.max(achse.von, Math.min(achse.bis, anteil)) - achse.von) / (achse.bis - achse.von)) * (breite - 2 * RAND);

  const lage = $derived.by(() => {
    // Liegen ganze Prozent enger als ein Punkt, teilen sich zwei, fünf oder zehn Prozent einen Stapel
    const jeProzent = (breite - 2 * RAND) / (achse.bis - achse.von);
    const fach = [1, 2, 5, 10].find((f) => f * jeProzent >= ABSTAND) ?? 10;
    const stapel = {};
    const punkte = [...orte]
      .sort((a, b) => (b.gewicht ?? 1) - (a.gewicht ?? 1))
      .map((ort) => {
        const draussen = ort.anteil < achse.von || ort.anteil > achse.bis;
        const stelle = Math.max(achse.von, Math.min(achse.bis, Math.round(ort.anteil / fach) * fach));
        const platz = (stapel[stelle] = (stapel[stelle] ?? 0) + 1) - 1;
        return { ort, platz, x: x(stelle), draussen, stufe: stufe(ort.anteil), titel: `${ort.name}: ${prozent(ort.anteil)} pünktlich` };
      });
    const grund = Math.max(1, ...Object.values(stapel)) * ABSTAND + 8;
    return { punkte: punkte.map((p) => ({ ...p, y: grund - 12 - p.platz * ABSTAND })), achse: grund, hoehe: grund + 32 };
  });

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
      <circle class="punkt {p.stufe}" class:draussen={p.draussen} cx={p.x} cy={p.y} r={p.draussen ? R - 1.25 : R} />
      <circle class="fokus" cx={p.x} cy={p.y} r={R + 3.5} />
    </g>
  {/each}
  <path class="achse" d="M0 {lage.achse}H{breite}" />
  <!-- Marken an den Enden stehen bündig im Feld, damit keine Schrift über den Rand läuft -->
  {#each achse.marken as m}
    {@const rand = m === achse.von ? "start" : m === achse.bis ? "end" : "middle"}
    <text x={rand === "start" ? 0 : rand === "end" ? breite : x(m)} y={lage.hoehe - 8} text-anchor={rand} aria-hidden="true">{prozent(m)}</text>
  {/each}
</svg>

<style>
  .verteilung { display: block; width: 100%; height: auto; overflow: visible; font-family: inherit; }
  .ort { cursor: pointer; outline: none; }
  .punkt.gut { fill: var(--f-gut); }
  .punkt.zaeh { fill: var(--f-zaeh); }
  .punkt.schlecht { fill: var(--f-schlecht); }
  /* Außerhalb des Ausschnitts: ein Ring in der Farbe der Stufe am Rand */
  .punkt.draussen { fill: var(--grund); stroke-width: 2.5; }
  .punkt.draussen.gut { stroke: var(--f-gut); }
  .punkt.draussen.zaeh { stroke: var(--f-zaeh); }
  .punkt.draussen.schlecht { stroke: var(--f-schlecht); }
  .fokus { fill: none; stroke: var(--fokus); stroke-width: 2; display: none; }
  .ort:focus-visible .fokus { display: inline; }
  .achse { stroke: var(--linie); stroke-width: 1; }
  text { font-size: 13px; fill: var(--tinte-2); font-variant-numeric: tabular-nums; }
</style>
