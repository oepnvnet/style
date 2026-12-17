<script>
  import { prozent, stufe } from "./stufe.js";
  import { achse, marken, zeitName } from "./verlauf.js";

  /**
   * Ein Wert je Tag oder je Stunde als Säulen, für 2 bis 366 Tage oder bis 72 Stunden.
   * werte: [{ zeit, wert, text, stufe, blass, href }]. zeit: "2026-12-16" (Tag), "2026-12-16 08" (Stunde) oder "08"
   *   (eine Stunde über mehrere Tage), in Reihe.
   *   wert null: keine Daten, die Säule bleibt ein Strich. text: der Wert, wie er dasteht (sonst format(wert)).
   *   blass: wenige Daten, die Säule ist blass. href: die Säule führt dorthin.
   * art: "anteil" (Prozent; Achse von 70 % oder dem Zehner unter dem kleinsten Wert bis 100 %, Farbe nach Stufe) oder
   *   "wert" (Minuten, Anzahlen; Achse von 0 bis zum größten Wert, grau).
   * beschriftet: welche Säule ihre Zahl trägt, "tiefste" (Vorgabe für Anteile), "hoechste" (Vorgabe für Werte) oder "keine".
   * gewaehlt: die Zeit der gewählten Säule; die anderen werden blass. onwahl(eintrag): die Säulen sind Knöpfe.
   * Unter der Achse stehen so viele Tage oder Stunden, wie Platz haben.
   */
  let { werte = [], art = "anteil", format, beschriftet, gewaehlt = null, onwahl, ...rest } = $props();

  const fmt = $derived(format ?? (art === "anteil" ? (w) => prozent(w) : (w) => Number(w).toLocaleString("de-DE", { maximumFractionDigits: 1 })));
  const da = (e) => e != null && Number.isFinite(e.wert);
  const a = $derived(achse(werte.filter(da).map((e) => e.wert), art));
  const saeulen = $derived(
    werte.map((e, i) => {
      const name = zeitName(e?.zeit);
      if (!da(e)) return { i, e, leer: true, wort: `${name}: keine Daten` };
      const text = e.text ?? fmt(e.wert);
      const anteil = (Math.max(a.unten, Math.min(a.oben, e.wert)) - a.unten) / (a.oben - a.unten);
      // Eine Säule am unteren Ende bleibt als schmaler Streifen sichtbar
      const hoehe = e.wert > a.unten || art === "anteil" ? Math.max(4, anteil * 100) : 0;
      return { i, e, text, hoehe, wort: `${name}: ${text}`, stufe: e.stufe ?? (art === "anteil" ? stufe(e.wert) : "") };
    }),
  );
  const welche = $derived(beschriftet ?? (art === "anteil" ? "tiefste" : "hoechste"));
  const markiert = $derived.by(() => {
    if (welche === "keine") return -1;
    let best = -1;
    for (const s of saeulen) {
      if (s.leer) continue;
      if (best < 0 || (welche === "tiefste" ? s.e.wert < saeulen[best].e.wert : s.e.wert > saeulen[best].e.wert)) best = s.i;
    }
    return best;
  });
  const leer = $derived(!saeulen.some((s) => !s.leer));
  const n = $derived(Math.max(1, werte.length));
  const fuge = $derived(n > 120 ? 0 : n > 60 ? 1 : n > 31 ? 2 : 4);

  let flaeche = $state();
  let breite = $state(640);
  $effect(() => {
    if (!flaeche || typeof ResizeObserver === "undefined") return;
    const r = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) breite = e.contentRect.width; });
    r.observe(flaeche);
    return () => r.disconnect();
  });
  const unter = $derived(marken(werte.map((e) => e?.zeit), breite));
  // Die Zahl steht über der höchsten Säule unter ihrer Breite (rund 48 Pixel), damit sie keine Nachbarsäule schneidet
  const ueber = $derived.by(() => {
    if (markiert < 0) return 0;
    const k = Math.ceil(28 / Math.max(1, breite / n));
    return Math.max(0, ...saeulen.filter((s) => !s.leer && Math.abs(s.i - markiert) <= k).map((s) => s.hoehe));
  });
  const mitte = (i) => `${((i + 0.5) / n) * 100}%`;
  const wahl = $derived(!!onwahl);
</script>

<div class="verlauf" {...rest}>
  <div class="achse" aria-hidden="true"><span>{fmt(a.oben)}</span><span>{fmt(a.unten)}</span></div>
  <div class="saeulen" bind:this={flaeche} class:dicht={fuge === 0} role="group" aria-label="Verlauf" style:--n={n} style:--fuge="{fuge}px">
    {#each saeulen as s (s.i)}
      {@const blass = s.e?.blass || (gewaehlt != null && s.e?.zeit !== gewaehlt)}
      <svelte:element
        this={s.e?.href ? "a" : wahl ? "button" : "span"}
        class="spalte"
        href={s.e?.href}
        type={!s.e?.href && wahl ? "button" : undefined}
        role={s.e?.href || wahl ? undefined : "img"}
        title={s.wort}
        aria-label={s.wort}
        aria-pressed={!s.e?.href && wahl ? s.e?.zeit === gewaehlt : undefined}
        onclick={!s.e?.href && wahl && !s.leer ? () => onwahl(s.e) : undefined}
      >
        {#if s.leer}<i class="ohne"></i>{:else}<i class="saeule {s.stufe}" class:blass style:height="{s.hoehe}%"></i>{/if}
      </svelte:element>
    {/each}
    {#if markiert >= 0}
      {@const s = saeulen[markiert]}
      <em class:links={markiert < n * 0.1} class:rechts={markiert > n * 0.9} style:left={mitte(markiert)} style:bottom="calc({ueber}% + var(--a-1))">{s.text}</em>
    {/if}
    {#if leer}<p class="keine">Noch keine Daten</p>{/if}
  </div>
  <div class="zeiten" aria-hidden="true">
    {#each unter as m (m.i)}<span style:left={mitte(m.i)} class:links={m.i === 0} class:rechts={m.i === n - 1}>{m.text}</span>{/each}
  </div>
</div>

<style>
  /* Links die Achse mit ihren beiden Enden, rechts die Säulen und darunter die Tage oder Stunden */
  .verlauf { width: 100%; display: grid; grid-template-columns: 48px minmax(0, 1fr); column-gap: var(--a-2); padding-top: var(--a-5); font-variant-numeric: tabular-nums; }
  .saeulen { position: relative; height: 120px; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: var(--fuge);
    border-top: 1px dashed var(--linie); border-bottom: 1px solid var(--linie-2); }
  .achse { position: relative; height: 120px; font-size: 12px; line-height: 16px; color: var(--tinte-2); white-space: nowrap; }
  .achse span { position: absolute; right: 0; top: -8px; }
  .achse span + span { top: auto; bottom: -8px; }

  .spalte { position: relative; display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; color: inherit; }
  a.spalte, button.spalte { cursor: pointer; }
  a.spalte:focus-visible, button.spalte:focus-visible { outline: 2px solid var(--fokus); outline-offset: 1px; }
  .saeule { display: block; width: 100%; border-radius: var(--r-saeule) var(--r-saeule) 0 0; background: var(--f, var(--tinte-3)); transition: opacity .12s; }
  .dicht .saeule { border-radius: 0; }
  .blass { opacity: .35; }
  a.spalte:hover .saeule, button.spalte:hover .saeule { opacity: .75; }
  .ohne { display: block; width: 100%; height: 2px; border-radius: 1px; background: var(--linie); }
  .keine { position: absolute; inset: 0; margin: 0; display: grid; place-items: center; pointer-events: none; font-size: var(--t-klein); color: var(--tinte-2); }

  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }

  em { position: absolute; transform: translateX(-50%); white-space: nowrap; pointer-events: none;
    font-style: normal; font-size: var(--t-klein); font-weight: 600; line-height: 16px; color: var(--tinte); }
  em.links { transform: none; }
  em.rechts { transform: translateX(-100%); }

  .zeiten { grid-column: 2; position: relative; height: 20px; padding-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-2); }
  .zeiten span { position: absolute; top: var(--a-1); transform: translateX(-50%); white-space: nowrap; }
  .zeiten span.links { transform: translateX(-4px); }
  .zeiten span.rechts { transform: translateX(calc(-100% + 4px)); }
  @media (prefers-reduced-motion: reduce) { .saeule { transition: none; } }
</style>
