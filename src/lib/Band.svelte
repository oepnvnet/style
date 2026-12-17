<script>
  import { prozent } from "./stufe.js";

  /**
   * Ein Ganzes in Teilen als ein Band, darunter der Schlüssel.
   * teile: [{ name, anteil, stufe }], anteil in Prozent, stufe "gut", "zaeh", "schlecht" oder "neutral" (Vorgabe).
   */
  let { teile = [], ...rest } = $props();

  const FARBE = { gut: "var(--f-gut)", zaeh: "var(--f-zaeh)", schlecht: "var(--f-schlecht)", neutral: "var(--tinte-2)" };

  const zeilen = $derived(teile.map((t) => ({ ...t, stufe: t.stufe ?? "neutral", wert: prozent(t.anteil, 1) })));
  const vorgelesen = $derived(zeilen.map((t) => `${t.name} ${t.wert}`).join(", "));
</script>

<div class="band-mit-schluessel" {...rest}>
  <div class="band" role="img" aria-label={vorgelesen}>
    {#each zeilen as t}<i data-stufe={t.stufe} style:--f={FARBE[t.stufe]} style:flex-grow={t.anteil}></i>{/each}
  </div>
  <div class="schluessel" aria-hidden="true">
    {#each zeilen as t}<span style:--f={FARBE[t.stufe]}>{t.name}<b>{t.wert}</b></span>{/each}
  </div>
</div>

<style>
  .band-mit-schluessel { width: 100%; }
  .band { display: flex; height: 16px; border-radius: 8px; overflow: hidden; gap: 2px; }
  /* Winzige Teile bleiben sichtbar */
  .band i { flex: 0 0 0; min-width: var(--a-1); background: var(--f); }

  .schluessel { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-5); margin-top: var(--a-3); font-size: var(--t-klein); color: var(--tinte-2); font-variant-numeric: tabular-nums; }
  .schluessel span { white-space: nowrap; }
  .schluessel span::before { content: ""; display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: var(--a-2); background: var(--f); }
  .schluessel b { color: var(--tinte); font-weight: 600; margin-left: var(--a-1); }
</style>
