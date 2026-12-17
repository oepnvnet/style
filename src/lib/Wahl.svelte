<script>
  /**
   * Eine von wenigen, etwa Gestern, Heute, Datum.
   * optionen: Liste aus { wert, name }. wert: die gewählte Option, bindbar.
   * name: Name der Gruppe für Vorleser. onwahl(wert) läuft nach jeder Wahl. Pfeiltasten wechseln die Wahl.
   */
  let { optionen = [], wert = $bindable(), name = "", onwahl, ...rest } = $props();

  // Nur eine Option ist mit Tab erreichbar: die gewählte, sonst die erste
  const fokus = $derived(Math.max(0, optionen.findIndex((o) => o.wert === wert)));

  function waehle(o) {
    if (o.wert === wert) return;
    wert = o.wert;
    onwahl?.(o.wert);
  }

  function taste(e, i) {
    const schritt = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let ziel;
    if (schritt) ziel = (i + schritt + optionen.length) % optionen.length;
    else if (e.key === "Home") ziel = 0;
    else if (e.key === "End") ziel = optionen.length - 1;
    else return;
    e.preventDefault();
    const gruppe = e.currentTarget.parentElement;
    waehle(optionen[ziel]);
    gruppe.children[ziel]?.focus();
  }
</script>

<div class="wahl" role="radiogroup" aria-label={name || undefined} {...rest}>
  {#each optionen as o, i (o.wert)}
    <button
      type="button"
      role="radio"
      aria-checked={o.wert === wert}
      tabindex={i === fokus ? 0 : -1}
      onclick={() => waehle(o)}
      onkeydown={(e) => taste(e, i)}
    ><span data-name={o.name}>{o.name}</span></button>
  {/each}
</div>

<style>
  .wahl { display: inline-flex; flex: none; }
  .wahl button { height: var(--h); padding: 0 18px; border: 0; border-radius: var(--r); background: none; color: var(--tinte-2);
    font-weight: 500; white-space: nowrap; cursor: pointer; transition: color .12s; }
  .wahl button:hover { color: var(--tinte); }
  .wahl button[aria-checked="true"] { background: var(--tinte); color: var(--grund); font-weight: 600; }
  /* Hält die Breite des fetten Schnitts frei, damit nichts springt, wenn die Wahl wechselt */
  .wahl span { display: inline-grid; }
  .wahl span::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }
</style>
