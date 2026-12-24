<script lang="ts">
  import type { Snippet } from "svelte";
  import Fehlerzeile from "./Fehlerzeile.svelte";

  interface Props {
    name?: string;
    fuer?: string;
    nameId?: string;
    fehler?: string;
    fehlerId?: string;
    offen?: boolean;
    gesperrt?: boolean;
    children: Snippet;
  }

  /**
   * Name über der Form, die 44 hohe runde Form und die Fehlerzeile darunter; intern, für Liste, Datumswahl und
   * Zeitfenster, damit sie aussehen wie Feld. fuer: id eines input, dann ist der Name dessen label; sonst ein Text
   * mit der id nameId für aria-labelledby. fehler/fehlerId: Satz und id der Fehlerzeile. offen: zeigt den Fokusrand,
   * solange die Ebene offen ist. gesperrt: grau.
   */
  let { name = "", fuer = "", nameId, fehler = "", fehlerId, offen = false, gesperrt = false, children }: Props = $props();
</script>

<div class="rahmen">
  {#if name}
    {#if fuer}<label class="name" for={fuer} id={nameId}>{name}</label>{:else}<span class="name" id={nameId}>{name}</span>{/if}
  {/if}
  <div class="form" class:falsch={fehler} class:offen class:gesperrt>{@render children()}</div>
  <Fehlerzeile id={fehlerId} text={fehler} />
</div>

<style>
  .rahmen { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--a-1); min-width: 0; }
  .name { font-size: var(--t-klein); line-height: 20px; font-weight: 500; color: var(--tinte-2); }
  .form { position: relative; height: var(--h); display: flex; align-items: center; border-radius: var(--r); background: var(--grund);
    color: var(--tinte-2); box-shadow: inset 0 0 0 1px var(--linie-2); transition: box-shadow .12s; }
  .form:focus-within, .form.offen { box-shadow: inset 0 0 0 2px var(--tinte); }
  .form.falsch { box-shadow: inset 0 0 0 2px var(--schlecht); }
  .form.gesperrt { background: var(--flaeche); box-shadow: none; color: var(--tinte-3); }
  /* Der Fokus zeigt sich am Rand der Form, nicht als zweiter Ring am Knopf darin */
  .form :global(:focus-visible) { outline: 0; }
</style>
