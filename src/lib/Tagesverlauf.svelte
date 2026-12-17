<script>
  import { stufe, prozent } from "./stufe.js";

  /**
   * Der Tag in 24 Säulen. werte: je Stunde { anteil, last }, anteil in Prozent färbt, last (0 bis 1) gibt die Höhe.
   * wahlbar: die Säulen sind Knöpfe und wählen ein Fenster von drei Stunden; gewaehlt ist dessen erste Stunde oder null.
   * onwahl(stunde) meldet die neue Wahl. Ohne wahlbar trägt die höchste Säule ihren Anteil.
   */
  let { werte = [], gewaehlt = $bindable(null), wahlbar = false, onwahl, ...rest } = $props();

  const saeulen = $derived(
    werte.map((w, h) => ({ h, stufe: stufe(w.anteil), hoehe: 8 + w.last * 92, wort: `${h} Uhr: ${prozent(w.anteil)} pünktlich` })),
  );
  const spitze = $derived(werte.reduce((best, w, h) => (w.last > werte[best].last ? h : best), 0));
  const imFenster = (h) => gewaehlt != null && h >= gewaehlt && h < gewaehlt + 3;

  const knoepfe = [];

  function waehle(ab, fokus = false) {
    gewaehlt = Math.max(0, Math.min(21, ab));
    onwahl?.(gewaehlt);
    if (fokus) knoepfe[gewaehlt + 1]?.focus();
  }

  function taste(e) {
    const jetzt = gewaehlt ?? 0;
    const ziel = { ArrowLeft: jetzt - 1, ArrowDown: jetzt - 1, ArrowRight: jetzt + 1, ArrowUp: jetzt + 1, Home: 0, End: 21 }[e.key];
    if (ziel === undefined) return;
    e.preventDefault();
    waehle(gewaehlt == null ? 0 : ziel, true);
  }
</script>

<div class="tagesverlauf" class:mitwort={!wahlbar} {...rest}>
  <div class="saeulen" role="group" aria-label={wahlbar ? "Stunden wählen" : "Pünktlichkeit je Stunde"}>
    {#each saeulen as s}
      {#if wahlbar}
        <button
          type="button"
          class="spalte"
          bind:this={knoepfe[s.h]}
          title={s.wort}
          aria-label={s.wort}
          aria-pressed={imFenster(s.h)}
          tabindex={(gewaehlt == null ? s.h === 0 : s.h === gewaehlt + 1) ? 0 : -1}
          onclick={() => waehle(s.h - 1)}
          onkeydown={taste}
        ><i class="saeule {s.stufe}" class:blass={gewaehlt != null && !imFenster(s.h)} style:height="{s.hoehe}%"></i></button>
      {:else}
        <span class="spalte" role="img" title={s.wort} aria-label={s.wort}>
          <i class="saeule {s.stufe}" style:height="{s.hoehe}%">
            {#if s.h === spitze}<em class:links={s.h < 2} class:rechts={s.h > 21}>{prozent(werte[s.h].anteil)}</em>{/if}
          </i>
        </span>
      {/if}
    {/each}
  </div>
  <div class="stunden" aria-hidden="true">
    {#each saeulen as s}<span>{s.h % 3 ? "" : s.h}</span>{/each}
  </div>
</div>

<style>
  .tagesverlauf { width: 100%; }
  .mitwort { padding-top: var(--a-5); }
  .saeulen, .stunden { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: var(--a-1); }
  .saeulen { height: 96px; }

  .spalte { display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; border-radius: var(--r-saeule) var(--r-saeule) 0 0; }
  button.spalte { cursor: pointer; }
  .saeule { display: block; width: 100%; position: relative; border-radius: var(--r-saeule) var(--r-saeule) 0 0; background: var(--f); transition: opacity .12s; }
  .blass { opacity: .32; }
  button.spalte:hover .blass { opacity: .6; }

  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }

  em { position: absolute; bottom: calc(100% + var(--a-1)); left: 50%; transform: translateX(-50%); white-space: nowrap;
    font-style: normal; font-size: var(--t-klein); font-weight: 600; line-height: 16px; color: var(--tinte); font-variant-numeric: tabular-nums; }
  em.links { left: 0; transform: none; }
  em.rechts { left: auto; right: 0; transform: none; }

  .stunden { padding-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-2); font-variant-numeric: tabular-nums; }
  .stunden span { text-align: center; }
  @media (prefers-reduced-motion: reduce) { .saeule { transition: none; } }
</style>
