<script lang="ts" generics="W extends string | number">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import type { Option } from "./typen.ts";
  import Ebene from "./Ebene.svelte";
  import Rahmen from "./Rahmen.svelte";
  import Symbol from "./Symbol.svelte";

  interface Props extends Omit<HTMLButtonAttributes, "name"> {
    name: string;
    wert?: W | null;
    optionen?: Option<W>[];
    disabled?: boolean;
    fehler?: string;
    platzhalter?: string;
    onwahl?: (wert: W) => void;
    id?: string;
  }

  /**
   * Auswahl aus einer festen Liste, sieht aus wie Feld; die Liste ist die eigene von oepnv.net, nicht die des Browsers.
   * name: Beschriftung über der Liste. wert: der gewählte Wert, mit bind:wert gebunden. optionen: [{ wert, name }].
   * onwahl(wert) läuft nach jeder Wahl. Wie beim <select> kommt danach auch `change` (e.currentTarget.value ist der
   * neue Wert), damit bisherige onchange-Angaben weiter gehen. fehler: Satz unter dem Feld.
   * Tasten: Pfeile, Pos1/Ende, Bild auf/ab, Buchstaben springen zur passenden Option, Enter oder Leertaste wählt,
   * Escape schließt ohne Wahl. Auf dem Telefon kommt die Liste als Blatt von unten.
   */
  let { name, wert = $bindable(), optionen = [], disabled = false, fehler = "", platzhalter = "Bitte wählen", onwahl, id: eigeneId = "", onclick, onkeydown, ...rest }: Props = $props();

  const vergeben = $props.id();
  const id = $derived(eigeneId || vergeben);
  let knopf = $state<HTMLButtonElement>();
  let ebene = $state<Ebene>();
  let offen = $state(false);
  let aktiv = $state(0);

  const gewaehlt = $derived(optionen.findIndex((o) => o.wert === wert));
  const text = $derived(gewaehlt >= 0 ? optionen[gewaehlt].name : "");

  function oeffne(bei = gewaehlt) {
    if (disabled || !optionen.length) return;
    aktiv = Math.max(0, Math.min(optionen.length - 1, bei));
    offen = true;
  }

  function schliesse() {
    if (offen) ebene?.schliesse(false);
  }

  function waehle(i: number) {
    const o = optionen[i];
    schliesse();
    knopf?.focus();
    if (!o || o.wert === wert) return;
    wert = o.wert;
    knopf!.value = String(o.wert);
    knopf!.dispatchEvent(new Event("change", { bubbles: true }));
    onwahl?.(o.wert);
  }

  // Tippen springt zur nächsten Option, die mit dem Getippten beginnt; derselbe Buchstabe wieder geht weiter
  let getippt = "", tippUhr: ReturnType<typeof setTimeout>;
  function springe(zeichen: string) {
    clearTimeout(tippUhr);
    tippUhr = setTimeout(() => (getippt = ""), 600);
    getippt += zeichen.toLocaleLowerCase("de");
    const gleich = [...getippt].every((c) => c === getippt[0]);
    const suche = gleich ? getippt[0] : getippt;
    const start = offen ? aktiv : Math.max(0, gewaehlt);
    const n = optionen.length;
    for (let k = gleich || getippt.length === 1 ? 1 : 0; k <= n; k++) {
      const i = (start + k) % n;
      if (optionen[i].name.toLocaleLowerCase("de").startsWith(suche)) return i;
    }
    return -1;
  }

  type Knopfereignis<E extends Event> = E & { currentTarget: EventTarget & HTMLButtonElement };
  function klick(e: Knopfereignis<MouseEvent>) {
    if (offen) schliesse(); else oeffne();
    onclick?.(e);
  }
  function taste(e: Knopfereignis<KeyboardEvent>) {
    bediene(e);
    onkeydown?.(e);
  }
  function bediene(e: KeyboardEvent) {
    const n = optionen.length;
    if (!n || disabled) return;
    if (!offen) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); oeffne(); }
      else if (e.key === "Home") { e.preventDefault(); oeffne(0); }
      else if (e.key === "End") { e.preventDefault(); oeffne(n - 1); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const i = springe(e.key);
        if (i >= 0) { e.preventDefault(); oeffne(i); }
      }
      return;
    }
    let ziel: number;
    switch (e.key) {
      case "ArrowDown": ziel = e.altKey ? aktiv : aktiv + 1; break;
      case "ArrowUp": if (e.altKey) { e.preventDefault(); waehle(aktiv); return; } ziel = aktiv - 1; break;
      case "Home": ziel = 0; break;
      case "End": ziel = n - 1; break;
      case "PageDown": ziel = aktiv + 10; break;
      case "PageUp": ziel = aktiv - 10; break;
      case "Enter": e.preventDefault(); waehle(aktiv); return;
      case "Escape": e.preventDefault(); schliesse(); return;
      case "Tab": waehle(aktiv); return;
      case " ": if (!getippt) { e.preventDefault(); waehle(aktiv); return; } // Leertaste mitten im Getippten sucht weiter
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const i = springe(e.key);
          e.preventDefault();
          if (i >= 0) aktiv = i;
        }
        return;
    }
    e.preventDefault();
    aktiv = Math.max(0, Math.min(n - 1, ziel));
  }

  $effect(() => {
    if (!offen) return;
    document.getElementById(`${id}-o${aktiv}`)?.scrollIntoView?.({ block: "nearest" });
  });
</script>

<Rahmen {name} nameId="{id}-name" {fehler} fehlerId="{id}-fehler" gesperrt={disabled}>
  <button
    {...rest}
    bind:this={knopf}
    {id}
    type="button"
    class="knopf"
    role="combobox"
    value={wert ?? ""}
    {disabled}
    aria-labelledby={name ? `${id}-name` : rest["aria-labelledby"]}
    aria-haspopup="listbox"
    aria-expanded={offen}
    aria-controls="{id}-liste"
    aria-activedescendant={offen ? `${id}-o${aktiv}` : undefined}
    aria-invalid={fehler ? "true" : undefined}
    aria-describedby={fehler ? `${id}-fehler` : undefined}
    onclick={klick}
    onkeydown={taste}
  >
    <span class="text" class:leer={!text}>{text || platzhalter}</span>
    <span class="pfeil" class:gedreht={offen}><Symbol name="unten" /></span>
  </button>
</Rahmen>

<Ebene bind:this={ebene} bind:offen anker={knopf} titel={name} rolle="listbox" id="{id}-liste">
  <!-- Ein Druck auf die Liste nimmt dem Knopf nicht den Fokus -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="optionen" onpointerdown={(e) => e.preventDefault()}>
    {#each optionen as o, i (o.wert)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="option" class:an={i === aktiv} class:gewaehlt={i === gewaehlt} id="{id}-o{i}" role="option" tabindex="-1"
        aria-selected={i === gewaehlt} onclick={() => waehle(i)} onpointermove={() => (aktiv = i)}>
        <span>{o.name}</span>
        {#if i === gewaehlt}<Symbol name="haken" />{/if}
      </div>
    {/each}
  </div>
</Ebene>

<style>
  .knopf { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: space-between; gap: var(--a-2);
    padding: 0 var(--a-4); border: 0; border-radius: var(--r); background: none; color: var(--tinte); font-size: var(--t-text);
    font-weight: 500; text-align: left; cursor: pointer; }
  .knopf:disabled { color: var(--tinte-3); cursor: default; }
  .text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .text.leer { color: var(--tinte-3); font-weight: 400; }
  .pfeil { flex: none; display: block; color: var(--tinte-2); transition: transform .12s; }
  .pfeil.gedreht { transform: rotate(180deg); }
  .knopf:disabled .pfeil { color: var(--tinte-3); }

  .optionen { display: grid; }
  .option { height: var(--h); display: flex; align-items: center; justify-content: space-between; gap: var(--a-3); padding: 0 var(--a-3);
    border-radius: 10px; color: var(--tinte); cursor: pointer; }
  .option span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .option.an { background: var(--flaeche); }
  .option.gewaehlt { font-weight: 600; }
  @media (prefers-reduced-motion: reduce) { .pfeil { transition: none; } }
</style>
