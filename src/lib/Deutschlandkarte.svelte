<script>
  import { FELD, LAENDER, lage } from "./daten/laender.js";
  import { stufe, prozent } from "./stufe.js";

  /**
   * Deutschland mit seinen Ländern, jeder Ort ein Punkt in der Farbe seiner Pünktlichkeit.
   * orte: [{ name, lon, lat, anteil, gewicht }], gewicht 1, 2 oder 3 gibt die Größe; nur Orte mit 3 tragen ihren Namen.
   * gewaehlt: Name des Orts mit Ring. onwahl(ort) meldet Klick, Enter und Leertaste.
   * Beschriftungen stehen rechts vom Punkt. Liefe eine dort aus der Karte oder über einen anderen Punkt,
   * weicht sie nach links, oben oder unten aus. beschriftungLinks: Namen, deren Beschriftung immer links steht.
   */
  let { orte = [], gewaehlt = null, onwahl, beschriftungLinks = [], ...rest } = $props();

  const RADIUS = { 1: 4.5, 2: 7, 3: 10 };

  // Beschriftungen sind auf dem Bildschirm immer 13 Pixel groß, die Karte selbst wächst mit ihrem Platz.
  // Ohne Messung (beim ersten Zeichnen, in Tests) gilt die Größe bei 480 Pixeln Breite.
  let svg = $state();
  let gemessen = $state(0);
  $effect(() => {
    if (!svg || typeof ResizeObserver === "undefined") return;
    const waechter = new ResizeObserver(([e]) => (gemessen = e.contentRect.width));
    waechter.observe(svg);
    return () => waechter.disconnect();
  });
  const k = $derived(gemessen ? (13 * FELD.breite) / gemessen / 19 : 1);
  const schrift = $derived(19 * k);
  // Geschätzte Breite einer Beschriftung in Poppins; genau genug, um Rand und Nachbarn zu meiden
  const breite = (text) => text.length * schrift * 0.62;

  const punkte = $derived(
    orte
      .map((o) => {
        const [x, y] = lage(o.lon, o.lat);
        const wert = prozent(o.anteil);
        return { ort: o, x, y, r: RADIUS[o.gewicht] ?? RADIUS[1], wert, stufe: stufe(o.anteil), titel: `${o.name}: ${wert} pünktlich` };
      })
      // Große Punkte liegen oben, der gewählte ganz oben
      .sort((a, b) => (a.ort.name === gewaehlt) - (b.ort.name === gewaehlt) || a.ort.gewicht - b.ort.gewicht),
  );

  // Mögliche Lagen einer Beschriftung: Grundlinie, Ausrichtung, das Feld, das die Schrift belegt, und wie ungern sie gewählt wird.
  // Neben dem Punkt darf sie etwas nach oben oder unten rutschen, bevor sie über oder unter den Punkt wechselt.
  // Gewählt wird die Lage, die am wenigsten über Punkte und andere Beschriftungen läuft.
  function lagen(p, w) {
    const a = p.r + 9 * Math.max(1, k), mitte = p.y + 6.5 * k;
    const feld = (x0, grund) => [x0, grund - 14 * k, x0 + w, grund + 4 * k];
    const seitlich = (dy, vorzug) => [
      { seite: "rechts", x: p.x + a, y: mitte + dy, anker: "start", feld: feld(p.x + a, mitte + dy), vorzug },
      { seite: "links", x: p.x - a, y: mitte + dy, anker: "end", feld: feld(p.x - a - w, mitte + dy), vorzug: vorzug + 1 },
    ];
    const ueber = p.y - p.r - 8 * k, unter = p.y + p.r + 21 * k;
    const mittig = (seite, grund, dx, vorzug) => ({ seite, x: p.x + dx, y: grund, anker: "middle", feld: feld(p.x + dx - w / 2, grund), vorzug });
    return [
      ...seitlich(0, 0), ...seitlich(5 * k, 2), ...seitlich(-5 * k, 2), ...seitlich(10 * k, 4), ...seitlich(-10 * k, 4),
      ...[0, w / 4, -w / 4].flatMap((dx, i) => [mittig("oben", ueber, dx, 6 + i), mittig("unten", unter, dx, 7 + i)]),
    ];
  }
  const ueberlapp = ([a0, b0, a1, b1], [c0, d0, c1, d1]) => Math.max(0, Math.min(a1, c1) - Math.max(a0, c0)) * Math.max(0, Math.min(b1, d1) - Math.max(b0, d0));

  const beschriftungen = $derived.by(() => {
    const belegt = punkte.map((q) => ({ q, feld: [q.x - q.r - 1, q.y - q.r - 1, q.x + q.r + 1, q.y + q.r + 1] }));
    const fertig = [];
    // In der Reihenfolge von orte, damit die Wahl eines Orts keine Beschriftung verschiebt
    const gross = punkte.filter((p) => p.ort.gewicht === 3).sort((a, b) => orte.indexOf(a.ort) - orte.indexOf(b.ort));
    for (const p of gross) {
      const moeglich = lagen(p, breite(`${p.ort.name} ${p.wert}`)).filter((l) => !beschriftungLinks.includes(p.ort.name) || l.seite === "links");
      const kosten = (l) => {
        const [x0, y0, x1, y1] = l.feld;
        const raus = x0 < 0 || y0 < 0 || x1 > FELD.breite || y1 > FELD.hoehe ? 1e6 : 0;
        return raus + belegt.reduce((s, b) => s + (b.q === p ? 0 : ueberlapp(l.feld, b.feld)), 0) + l.vorzug;
      };
      const beste = moeglich.reduce((a, b) => (kosten(b) < kosten(a) ? b : a));
      belegt.push({ q: null, feld: beste.feld });
      fertig.push({ ...p, ...beste });
    }
    return fertig;
  });

  function taste(e, ort) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onwahl?.(ort);
  }
</script>

<svg bind:this={svg} class="karte" viewBox="0 0 {FELD.breite} {FELD.hoehe}" width="100%" role="group" aria-label="Deutschland, jeder Ort in der Farbe seiner Pünktlichkeit" {...rest}>
  {#each LAENDER as land}<path class="land" d={land.d} />{/each}

  {#each punkte as p (p.ort.name)}
    <g class="ort" role="button" tabindex="0" aria-label={p.titel} aria-current={p.ort.name === gewaehlt ? "true" : undefined} onclick={() => onwahl?.(p.ort)} onkeydown={(e) => taste(e, p.ort)}>
      <title>{p.titel}</title>
      <circle class="treffer" cx={p.x} cy={p.y} r={Math.max(p.r + 4, 14)} />
      <circle class="punkt {p.stufe}" cx={p.x} cy={p.y} r={p.r} />
      {#if p.ort.name === gewaehlt}<circle class="ring" cx={p.x} cy={p.y} r={p.r + 5.5} />{/if}
      <circle class="fokus" cx={p.x} cy={p.y} r={p.r + 9} />
    </g>
  {/each}

  {#each beschriftungen as p (p.ort.name)}
    <text class="name" x={p.x} y={p.y} text-anchor={p.anker} style:font-size="{schrift}px" style:stroke-width={3 * k} aria-hidden="true">{p.ort.name} <tspan>{p.wert}</tspan></text>
  {/each}
</svg>

<style>
  .karte { display: block; width: 100%; height: auto; overflow: visible; font-family: inherit; }
  .land { fill: var(--flaeche); stroke: var(--grund); stroke-width: 3.5; stroke-linejoin: round; }

  .ort { cursor: pointer; outline: none; }
  .treffer { fill: transparent; }
  .punkt { stroke: var(--grund); stroke-width: 1.5; }
  .punkt.gut { fill: var(--f-gut); }
  .punkt.zaeh { fill: var(--f-zaeh); }
  .punkt.schlecht { fill: var(--f-schlecht); }
  .ring { fill: none; stroke: var(--tinte); stroke-width: 2.5; }
  .fokus { fill: none; stroke: var(--fokus); stroke-width: 3; display: none; }
  .ort:focus-visible .fokus { display: inline; }

  /* Ein Rand in der Farbe des Landes hält die Schrift lesbar, wo sie Grenzen oder einen kleinen Punkt streift */
  .name { font-weight: 600; fill: var(--tinte); stroke: var(--flaeche); stroke-linejoin: round; paint-order: stroke; pointer-events: none; }
  .name tspan { font-weight: 400; fill: var(--tinte-2); }
</style>
