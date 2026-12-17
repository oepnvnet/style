<script>
  import Knopf from "./Knopf.svelte";

  /**
   * Werte als Rangfolge: je Zeile Name, Balken und Wert. Für Minuten, Anzahlen und Anteile, die keine Orte vergleichen
   * (dafür gibt es die Rangliste).
   * zeilen: [{ name, wert, text, href, stufe }]. text: der Wert, wie er dasteht (sonst format(wert)). href: der Name
   *   führt dorthin. stufe ("gut", "zaeh", "schlecht") färbt den Balken; nur für Pünktlichkeit, sonst bleibt er grau.
   * ordnung: "absteigend" (der größte Wert oben, Vorgabe), "aufsteigend" oder "gegeben" (wie die Zeilen kommen).
   * anzahl: so viele Zeilen, bevor der Knopf „Alle … zeigen“ den Rest zeigt. menge: das Wort im Knopf („Linien“).
   * bis: der Wert am rechten Ende der Balken; Vorgabe der größte Wert, für Anteile 100. Werte unter 0 haben keinen Balken.
   * onwahl(zeile): Zeilen ohne href werden Knöpfe und melden die Wahl.
   * breit: lange Namen (Strecken „A → B“, Bahnhöfe mit Zusatz) bekommen bis zu 24 em statt 14 em.
   * umbruch: lange Namen brechen in eine zweite Zeile um, statt mitten im Wort abgeschnitten zu werden.
   */
  let { zeilen = [], ordnung = "absteigend", anzahl = 8, menge = "Einträge", bis = null, format = zahl, onwahl, breit = false, umbruch = false, ...rest } = $props();

  function zahl(w) {
    return Number(w).toLocaleString("de-DE", { maximumFractionDigits: 1 });
  }

  let alle = $state(false);
  const gueltig = $derived(zeilen.filter((z) => z && Number.isFinite(z.wert)));
  const sortiert = $derived(
    ordnung === "gegeben" ? gueltig
      : [...gueltig].sort((a, b) => (ordnung === "aufsteigend" ? a.wert - b.wert : b.wert - a.wert) || String(a.name).localeCompare(String(b.name), "de")),
  );
  const ende = $derived(bis ?? Math.max(0, ...sortiert.map((z) => z.wert)));
  const breite = (w) => (ende > 0 ? Math.max(0, Math.min(100, (w / ende) * 100)) : 0);
  // Eine einzelne verborgene Zeile zeigt sich selbst; der Knopf lohnt erst ab zweien
  const gekuerzt = $derived(sortiert.length > anzahl + 1);
  const sichtbar = $derived(alle || !gekuerzt ? sortiert : sortiert.slice(0, anzahl));
</script>

<div class="balkenliste" class:breit class:umbruch {...rest}>
  <ul>
    {#each sichtbar as z, i (z.name + "\n" + i)}
      {@const text = z.text ?? format(z.wert)}
      <li>
        <svelte:element
          this={z.href ? "a" : onwahl ? "button" : "div"}
          class="zeile"
          class:wahl={z.href || onwahl}
          href={z.href}
          type={!z.href && onwahl ? "button" : undefined}
          onclick={!z.href && onwahl ? () => onwahl(z) : undefined}
          title={z.name}
        >
          <span class="name">{z.name}</span>
          <span class="bahn" aria-hidden="true"><i class={z.stufe ?? ""} style:width="{breite(z.wert)}%"></i></span>
          <span class="wert">{text}</span>
        </svelte:element>
      </li>
    {/each}
  </ul>
  {#if gekuerzt}
    <div class="mehr"><Knopf art="text" onclick={() => (alle = !alle)}>{alle ? "Weniger zeigen" : `Alle ${sortiert.length} ${menge} zeigen`}</Knopf></div>
  {/if}
</div>

<style>
  /* Name, Balken, Wert: der Name nimmt höchstens 14 em, der Balken den Rest, der Wert so viel, wie er braucht */
  .balkenliste { width: 100%; font-variant-numeric: tabular-nums; }
  ul { list-style: none; margin: 0; padding: 0; }
  .zeile { width: 100%; height: 40px; display: grid; grid-template-columns: minmax(0, 14em) minmax(40px, 1fr) minmax(3.5em, max-content);
    gap: var(--a-3); align-items: center; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; text-decoration: none; }
  .breit .zeile { grid-template-columns: minmax(0, 24em) minmax(40px, 1fr) minmax(3.5em, max-content); }
  /* Mit umbruch darf der Name zwei Zeilen nehmen; die Zeile wächst dann mit */
  .umbruch .zeile { height: auto; min-height: 40px; padding: var(--a-1) 0; }
  .umbruch .name { white-space: normal; overflow: visible; line-height: 1.3; }
  .wahl { height: 44px; cursor: pointer; border-radius: var(--a-2); }
  .wahl:hover .name { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); }
  .wahl:focus-visible { outline: 2px solid var(--fokus); outline-offset: 2px; }

  .name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bahn { display: block; height: 8px; }
  .bahn i { display: block; height: 100%; border-radius: 4px; background: var(--linie-2); }
  .bahn i.gut { background: var(--f-gut); }
  .bahn i.zaeh { background: var(--f-zaeh); }
  .bahn i.schlecht { background: var(--f-schlecht); }
  .wert { text-align: right; color: var(--tinte-2); white-space: nowrap; }

  .mehr { margin-top: var(--a-2); margin-left: -6px; }
  /* Auf Telefonen Name und Wert in einer Zeile, der Balken darunter über die ganze Breite: so bleibt der Name lesbar */
  @media (max-width: 480px) {
    .zeile, .wahl, .breit .zeile { height: auto; min-height: 44px; padding: var(--a-2) 0; grid-template-columns: minmax(0, 1fr) max-content;
      grid-template-areas: "name wert" "bahn bahn"; row-gap: var(--a-1); }
    .name { grid-area: name; }
    .wert { grid-area: wert; }
    .bahn { grid-area: bahn; height: 6px; }
  }
</style>
