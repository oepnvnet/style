<script>
  import { drehung, lesbar, naechster, stand, stellenVon } from "./zaehler.js";

  /**
   * Der laufende Zähler, etwa der Datenpunkte. Jede Ziffer steht in einem festen Fach so breit wie die breiteste
   * Ziffer und dreht nach oben wie ein Zählwerk; zwischen zwei Messungen läuft er stetig mit der Rate weiter und
   * geht nie zurück. Breiter wird er nur, wenn eine Stelle dazukommt.
   * wert: der gemessene Stand. rate: was je Sekunde dazukommt. zeit: wann gemessen wurde (ms, Vorgabe: als wert kam).
   * groesse: "text" (im Satz, Größe und Schnitt vom Text drumherum) oder "gross" (die Aussage einer Seite).
   * Vorleser hören die Zahl, höchstens alle 10 Sekunden neu. Bei reduzierter Bewegung springt die Zahl jede Sekunde.
   * Das Drehen läuft nur, solange der Zähler zu sehen und der Reiter vorn ist.
   */
  let { wert = 0, rate = 0, zeit, groesse = "text", ...rest } = $props();

  let wurzel = $state();
  let stellen = $state(stellenVon(wert));
  let ansage = $state(lesbar(wert));
  let breite = $state(0.62); // em, wird gemessen
  let zeile = $state(0); // Höhe einer Ziffernzeile in ganzen Pixeln, damit jede Ziffer auf derselben Grundlinie liegt

  // Gezeigt wird außerhalb der Reaktivität: das Bild setzt nur transform, Svelte zeichnet nur neu, wenn eine Stelle dazukommt
  let gezeigt = wert;
  let basis = { wert, rate, seit: Date.now() };
  let baender = [];

  const ziel = () => stand(basis.wert, basis.rate, basis.seit, Date.now());

  function zeichne(v, ganz) {
    const n = stellenVon(v);
    if (n !== stellen) { stellen = n; return; } // das Bild danach findet die neuen Fächer
    const d = drehung(ganz ? Math.floor(v) : v, n);
    for (let i = 0; i < n; i++) {
      const b = baender[i];
      if (b) b.style.transform = `translateY(${(-d[i] * 100) / 11}%)`;
    }
  }

  $effect.pre(() => {
    basis = { wert, rate, seit: zeit ?? Date.now() };
  });

  // Fächer neu einsammeln, wenn sich ihre Zahl ändert
  $effect(() => {
    stellen;
    baender = [...wurzel.querySelectorAll(".band")];
    zeichne(gezeigt, false);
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
    const ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sichtbar = true, bild = 0, takt = 0, letzte = 0;

    const schritt = (t) => {
      const dt = letzte ? (t - letzte) / 1000 : 0;
      letzte = t;
      gezeigt = naechster(gezeigt, ziel(), basis.rate, Math.min(dt, 1));
      zeichne(gezeigt, false);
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
    const neu = () => { gezeigt = Math.max(gezeigt, ziel() - basis.rate * 2); zeichne(gezeigt, ruhig); };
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

  // Die Fächer von links: Ziffern und Tausenderpunkte. Ein Fach, das mehr als 15 Ziffern je Sekunde dreht, ist
  // leicht unscharf wie ein schnelles Rad; bei reduzierter Bewegung nicht.
  const faecher = $derived(Array.from({ length: stellen }, (_, i) => ({
    i, punkt: i > 0 && (stellen - i) % 3 === 0, schnell: rate / 10 ** (stellen - 1 - i) > 15,
  })));
</script>

<span class="zaehler {groesse}" bind:this={wurzel} {...rest}>
  <span class="vorleser" aria-live="polite">{ansage}</span>
  <span class="ziffern" class:gerastert={zeile > 0} aria-hidden="true" style:--fach="{breite}em" style:--zeile="{zeile}px">
    <!-- Ohne Leerraum zwischen den Fächern: jeder Umbruch hier stünde als Leerzeichen zwischen den Ziffern -->
    {#each faecher as f (f.i)}{#if f.punkt}<span class="punkt">.</span>{/if}<span class="fach" class:schnell={f.schnell}><span class="mass">0</span><span class="band">{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as z}<span>{z}</span>{/each}</span></span>{/each}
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
     clip-path schneidet ab, ohne die Grundlinie zu verschieben (overflow täte das). Das Fenster ist so hoch wie die
     Ziffern selbst (das Fach reicht mit Ober- und Unterlänge der Schrift weiter): eine drehende Ziffer ragt so nie
     über die Zeile der stehenden hinaus. */
  .ziffern { display: inline; }
  .fach { position: relative; display: inline-block; width: var(--fach); text-align: center; letter-spacing: 0; clip-path: inset(.27em -.1em); }
  .mass { visibility: hidden; }
  .gerastert .fach, .gerastert .band span { line-height: var(--zeile); }
  .band { position: absolute; left: 0; right: 0; top: 0; display: flex; flex-direction: column; }
  .band span { display: block; }
  .schnell .band { filter: blur(.035em); opacity: .85; }
  @media (prefers-reduced-motion: reduce) { .schnell .band { filter: none; opacity: 1; } }
  .punkt { letter-spacing: 0; }
  .gross .punkt { margin: 0 -.02em; }
</style>
