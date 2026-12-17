<script>
  /**
   * Fenster über der Seite, gebaut auf <dialog>: Der Browser hält den Fokus darin und schließt es mit Escape.
   * offen: mit bind:offen gebunden; Escape und ein Klick neben das Fenster setzen es auf false.
   * titel: Überschrift. children: der Inhalt. knoepfe: Knöpfe unten rechts, der Hauptknopf zuletzt.
   * onzu: kommt, sobald das Fenster zugeht.
   */
  let { offen = $bindable(false), titel, children, knoepfe, onzu, ...rest } = $props();

  const id = $props.id();
  let fenster;
  let druckDraussen = false;

  $effect(() => {
    if (offen && !fenster.open) fenster.showModal();
    else if (!offen && fenster.open) fenster.close();
  });

  function zu() {
    offen = false;
    onzu?.();
  }

  // Der Inhalt füllt das ganze Fenster, ein Klick auf <dialog> selbst traf also den Hintergrund.
  // Nur wenn Druck und Loslassen beide dort waren: wer im Feld Text markiert und draußen loslässt, schließt nichts.
  function druck(e) {
    druckDraussen = e.target === fenster;
  }
  function klick(e) {
    if (e.target === fenster && druckDraussen) fenster.close();
    druckDraussen = false;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={fenster} class="fenster" aria-labelledby="{id}-titel" onclose={zu} onpointerdown={druck} onclick={klick} {...rest}>
  <div class="innen">
    <h2 id="{id}-titel">{titel}</h2>
    {#if children}<div class="inhalt">{@render children()}</div>{/if}
    {#if knoepfe}<div class="knoepfe">{@render knoepfe()}</div>{/if}
  </div>
</dialog>

<style>
  .fenster { width: calc(100% - 2 * var(--a-4)); max-width: 440px; max-height: calc(100% - 2 * var(--a-4)); padding: 0; margin: auto;
    border: 0; border-radius: var(--r-ebene); box-shadow: 0 0 0 1px var(--linie-2); background: var(--grund); color: var(--tinte); overflow: auto; }
  .fenster::backdrop { background: var(--schleier); }

  .innen { padding: var(--a-5); }
  h2 { font-size: 20px; line-height: 1.3; letter-spacing: -.02em; margin-bottom: var(--a-2); }
  .inhalt { display: grid; gap: var(--a-4); }
  .knoepfe { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--a-2); margin-top: var(--a-5); }
</style>
