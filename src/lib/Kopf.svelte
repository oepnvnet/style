<script lang="ts" generics="E extends Sucheintrag">
  import type { Snippet } from "svelte";
  import type { Seite, Sucheintrag, Suchgruppe } from "./typen.ts";
  import Ebene from "./Ebene.svelte";
  import Rundknopf from "./Rundknopf.svelte";
  import Suche from "./Suche.svelte";
  import Symbol from "./Symbol.svelte";
  import Zeichen from "./Zeichen.svelte";
  import { freieKante, passend } from "./kopf.ts";

  interface Props {
    eintraege?: Seite[];
    mehr?: Seite[];
    aktuell?: string;
    start?: string;
    gruppen?: Suchgruppe<E>[];
    hinweis?: string;
    platzhalter?: string;
    onsuche?: (text: string) => void;
    onwahl?: (eintrag: E) => void;
    knoepfe?: Snippet;
    onmodus?: (modus: "hell" | "dunkel") => void;
    name?: string;
    suche?: boolean;
  }

  /**
   * Der eine Kopf jeder Seite: Zeichen, die Seiten, „Mehr“, Suche, eigene Knöpfe (etwa Teilen), hell oder dunkel.
   * Er ist immer gleich hoch (72, auf dem Telefon 64) und ändert seine Größe nie, auch nicht beim Laden.
   * eintraege: [{ wert, name, href }] die Seiten in der Leiste; was nicht passt, wandert nach „Mehr“.
   * mehr: [{ wert, name, href, extern }] weitere Seiten und Verweise unter „Mehr“; extern öffnet in einem neuen Reiter.
   * aktuell: wert der aktuellen Seite, sie trägt die gelbe Scheibe. start: Ziel des Zeichens.
   * Suche: gruppen, hinweis, platzhalter, onsuche(text), onwahl(eintrag) wie bei Suche. Am Rechner steht ein Feld,
   * das sich beim Fokus nach links über die Leiste ausdehnt; schmaler ist es ein Knopf, der das Feld öffnet. „/“ springt
   * auf jeder Seite in die Suche. knoepfe: Snippet mit Rundknöpfen vor dem Wechsel hell/dunkel. onmodus(modus) nach
   * jedem Wechsel; der Kopf setzt data-modus am html-Element und merkt sich die Wahl (localStorage „modus“).
   * Auf dem Telefon: Zeichen, Suche, Menü; das Menü ist ein Blatt über die ganze Höhe mit allen Einträgen.
   * suche: false lässt die Suche weg, für Seiten ohne etwas zu suchen (etwa die Statusseite); „/“ tut dann nichts.
   */
  let {
    eintraege = [], mehr = [], aktuell, start = "/", gruppen = [], hinweis = "", platzhalter = "Halt, Ort, Linie oder Zug",
    onsuche, onwahl, knoepfe, onmodus, name = "Seiten", suche = true,
  }: Props = $props();

  const id = $props.id();
  const ABSTAND = 24;
  let innen = $state<HTMLElement>(), marke = $state<HTMLElement>(), leiste = $state<HTMLElement>(), mass = $state<HTMLElement>(), platz = $state<HTMLElement>();
  let mehrKnopf = $state<HTMLElement>(), menueKnopf = $state<HTMLElement>(), sucheKnopf = $state<HTMLElement>();
  let sichtbar = $state(eintraege.length);
  let mehrOffen = $state(false), menueOffen = $state(false), sucheOffen = $state(false), listeOffen = $state(false);
  let text = $state("");
  let feld = $state({ rechts: 0, breite: 240, offen: 480 });

  const draussen = $derived([...eintraege.slice(sichtbar), ...mehr]);
  const imMehr = $derived(draussen.some((e) => e.wert === aktuell));
  const alle = $derived([...eintraege, ...mehr]);

  // Hell oder dunkel: wie gesetzt, sonst wie das Gerät
  let dunkel = $state(false);
  $effect(() => {
    const geraet = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
    dunkel = (document.documentElement.dataset.modus ?? (geraet ? "dunkel" : "hell")) === "dunkel";
  });
  function wechsle() {
    dunkel = !dunkel;
    const modus = dunkel ? "dunkel" : "hell";
    document.documentElement.dataset.modus = modus;
    try { localStorage.setItem("modus", modus); } catch { /* gilt dann bis zum Neuladen */ }
    onmodus?.(modus);
  }

  // Wie viele Seiten in die Leiste passen, und wo das Suchfeld steht
  function passe() {
    if (!mass || !leiste) return;
    const breiten = [...mass.children].map((c) => c.getBoundingClientRect().width);
    const mehrBreite = breiten.pop()!;
    if (leiste.clientWidth > 0) sichtbar = passend(breiten, leiste.clientWidth, mehrBreite, ABSTAND, mehr.length > 0);
    if (innen && platz && marke) {
      const i = innen.getBoundingClientRect(), p = platz.getBoundingClientRect(), m = marke.getBoundingClientRect();
      const telefon = typeof matchMedia === "function" && matchMedia("(max-width: 640px)").matches;
      feld = telefon
        ? { rechts: 0, breite: p.width, offen: i.width }
        : { rechts: i.right - p.right, breite: p.width, offen: p.right - freieKante(Math.max(p.right - 480, m.right, leiste.getBoundingClientRect().left - 8),
            [...leiste.children].map((e) => e.getBoundingClientRect()), 12) };
    }
  }
  $effect(() => {
    eintraege; mehr;
    passe();
    document.fonts?.ready.then(passe);
    const beobachter = typeof ResizeObserver === "function" ? new ResizeObserver(passe) : null;
    if (innen) beobachter?.observe(innen);
    return () => beobachter?.disconnect();
  });

  // Mehr und Menü liegen in der obersten Schicht, nicht hinter dem Knopf: beim Öffnen springt der Fokus hinein,
  // Escape bringt ihn zurück zum Knopf
  function oeffne(welches: "mehr" | "menue") {
    if (welches === "mehr") mehrOffen = !mehrOffen; else menueOffen = true;
    if (welches === "mehr" && !mehrOffen) return;
    requestAnimationFrame(() => document.getElementById(`${id}-${welches}`)?.querySelector("a")?.focus());
  }

  function oeffneSuche() {
    passe();
    sucheOffen = true;
    requestAnimationFrame(() => document.getElementById(`${id}-suche`)?.querySelector("input")?.focus());
  }
  function schliesseSuche(fokus = true) {
    sucheOffen = false;
    listeOffen = false;
    // Nur wo die Suche ein Knopf ist, bekommt er den Fokus zurück
    const knopf = sucheKnopf?.querySelector("button");
    if (fokus && knopf?.offsetParent) knopf.focus();
  }
  function sucheTaste(e: KeyboardEvent) {
    if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); schliesseSuche(); }
  }
  function sucheRaus(e: FocusEvent) {
    const ziel = e.relatedTarget as Node | null;
    if (ziel && (e.currentTarget as Node).contains(ziel)) return;
    if (sucheKnopf?.contains(ziel)) return;
    sucheOffen = false;
  }
  function gewaehlt(eintrag: E) {
    text = "";
    schliesseSuche(false);
    onwahl?.(eintrag);
  }

  // „/“ springt in die Suche, außer man tippt gerade
  function taste(e: KeyboardEvent) {
    if (!suche || e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as Element | null;
    if (t?.closest?.("input, textarea, select, [contenteditable='true']")) return;
    e.preventDefault();
    oeffneSuche();
  }
</script>

<svelte:window onkeydown={taste} />

<header class="kopf">
  <div class="innen" bind:this={innen}>
    <a class="marke" bind:this={marke} href={start} aria-label="oepnv.net, zur Startseite"><Zeichen /></a>

    <nav class="leiste" bind:this={leiste} aria-label={name}>
      {#each eintraege.slice(0, sichtbar) as e (e.wert)}
        <a class="eintrag" href={e.href} aria-current={e.wert === aktuell ? "page" : undefined}><span data-name={e.name}>{e.name}</span></a>
      {/each}
      {#if draussen.length}
        <button bind:this={mehrKnopf} type="button" class="eintrag mehr" class:hier={imMehr} aria-expanded={mehrOffen} aria-controls="{id}-mehr"
          onclick={() => oeffne("mehr")} onkeydown={(e) => { if (e.key === "Escape" && mehrOffen) { e.preventDefault(); mehrOffen = false; } }}>
          <span data-name="Mehr">Mehr</span><span class="pfeil" class:gedreht={mehrOffen}><Symbol name="unten" groesse="klein" /></span>
        </button>
      {/if}
    </nav>
    <!-- Gleiche Einträge unsichtbar, nur zum Messen, was passt -->
    <div class="mass" bind:this={mass} aria-hidden="true">
      {#each eintraege as e (e.wert)}<span class="eintrag"><span data-name={e.name}>{e.name}</span></span>{/each}
      <span class="eintrag mehr"><span data-name="Mehr">Mehr</span><span class="pfeil"><Symbol name="unten" groesse="klein" /></span></span>
    </div>

    {#if suche}
    <div class="platz" bind:this={platz}>
      <span class="sucheKnopf" bind:this={sucheKnopf}><Rundknopf symbol="suche" titel="Suchen" aria-expanded={sucheOffen} onclick={oeffneSuche} /></span>
    </div>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="feld" class:offen={sucheOffen} id="{id}-suche" style:--rechts="{feld.rechts}px" style:--breite="{feld.breite}px" style:--offen="{feld.offen}px"
      onkeydown={sucheTaste} onfocusin={() => { if (!sucheOffen) { passe(); sucheOffen = true; } }} onfocusout={sucheRaus}>
      <Suche bind:wert={text} bind:offen={listeOffen} name="Suche" {platzhalter} {gruppen} {hinweis} {onsuche} onwahl={gewaehlt} />
      <span class="zu"><Rundknopf symbol="zu" titel="Suche schließen" onclick={() => schliesseSuche()} /></span>
    </div>
    {/if}

    <div class="knoepfe">
      {@render knoepfe?.()}
      <Rundknopf symbol={dunkel ? "sonne" : "mond"} titel={dunkel ? "Hell anzeigen" : "Dunkel anzeigen"} onclick={wechsle} />
    </div>
    <span class="menueKnopf" bind:this={menueKnopf}>
      <Rundknopf symbol="menue" titel="Menü" aria-expanded={menueOffen} aria-controls="{id}-menue" onclick={() => oeffne("menue")} />
    </span>
  </div>
</header>

<Ebene bind:offen={mehrOffen} anker={mehrKnopf} titel="Mehr" id="{id}-mehr" breite={240}>
  <ul class="liste">
    {#each draussen as e (e.wert)}
      <li><a class="zeile" href={e.href} aria-current={e.wert === aktuell ? "page" : undefined} target={e.extern ? "_blank" : undefined}
        rel={e.extern ? "noopener" : undefined} onclick={() => (mehrOffen = false)}>
        <span>{e.name}</span>{#if e.extern}<Symbol name="extern" groesse="klein" />{/if}
      </a></li>
    {/each}
  </ul>
</Ebene>

<Ebene bind:offen={menueOffen} anker={menueKnopf} zurueck={menueKnopf?.querySelector("button")} titel="Menü" id="{id}-menue" voll>
  <nav aria-label={name}>
    <ul class="liste gross">
      {#each alle as e (e.wert)}
        <li><a class="zeile" href={e.href} aria-current={e.wert === aktuell ? "page" : undefined} target={e.extern ? "_blank" : undefined}
          rel={e.extern ? "noopener" : undefined} onclick={() => (menueOffen = false)}>
          <span>{e.name}</span>{#if e.extern}<Symbol name="extern" groesse="klein" />{/if}
        </a></li>
      {/each}
    </ul>
  </nav>
  <div class="unten">
    {@render knoepfe?.()}
    <button type="button" class="modus" onclick={wechsle}><Symbol name={dunkel ? "sonne" : "mond"} />{dunkel ? "Hell anzeigen" : "Dunkel anzeigen"}</button>
  </div>
</Ebene>

<style>
  .kopf { height: 72px; background: var(--kopf-grund, var(--grund)); }
  .innen { position: relative; height: 100%; display: flex; align-items: center; gap: var(--a-6); }
  .marke { flex: none; display: inline-flex; align-items: center; height: var(--h); color: inherit; border-radius: var(--r); }

  .leiste { flex: 1; min-width: 0; display: flex; gap: 24px; height: var(--h); overflow: hidden; }
  .eintrag { position: relative; flex: none; height: var(--h); display: inline-flex; align-items: center; gap: var(--a-1); padding: 0; border: 0; background: none;
    color: var(--tinte-2); font: inherit; font-weight: 500; text-decoration: none; white-space: nowrap; cursor: pointer; transition: color .12s; }
  .eintrag:hover, .eintrag[aria-current], .eintrag.hier, .eintrag[aria-expanded="true"] { color: var(--tinte); }
  .eintrag[aria-current], .eintrag.hier { font-weight: 600; }
  /* Die aktuelle Seite trägt die gelbe Scheibe der Marke, mittig unter dem Namen */
  .eintrag[aria-current]::after, .eintrag.hier::after { content: ""; position: absolute; left: 50%; bottom: 2px; width: 8px; height: 8px; margin-left: -4px;
    border-radius: 50%; background: var(--gelb); }
  .eintrag.hier::after { margin-left: -12px; }
  .eintrag span[data-name] { display: inline-grid; }
  .eintrag span[data-name]::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }
  .pfeil { display: block; transition: transform .12s; }
  .pfeil.gedreht { transform: rotate(180deg); }
  .eintrag:focus-visible { outline-offset: 4px; border-radius: 4px; }

  .mass { position: absolute; left: 0; top: 0; display: flex; visibility: hidden; pointer-events: none; height: 0; overflow: hidden; }

  /* Die Suche: ein Platz in der Zeile, das Feld liegt darüber und dehnt sich nach links, ohne etwas zu schieben */
  .platz { flex: none; width: 240px; height: var(--h); }
  .sucheKnopf { display: none; }
  .feld { position: absolute; z-index: 30; top: 50%; right: var(--rechts); width: var(--breite); translate: 0 -50%; display: flex; align-items: center;
    gap: var(--a-1); background: var(--kopf-grund, var(--grund)); transition: width .16s cubic-bezier(.2, 0, 0, 1); }
  .feld.offen { z-index: 40; width: var(--offen); }
  .feld :global(.suche) { flex: 1; min-width: 0; }
  .zu { display: none; }

  .knoepfe { flex: none; display: flex; gap: var(--a-1); margin-right: -10px; }
  .menueKnopf { display: none; margin-right: -10px; }

  .liste { list-style: none; margin: 0; padding: 0; display: grid; }
  .zeile { height: var(--h); display: flex; align-items: center; justify-content: space-between; gap: var(--a-3); padding: 0 var(--a-3) 0 28px;
    position: relative; border-radius: 10px; color: var(--tinte); text-decoration: none; font-weight: 500; }
  .zeile:hover { background: var(--flaeche); }
  .zeile :global(.symbol) { color: var(--tinte-2); }
  .zeile[aria-current] { font-weight: 600; }
  .zeile[aria-current]::before { content: ""; position: absolute; left: 10px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%; background: var(--gelb); }
  .liste.gross .zeile { font-size: var(--t-abschnitt); padding-left: 28px; }
  .unten { display: flex; align-items: center; gap: var(--a-2); margin-top: var(--a-5); padding-top: var(--a-4); border-top: 1px solid var(--linie); }
  .modus { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-2); padding: 0 var(--a-4); border: 0; border-radius: var(--r);
    background: none; color: var(--tinte); font-weight: 500; cursor: pointer; box-shadow: inset 0 0 0 1.5px var(--linie-2); }

  /* Schmaler als 1024: die Suche ist ein Knopf, der das Feld öffnet */
  @media (max-width: 1023px) {
    .innen { gap: var(--a-5); }
    .platz { width: var(--h); }
    .sucheKnopf { display: block; }
    .feld:not(.offen) { visibility: hidden; }
    .feld.offen .zu { display: block; }
  }
  /* Telefon: Zeichen, Suche, Menü; das Feld deckt die ganze Zeile */
  @media (max-width: 640px) {
    .kopf { height: 64px; }
    .innen { gap: var(--a-1); }
    .marke { margin-right: auto; }
    .leiste, .mass, .knoepfe { display: none; }
    .menueKnopf { display: block; }
    .feld, .feld.offen { right: 0; width: 100%; transition: none; }
  }
  @media (prefers-reduced-motion: reduce) { .feld, .pfeil, .eintrag { transition: none; } }
</style>
