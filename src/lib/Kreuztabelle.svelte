<script>
  import { stufe } from "./stufe.js";

  /**
   * Zwei Dimensionen gekreuzt: je Zeile und Spalte eine Zelle mit ihrem Wert, etwa Stunde × Wochentag.
   * zeilen, spalten: [{ name, href }] (href: der Name führt dorthin). werte[z][s]: { wert, text, href, blass } oder null.
   * blass: wenige Daten, die Zelle steht blass da.
   * art: "anteil" (Prozent; die Zelle in der Farbe ihrer Stufe) oder "wert" (Minuten, Anzahlen; je größer, desto dunkler).
   * format(wert): der Text einer Zelle ohne text; Vorgabe ganze Prozent ohne Zeichen oder eine Nachkommastelle.
   * ecke: was oben links steht, etwa die Einheit („%“, „min“).
   * Ist die Tabelle breiter als ihr Platz, rollt sie in sich; die erste Spalte bleibt stehen.
   */
  let { zeilen = [], spalten = [], werte = [], art = "anteil", format, ecke = "", ...rest } = $props();

  const fmt = $derived(format ?? ((w) => Number(w).toLocaleString("de-DE", { maximumFractionDigits: art === "anteil" ? 0 : 1 })));
  const da = (c) => c != null && Number.isFinite(c.wert);
  const groesster = $derived(Math.max(0, ...werte.flatMap((r) => (r ?? []).filter(da).map((c) => c.wert))));
  // Werte in vier Stufen getönt: so bleibt die Schrift auf jeder Zelle lesbar
  const ton = (w) => (groesster > 0 ? Math.min(4, Math.max(1, Math.ceil((w / groesster) * 4))) : 1);
  const klasse = (c) => (!da(c) ? "leer" : art === "anteil" ? stufe(c.wert) : `ton${ton(c.wert)}`);
  const name = (x) => (typeof x === "string" ? { name: x } : x ?? { name: "" });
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
</div>

<style>
  .kreuztabelle { width: 100%; overflow-x: auto; font-variant-numeric: tabular-nums; }
  table { border-collapse: separate; border-spacing: 2px; font-size: var(--t-klein); line-height: 16px; }
  th { font-weight: 500; color: var(--tinte-2); white-space: nowrap; }
  thead th { padding: 0 var(--a-1) var(--a-1); text-align: center; vertical-align: bottom; }
  tbody th { position: sticky; left: 0; z-index: 1; background: var(--grund); padding: 0 var(--a-2) 0 0; text-align: left; max-width: 12em; overflow: hidden; text-overflow: ellipsis; }
  .ecke { position: sticky; left: 0; z-index: 1; background: var(--grund); text-align: left; padding-left: 0; }
  th a, td a { color: inherit; text-decoration: none; }
  th a:hover, td a:hover { text-decoration: underline; text-underline-offset: 3px; }
  td { min-width: 36px; height: 32px; padding: 0 var(--a-1); text-align: center; border-radius: var(--r-saeule); color: var(--tinte); background: var(--z, transparent); }
  td a { display: block; line-height: 32px; margin: 0 calc(-1 * var(--a-1)); }
  td.leer { color: var(--tinte-3); }
  td.blass { opacity: .45; }

  td.gut { --z: color-mix(in srgb, var(--f-gut) 26%, transparent); }
  td.zaeh { --z: color-mix(in srgb, var(--f-zaeh) 34%, transparent); }
  td.schlecht { --z: color-mix(in srgb, var(--f-schlecht) 30%, transparent); }
  td.ton1 { --z: color-mix(in srgb, var(--tinte-3) 10%, transparent); }
  td.ton2 { --z: color-mix(in srgb, var(--tinte-3) 25%, transparent); }
  td.ton3 { --z: color-mix(in srgb, var(--tinte-3) 42%, transparent); }
  td.ton4 { --z: color-mix(in srgb, var(--tinte-3) 62%, transparent); }
</style>
