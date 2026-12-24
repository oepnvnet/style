<script lang="ts" generics="E extends Sucheintrag">
  import type { HTMLInputAttributes } from "svelte/elements";
  import type { Sucheintrag, Suchgruppe } from "./typen.ts";
  import Symbol from "./Symbol.svelte";
  import Knopf from "./Knopf.svelte";
  import Fehlerzeile from "./Fehlerzeile.svelte";

  interface Props extends Omit<HTMLInputAttributes, "name"> {
    wert?: string;
    platzhalter?: string;
    name?: string;
    gruppen?: Suchgruppe<E>[];
    hinweis?: string;
    fehler?: string;
    onwahl?: (eintrag: E) => void;
    onsuche?: (text: string) => void;
    offen?: boolean;
  }

  /**
   * Suchfeld mit Vorschlägen. wert: der Text, mit bind:wert gebunden. name: Name für Vorleser.
   * gruppen: [{ name, eintraege: [{ wert, name, zusatz }] }]. onsuche(text) kommt bei jeder Eingabe,
   * onwahl(eintrag) bei der Wahl mit Klick oder Enter. offen: ob die Liste offen ist, mit bind:offen lesbar.
   * Pfeiltasten wandern über alle Gruppen, Escape schließt erst die Liste und leert beim zweiten Mal den Text.
   * hinweis: Satz als Zeile in der Liste, wenn nichts passt oder die Suche fehlschlug (etwa „Nichts gefunden“).
   * Eine Gruppe mit eigenem hinweis zeigt ihn unter ihren Einträgen, auch ohne Einträge (etwa „Züge laden gerade nicht“).
   * fehler: Satz direkt unter dem Feld, färbt den Rand rot, ohne die Zeile zu verschieben.
   * Alles Weitere geht an das <input>; oninput, onkeydown und onblur laufen nach dem, was die Suche selbst damit tut.
   */
  let { wert = $bindable(""), platzhalter = "", name = "Suche", gruppen = [], hinweis = "", fehler = "", onwahl, onsuche, offen = $bindable(false), oninput, onkeydown, onblur, ...rest }: Props = $props();

  // Ein Treffer steht in einer Zeile. Ist der Name zu lang, kürzt die Mitte: Das letzte Stück („Südstadtcenter“,
  // „Hbf“) unterscheidet Halte desselben Orts und bleibt immer ganz.
  const teile = (n: string) => {
    const i = Math.max(n.lastIndexOf("/"), n.lastIndexOf(" "));
    return i > 0 && i < n.length - 1 ? [n.slice(0, i + 1), n.slice(i + 1)] : [n, ""];
  };

  const id = $props.id();
  let feld: HTMLInputElement;
  let aktiv = $state(0);
  // Der Eintrag, den jemand mit Pfeil oder Zeiger ansteuerte: kommt darüber eine Gruppe dazu, bleibt er gewählt
  let gemeint = $state.raw<unknown>(undefined);

  const eintraege = $derived(gruppen.flatMap((g) => g.eintraege));
  const zeigt = $derived(offen && wert.length > 0 && gruppen.some((g) => g.eintraege.length || g.hinweis));
  const zeigtHinweis = $derived(offen && wert.length > 0 && !zeigt && !!hinweis);
  const index = $derived.by(() => {
    const i = gemeint === undefined ? -1 : eintraege.findIndex((e) => (e.wert ?? e.name) === gemeint);
    return i >= 0 ? i : Math.min(aktiv, eintraege.length - 1);
  });
  // Fortlaufende Nummer je Eintrag über alle Gruppen hinweg
  const nummern = $derived(gruppen.map((_, g) => gruppen.slice(0, g).reduce((n, x) => n + x.eintraege.length, 0)));

  type Feldereignis<E extends Event> = E & { currentTarget: EventTarget & HTMLInputElement };
  function eingabe(e: Feldereignis<Event>) {
    offen = true;
    steuere(0, false);
    onsuche?.(wert);
    oninput?.(e as Parameters<NonNullable<typeof oninput>>[0]);
  }

  function steuere(i: number, bewusst = true) {
    aktiv = i;
    gemeint = bewusst && eintraege[i] ? eintraege[i].wert ?? eintraege[i].name : undefined;
  }

  function waehle(eintrag: E) {
    wert = eintrag.name;
    offen = false;
    onwahl?.(eintrag);
  }

  function leere() {
    wert = "";
    offen = false;
    steuere(0, false);
    onsuche?.("");
    feld.focus();
  }

  function taste(e: Feldereignis<KeyboardEvent>) {
    bediene(e);
    onkeydown?.(e);
  }
  function bediene(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!eintraege.length) return;
      e.preventDefault();
      if (!zeigt) { offen = true; return; }
      const schritt = e.key === "ArrowDown" ? 1 : -1;
      steuere((index + schritt + eintraege.length) % eintraege.length);
    } else if (e.key === "Enter") {
      if (!zeigt || index < 0) return;
      e.preventDefault();
      waehle(eintraege[index]);
    } else if (e.key === "Escape") {
      if (zeigt || zeigtHinweis) offen = false;
      else if (wert) leere();
      else return;
      e.preventDefault();
    }
  }

  // Ein Klick in die Form, aber neben das Feld, setzt den Fokus ins Feld
  function zumFeld(e: PointerEvent) {
    if (e.target === feld || (e.target as Element).closest("button")) return;
    e.preventDefault();
    feld.focus();
  }
</script>

<div class="suche">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="eingabe" class:falsch={fehler} onpointerdown={zumFeld}>
    <Symbol name="suche" />
    <input
      {...rest}
      bind:this={feld}
      bind:value={wert}
      type="text"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      placeholder={platzhalter}
      aria-label={name}
      aria-autocomplete="list"
      aria-expanded={zeigt || zeigtHinweis}
      aria-invalid={fehler ? "true" : undefined}
      aria-describedby={fehler ? `${id}-fehler` : undefined}
      aria-controls="{id}-liste"
      aria-activedescendant={zeigt && index >= 0 ? `${id}-${index}` : undefined}
      oninput={eingabe}
      onkeydown={taste}
      onblur={(e) => { offen = false; onblur?.(e); }}
    />
    {#if wert}
      <span class="leeren"><Knopf art="text" symbol="zu" aria-label="Suche leeren" onclick={leere} /></span>
    {/if}
  </div>

  <Fehlerzeile id="{id}-fehler" text={fehler} />

  <!-- Ein Druck auf die Liste nimmt dem Feld nicht den Fokus, sonst schlösse sie sich vor dem Klick -->
  <div class="vorschlaege" id="{id}-liste" role="listbox" tabindex="-1" aria-label={name} hidden={!zeigt && !zeigtHinweis} onpointerdown={(e) => e.preventDefault()}>
    {#if zeigtHinweis}<div class="hinweis" role="status">{hinweis}</div>{/if}
    {#each gruppen as gruppe, g}
      {#if gruppe.eintraege.length || gruppe.hinweis}
        <div role="group" aria-labelledby="{id}-g{g}">
          <div class="gruppe" id="{id}-g{g}">{gruppe.name}</div>
          {#each gruppe.eintraege as eintrag, e}
            {@const i = nummern[g] + e}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div class="eintrag" class:an={i === index} id="{id}-{i}" role="option" tabindex="-1" aria-selected={i === index}
              onclick={() => waehle(eintrag)} onpointermove={() => { if (i !== index) steuere(i); }}>
              <b title={eintrag.name}><span class="anfang">{teile(eintrag.name)[0]}</span>{#if teile(eintrag.name)[1]}<span class="ende">{teile(eintrag.name)[1]}</span>{/if}</b>{#if eintrag.zusatz}<span class="zusatz">{eintrag.zusatz}</span>{/if}
            </div>
          {/each}
          {#if gruppe.hinweis}<div class="hinweis" role="status">{gruppe.hinweis}</div>{/if}
        </div>
      {/if}
    {/each}
  </div>
</div>

<style>
  .suche { position: relative; min-width: 0; }

  .eingabe { height: var(--h); display: flex; align-items: center; gap: var(--a-2); padding: 0 var(--a-4); border-radius: var(--r);
    background: var(--grund); color: var(--tinte-2); box-shadow: inset 0 0 0 1px var(--linie-2); cursor: text; transition: box-shadow .12s; }
  .eingabe:focus-within { box-shadow: inset 0 0 0 2px var(--tinte); }
  .eingabe.falsch { box-shadow: inset 0 0 0 2px var(--schlecht); }

  input { flex: 1; min-width: 0; width: 100%; height: 100%; padding: 0; border: 0; outline: 0; background: none; appearance: none;
    font-size: var(--t-text); font-weight: 500; color: var(--tinte); }
  input::placeholder { color: var(--tinte-3); font-weight: 400; opacity: 1; }
  input::-webkit-search-cancel-button { display: none; }

  /* Der Leeren-Knopf ist 32 breit; so steht sein Symbol 16 vom Rand wie jedes andere */
  .leeren { display: contents; }
  .leeren :global(.knopf) { margin-right: -6px; color: var(--tinte-2); }
  .leeren :global(.knopf:hover) { color: var(--tinte); }

  .vorschlaege { position: absolute; z-index: 20; top: calc(100% + var(--a-2)); left: 0; right: 0; padding: var(--a-2);
    background: var(--grund); border-radius: var(--r-ebene); box-shadow: 0 0 0 1px var(--linie-2); max-height: min(60vh, 420px); overflow-y: auto; }

  .hinweis { padding: var(--a-2) 10px; line-height: 22px; color: var(--tinte-2); }
  .gruppe { padding: var(--a-2) 10px var(--a-1); font-size: 12px; line-height: 16px; font-weight: 500; color: var(--tinte-2); }
  .eintrag { display: flex; justify-content: space-between; align-items: baseline; gap: var(--a-3); min-height: var(--h); padding: 11px 10px; border-radius: 10px; cursor: pointer; line-height: 22px; }
  .eintrag.an { background: var(--flaeche); }
  .eintrag b { display: flex; min-width: 0; font-weight: 600; white-space: pre; }
  .anfang { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .ende { flex: none; }
  .zusatz { flex: 0 1 auto; min-width: 0; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: var(--t-klein); color: var(--tinte-2); text-align: right; }
</style>
