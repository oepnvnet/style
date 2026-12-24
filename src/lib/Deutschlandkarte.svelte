<script lang="ts" generics="O extends Kartenort">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Kartenort, Stufe } from "./typen.ts";
  import { FELD, LAENDER, lage } from "./daten/laender.ts";
  import { stufe, prozent } from "./stufe.ts";
  import { trefferflaechen } from "./treffer.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    orte?: O[];
    gewaehlt?: string | null;
    onwahl?: (ort: O) => void;
    beschriftungLinks?: string[];
    beschriften?: number;
    legende?: { stufe: Stufe; text: string }[] | null;
  }

  /**
   * Deutschland mit seinen Ländern, jeder Ort ein gleich großer Punkt in der Farbe seiner Pünktlichkeit.
   * Die Prozente an den großen Orten tragen dieselbe Farbe wie ihr Punkt; so erklären sie die Farben, ohne Legende.
   * Ein Tippen bis 22 Pixel neben einem Punkt trifft ihn noch; liegen mehrere so nah, gilt der nächste.
   * orte: [{ name, lon, lat, anteil, gewicht, rang }], gewicht 1, 2 oder 3.
   * Orte mit einem gewicht ab beschriften (Vorgabe 3) tragen ihren Namen. rang (etwa die Einwohnerzahl) sagt,
   * wer bei Gedränge zuerst beschriftet wird; ohne rang zählt das gewicht, dann die Reihenfolge in orte.
   * gewaehlt: Name des Orts mit Ring; er trägt immer seinen Namen, andere Beschriftungen weichen ihm.
   * onwahl(ort) meldet Klick, Enter und Leertaste.
   * Beschriftungen stehen rechts vom Punkt. Liefe eine dort aus der Karte, über einen Punkt (welchen auch immer) oder
   * näher als 8 Pixel an eine andere Beschriftung, weicht sie nach links, oben oder unten aus; geht nichts davon, entfällt sie.
   * Der Ort behält dann seinen Namen im Titel. beschriftungLinks: Namen, deren Beschriftung immer links steht.
   * Für andere Werte als die Pünktlichkeit: jeder Ort bringt seine stufe ("gut", "zaeh", "schlecht") und seinen text
   * („4,2 min im Mittel“) mit, und legende [{ stufe, text }] sagt unter der Karte, was die Farben heißen. Ohne legende
   * steht dort nichts.
   */
  let { orte = [], gewaehlt = null, onwahl, beschriftungLinks = [], beschriften = 3, legende = null, ...rest }: Props = $props();

  interface Punkt { ort: O; x: number; y: number; r: number; wert: string; stufe: Stufe; titel: string }
  /** Links, oben, rechts, unten in Einheiten der Karte. */
  type Kasten = [number, number, number, number];
  interface Lage { seite: "rechts" | "links" | "oben" | "unten"; x: number; y: number; anker: "start" | "middle" | "end"; feld: Kasten; vorzug: number }

  // Alle Punkte gleich groß: die Größe sagt nichts, die großen Orte erkennt man an ihren Namen
  const RADIUS = 6;

  // Beschriftungen sind auf dem Bildschirm immer 13 Pixel groß, die Karte selbst wächst mit ihrem Platz.
  // Ohne Messung (beim ersten Zeichnen, in Tests) gilt die Größe bei 480 Pixeln Breite.
  let svg = $state<SVGSVGElement>();
  let gemessen = $state(0);
  $effect(() => {
    if (!svg || typeof ResizeObserver === "undefined") return;
    const waechter = new ResizeObserver(([e]) => (gemessen = e.contentRect.width));
    waechter.observe(svg);
    return () => waechter.disconnect();
  });
  const k = $derived(gemessen ? (13 * FELD.breite) / gemessen / 19 : 1);
  const schrift = $derived(19 * k);
  // Ein Pixel auf dem Bildschirm in Einheiten der Karte
  const pixel = $derived(schrift / 13);
  // Geschätzte Breite einer Beschriftung in Poppins; genau genug, um Rand und Nachbarn zu meiden
  const breite = (text: string) => text.length * schrift * 0.62;

  // Punkte außerhalb Deutschlands (z. B. Ausland oder falsche Koordinaten) lägen neben dem Umriss
  const inDeutschland = (o: O) => Number.isFinite(o?.lon) && Number.isFinite(o?.lat) && o.lon >= 5.8 && o.lon <= 15.1 && o.lat >= 47.2 && o.lat <= 55.1;

  const punkte = $derived(
    orte
      .filter(inDeutschland)
      .map((o): Punkt => {
        const [x, y] = lage(o.lon, o.lat);
        const eigen = o.stufe != null && o.text != null;
        const wert = eigen ? o.text! : prozent(o.anteil!);
        return { ort: o, x, y, r: RADIUS, wert, stufe: eigen ? o.stufe! : stufe(o.anteil!), titel: eigen ? `${o.name}: ${wert}` : `${o.name}: ${wert} pünktlich` };
      })
      // Der gewählte liegt oben
      .sort((a, b) => Number(a.ort.name === gewaehlt) - Number(b.ort.name === gewaehlt)),
  );

  // Mögliche Lagen einer Beschriftung: Grundlinie, Ausrichtung, das Feld, das die Schrift belegt, und wie ungern sie gewählt wird.
  // Neben dem Punkt darf sie etwas nach oben oder unten rutschen, bevor sie über oder unter den Punkt wechselt.
  // Von den freien Lagen gilt die mit dem kleinsten vorzug.
  function lagen(p: Punkt, w: number): Lage[] {
    const a = p.r + 9 * Math.max(1, k), mitte = p.y + 6.5 * k;
    const feld = (x0: number, grund: number): Kasten => [x0, grund - 14 * k, x0 + w, grund + 4 * k];
    const seitlich = (dy: number, vorzug: number): Lage[] => [
      { seite: "rechts", x: p.x + a, y: mitte + dy, anker: "start", feld: feld(p.x + a, mitte + dy), vorzug },
      { seite: "links", x: p.x - a, y: mitte + dy, anker: "end", feld: feld(p.x - a - w, mitte + dy), vorzug: vorzug + 1 },
    ];
    const ueber = p.y - p.r - 8 * k, unter = p.y + p.r + 21 * k;
    const mittig = (seite: "oben" | "unten", grund: number, dx: number, vorzug: number): Lage => ({ seite, x: p.x + dx, y: grund, anker: "middle", feld: feld(p.x + dx - w / 2, grund), vorzug });
    return [
      ...seitlich(0, 0), ...seitlich(5 * k, 2), ...seitlich(-5 * k, 2), ...seitlich(10 * k, 4), ...seitlich(-10 * k, 4),
      ...seitlich(15 * k, 6), ...seitlich(-15 * k, 6),
      // Über und unter dem Punkt, auch etwas zur Seite und etwas weiter weg, solange der Name noch beim Punkt steht
      ...[0, w / 4, -w / 4, w / 2 - p.r, p.r - w / 2].flatMap((dx, i) => [
        mittig("oben", ueber, dx, 8 + i), mittig("unten", unter, dx, 9 + i),
        mittig("oben", ueber - 6 * k, dx, 14 + i), mittig("unten", unter + 6 * k, dx, 15 + i),
      ]),
    ];
  }
  // 44 Pixel Platz zum Tippen um jeden Punkt, gleich wie klein die Karte ist
  const treffer = $derived(trefferflaechen(punkte.map((p) => [p.x, p.y]), Math.max(RADIUS + 8, 22 * pixel)).map((f) => f.map((e) => e.map((z) => z.toFixed(1)).join(",")).join(" ")));

  const ueberlapp = ([a0, b0, a1, b1]: Kasten, [c0, d0, c1, d1]: Kasten) => Math.max(0, Math.min(a1, c1) - Math.max(a0, c0)) * Math.max(0, Math.min(b1, d1) - Math.max(b0, d0));

  const beschriftungen = $derived.by(() => {
    const innen = ([x0, y0, x1, y1]: Kasten) => x0 >= 0 && y0 >= 0 && x1 <= FELD.breite && y1 <= FELD.hoehe;
    // Keine Beschriftung liegt über einem Punkt, beschriftet oder nicht, samt dem hellen Rand um Punkt und Schrift.
    // Zwischen zwei Beschriftungen bleiben 8 Pixel frei.
    const rand = 1.5 * k + 1.5;
    const punktfeld = (q: Punkt): Kasten => [q.x - q.r - rand, q.y - q.r - rand, q.x + q.r + rand, q.y + q.r + rand];
    const luft = 8 * pixel;
    const mitLuft = ([x0, y0, x1, y1]: Kasten): Kasten => [x0 - luft, y0 - luft, x1 + luft, y1 + luft];
    const fertig: (Punkt & Lage)[] = [];
    // Der gewählte Ort zuerst, er behält seinen Namen immer, auch mit kleinem gewicht; die anderen weichen ihm.
    // Danach die wichtigen Orte: rang, dann gewicht, dann die Reihenfolge in orte.
    const wert = (p: Punkt) => [p.ort.rang ?? -Infinity, p.ort.gewicht ?? 1, -orte.indexOf(p.ort)];
    const vor = (a: Punkt, b: Punkt) => { const [x, y] = [wert(a), wert(b)]; return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
    const erster = punkte.find((p) => p.ort.name === gewaehlt);
    const kandidaten = [...(erster ? [erster] : []), ...punkte.filter((p) => p !== erster && (p.ort.gewicht ?? 1) >= beschriften).sort(vor)];
    for (const p of kandidaten) {
      const alle = lagen(p, breite(`${p.ort.name} ${p.wert}`))
        .filter((l) => !beschriftungLinks.includes(p.ort.name) || l.seite === "links")
        .filter((l) => innen(l.feld));
      let moeglich = alle
        .filter((l) => !punkte.some((q) => q !== p && ueberlapp(l.feld, punktfeld(q)) > 0))
        .filter((l) => !fertig.some((f) => ueberlapp(mitLuft(l.feld), f.feld) > 0));
      // Findet der gewählte Ort keine freie Lage, nimmt er die, die am wenigsten von anderen Punkten verdeckt
      if (!moeglich.length && p === erster) {
        const verdeckt = (l: Lage) => punkte.reduce((s, q) => s + (q !== p ? ueberlapp(l.feld, punktfeld(q)) : 0), 0);
        moeglich = alle.length ? [alle.reduce((a, b) => (verdeckt(b) < verdeckt(a) || (verdeckt(b) === verdeckt(a) && b.vorzug < a.vorzug) ? b : a))] : [];
      }
      if (!moeglich.length) continue;
      const beste = moeglich.reduce((a, b) => (b.vorzug < a.vorzug ? b : a));
      fertig.push({ ...p, ...beste });
    }
    // Gezeichnet wird in der Reihenfolge von orte, damit die Liste der Beschriftungen ruhig bleibt
    return fertig.sort((a, b) => orte.indexOf(a.ort) - orte.indexOf(b.ort));
  });

  function taste(e: KeyboardEvent, ort: O) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onwahl?.(ort);
  }
</script>

<div class="deutschlandkarte" {...rest}>
<svg bind:this={svg} class="karte" viewBox="0 0 {FELD.breite} {FELD.hoehe}" width="100%" role="group" aria-label="Deutschland, jeder Ort in der Farbe seiner Pünktlichkeit">
  {#each LAENDER as land}<path class="land" d={land.d} />{/each}

  {#each punkte as p, i (p.ort.name)}
    <g class="ort" role="button" tabindex="0" aria-label={p.titel} aria-current={p.ort.name === gewaehlt ? "true" : undefined} onclick={() => onwahl?.(p.ort)} onkeydown={(e) => taste(e, p.ort)}>
      <title>{p.titel}</title>
      <polygon class="treffer" points={treffer[i]} />
      <circle class="punkt {p.stufe}" cx={p.x} cy={p.y} r={p.r} />
      {#if p.ort.name === gewaehlt}<circle class="ring" cx={p.x} cy={p.y} r={p.r + 5.5} />{/if}
      <circle class="fokus" cx={p.x} cy={p.y} r={p.r + 9} />
    </g>
  {/each}

  {#each beschriftungen as p (p.ort.name)}
    <text class="name" x={p.x} y={p.y} text-anchor={p.anker} style:font-size="{schrift}px" style:stroke-width={3 * k} aria-hidden="true">{p.ort.name} <tspan class={p.stufe}>{p.wert}</tspan></text>
  {/each}
</svg>
{#if legende}
  <p class="farben">{#each legende as l}<span><i class={l.stufe}></i>{l.text}</span>{" "}{/each}</p>
{/if}
</div>

<style>
  .deutschlandkarte { width: 100%; }
  .karte { display: block; width: 100%; height: auto; overflow: visible; font-family: inherit; }
  .land { fill: var(--flaeche); stroke: var(--grund); stroke-width: 3.5; stroke-linejoin: round; }

  .ort { cursor: pointer; outline: none; }
  .treffer { fill: transparent; }
  .punkt { stroke: var(--grund); stroke-width: 1.5; }
  .gut { fill: var(--f-gut); background: var(--f-gut); }
  .zaeh { fill: var(--f-zaeh); background: var(--f-zaeh); }
  .schlecht { fill: var(--f-schlecht); background: var(--f-schlecht); }
  .ring { fill: none; stroke: var(--tinte); stroke-width: 2.5; }
  .fokus { fill: none; stroke: var(--fokus); stroke-width: 3; display: none; }
  .ort:focus-visible .fokus { display: inline; }

  /* Ein Rand in der Farbe des Landes hält die Schrift lesbar, wo sie Grenzen oder einen kleinen Punkt streift */
  .name { font-weight: 600; fill: var(--tinte); stroke: var(--flaeche); stroke-linejoin: round; paint-order: stroke; pointer-events: none; }
  .name .gut { fill: var(--gut); }
  .name .zaeh { fill: var(--zaeh); }
  .name .schlecht { fill: var(--schlecht); }

  /* Was die Farben heißen, in einer Zeile unter der Karte; auf schmalen Schirmen bricht sie zwischen den Stufen um */
  .farben { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-4); margin: var(--a-2) 0 0; font-size: var(--t-klein); line-height: 16px;
    color: var(--tinte-2); font-variant-numeric: tabular-nums; }
  .farben span { display: inline-flex; align-items: center; gap: var(--a-2); white-space: nowrap; }
  .farben i { display: block; width: 8px; height: 8px; border-radius: 50%; }
</style>
