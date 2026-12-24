<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Kreuzkopf, Kreuzzelle } from "./typen.ts";
  import { stufe } from "./stufe.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    zeilen?: Kreuzkopf[];
    spalten?: Kreuzkopf[];
    werte?: (Kreuzzelle | null)[][];
    art?: "anteil" | "wert";
    format?: (wert: number) => string;
    ecke?: string;
    legende?: boolean;
  }

  /**
   * Zwei Dimensionen gekreuzt: je Zeile und Spalte eine Zelle mit ihrem Wert, etwa Stunde × Wochentag.
   * zeilen, spalten: [{ name, href }] (href: der Name führt dorthin). werte[z][s]: { wert, text, href, blass } oder null.
   * blass: wenige Daten, die Zelle steht blass da.
   * art: "anteil" (Prozent; die Zelle in der Farbe ihrer Stufe) oder "wert" (Minuten, Anzahlen; je größer, desto dunkler).
   * format(wert): der Text einer Zelle ohne text; Vorgabe ganze Prozent ohne Zeichen oder eine Nachkommastelle.
   * ecke: was oben links steht, etwa die Einheit („%“, „min“).
   * Ist die Tabelle breiter als ihr Platz, rollt sie in sich; die erste Spalte bleibt stehen.
   */
  let { zeilen = [], spalten = [], werte = [], art = "anteil", format, ecke = "", legende = true, ...rest }: Props = $props();

  const fmt = $derived(format ?? ((w: number) => Number(w).toLocaleString("de-DE", { maximumFractionDigits: art === "anteil" ? 0 : 1 })));
  const da = (c: Kreuzzelle | null | undefined): c is Kreuzzelle & { wert: number } => c != null && Number.isFinite(c.wert);
  const groesster = $derived(Math.max(0, ...werte.flatMap((r) => (r ?? []).filter(da).map((c) => c.wert))));
  // Werte in vier Stufen getönt: so bleibt die Schrift auf jeder Zelle lesbar
  const ton = (w: number) => (groesster > 0 ? Math.min(4, Math.max(1, Math.ceil((w / groesster) * 4))) : 1);
  const klasse = (c: Kreuzzelle | null | undefined) => (!da(c) ? "leer" : art === "anteil" ? stufe(c.wert) : `ton${ton(c.wert)}`);
  const name = (x: Kreuzkopf): Exclude<Kreuzkopf, string> => (typeof x === "string" ? { name: x } : x ?? { name: "" });
</script>

<div class="kreuztabelle" {...rest}>
  <table>
    <thead>
      <tr>
        <th class="ecke" scope="col">{ecke}</th>
        {#each spalten.map(name) as s}
          <th scope="col">{#if s.href}<a href={s.href}>{s.name}</a>{:else}{s.name}{/if}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each zeilen.map(name) as z, i}
        <tr>
          <th scope="row">{#if z.href}<a href={z.href}>{z.name}</a>{:else}{z.name}{/if}</th>
          {#each spalten as _, j}
            {@const c = werte[i]?.[j]}
            <td class={klasse(c)} class:blass={c?.blass}>
              {#if !da(c)}<span aria-label="keine Daten">–</span>
              {:else if c.href}<a href={c.href}>{c.text ?? fmt(c.wert)}</a>
              {:else}{c.text ?? fmt(c.wert)}{/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  {#if legende && art === "anteil" && zeilen.length && spalten.length}
    <p class="farben">
      <span><i class="gut"></i>meist pünktlich</span>
      <span><i class="zaeh"></i>öfter zu spät</span>
      <span><i class="schlecht"></i>oft zu spät</span>
    </p>
  {/if}
</div>

<style>
  .kreuztabelle { width: 100%; overflow-x: auto; font-variant-numeric: tabular-nums; }
  table { border-collapse: separate; border-spacing: 2px; font-size: var(--t-klein); line-height: 16px; }
  th { font-weight: 500; color: var(--tinte-2); white-space: nowrap; }
  thead th { padding: 0 var(--a-1) var(--a-1); text-align: center; vertical-align: bottom; }
  tbody th { position: sticky; left: 0; z-index: 1; background: var(--grund); padding: 4px var(--a-2) 4px 0; text-align: left; max-width: 16em; white-space: normal; line-height: 1.25; }
  .ecke { position: sticky; left: 0; z-index: 1; background: var(--grund); text-align: left; padding-left: 0; }
  th a, td a { color: inherit; text-decoration: none; }
  th a:hover, td a:hover { text-decoration: underline; text-underline-offset: 3px; }
  td { min-width: 36px; height: 32px; padding: 0 var(--a-1); text-align: center; border-radius: var(--r-saeule); color: var(--tinte); background: var(--z, transparent); }
  td a { display: block; line-height: 32px; margin: 0 calc(-1 * var(--a-1)); }
  td.leer { color: var(--tinte-3); }
  /* Wenige Halte: ruhigere Füllung, Schrift bleibt im Kontrast gut lesbar */
  td.blass { color: var(--tinte-2); }
  td.gut.blass { --z: color-mix(in srgb, var(--f-gut) 12%, transparent); }
  td.zaeh.blass { --z: color-mix(in srgb, var(--f-zaeh) 16%, transparent); }
  td.schlecht.blass { --z: color-mix(in srgb, var(--f-schlecht) 14%, transparent); }

  td.gut { --z: color-mix(in srgb, var(--f-gut) 26%, transparent); }
  td.zaeh { --z: color-mix(in srgb, var(--f-zaeh) 34%, transparent); }
  td.schlecht { --z: color-mix(in srgb, var(--f-schlecht) 30%, transparent); }
  td.ton1 { --z: color-mix(in srgb, var(--tinte-3) 10%, transparent); }
  td.ton2 { --z: color-mix(in srgb, var(--tinte-3) 25%, transparent); }
  td.ton3 { --z: color-mix(in srgb, var(--tinte-3) 42%, transparent); }
  td.ton4 { --z: color-mix(in srgb, var(--tinte-3) 62%, transparent); }

  .farben { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-3); margin: var(--a-2) 0 0; font-size: 12px; line-height: 16px; color: var(--tinte-2); }
  .farben span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .farben i { display: block; width: 8px; height: 8px; border-radius: 50%; }
  .farben i.gut { background: var(--f-gut); }
  .farben i.zaeh { background: var(--f-zaeh); }
  .farben i.schlecht { background: var(--f-schlecht); }
</style>
