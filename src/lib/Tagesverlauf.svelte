<script>
  import { stufe, prozent } from "./stufe.js";

  /**
   * Der Tag in 24 Säulen. werte: je Stunde { anteil, last }, anteil in Prozent färbt, last (0 bis 1) gibt die Höhe.
   * wahlbar: die Säulen sind Knöpfe und wählen ein Fenster von drei Stunden; gewaehlt ist dessen erste Stunde oder null.
   * onwahl(stunde) meldet die neue Wahl. Ohne wahlbar trägt die höchste Säule ihren Anteil.
   * Stunden ohne Wert (fehlt am Ende, null oder ohne anteil) bleiben leer; ohne jeden Wert steht „Noch keine Daten“ über der Achse.
   */
  let { werte = [], gewaehlt = $bindable(null), wahlbar = false, onwahl, ...rest } = $props();

  const da = (w) => w != null && Number.isFinite(w.anteil) && Number.isFinite(w.last);
  const saeulen = $derived(
    Array.from({ length: 24 }, (_, h) => {
      const w = werte[h];
      if (!da(w)) return { h, leer: true, wort: `${h} Uhr: keine Daten` };
      return { h, stufe: stufe(w.anteil), hoehe: 8 + Math.max(0, Math.min(1, w.last)) * 92, wort: `${h} Uhr: ${prozent(w.anteil)} pünktlich` };
    }),
  );
  const leer = $derived(saeulen.every((s) => s.leer));
  const spitze = $derived(saeulen.reduce((best, s) => (!s.leer && (best < 0 || werte[s.h].last > werte[best].last) ? s.h : best), -1));
  const imFenster = (h) => gewaehlt != null && h >= gewaehlt && h < gewaehlt + 3;

  let gruppe = $state();

  function waehle(ab, fokus = false) {
    gewaehlt = Math.max(0, Math.min(21, ab));
    onwahl?.(gewaehlt);
    if (fokus) gruppe?.querySelectorAll("button")[gewaehlt + 1]?.focus();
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
  <div class="saeulen" bind:this={gruppe} role="group" aria-label={wahlbar ? "Stunden wählen" : "Pünktlichkeit je Stunde"}>
    {#each saeulen as s}
      {#if wahlbar}
        <button
          type="button"
          class="spalte"
          title={s.wort}
          aria-label={s.wort}
          aria-pressed={imFenster(s.h)}
          tabindex={(gewaehlt == null ? s.h === 0 : s.h === gewaehlt + 1) ? 0 : -1}
          onclick={() => waehle(s.h - 1)}
          onkeydown={taste}
        >{#if s.leer}<i class="ohne"></i>{:else}<i class="saeule {s.stufe}" class:blass={gewaehlt != null && !imFenster(s.h)} style:height="{s.hoehe}%"></i>{/if}</button>
      {:else}
        <span class="spalte" role="img" title={s.wort} aria-label={s.wort}>
          {#if s.leer}<i class="ohne"></i>{:else}<i class="saeule {s.stufe}" style:height="{s.hoehe}%">
            {#if s.h === spitze}<em class:links={s.h < 2} class:rechts={s.h > 21}>{prozent(werte[s.h].anteil)}</em>{/if}
          </i>{/if}
        </span>
      {/if}
    {/each}
    {#if leer}<p class="keine">Noch keine Daten</p>{/if}
  </div>
  <div class="stunden" aria-hidden="true">
    {#each saeulen as s}<span>{s.h % 3 ? "" : s.h}</span>{/each}
  </div>
</div>

<style>
  .tagesverlauf { width: 100%; }
  .mitwort { padding-top: var(--a-5); }
  .saeulen, .stunden { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: var(--a-1); }
  .saeulen { height: 96px; position: relative; }

  .spalte { display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; border-radius: var(--r-saeule) var(--r-saeule) 0 0; }
  button.spalte { cursor: pointer; }
  .saeule { display: block; width: 100%; position: relative; border-radius: var(--r-saeule) var(--r-saeule) 0 0; background: var(--f); transition: opacity .12s; }
  .blass { opacity: .32; }
  /* Eine Stunde ohne Wert: nur ein Strich auf der Achse, damit der Tag seine Länge behält */
  .ohne { display: block; width: 100%; height: 2px; border-radius: 1px; background: var(--linie); }
  .keine { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none;
    font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); }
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
