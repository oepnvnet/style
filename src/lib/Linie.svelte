<script>
  /**
   * Die Seiten als Halte einer Linie, für den Fuß jeder Seite. Jeder Halt ist ein Ring wie im Zeichen (Soll); die
   * gelbe Scheibe (Ist) liegt wie im Zeichen links unten hinter dem Ring der aktuellen Seite.
   * Mit der Maus folgt die Scheibe dem Zeiger über die ganze Breite von `bereich`, federnd verzögert, und bleibt am
   * nächsten Halt stehen, sobald der Zeiger ruht; verlässt er den Bereich, kehrt sie zur aktuellen Seite zurück. Der
   * Halt unter ihr ist hervorgehoben. Der Tastaturfokus führt sie genauso. Auf Touch und bei reduzierter Bewegung
   * folgt sie nicht, bei reduzierter Bewegung springt sie zu Fokus oder Zeiger auf einem Halt.
   * halte: [{ wert, name, href }]. aktuell: wert der aktuellen Seite. name: Name der Leiste für Vorleser.
   * bereich: Element, über dem die Scheibe dem Zeiger folgt (Vorgabe: das umgebende footer, sonst die Linie selbst).
   * ende: Snippet am Ende der Linie, etwa die Bahnhofsuhr; die Linie läuft durch die Mitte der Ringe bis daran.
   * --linie-grund: Grund der Fläche, auf der die Linie steht (füllt die Ringe; Vorgabe --grund).
   */
  let { halte = [], aktuell, name = "Seiten", bereich, ende, ...rest } = $props();

  const RING = 20; // Durchmesser, Strich 5 und Versatz der Scheibe 6,4 wie im Zeichen (286 : 143 : 183)
  const VERSATZ = 6.4;
  const K = 120, D = 2 * Math.sqrt(120) * 0.72; // Feder: leicht unterdämpft, setzt nach gut einer halben Sekunde

  let wurzel = $state();
  let leiste = $state();
  let scheibe = $state();
  let endeEl = $state();
  let oben = $state(0); // Platz über den Ringen, damit die Linie durch die Mitte von `ende` läuft
  let nah = $state(-1);
  let mitten = []; // Mitte jedes Rings in Pixeln ab dem linken Rand der Leiste

  const hier = $derived(Math.max(0, halte.findIndex((h) => h.wert === aktuell)));

  let x = 0, v = 0, ziel = 0, bild = 0, letzte = 0, gemessen = false;
  const ruhig = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function zeichne() {
    if (scheibe) {
      scheibe.style.transform = `translateX(${x - VERSATZ - RING / 2}px)`;
    }
    // Hervorgehoben ist der Halt, über dem die Scheibe gerade steht
    let n = -1;
    mitten.forEach((m, i) => { if (Math.abs(m - x) < RING * 0.8) n = i; });
    if (n !== nah) nah = n;
  }

  function schritt(t) {
    const dt = letzte ? Math.min(0.033, (t - letzte) / 1000) : 1 / 60;
    letzte = t;
    v += (K * (ziel - x) - D * v) * dt;
    x += v * dt;
    if (Math.abs(ziel - x) < 0.2 && Math.abs(v) < 4) { x = ziel; v = 0; bild = 0; letzte = 0; zeichne(); return; }
    zeichne();
    bild = requestAnimationFrame(schritt);
  }

  function fahre(z, sofort = false) {
    ziel = z;
    if (scheibe) scheibe.dataset.ziel = String(Math.round(z));
    if (sofort || ruhig() || typeof requestAnimationFrame !== "function") {
      cancelAnimationFrame?.(bild);
      bild = 0; x = z; v = 0;
      zeichne();
    } else if (!bild) bild = requestAnimationFrame(schritt);
  }

  const zuHalt = (i, sofort) => fahre(mitten[i] ?? RING / 2, sofort);
  const naechster = (p) => mitten.reduce((b, m, i) => (Math.abs(m - p) < Math.abs(mitten[b] - p) ? i : b), 0);

  function missHalte() {
    const l = leiste.getBoundingClientRect().left;
    mitten = [...leiste.querySelectorAll(".halt")].map((a) => a.getBoundingClientRect().left - l + RING / 2);
  }

  function miss() {
    if (!leiste) return;
    missHalte();
    if (endeEl) oben = Math.max(0, Math.round((endeEl.getBoundingClientRect().height - RING) / 2));
    zuHalt(hier, !gemessen || !bild);
    gemessen = true;
  }

  $effect(() => {
    halte; hier; endeEl;
    miss();
    const beobachter = typeof ResizeObserver === "function" ? new ResizeObserver(() => miss()) : null;
    beobachter?.observe(leiste);
    if (endeEl) beobachter?.observe(endeEl);
    return () => beobachter?.disconnect();
  });

  // Der Zeiger über dem Bereich: die Scheibe folgt, nach 350 ms Ruhe steht sie am nächsten Halt
  $effect(() => {
    const flaeche = bereich ?? wurzel.closest("footer") ?? wurzel;
    let ruhe = 0;
    // Beim Hereinkommen frisch messen: Schrift oder Breite können sich seit dem letzten Mal geändert haben
    const herein = (e) => { if (e.pointerType !== "touch") missHalte(); };
    const bewegt = (e) => {
      if (e.pointerType === "touch" || ruhig()) return;
      const p = e.clientX - leiste.getBoundingClientRect().left;
      const z = Math.min(mitten[mitten.length - 1] ?? 0, Math.max(mitten[0] ?? 0, p));
      clearTimeout(ruhe);
      ruhe = setTimeout(() => zuHalt(naechster(z)), 350);
      if (document.activeElement && leiste.contains(document.activeElement)) return; // der Fokus führt
      fahre(z);
    };
    const weg = (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(ruhe);
      if (!leiste.contains(document.activeElement)) zuHalt(hier);
    };
    flaeche.addEventListener("pointerenter", herein);
    flaeche.addEventListener("pointermove", bewegt);
    flaeche.addEventListener("pointerleave", weg);
    return () => {
      clearTimeout(ruhe);
      cancelAnimationFrame?.(bild);
      bild = 0;
      flaeche.removeEventListener("pointerenter", herein);
      flaeche.removeEventListener("pointermove", bewegt);
      flaeche.removeEventListener("pointerleave", weg);
    };
  });

  function fokusRaus(e) {
    if (!leiste.contains(e.relatedTarget)) zuHalt(hier);
  }

  // Bei reduzierter Bewegung springt die Scheibe zu dem Halt, auf den man zeigt
  function zeigeAuf(i, e) {
    if (e.pointerType !== "touch" && ruhig()) zuHalt(i, true);
  }
</script>

<div class="linie" bind:this={wurzel} style:--oben="{oben}px" {...rest}>
  <nav class="halte" class:mitEnde={!!ende} bind:this={leiste} aria-label={name} style:--n={halte.length} onfocusout={fokusRaus}>
    <span class="strecke" aria-hidden="true"></span>
    <span class="scheibe" bind:this={scheibe} aria-hidden="true"></span>
    {#each halte as h, i (h.wert)}
      <a class="halt" class:nah={i === nah} href={h.href} aria-current={i === hier ? "page" : undefined}
        onfocus={() => { missHalte(); zuHalt(i); }} onpointerenter={(e) => zeigeAuf(i, e)}>
        <span class="ring"></span><span class="name" data-name={h.name}>{h.name}</span>
      </a>
    {/each}
  </nav>
  {#if ende}<div class="ende" bind:this={endeEl}>{@render ende()}</div>{/if}
</div>

<style>
  .linie { display: flex; align-items: flex-start; }

  /* Die Ringe stehen links in gleich breiten Spalten; die Linie läuft durch ihre Mitte */
  .halte { position: relative; isolation: isolate; flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    padding-top: var(--oben); }
  .strecke { position: absolute; z-index: 0; left: 10px; right: calc(100% / var(--n) - 10px); top: calc(var(--oben) + 8.5px); height: 3px;
    background: var(--tinte); }
  .mitEnde .strecke { right: 0; }

  .halt { position: relative; display: grid; justify-items: start; gap: var(--a-3); padding-bottom: var(--a-2); color: var(--tinte-2);
    font-weight: 500; text-decoration: none; transition: color .12s; }
  .halt:hover, .halt.nah, .halt[aria-current] { color: var(--tinte); }
  .halt:focus-visible { outline-offset: 6px; border-radius: 4px; }
  .name { display: inline-grid; }
  .halt[aria-current] .name { font-weight: 600; }
  /* Hält die Breite des fetten Schnitts frei */
  .name::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }

  /* Ring: Füllung unter der Scheibe, Strich darüber; so liegt die Scheibe hinter dem Ring wie im Zeichen */
  .ring { position: relative; width: 20px; height: 20px; }
  .ring::before, .ring::after { content: ""; position: absolute; inset: 0; border-radius: 50%; }
  .ring::before { z-index: 1; background: var(--linie-grund, var(--grund)); }
  .ring::after { z-index: 3; box-shadow: inset 0 0 0 5px var(--tinte); }

  .scheibe { position: absolute; z-index: 2; left: 0; top: calc(var(--oben) + 6.4px); width: 20px; height: 20px; border-radius: 50%;
    background: var(--gelb); pointer-events: none; will-change: transform; }

  .ende { flex: none; margin-left: -1px; }
  @media (prefers-reduced-motion: reduce) { .halt { transition: none; } }
</style>
