<script lang="ts">
  interface Props {
    id?: string;
    text?: string;
  }

  /**
   * Die Meldung unter einem Feld, das nicht stimmt. Intern, für Feld, Suche, Liste, Datumswahl.
   * Sie liegt über dem, was unter dem Feld kommt, und schiebt nichts: die anderen Felder der Zeile bleiben stehen.
   * Klicks gehen durch sie hindurch. Wo Felder Fehler zeigen können, gehört unter die Zeile Platz für zwei Zeilen (40).
   * id: für aria-describedby am Feld. text: der Satz; leer zeigt nichts.
   */
  let { id, text = "" }: Props = $props();
</script>

{#if text}<p class="fehlerzeile" {id} role="alert">{text}</p>{/if}

<style>
  .fehlerzeile { position: absolute; z-index: 5; left: 0; right: 0; top: calc(100% + var(--a-1)); padding: 0 var(--a-4) var(--a-1);
    background: var(--grund); pointer-events: none; font-size: var(--t-klein); line-height: 18px; font-weight: 500; color: var(--schlecht); }
</style>
