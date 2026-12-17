<script>
  /**
   * Die Meldung unter einem Feld, das nicht stimmt. Intern, für Feld, Suche, Liste, Datumswahl.
   * Sie liegt über dem, was unter dem Feld kommt, und schiebt nichts: die anderen Felder der Zeile bleiben stehen.
   * id: für aria-describedby am Feld. text: der Satz; leer zeigt nichts.
   */
  let { id, text = "" } = $props();
</script>

{#if text}<p class="fehlerzeile" {id} role="alert">{text}</p>{/if}

<style>
  .fehlerzeile { position: absolute; z-index: 5; left: 0; right: 0; top: calc(100% + var(--a-1)); padding: 0 var(--a-4) var(--a-1);
    background: var(--grund); font-size: var(--t-klein); line-height: 18px; font-weight: 500; color: var(--schlecht); }
</style>
