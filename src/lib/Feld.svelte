<script lang="ts">
  import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";
  import type { SymbolName } from "./symbole.ts";
  import Symbol from "./Symbol.svelte";
  import Fehlerzeile from "./Fehlerzeile.svelte";

  interface Props extends Omit<HTMLInputAttributes, "name"> {
    name: string;
    wert?: string;
    platzhalter?: string;
    fehler?: string;
    disabled?: boolean;
    type?: HTMLInputTypeAttribute;
    symbol?: SymbolName | "";
    id?: string;
  }

  /**
   * name: Beschriftung über dem Feld. wert: der Text, mit bind:wert gebunden.
   * fehler: Satz, der sagt, was nicht stimmt und was zu tun ist; färbt den Rand rot und steht direkt unter dem Feld,
   * über dem, was darunter kommt, damit die anderen Felder der Zeile stehen bleiben.
   * symbol: Name aus symbole.ts, steht am rechten Ende. Alles Weitere geht an das <input>.
   */
  let { name, wert = $bindable(""), platzhalter = "", fehler = "", disabled = false, type = "text", symbol = "", id: eigeneId = "", ...rest }: Props = $props();

  const vergeben = $props.id();
  const id = $derived(eigeneId || vergeben);
  const grundId = $derived(`${id}-grund`);
  let feld: HTMLInputElement;

  // Bei Datum und Zeit öffnet das Symbol die Auswahl des Browsers, dessen eigenes Symbol ist ausgeblendet
  const mitAuswahl = $derived(["date", "time", "datetime-local", "month", "week"].includes(type));
  function zeigeAuswahl(e: MouseEvent) {
    if (!mitAuswahl || disabled) return;
    e.preventDefault();
    feld.focus();
    try { feld.showPicker?.(); } catch { /* ohne Nutzergeste oder alter Browser: das Feld hat dann den Fokus */ }
  }
</script>

<div class="feld">
  <label class="oben" for={id}>
    <span class="name">{name}</span>
    <span class="eingabe" class:falsch={fehler} class:gesperrt={disabled} class:mitAuswahl>
      <input
        bind:this={feld}
        bind:value={wert}
        {id}
        {type}
        {disabled}
        placeholder={platzhalter}
        aria-invalid={fehler ? "true" : undefined}
        aria-describedby={fehler ? grundId : undefined}
        {...rest}
      />
      {#if symbol}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <span class="symbol" onclick={zeigeAuswahl}><Symbol name={symbol} /></span>
      {/if}
    </span>
  </label>
  <Fehlerzeile id={grundId} text={fehler} />
</div>

<style>
  .feld { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--a-1); min-width: 0; }
  .oben { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--a-1); }
  .name { font-size: var(--t-klein); line-height: 20px; font-weight: 500; color: var(--tinte-2); }

  .eingabe { height: var(--h); display: flex; align-items: center; gap: var(--a-2); padding: 0 var(--a-4); border-radius: var(--r);
    background: var(--grund); color: var(--tinte-2); box-shadow: inset 0 0 0 1px var(--linie-2); transition: box-shadow .12s; }
  .eingabe:focus-within { box-shadow: inset 0 0 0 2px var(--tinte); }
  .eingabe.falsch { box-shadow: inset 0 0 0 2px var(--schlecht); }
  .eingabe.gesperrt { background: var(--flaeche); box-shadow: none; }

  input { flex: 1; min-width: 0; width: 100%; height: 100%; padding: 0; border: 0; outline: 0; background: none; appearance: none;
    font-size: var(--t-text); font-weight: 500; color: var(--tinte); }
  input::placeholder { color: var(--tinte-3); font-weight: 400; opacity: 1; }
  input:disabled { color: var(--tinte-3); -webkit-text-fill-color: var(--tinte-3); }

  /* Datum und Zeit: das Symbol des Browsers weicht dem eigenen */
  input::-webkit-calendar-picker-indicator { display: none; }
  input::-webkit-datetime-edit { padding: 0; }
  .mitAuswahl .symbol { cursor: pointer; }
  .gesperrt .symbol { cursor: default; color: var(--tinte-3); }
</style>
