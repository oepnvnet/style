<script lang="ts">
  import Ebene from "./Ebene.svelte";
  import Rahmen from "./Rahmen.svelte";
  import Symbol from "./Symbol.svelte";
  import { VORSCHLAEGE, begrenze, beschreibe } from "./zeitfenster.ts";

  interface Props {
    name?: string;
    von?: number;
    bis?: number;
    vorschlaege?: { name: string; von: number; bis: number }[];
    disabled?: boolean;
    onaendern?: (fenster: { von: number; bis: number }) => void;
    id?: string;
  }

  /**
   * Ein Zeitfenster am Tag, etwa „Abfahrt zwischen 6 und 9 Uhr“. In der Zeile ein 44 hohes Feld mit „6 bis 9 Uhr“;
   * es öffnet die Achse 0 bis 24 mit zwei Griffen zum Ziehen (auf dem Telefon als Blatt) und Vorschlägen darunter.
   * name: Beschriftung über dem Feld. von, bis: ganze Stunden, bindbar, mindestens eine Stunde auseinander.
   * onaendern({ von, bis }) läuft nach jeder Änderung (beim Ziehen erst beim Loslassen).
   * Tasten an einem Griff: Pfeile eine Stunde, Bild auf/ab drei, Pos1/Ende so weit es geht.
   */
  let { name = "", von = $bindable(6), bis = $bindable(9), vorschlaege = VORSCHLAEGE, disabled = false, onaendern, id: eigeneId = "" }: Props = $props();

  const vergeben = $props.id();
  const id = $derived(eigeneId || vergeben);
  let knopf = $state<HTMLButtonElement>();
  let ebene = $state<Ebene>();
  let achse = $state<HTMLElement>();
  let offen = $state(false);
  let zieht = $state<Griff | "">(""); // "von" oder "bis", solange gezogen wird

  type Griff = "von" | "bis";

  const STUNDEN = Array.from({ length: 25 }, (_, i) => i);
  const anteil = (h: number) => `${(h / 24) * 100}%`;

  function setze(v: number, b: number, bewegt: Griff, melden = true) {
    const neu = begrenze(v, b, bewegt);
    const anders = neu.von !== von || neu.bis !== bis;
    von = neu.von;
    bis = neu.bis;
    if (anders && melden) onaendern?.(neu);
    return anders;
  }

  function oeffne() {
    if (disabled) return;
    offen = true;
    requestAnimationFrame(() => document.getElementById(`${id}-von`)?.focus());
  }

  function taste(e: KeyboardEvent, welcher: Griff) {
    const jetzt = welcher === "von" ? von : bis;
    const ziel = ({ ArrowLeft: jetzt - 1, ArrowDown: jetzt - 1, ArrowRight: jetzt + 1, ArrowUp: jetzt + 1,
      PageDown: jetzt - 3, PageUp: jetzt + 3, Home: welcher === "von" ? 0 : von + 1, End: welcher === "von" ? bis - 1 : 24 } as Record<string, number | undefined>)[e.key];
    if (ziel === undefined) return;
    e.preventDefault();
    if (welcher === "von") setze(ziel, bis, "von"); else setze(von, ziel, "bis");
  }

  // Ziehen: ein Druck auf die Achse nimmt den nächsten Griff, er folgt dem Zeiger in ganzen Stunden
  let vorher: { von: number; bis: number } | null = null;
  function stundeBei(x: number) {
    const r = achse!.getBoundingClientRect();
    return Math.round(((x - r.left) / Math.max(1, r.width)) * 24);
  }
  function druck(e: PointerEvent) {
    if (e.button !== 0) return;
    const h = stundeBei(e.clientX);
    const welcher = h <= von ? "von" : h >= bis ? "bis" : h - von <= bis - h ? "von" : "bis";
    vorher = { von, bis };
    zieht = welcher;
    achse!.setPointerCapture?.(e.pointerId);
    document.getElementById(`${id}-${welcher}`)?.focus();
    e.preventDefault();
    ziehe(e);
  }
  function ziehe(e: PointerEvent) {
    if (!zieht) return;
    const h = stundeBei(e.clientX);
    if (zieht === "von") setze(h, bis, "von", false); else setze(von, h, "bis", false);
  }
  function los() {
    if (!zieht) return;
    zieht = "";
    if (vorher && (vorher.von !== von || vorher.bis !== bis)) onaendern?.({ von, bis });
    vorher = null;
  }

  const passt = (v: { von: number; bis: number }) => v.von === von && v.bis === bis;
</script>

<Rahmen {name} nameId="{id}-name" gesperrt={disabled} offen={offen}>
  <button bind:this={knopf} {id} type="button" class="knopf" {disabled} aria-haspopup="dialog" aria-expanded={offen} aria-controls="{id}-achse"
    aria-labelledby={name ? `${id}-name ${id}-text` : undefined} onclick={() => (offen ? ebene?.schliesse(true) : oeffne())}>
    <span class="text" id="{id}-text">{beschreibe(von, bis)}</span>
    <span class="pfeil" class:gedreht={offen}><Symbol name="unten" /></span>
  </button>
</Rahmen>

<Ebene bind:this={ebene} bind:offen anker={knopf} titel={name || "Zeitfenster"} id="{id}-achse" breite={416}>
  <div class="fenster">
    <p class="wert" aria-hidden="true">{beschreibe(von, bis)}</p>

    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="bahn" class:zieht={!!zieht} onpointerdown={druck} onpointermove={ziehe} onpointerup={los} onpointercancel={los}>
      <div class="achse" bind:this={achse}>
        <span class="spanne" style:left={anteil(von)} style:width={anteil(bis - von)}></span>
        {#each ["von", "bis"] as const as welcher}
          {@const h = welcher === "von" ? von : bis}
          <span class="griff" id="{id}-{welcher}" class:aktiv={zieht === welcher} style:left={anteil(h)} role="slider" tabindex="0"
            aria-label={welcher === "von" ? "Ab" : "Bis"} aria-valuemin={welcher === "von" ? 0 : 1} aria-valuemax={welcher === "von" ? 23 : 24}
            aria-valuenow={h} aria-valuetext="{h} Uhr" onkeydown={(e) => taste(e, welcher)}></span>
        {/each}
      </div>
      <div class="skala" aria-hidden="true">
        {#each STUNDEN as h}
          <span class="strich" class:lang={h % 6 === 0} class:drin={h >= von && h <= bis} style:left={anteil(h)}>{#if h % 6 === 0}<b>{h}</b>{/if}</span>
        {/each}
      </div>
    </div>

    <div class="vorschlaege">
      {#each vorschlaege as v (v.name)}
        <button type="button" class="vorschlag" aria-pressed={passt(v)} onclick={() => setze(v.von, v.bis, "von")}>
          <span data-name={v.name}>{v.name}</span>
        </button>
      {/each}
    </div>
  </div>
</Ebene>

<style>
  .knopf { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: space-between; gap: var(--a-2);
    padding: 0 var(--a-4); border: 0; border-radius: var(--r); background: none; color: var(--tinte); font-size: var(--t-text);
    font-weight: 500; text-align: left; cursor: pointer; }
  .knopf:disabled { color: var(--tinte-3); cursor: default; }
  .text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pfeil { flex: none; display: block; color: var(--tinte-2); transition: transform .12s; }
  .pfeil.gedreht { transform: rotate(180deg); }

  .fenster { padding: var(--a-2) var(--a-2) 0; }
  .wert { font-size: var(--t-abschnitt); line-height: 24px; font-weight: 600; letter-spacing: -.01em; }

  /* Die Bahn ist 64 hoch und fängt Drücke über die ganze Breite; die Achse hat links und rechts Platz für die Griffe */
  .bahn { position: relative; height: 72px; margin: var(--a-2) 0 var(--a-3); padding: 0 12px; touch-action: none; cursor: pointer; user-select: none; }
  .bahn.zieht { cursor: grabbing; }
  .achse { position: absolute; left: 12px; right: 12px; top: 22px; height: 4px; border-radius: 2px; background: var(--linie-2); }
  .spanne { position: absolute; top: -4px; height: 12px; border-radius: 6px; background: var(--gelb); }

  /* Ein Griff ist ein Ring wie im Zeichen, die Fläche zum Greifen ist 44 groß */
  .griff { position: absolute; top: 2px; width: var(--h); height: var(--h); margin: -22px 0 0 -22px; border-radius: 50%; cursor: grab; touch-action: none; }
  .griff::before { content: ""; position: absolute; inset: 11px; border-radius: 50%; background: var(--grund); box-shadow: inset 0 0 0 5px var(--tinte);
    transition: transform .12s; }
  .griff.aktiv::before, .griff:hover::before { transform: scale(1.12); }
  .griff:focus-visible { outline: 0; }
  .griff:focus-visible::before { box-shadow: inset 0 0 0 5px var(--tinte), 0 0 0 3px var(--grund), 0 0 0 5px var(--fokus); }

  .skala { position: absolute; left: 12px; right: 12px; top: 36px; height: 32px; }
  .strich { position: absolute; top: 0; width: 1px; height: 4px; margin-left: -.5px; background: var(--linie-2); }
  .strich.lang { height: 8px; background: var(--tinte-3); }
  .strich.drin { background: var(--tinte-2); }
  .strich b { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); font-size: var(--t-klein); line-height: 18px; font-weight: 500;
    color: var(--tinte-2); font-variant-numeric: tabular-nums; }

  .vorschlaege { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: var(--a-1); padding-bottom: var(--a-1); }
  .vorschlag { height: var(--h); padding: 0 var(--a-3); border: 0; border-radius: var(--r); background: none; color: var(--tinte-2);
    font-weight: 500; white-space: nowrap; cursor: pointer; transition: color .12s, background-color .12s; }
  .vorschlag:hover { color: var(--tinte); background: var(--flaeche); }
  .vorschlag[aria-pressed="true"] { background: var(--tinte); color: var(--grund); font-weight: 600; }
  .vorschlag span { display: inline-grid; }
  .vorschlag span::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }
  @media (max-width: 640px) {
    .fenster { padding: 0; }
    .vorschlaege { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--a-2); }
    .vorschlag { box-shadow: inset 0 0 0 1.5px var(--linie-2); }
    .vorschlag[aria-pressed="true"] { box-shadow: none; }
  }
  @media (prefers-reduced-motion: reduce) { .pfeil, .griff::before { transition: none; } }
</style>
