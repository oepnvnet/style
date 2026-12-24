<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Stufe } from "./typen.ts";
  import { prozent } from "./stufe.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    teile?: { name: string; anteil: number; stufe?: Stufe | "neutral" }[];
  }

  /**
   * Ein Ganzes in Teilen, je Teil eine Zeile: Name, Balken von 0 bis 100 % mit gemeinsamer Nulllinie und sichtbarer
   * 100-%-Marke, und der Wert direkt am Ende seines Balkens. Name und Zahl stehen beim Balken, es braucht keinen Schlüssel.
   * teile: [{ name, anteil, stufe }], anteil in Prozent, stufe "gut", "zaeh", "schlecht" oder "neutral" (Vorgabe) färbt den Balken.
   */
  let { teile = [], ...rest }: Props = $props();

  const FARBE = { gut: "var(--f-gut)", zaeh: "var(--f-zaeh)", schlecht: "var(--f-schlecht)", neutral: "var(--tinte-2)" };

  const zeilen = $derived(
    teile.map((t) => {
      const p = Math.max(0, Math.min(100, t.anteil));
      return { ...t, anteil: p, stufe: t.stufe ?? ("neutral" as const), wert: prozent(t.anteil, 1) };
    }),
  );
  const wertCh = $derived(Math.max(5.5, ...zeilen.map((z) => z.wert.length)) + 1);
</script>

<div class="band-rahmen" style:--wert-ch="{wertCh}ch" {...rest}>
  <ul class="band">
    {#each zeilen as t}
      <li>
        <span class="name">{t.name}</span>
        <span class="spur">
          <span class="skala">
            <span class="bahn" aria-hidden="true"><i data-stufe={t.stufe} class:leer={t.anteil <= 0} style:--f={FARBE[t.stufe]} style:width="{t.anteil}%"></i></span>
            <b>{t.wert}</b>
          </span>
        </span>
      </li>
    {/each}
  </ul>
  <div class="achse" aria-hidden="true">
    <span class="spur"><span class="skala"><span>{prozent(0)}</span><span>{prozent(100)}</span></span></span>
  </div>
</div>

<style>
  .band-rahmen { width: 100%; font-variant-numeric: tabular-nums; --spalten: 14.5em minmax(140px, 1fr); }
  .band { list-style: none; margin: 0; padding: 0; width: 100%; }
  li { display: grid; grid-template-columns: var(--spalten); column-gap: var(--a-3); align-items: center; min-height: 36px; padding: 2px 0; }
  .name { color: var(--tinte-2); line-height: 1.3; }
  /* Platz rechts für den Wert am Balkenende, damit 100 % nie aus dem Rahmen läuft */
  .spur { display: block; min-width: 0; padding-right: calc(var(--wert-ch) + var(--a-2)); }
  .skala { position: relative; display: flex; align-items: center; width: 100%; min-height: 24px;
    border-left: 1px solid var(--linie); border-right: 1px dashed var(--linie-2); }
  .bahn { display: contents; }
  .bahn i { display: block; flex: 0 0 auto; height: 10px; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--f); }
  .bahn i.leer { min-width: 0; }
  /* Grund hinter der Zahl, damit die gestrichelte 100-%-Linie keine Ziffern schneidet */
  b { position: relative; z-index: 1; flex: 0 0 auto; margin-left: var(--a-2); padding: 0 3px; background: var(--grund);
    font-weight: 600; font-size: var(--t-klein); line-height: 16px; white-space: nowrap; color: var(--tinte); }

  .achse { display: grid; grid-template-columns: var(--spalten); column-gap: var(--a-3); margin-top: var(--a-1); font-size: 12px; line-height: 16px; color: var(--tinte-3); }
  .achse .spur { grid-column: 2; }
  .achse .skala { justify-content: space-between; min-height: 16px; border: 0; }

  /* Auf schmalen Schirmen steht der Name über dem Balken: so hat jeder Balken die ganze Breite */
  @media (max-width: 560px) {
    li { grid-template-columns: minmax(0, 1fr); row-gap: 2px; padding: var(--a-1) 0; }
    .achse { grid-template-columns: minmax(0, 1fr); }
    .achse .spur { grid-column: 1; }
  }
</style>
