<script>
  import { prozent, SCHUTZ } from "./stufe.js";
  import { gruppen } from "./vergleich.js";

  /**
   * Wie viele Orte wie pünktlich sind, in Gruppen zu fünf Prozentpunkten, die beste oben.
   * Eine Gruppe mit einem oder zwei Orten nennt sie beim Namen, die Gruppe des gewählten Orts steht schwarz und nennt ihn.
   * orte: [{ name, anteil }]. gewaehlt: Name des eigenen Orts.
   */
  let { orte = [], gewaehlt = null, ...rest } = $props();

  const zeilen = $derived(gruppen(orte));
  const meiste = $derived(Math.max(1, ...zeilen.map((g) => g.orte.length)));
  const spanne = (g) => `${g.von} bis ${g.bis}${SCHUTZ}%`;
</script>

<ol class="gruppen" {...rest}>
  {#each zeilen as g (g.von)}
    {@const n = g.orte.length}
    {@const eigener = g.orte.find((o) => o.name === gewaehlt)}
    <li class:an={eigener} class:leer={!n}>
      <span class="spanne">{spanne(g)}</span>
      <span class="wert">
        {#if n}<i style:width="calc((100% - 132px) * {n / meiste})"></i>{/if}
        <span class="text">
          {#if !n}keine Orte
          {:else if n <= 2}{#each g.orte as o, k}{k ? ", " : ""}<b class:an={o === eigener}>{o.name}</b>{" "}{prozent(o.anteil)}{/each}
          {:else if eigener}{n} Orte, mit <b>{eigener.name}</b>
          {:else}{n} Orte{/if}
        </span>
      </span>
    </li>
  {/each}
</ol>

<style>
  .gruppen { list-style: none; margin: 0; padding: 0; width: 100%; font-variant-numeric: tabular-nums; }
  li { height: 32px; display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: var(--a-3); align-items: center; }
  .spanne { font-size: var(--t-klein); color: var(--tinte-2); white-space: nowrap; }
  /* Der Balken wächst mit der Zahl der Orte, der Text steht gleich dahinter */
  .wert { display: flex; align-items: center; gap: var(--a-2); min-width: 0; }
  .wert i { flex: none; min-width: 4px; height: 16px; border-radius: 3px; background: var(--linie-2); }
  .text { min-width: 0; font-size: var(--t-klein); color: var(--tinte-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .text b { font-weight: 600; color: var(--tinte); }
  li.an .wert i { background: var(--tinte); }
  li.an .spanne, li.an .text { color: var(--tinte); }
  .leer .text { color: var(--tinte-3); }
</style>
