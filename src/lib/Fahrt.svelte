<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { stufeVerspaetung } from "./stufe.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    zeit?: string;
    minute?: string;
    linie: string;
    ziel: string;
    gleis?: string | null;
    neuesGleis?: string | null;
    verspaetung?: number | null;
    ausfall?: boolean;
    einzeilig?: boolean;
  }

  /**
   * Eine Abfahrt der Tafel. zeit: ganze Uhrzeit wie „15:02“ (ersatzweise minute wie „02“). linie: „ICE 617“. ziel: „München Hbf“.
   * gleis und neuesGleis: bei einem Wechsel steht „Gleis 7 statt 8“ da; sonst bleibt das Gleis neutral neben der Verspätung.
   * verspaetung in Minuten aus den gemeldeten Zeiten, 0 heißt pünktlich. Ohne verspaetung (null) kam keine Meldung:
   * dann steht „nach Fahrplan“ da, leise und mit leerem Ring statt Punkt, denn ob die Fahrt pünktlich war, weiß niemand.
   * ausfall: die Fahrt fiel aus.
   * einzeilig: Zeit, Linie, Ziel, Gleis und Verspätung in einer Zeile; lange Ziele brechen sauber um, statt abgeschnitten zu werden.
   */
  let { zeit = "", minute = "", linie, ziel, gleis = "", neuesGleis = "", verspaetung = null, ausfall = false, einzeilig = false, ...rest }: Props = $props();

  const uhr = $derived(zeit || minute);
  const gleisText = $derived(ausfall ? "" : neuesGleis ? `Gleis ${neuesGleis} statt ${gleis}` : gleis ? `Gleis ${gleis}` : "");
  const zustand = $derived.by(() => {
    if (ausfall) return { text: "fiel aus", stufe: "schlecht" };
    const wann = verspaetung == null || !Number.isFinite(verspaetung) ? "nach Fahrplan" : verspaetung > 0 ? `${verspaetung} ${verspaetung === 1 ? "Minute" : "Minuten"} später` : "pünktlich";
    return { text: wann, stufe: stufeVerspaetung(verspaetung) };
  });
</script>

<div class="fahrt" class:aus={ausfall} class:einzeilig {...rest}>
  <span class="minute">{uhr}</span>
  <b class="linie">{linie}</b>
  <b class="ziel" title={ziel}>{ziel}</b>
  <div class="rechts">
    {#if gleisText}<span class="gleis" class:wechsel={!!neuesGleis}>{gleisText}</span>{/if}
    <small class={zustand.stufe}><i class="punkt" aria-hidden="true"></i>{zustand.text}</small>
  </div>
</div>

<style>
  /* Zwei Zeilen: oben ganze Uhrzeit, Linie und Ziel (bricht bei Bedarf sauber um), darunter getrennt Gleis und Verspätung */
  .fahrt { display: grid; grid-template-columns: minmax(32px, auto) minmax(44px, 64px) minmax(0, 1fr); column-gap: var(--a-3); row-gap: 2px; align-items: baseline;
    min-width: 0; font-variant-numeric: tabular-nums; }
  .minute { font-size: var(--t-lesen); font-weight: 600; line-height: 24px; white-space: nowrap; }
  .linie { font-weight: 600; line-height: 24px; white-space: nowrap; }
  .ziel { font-weight: 600; line-height: 1.35; overflow-wrap: break-word; }
  .rechts { grid-column: 2 / -1; display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--a-3); row-gap: 2px; font-size: var(--t-klein); line-height: 18px; }
  .gleis { color: var(--tinte-2); white-space: nowrap; }
  .gleis.wechsel { color: var(--zaeh); font-weight: 600; }
  small { font-size: var(--t-klein); line-height: 18px; color: var(--tinte-2); white-space: nowrap; }
  /* Der Punkt vor dem Zustand: gefüllt in der Farbe der Stufe, ohne Meldung nur ein Ring */
  .punkt { display: inline-block; width: 8px; height: 8px; margin-right: var(--a-1); border-radius: 50%; background: var(--f); vertical-align: 1px; }
  .gut { color: var(--gut); --f: var(--f-gut); }
  .zaeh { color: var(--zaeh); --f: var(--f-zaeh); }
  .schlecht { color: var(--schlecht); --f: var(--f-schlecht); }
  .ohne { color: var(--tinte-2); }
  .ohne .punkt { background: none; border: 1.5px solid var(--linie-2); }
  .aus .minute, .aus b { text-decoration: line-through; color: var(--tinte-2); }

  /* Eine Zeile: ganze Zeit, Linie, Ziel mit vollem Platz (bricht um statt abzuschneiden), rechts getrennt Gleis und Zustand */
  .einzeilig { grid-template-columns: minmax(46px, auto) minmax(56px, 76px) minmax(0, 1fr) auto; column-gap: var(--a-3); align-items: baseline; }
  .einzeilig .minute, .einzeilig .linie { line-height: 28px; }
  .einzeilig .ziel { line-height: 1.35; padding: 3px 0; }
  .einzeilig .rechts { grid-column: auto; flex-wrap: nowrap; justify-content: flex-end; align-items: baseline; column-gap: var(--a-4); line-height: 28px; }
  .einzeilig small { line-height: 28px; text-align: right; }
</style>
