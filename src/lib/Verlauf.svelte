<script lang="ts" generics="E extends Verlaufswert">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Verlaufswert } from "./typen.ts";
  import { prozent, stufe } from "./stufe.ts";
  import { achse, marken, zeitName } from "./verlauf.ts";
  import { spaet } from "./spaet.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    werte?: E[];
    art?: "anteil" | "wert";
    format?: (wert: number) => string;
    beschriftet?: string;
    gewaehlt?: string | null;
    onwahl?: (eintrag: E) => void;
  }

  /**
   * Ein Wert je Tag oder je Stunde als Säulen, für 2 bis 366 Tage oder bis 72 Stunden.
   * werte: [{ zeit, wert, text, stufe, blass, href }]. zeit: "2026-12-16" (Tag), "2026-12-16 08" (Stunde) oder "08"
   *   (eine Stunde über mehrere Tage), in Reihe.
   *   wert null: keine Daten, die Säule bleibt ein Strich. text: der Wert, wie er dasteht (sonst format(wert)).
   *   blass: wenige Daten, die Säule ist blass. wenig: zu wenige für eine Aussage; die Zeit bleibt ohne Säule, sagt es
   *   im Titel und zählt nicht für die Achse. ausfall: an diesem Tag fiel alles aus; statt der Säule steht ein gestreiftes Feld
   *   über die ganze Höhe, und unter dem Bild sagt eine Zeile, was es heißt. zusatz: Text hinter dem Wert im Titel. href: die Säule führt dorthin.
   * art: "anteil" (wert ist der pünktliche Anteil in Prozent; gezeichnet wird, was zu spät kam oder ausfiel, 100 minus
   *   wert, von 0 bis zu einer runden Obergrenze mit „zu spät“ daran, Farbe nach der Stufe des pünktlichen Anteils)
   *   oder "wert" (Minuten, Anzahlen; Achse von 0 bis zum größten Wert, grau).
   * gewaehlt: die Zeit der gewählten Säule; die anderen werden blass. onwahl(eintrag): die Säulen sind Knöpfe.
   * Unter der Achse stehen so viele Tage oder Stunden, wie Platz haben.
   */
  let { werte = [], art = "anteil", format, beschriftet = "keine", gewaehlt = null, onwahl, ...rest }: Props = $props();

  const fmt = $derived(format ?? (art === "anteil" ? (w: number) => prozent(w) : (w: number) => Number(w).toLocaleString("de-DE", { maximumFractionDigits: 1 })));
  const da = (e: E | null | undefined): e is E & { wert: number } => e != null && Number.isFinite(e.wert) && !e.wenig && !e.ausfall;
  // Bei Anteilen steht die Säule für den Rest zu 100 %: was zu spät kam oder ausfiel
  const hoch = (w: number) => (art === "anteil" ? spaet(w) : w);
  const a = $derived(achse(werte.filter(da).map((e) => hoch(e.wert)), art));
  const saeulen = $derived(
    werte.map((e, i) => {
      const name = zeitName(e?.zeit);
      if (e?.ausfall) return { i, e, ausfall: true, leer: false, wort: `${name}: fiel aus` };
      if (!da(e)) return { i, e, leer: true, wort: `${name}: ${e?.wenig ? "zu wenig Fahrten für eine Aussage" : "keine Daten"}` };
      const w = hoch(e.wert);
      const text = art === "anteil" ? `${prozent(w)} zu spät` : e.text ?? fmt(e.wert);
      const anteil = (Math.max(a.unten, Math.min(a.oben, w)) - a.unten) / (a.oben - a.unten);
      // Eine Säule knapp über 0 bleibt als schmaler Streifen sichtbar; genau 0 bleibt 0
      const hoehe = w > a.unten ? Math.max(2, anteil * 100) : 0;
      return { i, e, text, hoehe, wort: `${name}: ${text}${e.zusatz ? `, ${e.zusatz}` : ""}`, stufe: e.stufe ?? (art === "anteil" ? stufe(e.wert) : "") };
    }),
  );
  const leer = $derived(!saeulen.some((s) => !s.leer));
  const nurWenig = $derived(leer && werte.some((e) => e?.wenig));
  const n = $derived(Math.max(1, werte.length));
  const fuge = $derived(n > 120 ? 0 : n > 60 ? 1 : n > 31 ? 2 : 4);

  let flaeche = $state<HTMLElement>();
  let breite = $state(640);
  $effect(() => {
    if (!flaeche || typeof ResizeObserver === "undefined") return;
    const r = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) breite = e.contentRect.width; });
    r.observe(flaeche);
    return () => r.disconnect();
  });
  const unter = $derived(marken(werte.map((e) => e?.zeit), breite));
  const mitte = (i: number) => `${((i + 0.5) / n) * 100}%`;
  const wahl = $derived(!!onwahl);
</script>

<div class="verlauf" {...rest}>
  <div class="achse" aria-hidden="true">
    {#if art === "anteil"}
      <span>{prozent(a.oben)}<small>zu spät</small></span>
      <span class="mitte">{prozent(a.oben / 2)}</span>
      <span>{prozent(0)}</span>
    {:else}
      <span>{fmt(a.oben)}</span>
      <span>{fmt(a.unten)}</span>
    {/if}
  </div>
  <div class="saeulen" bind:this={flaeche} class:dicht={fuge === 0} role="group" aria-label="Verlauf" style:--n={n} style:--fuge="{fuge}px">
    {#if art === "anteil"}<i class="halb" aria-hidden="true"></i>{/if}
    {#each saeulen as s (s.i)}
      {@const blass = s.e?.blass || (gewaehlt != null && s.e?.zeit !== gewaehlt)}
      {#if s.e?.href}
        <a class="spalte" href={s.e.href} title={s.wort} aria-label={s.wort}>
          {#if s.leer}<i class="ohne"></i>{:else if s.ausfall}<i class="ausfall"></i>{:else}<i class="saeule {s.stufe}" class:blass style:--hoehe="{s.hoehe}%"></i>{/if}
        </a>
      {:else if wahl}
        <button class="spalte" type="button" title={s.wort} aria-label={s.wort} aria-pressed={s.e?.zeit === gewaehlt} onclick={!s.leer ? () => onwahl!(s.e) : undefined}>
          {#if s.leer}<i class="ohne"></i>{:else if s.ausfall}<i class="ausfall"></i>{:else}<i class="saeule {s.stufe}" class:blass style:--hoehe="{s.hoehe}%"></i>{/if}
        </button>
      {:else}
        <span class="spalte" role="img" title={s.wort} aria-label={s.wort}>
          {#if s.leer}<i class="ohne"></i>{:else if s.ausfall}<i class="ausfall"></i>{:else}<i class="saeule {s.stufe}" class:blass style:--hoehe="{s.hoehe}%"></i>{/if}
        </span>
      {/if}
    {/each}
    {#if leer}<p class="keine"><span>{nurWenig ? "Zu wenig Fahrten für eine Aussage" : "Keine Daten"}</span></p>{/if}
  </div>
  <div class="zeiten" aria-hidden="true">
    {#each unter as m (m.i)}<span style:left={mitte(m.i)} class:links={m.i === 0} class:rechts={m.i === n - 1}>{m.text}</span>{/each}
  </div>
  {#if saeulen.some((s) => s.ausfall)}<p class="erklaert"><i class="ausfall"></i>fiel aus</p>{/if}
</div>

<style>
  /* Links die Achse ab 0, rechts die Säulen und darunter die Tage oder Stunden */
  .verlauf { width: 100%; display: grid; grid-template-columns: 48px minmax(0, 1fr); column-gap: var(--a-2); padding-top: var(--a-2); font-variant-numeric: tabular-nums; }
  .saeulen { position: relative; height: 120px; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: var(--fuge);
    border-top: 1px dashed var(--linie-2); border-bottom: 1px solid var(--linie-2); }
  .halb { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed var(--linie); pointer-events: none; }
  .achse { position: relative; height: 120px; font-size: 12px; line-height: 16px; color: var(--tinte-2); white-space: nowrap; }
  .achse span { position: absolute; right: 0; top: -8px; }
  .achse span.mitte { top: calc(50% - 8px); color: var(--tinte-3); }
  .achse span:last-child { top: auto; bottom: -8px; }
  .achse small { display: block; font-size: 11px; line-height: 14px; color: var(--tinte-3); text-align: right; }

  .spalte { position: relative; z-index: 1; display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; color: inherit; }
  a.spalte, button.spalte { cursor: pointer; }
  a.spalte:focus-visible, button.spalte:focus-visible { outline: 2px solid var(--fokus); outline-offset: 1px; }
  /* Die Säule ist immer so hoch wie das Bild und zeigt nur ihren unteren Teil: so verschiebt sich nichts, wenn neue Werte kommen */
  .saeule { display: block; width: 100%; height: 100%; clip-path: inset(calc(100% - var(--hoehe)) 0 0 round var(--r-saeule) var(--r-saeule) 0 0); background: var(--f, var(--tinte-3)); transition: opacity .12s; }
  .dicht { --r-saeule: 0px; }
  .blass { opacity: .35; }
  a.spalte:hover .saeule, button.spalte:hover .saeule { opacity: .75; }
  .ohne { display: block; width: 100%; height: 2px; border-radius: 1px; background: var(--linie); }
  .keine { position: absolute; inset: 0; z-index: 2; margin: 0; display: grid; place-items: center; pointer-events: none; font-size: var(--t-klein); color: var(--tinte-2); }
  /* Die Linien der Achse laufen nicht durch den Satz */
  .keine span { padding: 0 var(--a-2); background: var(--grund); }

  /* Gestreift statt gefüllt: so ist ein Ausfall auch ohne Farbe keine besonders hohe Säule */
  .ausfall { display: block; width: 100%; height: 100%; border-radius: var(--r-saeule) var(--r-saeule) 0 0;
    background: repeating-linear-gradient(135deg, var(--f-schlecht) 0 3px, transparent 3px 6px); }
  .erklaert { grid-column: 2; display: flex; align-items: center; gap: var(--a-2); margin: var(--a-2) 0 0; font-size: 12px; line-height: 16px; color: var(--tinte-2); }
  .erklaert .ausfall { width: 12px; height: 12px; border-radius: 2px; }

  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }

  .zeiten { grid-column: 2; position: relative; height: 20px; padding-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-2); }
  .zeiten span { position: absolute; top: var(--a-1); transform: translateX(-50%); white-space: nowrap; }
  .zeiten span.links { transform: translateX(-4px); }
  .zeiten span.rechts { transform: translateX(calc(-100% + 4px)); }

  @media (prefers-reduced-motion: reduce) { .saeule { transition: none; } }
</style>
