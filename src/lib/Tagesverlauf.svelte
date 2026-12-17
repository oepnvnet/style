<script>
  import { stufe, prozent } from "./stufe.js";

  /**
   * Der Tag in 24 Säulen. werte: je Stunde { anteil } in Prozent. Die Höhe ist der pünktliche Anteil auf einer Achse von
   * 70 % (oder dem nächsten Zehner unter der schlechtesten Stunde) bis 100 %; beide Enden stehen links daran.
   * Die Farbe sagt dasselbe in drei Stufen.
   * wahlbar: die Säulen sind Knöpfe und wählen ein Fenster von drei Stunden; gewaehlt ist dessen erste Stunde oder null.
   * onwahl(stunde) meldet die neue Wahl. Ohne wahlbar trägt die schlechteste Stunde ihren Anteil.
   * Stunden ohne Wert (fehlt am Ende, null oder ohne anteil) bleiben leer; ohne jeden Wert steht „Noch keine Daten“ über der Achse.
   * ab: die Uhrzeit der ersten Säule. werte[i] ist die Stunde ab + i, über Mitternacht weiter; für die letzten 24 Stunden
   * etwa ab={6}: die Achse zeigt 6 … 5 Uhr, die neueste Stunde rechts. gewaehlt und onwahl zählen Säulen, nicht Uhrzeiten.
   */
  let { werte = [], gewaehlt = $bindable(null), wahlbar = false, ab = 0, onwahl, ...rest } = $props();

  const uhr = (i) => (((ab + i) % 24) + 24) % 24;

  const da = (w) => w != null && Number.isFinite(w.anteil);
  const anteil = (h) => Math.max(0, Math.min(100, werte[h].anteil));
  const stunden = $derived(Array.from({ length: 24 }, (_, h) => h).filter((h) => da(werte[h])));
  // Unteres Ende der Achse: 70 %, an einem schlechten Tag der nächste Zehner unter der schlechtesten Stunde
  const unten = $derived(Math.min(70, Math.floor(Math.min(100, ...stunden.map(anteil)) / 10) * 10));
  const saeulen = $derived(
    Array.from({ length: 24 }, (_, h) => {
      if (!da(werte[h])) return { h, uhr: uhr(h), leer: true, wort: `${uhr(h)} Uhr: keine Daten` };
      // Eine Säule am unteren Ende bleibt als schmaler Streifen sichtbar
      const hoehe = Math.max(4, ((anteil(h) - unten) / (100 - unten)) * 100);
      return { h, uhr: uhr(h), stufe: stufe(werte[h].anteil), hoehe, wort: `${uhr(h)} Uhr: ${prozent(werte[h].anteil)} pünktlich` };
    }),
  );
  const leer = $derived(!stunden.length);
  // Die Stunde mit dem kleinsten Anteil trägt ihre Zahl; bei Gleichstand die frühere
  const tief = $derived(stunden.reduce((best, h) => (best < 0 || werte[h].anteil < werte[best].anteil ? h : best), -1));
  // Die Zahl steht über der höchsten Säule zwei Stunden links und rechts davon, damit sie keine Nachbarsäule schneidet
  const ueber = $derived(Math.max(0, ...saeulen.filter((s) => !s.leer && Math.abs(s.h - tief) <= 2).map((s) => s.hoehe)));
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
  <div class="achse" aria-hidden="true"><span>{prozent(100)}</span><span>{prozent(unten)}</span></div>
  <div class="saeulen" bind:this={gruppe} role="group" aria-label={wahlbar ? "Stunden wählen" : "Pünktlich je Stunde"}>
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
          {#if s.leer}<i class="ohne"></i>{:else}<i class="saeule {s.stufe}" style:height="{s.hoehe}%"></i>
            {#if s.h === tief}<em class:links={s.h < 2} class:rechts={s.h > 21} style:bottom="calc({ueber}% + var(--a-1))">{prozent(werte[s.h].anteil)}</em>{/if}
          {/if}
        </span>
      {/if}
    {/each}
    {#if leer}<p class="keine">Noch keine Daten</p>{/if}
  </div>
  <div class="stunden" aria-hidden="true">
    {#each saeulen as s}<span>{s.uhr % 3 ? "" : s.uhr}</span>{/each}
  </div>
</div>

<style>
  /* Links die Achse mit ihren beiden Enden, rechts die Säulen und darunter die Stunden */
  .tagesverlauf { width: 100%; display: grid; grid-template-columns: 40px minmax(0, 1fr); column-gap: var(--a-2); }
  .mitwort { padding-top: var(--a-5); }
  .saeulen, .stunden { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: var(--a-1); }
  .saeulen { height: 96px; position: relative; border-top: 1px dashed var(--linie); border-bottom: 1px solid var(--linie-2); }
  .stunden { grid-column: 2; }
  /* Die beiden Zahlen stehen mittig auf der gestrichelten Linie oben und der Grundlinie unten */
  .achse { position: relative; height: 96px; font-size: 12px; line-height: 16px; color: var(--tinte-2); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .achse span { position: absolute; right: 0; top: -8px; }
  .achse span + span { top: auto; bottom: -8px; }

  .spalte { position: relative; display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; border-radius: var(--r-saeule) var(--r-saeule) 0 0; }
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

  em { position: absolute; left: 50%; transform: translateX(-50%); white-space: nowrap;
    font-style: normal; font-size: var(--t-klein); font-weight: 600; line-height: 16px; color: var(--tinte); font-variant-numeric: tabular-nums; }
  em.links { left: 0; transform: none; }
  em.rechts { left: auto; right: 0; transform: none; }

  .stunden { padding-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-2); font-variant-numeric: tabular-nums; }
  .stunden span { text-align: center; }
  @media (prefers-reduced-motion: reduce) { .saeule { transition: none; } }
</style>
