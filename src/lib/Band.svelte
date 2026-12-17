<script>
  import { prozent } from "./stufe.js";

  /**
   * Ein Ganzes in Teilen, je Teil eine Zeile: Name, Balken von 0 bis 100 % und Anteil. Name und Zahl stehen beim Balken,
   * es braucht keinen Schlüssel.
   * teile: [{ name, anteil, stufe }], anteil in Prozent, stufe "gut", "zaeh", "schlecht" oder "neutral" (Vorgabe) färbt den Balken.
   */
  let { teile = [], ...rest } = $props();

  const FARBE = { gut: "var(--f-gut)", zaeh: "var(--f-zaeh)", schlecht: "var(--f-schlecht)", neutral: "var(--tinte-2)" };

  const zeilen = $derived(teile.map((t) => ({ ...t, stufe: t.stufe ?? "neutral", wert: prozent(t.anteil, 1) })));
</script>

<ul class="band" {...rest}>
  {#each zeilen as t}
    <li>
      <span class="name">{t.name}</span>
      <span class="bahn" aria-hidden="true"><i data-stufe={t.stufe} style:--f={FARBE[t.stufe]} style:width="{Math.max(0, Math.min(100, t.anteil))}%"></i></span>
      <b>{t.wert}</b>
    </li>
  {/each}
</ul>

<style>
  .band { list-style: none; margin: 0; padding: 0; width: 100%; display: grid; grid-template-columns: max-content minmax(48px, 1fr) max-content;
    column-gap: var(--a-3); font-variant-numeric: tabular-nums; }
  /* Jede Zeile nimmt die Spalten des Ganzen, so stehen alle Balken bündig */
  li { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; align-items: center; height: 32px; }
  .name { color: var(--tinte-2); white-space: nowrap; }
  .bahn { display: block; height: 8px; }
  /* Winzige Teile bleiben sichtbar */
  .bahn i { display: block; height: 100%; min-width: var(--a-1); border-radius: 4px; background: var(--f); }
  b { font-weight: 600; text-align: right; }
</style>
