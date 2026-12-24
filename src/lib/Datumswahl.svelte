<script lang="ts">
  import Ebene from "./Ebene.svelte";
  import Rahmen from "./Rahmen.svelte";
  import Symbol from "./Symbol.svelte";
  import { MONATE, WOCHENTAGE, begrenze, heute as heuteAm, lang, lies, monatVon, plusMonate, plusTage, raster, teile, wochentag, zeige } from "./datum.ts";

  type Zeitraum = { von: string; bis: string };
  interface Angaben {
    name?: string;
    wert?: string;
    von?: string;
    bis?: string;
    min?: string;
    max?: string;
    moeglich?: (tag: string) => boolean | undefined;
    platzhalter?: string;
    fehler?: string;
    disabled?: boolean;
    heute?: string;
    id?: string;
  }
  type Props = Angaben & ({ bereich?: false; onwahl?: (tag: string) => void } | { bereich: true; onwahl?: (zeitraum: Zeitraum) => void });

  /**
   * Wahl eines Tags oder eines Zeitraums, auf Deutsch, die Woche ab Montag. Werte ein und aus als JJJJ-MM-TT.
   * name: Beschriftung über dem Feld. wert: der Tag, bindbar. Mit `bereich` wählt man zwei Tage: von und bis, bindbar.
   * min, max: erster und letzter wählbarer Tag. moeglich(tag): optional, false sperrt einen Tag (etwa ohne Daten).
   * onwahl(wert) bzw. onwahl({ von, bis }) läuft nach jeder Wahl. heute: für Tests, sonst der Tag des Geräts.
   * Getippt wird TT.MM.JJJJ (auch 17.12.26 oder 17.12.); Enter oder Verlassen übernimmt den Tag.
   * Tasten im Kalender: Pfeile ein Tag oder eine Woche, Pos1/Ende Wochenanfang und -ende, Bild auf/ab ein Monat,
   * mit Umschalt ein Jahr, Enter wählt, Escape schließt.
   */
  let {
    name = "", wert = $bindable(""), von = $bindable(""), bis = $bindable(""), bereich = false, min = "", max = "", moeglich,
    platzhalter = "TT.MM.JJJJ", fehler: fremd = "", disabled = false, heute = heuteAm(), onwahl, id: eigeneId = "",
  }: Props = $props();

  const meldeTag = (tag: string) => (onwahl as ((tag: string) => void) | undefined)?.(tag);
  const meldeZeitraum = (zeitraum: Zeitraum) => (onwahl as ((zeitraum: Zeitraum) => void) | undefined)?.(zeitraum);

  const vergeben = $props.id();
  const id = $derived(eigeneId || vergeben);
  let feld = $state<HTMLInputElement>();
  let knopf = $state<HTMLButtonElement>();
  let ebene = $state<Ebene>();
  let offen = $state(false);
  let ansicht = $state<"tage" | "monate">("tage");
  let fokus = $state(""); // der Tag mit tabindex 0 im Raster
  let fokusImRaster = $state(false);
  let text = $state("");
  let eigenerFehler = $state("");
  let ersterTag = $state(""); // im Bereich: der erste Klick, bis der zweite kommt

  const fehler = $derived(eigenerFehler || fremd);
  const anzeige = $derived(bereich ? (von && bis ? `${zeige(von)} – ${zeige(bis)}` : zeige(von)) : zeige(wert));
  $effect.pre(() => { text = anzeige; });

  const monat = $derived(monatVon(fokus || heute));
  const tage = $derived(raster(monat));
  const titel = $derived(`${MONATE[teile(monat)!.m - 1]} ${teile(monat)!.j}`);
  const jahr = $derived(teile(monat)!.j);

  const erlaubt = (t: string | null) => !!t && (!min || t >= min) && (!max || t <= max) && (moeglich ? moeglich(t) !== false : true);
  // Ein Monat ist erreichbar, wenn einer seiner Tage zwischen min und max liegt
  const monatErlaubt = (erster: string) => {
    const letzter = plusTage(plusMonate(erster, 1), -1);
    return (!min || letzter >= min) && (!max || erster <= max);
  };
  const letzterTag = $derived(plusTage(plusMonate(monat, 1), -1));
  const zweistellig = (n: number) => String(n).padStart(2, "0");

  // Ausgewählt: im Bereich zählt während der Wahl der erste Klick
  const a = $derived(bereich ? (ersterTag || von) : wert);
  const b = $derived(bereich ? (ersterTag ? "" : bis) : "");

  function oeffne(mitFokus: boolean) {
    if (disabled) return;
    fokus = begrenze(a || (max && heute > max ? max : heute), min, max);
    ansicht = "tage";
    ersterTag = "";
    offen = true;
    if (mitFokus) setzeFokus();
  }

  function setzeFokus() {
    fokusImRaster = true;
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[id="${id}-kalender"] [data-tag="${fokus}"]`)?.focus());
  }

  function waehle(t: string) {
    if (!erlaubt(t)) return;
    eigenerFehler = "";
    if (!bereich) {
      wert = t;
      meldeTag(t);
      ebene?.schliesse(true);
      return;
    }
    if (!ersterTag) { ersterTag = t; fokus = t; return; }
    const [x, y] = ersterTag <= t ? [ersterTag, t] : [t, ersterTag];
    von = x; bis = y; ersterTag = "";
    meldeZeitraum({ von: x, bis: y });
    ebene?.schliesse(true);
  }

  function rasterTaste(e: KeyboardEvent) {
    const t = fokus;
    let ziel: string;
    switch (e.key) {
      case "ArrowLeft": ziel = plusTage(t, -1); break;
      case "ArrowRight": ziel = plusTage(t, 1); break;
      case "ArrowUp": ziel = plusTage(t, -7); break;
      case "ArrowDown": ziel = plusTage(t, 7); break;
      case "Home": ziel = plusTage(t, -wochentag(t)); break;
      case "End": ziel = plusTage(t, 6 - wochentag(t)); break;
      case "PageUp": ziel = plusMonate(t, e.shiftKey ? -12 : -1); break;
      case "PageDown": ziel = plusMonate(t, e.shiftKey ? 12 : 1); break;
      case "Enter": case " ": e.preventDefault(); waehle(t); return;
      default: return;
    }
    e.preventDefault();
    fokus = begrenze(ziel, min, max);
    setzeFokus();
  }

  function blaettere(n: number) {
    fokus = begrenze(plusMonate(fokus || heute, n), min, max);
    // Steht die Begrenzung im alten Monat, zeigt man trotzdem den neuen, soweit erlaubt
  }

  // Getippter Text: Enter oder Verlassen übernimmt ihn
  function uebernimm() {
    const s = text.trim();
    if (s === anzeige) { eigenerFehler = ""; return; }
    if (!s) {
      eigenerFehler = "";
      if (bereich) { von = ""; bis = ""; meldeZeitraum({ von: "", bis: "" }); } else { wert = ""; meldeTag(""); }
      return;
    }
    const teileText = bereich ? s.split(/\s*(?:–|-(?!\d{2}-)|bis)\s*/).filter(Boolean) : [s];
    const gelesen = teileText.map((x) => lies(x, heute)).filter((x) => x !== null);
    if (gelesen.length < teileText.length || (bereich && gelesen.length > 2)) {
      eigenerFehler = `Schreib das Datum als TT.MM.JJJJ${bereich ? " bis TT.MM.JJJJ" : ""}, etwa ${zeige(heute)}.`;
      return;
    }
    const falsch = gelesen.find((x) => !erlaubt(x));
    if (falsch) {
      if (min && falsch < min) eigenerFehler = `Wähle einen Tag ab dem ${zeige(min)}.`;
      else if (max && falsch > max) eigenerFehler = `Wähle einen Tag bis zum ${zeige(max)}.`;
      else eigenerFehler = `Für den ${zeige(falsch)} gibt es keine Daten. Wähle einen anderen Tag.`;
      return;
    }
    eigenerFehler = "";
    if (bereich) {
      const [x, y = gelesen[0]] = [...gelesen].sort();
      von = x; bis = y;
      meldeZeitraum({ von: x, bis: y });
    } else {
      wert = gelesen[0];
      meldeTag(gelesen[0]);
    }
    fokus = gelesen[0];
  }

  // Während des Tippens springt der offene Kalender zum getippten Monat, gewählt wird erst mit Enter
  function tippe() {
    const t = lies(text.split(/\s*(?:–|bis)\s*/)[0], heute);
    if (t && offen) fokus = begrenze(t, min, max);
  }

  function feldTaste(e: KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); uebernimm(); ebene?.schliesse(false); }
    else if (e.key === "ArrowDown" && !e.ctrlKey) { e.preventDefault(); if (!offen) oeffne(true); else setzeFokus(); }
    else if (e.key === "Escape" && offen) { e.preventDefault(); ebene?.schliesse(false); }
  }

  // Auf dem Telefon öffnet ein Tipp ins Feld den Kalender als Blatt, ohne Tastatur
  function feldDruck(e: PointerEvent) {
    if (disabled) return;
    const telefon = typeof matchMedia === "function" && matchMedia("(max-width: 640px)").matches;
    if (e.pointerType === "touch" && telefon) { e.preventDefault(); oeffne(true); }
    else if (!offen) oeffne(false);
  }

  // Geht der Fokus aus dem Feld woandershin als in den Kalender, geht der Kalender zu
  function feldWeg(e: FocusEvent) {
    const ziel = e.relatedTarget as Element | null;
    if (!offen || !ziel || ziel === knopf || ziel.closest?.(`[id="${id}-kalender"]`)) return;
    ebene?.schliesse(false);
  }

  function zu() {
    ersterTag = "";
    fokusImRaster = false;
  }

  // Lage eines Tags im gewählten Bereich, für das Band zwischen den Scheiben
  function art(t: string) {
    if (!t) return "";
    const ende = b || "";
    if (a && ende && a !== ende) {
      if (t === a) return "anfang";
      if (t === ende) return "ende";
      if (t > a && t < ende) return "zwischen";
    }
    return "";
  }
  const gewaehlt = (t: string) => !!t && (t === a || t === b);
</script>

<Rahmen {name} fuer={id} nameId="{id}-name" {fehler} fehlerId="{id}-fehler" gesperrt={disabled} offen={offen && fokusImRaster}>
  <input
    bind:this={feld}
    bind:value={text}
    {id}
    class="text"
    type="text"
    inputmode="numeric"
    autocomplete="off"
    spellcheck="false"
    placeholder={bereich ? `${platzhalter} – ${platzhalter}` : platzhalter}
    {disabled}
    role="combobox"
    aria-haspopup="dialog"
    aria-expanded={offen}
    aria-controls="{id}-kalender"
    aria-invalid={fehler ? "true" : undefined}
    aria-describedby={fehler ? `${id}-fehler` : undefined}
    oninput={tippe}
    onchange={uebernimm}
    onkeydown={feldTaste}
    onpointerdown={feldDruck}
    onblur={feldWeg}
  />
  <button bind:this={knopf} type="button" class="knopf" {disabled} aria-label="Kalender öffnen" aria-expanded={offen}
    onclick={() => (offen ? ebene?.schliesse(true) : oeffne(true))}><Symbol name="kalender" /></button>
</Rahmen>

<Ebene bind:this={ebene} bind:offen anker={feld?.parentElement} zurueck={feld} titel={name || (bereich ? "Zeitraum wählen" : "Tag wählen")} id="{id}-kalender" breite={340} onzu={zu}>
  <div class="kalender">
    <div class="leiste">
      <button type="button" class="rund" aria-label={ansicht === "tage" ? "Monat davor" : "Jahr davor"}
        disabled={ansicht === "tage" ? !monatErlaubt(plusMonate(monat, -1)) : !!min && `${jahr - 1}-12-31` < min}
        onclick={() => (ansicht === "tage" ? blaettere(-1) : (fokus = begrenze(plusMonate(fokus || heute, -12), min, max)))}><Symbol name="zurueck" /></button>
      <button type="button" class="titel" aria-live="polite" aria-label="{ansicht === 'tage' ? titel : jahr}, {ansicht === 'tage' ? 'Monat und Jahr wählen' : 'zurück zu den Tagen'}"
        onclick={() => (ansicht = ansicht === "tage" ? "monate" : "tage")}>
        <span>{ansicht === "tage" ? titel : jahr}</span><span class="pfeil" class:gedreht={ansicht === "monate"}><Symbol name="unten" groesse="klein" /></span>
      </button>
      <button type="button" class="rund" aria-label={ansicht === "tage" ? "Monat danach" : "Jahr danach"}
        disabled={ansicht === "tage" ? !monatErlaubt(plusMonate(monat, 1)) : !!max && `${jahr + 1}-01-01` > max}
        onclick={() => (ansicht === "tage" ? blaettere(1) : (fokus = begrenze(plusMonate(fokus || heute, 12), min, max)))}><Symbol name="weiter" /></button>
    </div>

    {#if ansicht === "tage"}
      <div class="raster" role="grid" aria-label={titel}>
        <div class="woche kopfzeile" role="row">
          {#each WOCHENTAGE as w}<span role="columnheader" aria-label={w}>{w.slice(0, 2)}</span>{/each}
        </div>
        {#each { length: 6 }, w}
          <div class="woche" role="row">
            {#each tage.slice(w * 7, w * 7 + 7) as t, i}
              {#if t}
                <span role="gridcell" class="zelle {art(t)}" class:rechts={i === 6 || t === letzterTag} class:links={i === 0 || t === monat}
                  aria-selected={gewaehlt(t)}>
                  <button type="button" class="tag" class:heute={t === heute} class:an={gewaehlt(t)} data-tag={t}
                    tabindex={t === fokus ? 0 : -1} aria-label={lang(t)} aria-current={t === heute ? "date" : undefined}
                    aria-disabled={erlaubt(t) ? undefined : "true"}
                    onclick={() => { fokus = t; waehle(t); }} onkeydown={rasterTaste}>{teile(t)!.t}</button>
                </span>
              {:else}
                <span class="zelle" role="gridcell"></span>
              {/if}
            {/each}
          </div>
        {/each}
      </div>
    {:else}
      <div class="monate">
        {#each MONATE as m, i}
          <button type="button" class="monat" class:an={teile(monat)!.m === i + 1} disabled={!monatErlaubt(`${jahr}-${zweistellig(i + 1)}-01`)}
            onclick={() => { fokus = begrenze(`${jahr}-${zweistellig(i + 1)}-${zweistellig(Math.min(teile(fokus || heute)!.t, 28))}`, min, max); ansicht = "tage"; setzeFokus(); }}>{m.slice(0, 3)}</button>
        {/each}
      </div>
    {/if}

    <p class="fuss" aria-live="polite">
      {#if bereich}{ersterTag ? `Ab ${zeige(ersterTag)}. Jetzt den letzten Tag wählen.` : "Ersten und letzten Tag wählen."}
      {:else if erlaubt(heute)}<button type="button" class="heute-knopf" onclick={() => waehle(heute)}>Heute</button>{/if}
    </p>
  </div>
</Ebene>

<style>
  .text { flex: 1; min-width: 0; width: 100%; height: 100%; padding: 0 0 0 var(--a-4); border: 0; outline: 0; background: none; appearance: none;
    font-size: var(--t-text); font-weight: 500; color: var(--tinte); font-variant-numeric: tabular-nums; }
  .text::placeholder { color: var(--tinte-3); font-weight: 400; opacity: 1; }
  .text:disabled { color: var(--tinte-3); -webkit-text-fill-color: var(--tinte-3); }
  .knopf { flex: none; width: var(--h); height: var(--h); display: grid; place-items: center; padding: 0; margin-right: 2px; border: 0;
    border-radius: 50%; background: none; color: var(--tinte-2); cursor: pointer; }
  .knopf:hover:not(:disabled) { color: var(--tinte); }
  .knopf:disabled { cursor: default; color: var(--tinte-3); }

  .kalender { width: 308px; max-width: 100%; margin: 0 auto; padding: var(--a-1) 0 0; }
  .leiste { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--a-2); }
  .rund { width: var(--h); height: var(--h); display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: none;
    color: var(--tinte); cursor: pointer; }
  .rund:hover:not(:disabled) { background: var(--flaeche); }
  .rund:disabled { color: var(--tinte-3); cursor: default; }
  .titel { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-1); padding: 0 var(--a-3); border: 0; border-radius: var(--r);
    background: none; color: var(--tinte); font-weight: 600; cursor: pointer; }
  .titel:hover { background: var(--flaeche); }
  .pfeil { display: block; transition: transform .12s; }
  .pfeil.gedreht { transform: rotate(180deg); }

  .raster { display: grid; }
  .woche { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .kopfzeile span { height: 32px; display: grid; place-items: center; font-size: var(--t-klein); font-weight: 500; color: var(--tinte-2); }
  .zelle { position: relative; height: var(--h); display: grid; place-items: center; }

  /* Das Band des Zeitraums liegt hinter den Tagen, rund an Anfang, Ende und Zeilenrand */
  .zelle.zwischen::before, .zelle.anfang::before, .zelle.ende::before { content: ""; position: absolute; top: 2px; bottom: 2px; left: 0; right: 0;
    background: color-mix(in srgb, var(--gelb) 38%, var(--grund)); }
  .zelle.anfang::before { left: 50%; }
  .zelle.ende::before { right: 50%; }
  .zelle.zwischen.links::before { left: 2px; border-radius: 20px 0 0 20px; }
  .zelle.zwischen.rechts::before { right: 2px; border-radius: 0 20px 20px 0; }
  .zelle.zwischen.links.rechts::before { border-radius: 20px; }

  .tag { position: relative; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--tinte);
    font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; }
  .tag:hover:not([aria-disabled]) { background: var(--flaeche); }
  .tag.heute { box-shadow: inset 0 0 0 1.5px var(--tinte); font-weight: 600; }
  .tag.an, .tag.an:hover { background: var(--gelb); color: var(--auf-gelb); font-weight: 600; box-shadow: none; }
  .tag[aria-disabled] { color: var(--tinte-3); cursor: default; }
  .tag[aria-disabled].heute { box-shadow: inset 0 0 0 1.5px var(--tinte-3); }
  .tag:focus-visible { outline-offset: 1px; }

  .monate { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--a-2); padding: var(--a-2) 0; min-height: 296px; align-content: start; }
  .monat { height: var(--h); border: 0; border-radius: var(--r); background: none; color: var(--tinte); font-weight: 500; cursor: pointer; }
  .monat:hover:not(:disabled) { background: var(--flaeche); }
  .monat.an { background: var(--tinte); color: var(--grund); font-weight: 600; }
  .monat:disabled { color: var(--tinte-3); cursor: default; }

  .fuss { height: var(--h); display: flex; align-items: center; justify-content: center; margin-top: var(--a-1); font-size: var(--t-klein); color: var(--tinte-2); }
  .heute-knopf { height: var(--h); padding: 0 var(--a-4); border: 0; border-radius: var(--r); background: none; color: var(--tinte); font-weight: 600;
    font-size: var(--t-text); text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: var(--linie-2); cursor: pointer; }
  .heute-knopf:hover { text-decoration-color: var(--tinte); }
</style>
