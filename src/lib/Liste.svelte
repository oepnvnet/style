<script>
  import Symbol from "./Symbol.svelte";

  /**
   * Auswahl aus einer festen Liste, sieht aus wie Feld.
   * name: Beschriftung über der Liste. wert: der gewählte Wert, mit bind:wert gebunden.
   * optionen: [{ wert, name }]. Alles Weitere geht an das <select>.
   */
  let { name, wert = $bindable(), optionen = [], disabled = false, id: eigeneId = "", ...rest } = $props();

  const vergeben = $props.id();
  const id = $derived(eigeneId || vergeben);
</script>

<div class="feld">
  <label class="name" for={id}>{name}</label>
  <span class="eingabe" class:gesperrt={disabled}>
    <select bind:value={wert} {id} {disabled} {...rest}>
      {#each optionen as option (option.wert)}
        <option value={option.wert}>{option.name}</option>
      {/each}
    </select>
    <span class="pfeil"><Symbol name="unten" /></span>
  </span>
</div>

<style>
  .feld { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--a-1); min-width: 0; }
  .name { font-size: var(--t-klein); line-height: 20px; font-weight: 500; color: var(--tinte-2); }

  /* Die Liste füllt die ganze Form, damit jeder Klick sie öffnet; der Pfeil liegt darüber und lässt Klicks durch */
  .eingabe { position: relative; height: var(--h); border-radius: var(--r); background: var(--grund); color: var(--tinte-2);
    box-shadow: inset 0 0 0 1px var(--linie-2); transition: box-shadow .12s; }
  .eingabe:focus-within { box-shadow: inset 0 0 0 2px var(--tinte); }
  .eingabe.gesperrt { background: var(--flaeche); box-shadow: none; }

  select { display: block; width: 100%; height: 100%; margin: 0; padding: 0 calc(var(--a-4) + 20px + var(--a-2)) 0 var(--a-4); border: 0; border-radius: var(--r);
    outline: 0; background: none; appearance: none; font-size: var(--t-text); font-weight: 500; color: var(--tinte); text-overflow: ellipsis; cursor: pointer; }
  select:disabled { color: var(--tinte-3); cursor: default; }
  option { background: var(--grund); color: var(--tinte); font-weight: 400; }

  .pfeil { position: absolute; right: var(--a-4); top: 50%; translate: 0 -50%; pointer-events: none; }
  .gesperrt .pfeil { color: var(--tinte-3); }
</style>
