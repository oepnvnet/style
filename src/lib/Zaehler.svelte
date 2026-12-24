<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { band, drehung, lesbar, naechster, stand, stellenVon, verwischung } from "./zaehler.ts";

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    wert?: number;
    rate?: number;
    zeit?: number;
    takt?: number;
    groesse?: "text" | "gross";
  }

  /**
   * Der laufende Zähler, etwa der Datenpunkte. Jede Ziffer steht in einem festen Fach so breit wie die breiteste
   * Ziffer und dreht nach oben wie ein Zählwerk; zwischen zwei Messungen läuft er stetig mit der Rate weiter und
   * geht nie zurück. Breiter wird er nur, wenn eine Stelle dazukommt.
   * wert: der gemessene Stand. rate: was je Sekunde dazukommt. zeit: wann gemessen wurde (ms, Vorgabe: als wert kam).
   * takt: in welchem Abstand (ms) die nächste Messung kommt; dann läuft er bis zum erwarteten nächsten Stand, bremst
   * kurz davor und wartet dort. Ohne takt zählt er unbegrenzt weiter. Ist eine neue Messung kleiner als das Gezeigte,
   * wird er langsamer bis zum Stehen, bis die Messung ihn einholt; ist sie größer, holt er sie weich ein.
   * groesse: "text" (im Satz, Größe und Schnitt vom Text drumherum) oder "gross" (die Aussage einer Seite).
   * Vorleser hören die Zahl, höchstens alle 10 Sekunden neu. Bei reduzierter Bewegung springt die Zahl jede Sekunde.
   * Das Drehen läuft nur, solange der Zähler zu sehen und der Reiter vorn ist. Jede Ziffer, die wechselt, rollt
   * weich weiter und ist dabei senkrecht unscharf, je schneller, desto mehr; oben und unten blendet das Fach weich aus.
   */
  let { wert = 0, rate = 0, zeit, takt, groesse = "text", ...rest }: Props = $props();

  const uid = $props.id();
  // Ab so vielen Ziffern je Sekunde folgt eine Stelle dem Wert direkt (sie dreht ohnehin unscharf durch)
  const DIREKT = 12;
  // So schnell holt eine rollende Ziffer ihr Ziel ein (Zeitkonstante in Sekunden)
  const ROLLEN = 0.12;

  let wurzel = $state<HTMLElement>();
  let stellen = $state(stellenVon(wert));
  let ansage = $state(lesbar(wert));
  let breite = $state(0.62); // em, wird gemessen
  // Höhe einer Ziffernzeile in ganzen Pixeln, damit jede Ziffer auf derselben Grundlinie liegt; nie höher als die Zeile
  // des Texts, sonst machte der Zähler seine Zeile höher und ragte aus ihr heraus
  let zeile = $state(0);
  let inhalt = 0; // Höhe der Schrift selbst (Ober- bis Unterlänge), Maß für die Unschärfe
  let ziffer = $state<{ oben: number; grund: number } | null>(null); // Oberkante der Ziffer und Grundlinie im Fach, in Pixeln, für die Maske

  // Gezeigt wird außerhalb der Reaktivität: das Bild setzt nur transform, Svelte zeichnet nur neu, wenn eine Stelle dazukommt
  let gezeigt = wert;
  let basis = { wert, rate, seit: Date.now(), takt };
  let baender: HTMLElement[] = [];
  let unschaerfe: Element[] = []; // feGaussianBlur je Fach
  let lage: number[] = []; // wie weit jedes Band gerade gedreht ist, 0 bis unter 10
  let ruhig = false;

  const ziel = () => stand(basis.wert, basis.rate, basis.seit, Date.now(), basis.takt);

  /**
   * Stellt die Bänder auf den Wert v. dt: Sekunden seit dem letzten Bild (0: sofort, ohne Rollen). Schnelle Stellen
   * folgen direkt; langsame rollen vorwärts zu ihrer Ziffer. Die Unschärfe folgt der Geschwindigkeit jedes Bands.
   */
  function zeichne(v: number, ganz: boolean, dt = 0) {
    const n = stellenVon(v);
    if (n !== stellen) { stellen = n; lage = []; return; } // das Bild danach findet die neuen Fächer
    const d = drehung(ganz ? Math.floor(v) : v, n);
    const grenze = 0.11 * (inhalt || zeile || 20); // stärkste Unschärfe in Pixeln, ein Neuntel der Schrifthöhe
    for (let i = 0; i < n; i++) {
      const b = baender[i];
      if (!b) continue;
      const proSekunde = basis.rate / 10 ** (n - 1 - i);
      let neu = d[i], tempo = 0;
      // Ein Band, das schon steht, dreht immer vorwärts zu seiner Ziffer, auch nach einem Sprung des Werts
      if (!ruhig && lage[i] !== undefined && (dt > 0 || !ganz)) ({ lage: neu, tempo } = band(lage[i], d[i], dt, proSekunde, ROLLEN, DIREKT));
      lage[i] = neu;
      b.style.transform = `translateY(${(-neu * 100) / 11}%)`;
      const sigma = ruhig ? 0 : verwischung(tempo, grenze);
      unschaerfe[i]?.setAttribute("stdDeviation", `0 ${sigma.toFixed(2)}`);
    }
  }

  $effect.pre(() => {
    basis = { wert, rate, seit: zeit ?? Date.now(), takt };
  });

  // Fächer neu einsammeln, wenn sich ihre Zahl ändert
  $effect(() => {
    stellen;
    baender = [...wurzel!.querySelectorAll<HTMLElement>(".band")];
    unschaerfe = [...wurzel!.querySelectorAll("feGaussianBlur")];
    zeichne(gezeigt, false);
  });

  // Breite eines Fachs: die breiteste Ziffer der Schrift, gemessen, sobald die Schrift da ist
  // Wo im Fach die Ziffer steht: Oberkante der 0 und Grundlinie in Pixeln ab der Oberkante des Fachs
  function lage0(stil: CSSStyleDeclaration, hoehe: number) {
    const ctx = typeof document !== "undefined" && document.createElement("canvas").getContext?.("2d");
    if (!ctx) return null;
    ctx.font = `${stil.fontWeight} ${stil.fontSize} ${stil.fontFamily}`;
    const m = ctx.measureText("0");
    const auf = m.fontBoundingBoxAscent, ab = m.fontBoundingBoxDescent, kopf = m.actualBoundingBoxAscent;
    if (!(auf > 0) || !(kopf > 0)) return null;
    const grund = (hoehe - (auf + (ab || 0))) / 2 + auf;
    return { oben: grund - kopf, grund };
  }

  $effect(() => {
    const miss = () => {
      const lineal = wurzel!.querySelector(".lineal")!;
      const stil = getComputedStyle(wurzel!);
      const gr = parseFloat(stil.fontSize) || 16;
      // Das Fach folgt der Laufweite des Texts drumherum (große Schrift läuft enger)
      const lauf = parseFloat(stil.letterSpacing) || 0;
      const w = Math.max(...[...lineal.children].map((c) => c.getBoundingClientRect().width));
      // Die Ziffern haben Vorbreite an beiden Seiten: 0,03 em enger berührt sich nichts und läuft ruhiger
      if (w > 0) breite = Math.ceil(((w + lauf) / gr - .03) * 1000) / 1000;
      const h = wurzel!.querySelector(".mass")?.getBoundingClientRect().height ?? 0;
      if (h > 0) {
        inhalt = h;
        const lh = parseFloat(stil.lineHeight); // "normal" ergibt NaN: dann ist die Zeile so hoch wie die Schrift
        zeile = Math.max(1, Math.floor(lh > 0 ? Math.min(lh, Math.max(h, lh)) : h));
        ziffer = lage0(stil, zeile);
      }
    };
    miss();
    document.fonts?.ready.then(miss);
  });

  $effect(() => {
    ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sichtbar = true, bild = 0, takt: ReturnType<typeof setInterval> | undefined, letzte = 0;

    const schritt = (t: number) => {
      const dt = letzte ? (t - letzte) / 1000 : 0;
      letzte = t;
      gezeigt = naechster(gezeigt, ziel(), basis.rate, Math.min(dt, 0.1));
      zeichne(gezeigt, false, Math.min(dt, 0.1));
      bild = requestAnimationFrame(schritt);
    };
    const halte = () => { cancelAnimationFrame(bild); clearInterval(takt); bild = 0; takt = undefined; letzte = 0; };
    const lauf = () => {
      halte();
      if (!sichtbar || document.hidden) return;
      if (ruhig) {
        const springe = () => { gezeigt = Math.max(gezeigt, ziel()); zeichne(gezeigt, true); };
        springe();
        takt = setInterval(springe, 1000);
      } else bild = requestAnimationFrame(schritt);
    };

    const beobachter = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; lauf(); }) : null;
    beobachter?.observe(wurzel!);
    document.addEventListener("visibilitychange", lauf);
    // Eine neue Messung: läuft das Bild, holt es sie weich ein (naechster); sonst zeigt sie sich sofort. Nie zurück.
    const neu = () => { if (bild) return; gezeigt = Math.max(gezeigt, ziel()); zeichne(gezeigt, true); };
    neuMessung = neu;
    lauf();
    const sage = setInterval(() => (ansage = lesbar(gezeigt)), 10000);
    return () => { halte(); clearInterval(sage); beobachter?.disconnect(); document.removeEventListener("visibilitychange", lauf); };
  });

  let neuMessung: (() => void) | null = null;
  $effect(() => {
    wert; rate; zeit; takt;
    neuMessung?.();
  });

  // Die Fächer von links: Ziffern und Tausenderpunkte
  const faecher = $derived(Array.from({ length: stellen }, (_, i) => ({ i, punkt: i > 0 && (stellen - i) % 3 === 0 })));
</script>

<span class="zaehler {groesse}" bind:this={wurzel} {...rest}>
  <span class="vorleser" aria-live="polite">{ansage}</span>
  <span class="ziffern" class:gerastert={zeile > 0} class:vermessen={!!ziffer} aria-hidden="true" style:--fach="{breite}em" style:--zeile="{zeile}px"
    style:--z-oben={ziffer ? `${ziffer.oben.toFixed(2)}px` : undefined} style:--z-grund={ziffer ? `${ziffer.grund.toFixed(2)}px` : undefined}>
    <!-- Ohne Leerraum zwischen den Fächern: jeder Umbruch hier stünde als Leerzeichen zwischen den Ziffern -->
    {#each faecher as f (f.i)}{#if f.punkt}<span class="punkt">.</span>{/if}<span class="fach"><span class="mass">0</span><span class="band" style:filter="url(#{uid}-u{f.i})">{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as z}<span>{z}</span>{/each}</span></span>{/each}
  </span>
  <!-- Senkrechte Unschärfe je Fach: CSS kennt nur eine runde, ein SVG-Filter kann nur nach oben und unten verwischen -->
  <svg class="filter" aria-hidden="true">{#each faecher as f (f.i)}<filter id="{uid}-u{f.i}" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="0 0" /></filter>{/each}</svg>
  <span class="lineal" aria-hidden="true">{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as z}<span>{z}</span>{/each}</span>
</span>

<style>
  .zaehler { position: relative; display: inline-block; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .gross { font-size: clamp(36px, 9vw, 96px); line-height: 1.05; font-weight: 600; letter-spacing: -.02em; }
  .text { font-weight: 600; }

  .vorleser, .lineal { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .lineal { width: auto; height: auto; visibility: hidden; clip-path: none; left: 0; top: 0; pointer-events: none; }
  .lineal span { display: inline-block; letter-spacing: 0; }

  /* Ein Fach: eine unsichtbare 0 gibt Höhe und Grundlinie, das Band mit 0 bis 9 und wieder 0 liegt darüber.
     Eine Maske verbirgt, was darüber und darunter liegt, ohne die Grundlinie zu verschieben (overflow: hidden täte das):
     Sie ist voll, wo die Ziffern stehen, und läuft in Ober- und Unterlänge weich aus. */
  .ziffern { display: inline; }
  /* Statt einer harten Kante blendet das Fach oben und unten weich aus; die stehende Ziffer liegt ganz im vollen Teil */
  /* overflow: clip schneidet das Band am Fach ab und nimmt es aus der Scrollhöhe der Seite, ohne (anders als hidden) die
     Grundlinie zu verschieben; contain: paint tut dasselbe, wo clip fehlt. Sichtbar ist dort ohnehin nur, was die Maske lässt. */
  .fach { position: relative; display: inline-block; width: var(--fach); text-align: center; letter-spacing: 0; contain: paint; overflow: clip;
    -webkit-mask-image: linear-gradient(transparent .1em, #000 .3em, #000 calc(100% - .3em), transparent calc(100% - .1em));
    mask-image: linear-gradient(transparent .1em, #000 .3em, #000 calc(100% - .3em), transparent calc(100% - .1em)); }
  /* Gemessen hängt die Maske an der Ziffer statt am Fach: voll von knapp über der 0 bis knapp unter die Grundlinie,
     darüber und darunter 0,2 em weich, in enger Zeile entsprechend kürzer; nichts davon reicht über die Zeile hinaus */
  .vermessen .fach {
    -webkit-mask-image: linear-gradient(transparent max(0px, calc(var(--z-oben) - .25em)), #000 max(calc(var(--z-oben) - .05em), calc(var(--z-oben) * .6)),
      #000 min(calc(var(--z-grund) + .11em), calc(var(--z-grund) + (100% - var(--z-grund)) * .4)), transparent min(calc(var(--z-grund) + .31em), 100%));
    mask-image: linear-gradient(transparent max(0px, calc(var(--z-oben) - .25em)), #000 max(calc(var(--z-oben) - .05em), calc(var(--z-oben) * .6)),
      #000 min(calc(var(--z-grund) + .11em), calc(var(--z-grund) + (100% - var(--z-grund)) * .4)), transparent min(calc(var(--z-grund) + .31em), 100%)); }
  .filter { position: absolute; width: 0; height: 0; overflow: hidden; }
  .mass { visibility: hidden; }
  .gerastert .fach, .gerastert .band span { line-height: var(--zeile); }
  .band { position: absolute; left: 0; right: 0; top: 0; display: flex; flex-direction: column; }
  .band span { display: block; }
  .punkt { letter-spacing: 0; }
  .gross .punkt { margin: 0 -.02em; }
</style>
