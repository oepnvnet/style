<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { stufe, prozent } from "./stufe.ts";
  import { spaet, spaetOben } from "./spaet.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    werte?: ({ anteil?: number | null } | null | undefined)[];
    gewaehlt?: number | null;
    wahlbar?: boolean;
    ab?: number;
    zeitraum?: string | null;
    legende?: boolean;
    onwahl?: (stunde: number) => void;
  }

  /**
   * Der Tag in 24 Säulen. werte: je Stunde { anteil }, der pünktliche Anteil in Prozent. Die Höhe ist, was zu spät kam
   * oder ausfiel (100 minus anteil), von 0 bis zu einer runden Obergrenze, die gerade reicht (spaet.ts): so ist die
   * Stunde mit den meisten Verspätungen die höchste Säule. Links stehen 0 %, die Mitte und die Obergrenze mit „zu spät“.
   * Die Farbe folgt dem pünktlichen Anteil in denselben drei Stufen wie überall; unter den Stunden steht eine kurze
   * Zeile, was die Farben heißen (und bei laufenden 24 Stunden der Zeitraum).
   * wahlbar: die Säulen sind Knöpfe und wählen ein Fenster von drei Stunden; gewaehlt ist dessen erste Stunde oder null.
   * onwahl(stunde) meldet die neue Wahl.
   * Stunden ohne Wert (fehlt am Ende, null oder ohne anteil) bleiben leer; ohne jeden Wert steht „Noch keine Daten“ über der Achse.
   * ab: die Uhrzeit der ersten Säule. werte[i] ist die Stunde ab + i, über Mitternacht weiter; für die letzten 24 Stunden
   * etwa ab={6}: die Achse zeigt 6 … 5 Uhr, die neueste Stunde rechts. gewaehlt und onwahl zählen Säulen, nicht Uhrzeiten.
   * zeitraum: kurze Angabe unter der Achse (Vorgabe: „Letzte 24 Stunden“, wenn ab ≠ 0, sonst leer).
   * legende: false blendet die Farben-Zeile aus (Vorgabe: true, sobald es Daten gibt).
   */
  let { werte = [], gewaehlt = $bindable(null), wahlbar = false, ab = 0, zeitraum = null, legende = true, onwahl, ...rest }: Props = $props();

  const uhr = (i: number) => (((ab + i) % 24) + 24) % 24;

  const da = (w: { anteil?: number | null } | null | undefined): w is { anteil: number } => w != null && Number.isFinite(w.anteil);
  const stunden = $derived(Array.from({ length: 24 }, (_, h) => h).filter((h) => da(werte[h])));
  const oben = $derived(spaetOben(stunden.map((h) => spaet(werte[h]!.anteil!))));
  const saeulen = $derived(
    Array.from({ length: 24 }, (_, h) => {
      const w = werte[h];
      if (!da(w)) return { h, uhr: uhr(h), leer: true, wort: `${uhr(h)} Uhr: keine Daten` };
      const s = spaet(w.anteil);
      // Eine Säule knapp über 0 % bleibt als schmaler Streifen sichtbar
      const hoehe = s > 0 ? Math.max(2, (s / oben) * 100) : 0;
      return { h, uhr: uhr(h), stufe: stufe(w.anteil), hoehe, wort: `${uhr(h)} Uhr: ${prozent(s)} zu spät` };
    }),
  );
  const leer = $derived(!stunden.length);
  const rollend = $derived((((ab % 24) + 24) % 24) !== 0);
  const zeitText = $derived(zeitraum ?? (rollend ? "Letzte 24 Stunden" : ""));
  const zeigeFuss = $derived(Boolean(zeitText) || (legende && !leer));
  const imFenster = (h: number) => gewaehlt != null && h >= gewaehlt && h < gewaehlt + 3;

  let gruppe = $state<HTMLElement>();

  function waehle(ab: number, fokus = false) {
    gewaehlt = Math.max(0, Math.min(21, ab));
    onwahl?.(gewaehlt);
    if (fokus) gruppe?.querySelectorAll("button")[gewaehlt + 1]?.focus();
  }

  function taste(e: KeyboardEvent) {
    const jetzt = gewaehlt ?? 0;
    const ziel = ({ ArrowLeft: jetzt - 1, ArrowDown: jetzt - 1, ArrowRight: jetzt + 1, ArrowUp: jetzt + 1, Home: 0, End: 21 } as Record<string, number | undefined>)[e.key];
    if (ziel === undefined) return;
    e.preventDefault();
    waehle(gewaehlt == null ? 0 : ziel, true);
  }
</script>

<div class="tagesverlauf" {...rest}>
  <div class="achse" aria-hidden="true"><span class="oben">{prozent(oben)}<small>zu spät</small></span><span class="mitte">{prozent(oben / 2)}</span><span>{prozent(0)}</span></div>
  <div class="saeulen" bind:this={gruppe} role="group" aria-label={wahlbar ? "Stunden wählen" : "Zu spät je Stunde"}>
    <i class="halb" aria-hidden="true"></i>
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
          {#if s.leer}<i class="ohne"></i>{:else}<i class="saeule {s.stufe}" style:height="{s.hoehe}%"></i>{/if}
        </span>
      {/if}
    {/each}
    {#if leer}<p class="keine">Noch keine Daten</p>{/if}
  </div>
  <div class="stunden" aria-hidden="true">
    {#each saeulen as s}<span>{#if s.uhr % 3}{""}{:else if s.uhr === 0 && rollend}0<span class="wort">{" Uhr"}</span>{:else}{s.uhr}{/if}</span>{/each}
  </div>
  {#if zeigeFuss}
    <div class="fuss">
      {#if zeitText}<span class="zeitraum">{zeitText}</span>{/if}
      {#if legende && !leer}
        <span class="farben">
          <span><i class="gut"></i>meist pünktlich</span>
          <span><i class="zaeh"></i>öfter zu spät</span>
          <span><i class="schlecht"></i>oft zu spät</span>
        </span>
      {/if}
    </div>
  {/if}
</div>

<style>
  /* Links die Achse von 0 bis zur Obergrenze, rechts die Säulen und darunter die Stunden */
  .tagesverlauf { container-type: inline-size; width: 100%; display: grid; grid-template-columns: 44px minmax(0, 1fr); column-gap: var(--a-2); padding-top: var(--a-2); }
  .saeulen, .stunden { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: var(--a-1); }
  .saeulen { height: 112px; position: relative; border-top: 1px dashed var(--linie-2); border-bottom: 1px solid var(--linie-2); }
  .halb { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed var(--linie); pointer-events: none; }
  .stunden { grid-column: 2; }
  /* Obergrenze, Mitte und 0 % stehen mittig auf ihrer Linie; „zu spät“ steht unter der Obergrenze */
  .achse { position: relative; height: 112px; font-size: 12px; line-height: 16px; color: var(--tinte-2); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .achse span { position: absolute; right: 0; top: -8px; }
  .achse span.mitte { top: calc(50% - 8px); color: var(--tinte-3); }
  .achse span:last-child { top: auto; bottom: -8px; }
  .achse small { display: block; font-size: 11px; line-height: 14px; color: var(--tinte-3); text-align: right; }

  .spalte { position: relative; z-index: 1; display: flex; align-items: flex-end; height: 100%; min-width: 0; padding: 0; border: 0; background: none; border-radius: var(--r-saeule) var(--r-saeule) 0 0; }
  button.spalte { cursor: pointer; }
  .saeule { display: block; width: 100%; position: relative; border-radius: var(--r-saeule) var(--r-saeule) 0 0; background: var(--f); transition: opacity .12s; }
  .blass { opacity: .32; }
  /* Eine Stunde ohne Wert: nur ein Strich auf der Achse, damit der Tag seine Länge behält */
  .ohne { display: block; width: 100%; height: 2px; border-radius: 1px; background: var(--linie); }
  .keine { position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; pointer-events: none;
    font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); }
  button.spalte:hover .blass { opacity: .6; }

  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }

  .stunden { padding-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-2); font-variant-numeric: tabular-nums; }
  /* Mittig unter ihrer Säule, auch wenn die Zahl breiter ist als die Säule; schmal steht statt „0 Uhr“ nur „0“ */
  .stunden > span { display: flex; justify-content: center; white-space: pre; }
  @container (max-width: 480px) { .stunden .wort { display: none; } }

  .fuss { grid-column: 2; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--a-1) var(--a-4);
    margin-top: var(--a-2); font-size: 12px; line-height: 16px; color: var(--tinte-2); }
  .zeitraum { white-space: nowrap; }
  .farben { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-3); }
  .farben span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .farben i { display: block; width: 8px; height: 8px; border-radius: 50%; background: var(--f); }
  @media (prefers-reduced-motion: reduce) { .saeule { transition: none; } }
</style>
