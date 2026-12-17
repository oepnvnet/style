<script>
  import Knopf from "./Knopf.svelte";
  import { prozent } from "./stufe.js";
  import { rangliste, ausschnitt } from "./vergleich.js";

  /**
   * Orte nach Pünktlichkeit als Rangliste: Platz, Name, Balken von 0 bis 100 % und Anteil.
   * orte: [{ name, anteil }]. gewaehlt: Name des eigenen Orts, steht schwarz und mit seinen Nachbarn da.
   * Gezeigt werden die drei besten, der gewählte Ort mit zwei Nachbarn je Seite und die drei letzten; der Knopf darunter zeigt alle.
   * onwahl(ort) meldet die Wahl eines Orts.
   */
  let { orte = [], gewaehlt = null, onwahl, ...rest } = $props();

  let alle = $state(false);
  const liste = $derived(rangliste(orte));
  const zeilen = $derived(alle ? liste : ausschnitt(liste, gewaehlt));
  const gekuerzt = $derived(zeilen.length < liste.length);
</script>

<div class="rangliste" {...rest}>
  <ol>
    {#each zeilen as z, i (z.ort?.name ?? `luecke-${i}`)}
      {#if z.luecke}
        <li class="luecke" aria-hidden="true">{z.luecke} {z.luecke === 1 ? "weiterer Ort" : "weitere Orte"}</li>
      {:else}
        {@const an = z.ort.name === gewaehlt}
        <li class="ort" class:an value={z.platz} aria-current={an ? "true" : undefined}>
          <svelte:element
            this={onwahl ? "button" : "div"}
            class="zeile"
            type={onwahl ? "button" : undefined}
            onclick={onwahl ? () => onwahl(z.ort) : undefined}
            role={onwahl ? undefined : "presentation"}
            aria-label={onwahl ? `Platz ${z.platz}: ${z.ort.name}, ${prozent(z.ort.anteil)} pünktlich` : undefined}
          >
            <span class="platz">{z.platz}</span>
            <span class="name">{z.ort.name}</span>
            <span class="bahn" aria-hidden="true"><i style:width="{Math.max(0, Math.min(100, z.ort.anteil))}%"></i></span>
            <span class="wert">{prozent(z.ort.anteil)}</span>
          </svelte:element>
        </li>
      {/if}
    {/each}
  </ol>
  <div class="achse" aria-hidden="true"><span>{prozent(0)}</span><span>{prozent(100)}</span></div>
  {#if liste.length > 6 && (gekuerzt || alle)}
    <div class="mehr"><Knopf art="text" onclick={() => (alle = !alle)}>{alle ? "Weniger zeigen" : `Alle ${liste.length} Orte zeigen`}</Knopf></div>
  {/if}
</div>

<style>
  /* Platz, Name, Balken, Anteil: vier Spalten, die Achse darunter steht unter den Balken */
  .rangliste { --spalten: 28px minmax(0, 128px) minmax(48px, 1fr) 44px; width: 100%; font-variant-numeric: tabular-nums; }
  ol { list-style: none; margin: 0; padding: 0; }

  /* Zeilen ohne Wahl sind 40 Pixel hoch, wählbare 44 wie alles Bedienbare */
  .zeile { width: 100%; height: 40px; display: grid; grid-template-columns: var(--spalten); gap: var(--a-3); align-items: center;
    padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; }
  button.zeile { height: 44px; cursor: pointer; border-radius: var(--a-2); }
  button.zeile:hover .name { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); }

  .platz { font-size: var(--t-klein); color: var(--tinte-3); text-align: right; }
  .name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bahn { display: block; height: 8px; }
  .bahn i { display: block; height: 100%; border-radius: 4px; background: var(--linie-2); }
  .wert { text-align: right; color: var(--tinte-2); white-space: nowrap; }

  .an .name, .an .wert { font-weight: 600; color: var(--tinte); }
  .an .platz { color: var(--tinte); }
  .an .bahn i { background: var(--tinte); }

  .luecke { height: 32px; display: flex; align-items: center; padding-left: calc(28px + var(--a-3)); font-size: var(--t-klein); color: var(--tinte-3); }

  .achse { display: grid; grid-template-columns: var(--spalten); gap: var(--a-3); font-size: 12px; line-height: 16px; color: var(--tinte-3); margin-top: var(--a-1); }
  .achse span { grid-column: 3; grid-row: 1; }
  .achse span:nth-child(2) { justify-self: end; }

  .mehr { margin-top: var(--a-2); margin-left: calc(28px + var(--a-3) - 6px); }
</style>
