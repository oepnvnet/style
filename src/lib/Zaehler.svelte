<script>
  import { lesbar, naechster, stand, stellenVon, ziffern } from "./zaehler.js";

  /**
   * Der laufende Zähler, etwa der Datenpunkte. Jede Ziffer steht in einem festen Fach so breit wie die breiteste
   * Ziffer; zwischen zwei Messungen zählt er mit der Rate weiter und geht nie zurück. Breiter wird er nur, wenn eine Stelle dazukommt.
   * wert: der gemessene Stand. rate: was je Sekunde dazukommt. zeit: wann gemessen wurde (ms, Vorgabe: als wert kam).
   * groesse: "text" (im Satz, Größe und Schnitt vom Text drumherum) oder "gross" (die Aussage einer Seite).
   * Vorleser hören die Zahl, höchstens alle 10 Sekunden neu. Bei reduzierter Bewegung springt die Zahl jede Sekunde.
   * Das Zählen läuft nur, solange der Zähler zu sehen und der Reiter vorn ist. Zu lesen ist immer eine ganze Zahl:
   * jede Stelle springt im Takt von Ziffer zu Ziffer, ohne Unschärfe und ohne halbe Ziffern.
   */
  let { wert = 0, rate = 0, zeit, groesse = "text", ...rest } = $props();

  // Die gezeigte Zahl wechselt höchstens so oft (ms): schneller wäre nur Flimmern
  const TAKT = 90;

  let wurzel = $state();
  let stellen = $state(stellenVon(wert));
  let ansage = $state(lesbar(wert));
  let breite = $state(0.62); // em, wird gemessen
  let zeile = $state(0); // Höhe einer Ziffernzeile in ganzen Pixeln, damit jede Ziffer auf derselben Grundlinie liegt

  // Gezeigt wird außerhalb der Reaktivität: das Bild setzt nur transform, Svelte zeichnet nur neu, wenn eine Stelle dazukommt
  let gezeigt = wert;
  let basis = { wert, rate, seit: Date.now() };
  let baender = [];
  let lage = []; // die Ziffer, auf der jedes Band steht
  let getaktet = Math.floor(wert), taktZeit = 0; // die ganze Zahl, die gerade zu lesen ist
  let ruhig = false;

  const ziel = () => stand(basis.wert, basis.rate, basis.seit, Date.now());

  /** Stellt die Bänder auf den Wert v. sofort: ohne auf den Takt zu warten (erste Anzeige, neue Messung). */
  function zeichne(v, sofort = false) {
    const jetzt = Date.now();
    if (!sofort && jetzt - taktZeit < TAKT) return;
    getaktet = Math.floor(Math.max(0, v));
    taktZeit = jetzt;
    const n = stellenVon(getaktet);
    if (n !== stellen) { stellen = n; lage = []; return; } // das Bild danach findet die neuen Fächer
    ziffern(getaktet, n).forEach((z, i) => {
      const b = baender[i];
      if (!b || lage[i] === z) return;
      lage[i] = z;
      b.style.transform = `translateY(${(-z * 100) / 11}%)`;
    });
  }

  $effect.pre(() => {
    basis = { wert, rate, seit: zeit ?? Date.now() };
  });

  // Fächer neu einsammeln, wenn sich ihre Zahl ändert
  $effect(() => {
    stellen;
    baender = [...wurzel.querySelectorAll(".band")];
    lage = [];
    zeichne(gezeigt, true);
  });

  // Breite eines Fachs: die breiteste Ziffer der Schrift, gemessen, sobald die Schrift da ist
  $effect(() => {
    const miss = () => {
      const lineal = wurzel.querySelector(".lineal");
      const stil = getComputedStyle(wurzel);
      const gr = parseFloat(stil.fontSize) || 16;
      // Das Fach folgt der Laufweite des Texts drumherum (große Schrift läuft enger)
      const lauf = parseFloat(stil.letterSpacing) || 0;
      const w = Math.max(...[...lineal.children].map((c) => c.getBoundingClientRect().width));
      // Die Ziffern haben Vorbreite an beiden Seiten: 0,03 em enger berührt sich nichts und läuft ruhiger
      if (w > 0) breite = Math.ceil(((w + lauf) / gr - .03) * 1000) / 1000;
      const h = wurzel.querySelector(".mass")?.getBoundingClientRect().height;
      if (h > 0) zeile = Math.round(h);
    };
    miss();
    document.fonts?.ready.then(miss);
  });

  $effect(() => {
    ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sichtbar = true, bild = 0, takt = 0, letzte = 0;

    const schritt = (t) => {
      const dt = letzte ? (t - letzte) / 1000 : 0;
      letzte = t;
      gezeigt = naechster(gezeigt, ziel(), basis.rate, Math.min(dt, 1));
      zeichne(gezeigt);
      bild = requestAnimationFrame(schritt);
    };
    const halte = () => { cancelAnimationFrame(bild); clearInterval(takt); bild = 0; takt = 0; letzte = 0; };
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
    beobachter?.observe(wurzel);
    document.addEventListener("visibilitychange", lauf);
    // Eine neue Messung zeigt sich sofort, auch wenn kein Bild läuft (die Zahl geht dabei nie zurück)
    const neu = () => { gezeigt = Math.max(gezeigt, ziel() - basis.rate * 2); zeichne(gezeigt, true); };
    neuMessung = neu;
    lauf();
    const sage = setInterval(() => (ansage = lesbar(gezeigt)), 10000);
    return () => { halte(); clearInterval(sage); beobachter?.disconnect(); document.removeEventListener("visibilitychange", lauf); };
  });

  let neuMessung = null;
  $effect(() => {
    wert; rate; zeit;
    neuMessung?.();
  });

  // Die Fächer von links: Ziffern und Tausenderpunkte
  const faecher = $derived(Array.from({ length: stellen }, (_, i) => ({ i, punkt: i > 0 && (stellen - i) % 3 === 0 })));
</script>

<span class="zaehler {groesse}" bind:this={wurzel} {...rest}>
  <span class="vorleser" aria-live="polite">{ansage}</span>
  <span class="ziffern" class:gerastert={zeile > 0} aria-hidden="true" style:--fach="{breite}em" style:--zeile="{zeile}px">
    <!-- Ohne Leerraum zwischen den Fächern: jeder Umbruch hier stünde als Leerzeichen zwischen den Ziffern -->
    {#each faecher as f (f.i)}{#if f.punkt}<span class="punkt">.</span>{/if}<span class="fach"><span class="mass">0</span><span class="band">{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as z}<span>{z}</span>{/each}</span></span>{/each}
  </span>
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
     clip-path schneidet ab, ohne die Grundlinie zu verschieben (overflow täte das). */
  .ziffern { display: inline; }
  .fach { position: relative; display: inline-block; width: var(--fach); text-align: center; letter-spacing: 0; clip-path: inset(0 -.1em); }
  .mass { visibility: hidden; }
  .gerastert .fach, .gerastert .band span { line-height: var(--zeile); }
  .band { position: absolute; left: 0; right: 0; top: 0; display: flex; flex-direction: column; }
  .band span { display: block; }
  .punkt { letter-spacing: 0; }
  .gross .punkt { margin: 0 -.02em; }
</style>
