<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes, AriaRole } from "svelte/elements";
  import Rundknopf from "./Rundknopf.svelte";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
    offen?: boolean;
    anker?: Element | null;
    zurueck?: HTMLElement | null;
    voll?: boolean;
    titel?: string;
    rolle?: AriaRole;
    breite?: number;
    id?: string;
    children?: Snippet<[{ blatt: boolean }]>;
    onzu?: () => void;
  }

  /**
   * Die eine Ebene über der Seite für Liste, Datumswahl, Zeitfenster und Menüs. Intern, nicht exportiert.
   * Am Rechner hängt sie am Anker (unter ihm, oben, wenn unten kein Platz ist) und verlässt nie das Fenster.
   * Auf dem Telefon (bis 640 Pixel breit) kommt sie als Blatt von unten, mit Schleier und Knopf zum Schließen.
   * Sie liegt in der obersten Schicht des Browsers (popover), schiebt also nichts und wird von nichts abgeschnitten.
   * offen: bindbar. anker: das Element, an dem sie hängt und zu dem der Fokus beim Schließen zurückkehrt.
   * titel: Überschrift des Blatts und Name für Vorleser. rolle: Rolle der Fläche (Vorgabe dialog).
   * zurueck: bekommt beim Schließen den Fokus, wenn es nicht der Anker selbst sein soll.
   * voll: auf dem Telefon als Blatt über die ganze Höhe (für das Menü der Seiten).
   * breite: Mindestbreite in Pixeln (sonst so breit wie der Anker). onzu: kommt nach jedem Schließen.
   */
  let { offen = $bindable(false), anker, zurueck, voll = false, titel = "", rolle = "dialog", breite = 0, id, children, onzu, ...rest }: Props = $props();

  let huelle = $state<HTMLDivElement>();
  let tafel = $state<HTMLDivElement>();
  let blatt = $state(false);
  let lage = $state({ links: 0, oben: 0, breite: 0, hoehe: 0, oberhalb: false });

  const istBlatt = () => typeof matchMedia === "function" && matchMedia("(max-width: 640px)").matches;

  export function schliesse(fokusZurueck = true) {
    if (!offen) return;
    offen = false;
    if (fokusZurueck && (blatt || huelle?.contains(document.activeElement))) ((zurueck ?? anker) as HTMLElement | null | undefined)?.focus();
    onzu?.();
  }

  // Lage am Anker: darunter mit 8 Abstand, sonst darüber; waagerecht so verschoben, dass 16 zum Rand bleiben
  function lege() {
    if (!anker || !tafel || blatt) return;
    const a = anker.getBoundingClientRect();
    const fb = document.documentElement.clientWidth, fh = window.innerHeight;
    const b = Math.min(Math.max(breite, a.width), fb - 32);
    const h = tafel.scrollHeight;
    const unten = fh - a.bottom - 8 - 16, oben = a.top - 8 - 16;
    const oberhalb = h > unten && oben > unten;
    const hoehe = Math.min(h, oberhalb ? oben : unten);
    const links = Math.min(Math.max(a.left, 16), fb - 16 - b);
    lage = { links, breite: b, hoehe, oberhalb, oben: oberhalb ? a.top - 8 - hoehe : a.bottom + 8 };
  }

  $effect(() => {
    if (!offen || !huelle) return;
    blatt = istBlatt();
    try { huelle.showPopover?.(); } catch { /* schon offen */ }
    lege();
    let bild = 0;
    const neu = () => { cancelAnimationFrame(bild); bild = requestAnimationFrame(lege); };
    const beobachter = typeof ResizeObserver === "function" ? new ResizeObserver(neu) : null;
    beobachter?.observe(tafel!);
    window.addEventListener("resize", neu);
    window.addEventListener("scroll", neu, true);
    // Ein Druck neben Ebene und Anker schließt; der Fokus bleibt, wo geklickt wurde
    const draussen = (e: PointerEvent) => {
      const ziel = e.target as Node;
      if (tafel?.contains(ziel) || anker?.contains(ziel)) return;
      schliesse(blatt);
    };
    document.addEventListener("pointerdown", draussen, true);
    return () => {
      cancelAnimationFrame(bild);
      beobachter?.disconnect();
      window.removeEventListener("resize", neu);
      window.removeEventListener("scroll", neu, true);
      document.removeEventListener("pointerdown", draussen, true);
    };
  });

  function taste(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      schliesse(true);
    } else if (e.key === "Tab" && blatt) {
      // Im Blatt bleibt der Fokus drinnen, wie in einem Fenster
      const ziele = [...tafel!.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), [tabindex='0']")];
      if (!ziele.length) return;
      const erstes = ziele[0], letztes = ziele[ziele.length - 1];
      if (e.shiftKey && document.activeElement === erstes) { e.preventDefault(); letztes.focus(); }
      else if (!e.shiftKey && document.activeElement === letztes) { e.preventDefault(); erstes.focus(); }
    }
  }

  // Verlässt der Fokus Ebene und Anker (Tab weiter), geht die Ebene zu
  function fokusRaus(e: FocusEvent) {
    const ziel = e.relatedTarget as Node | null;
    if (!ziel || blatt) return;
    if (huelle!.contains(ziel) || anker?.contains(ziel)) return;
    schliesse(false);
  }
</script>

{#if offen}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={huelle} class="ebene" class:blatt class:voll class:oberhalb={lage.oberhalb} popover="manual" onkeydown={taste} onfocusout={fokusRaus}
    style:--links="{lage.links}px" style:--oben="{lage.oben}px" style:--breite="{lage.breite}px" style:--hoehe={lage.hoehe ? `${lage.hoehe}px` : "none"}>
    {#if blatt}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="schleier" onclick={() => schliesse(true)}></div>
    {/if}
    <div bind:this={tafel} class="tafel" {id} role={rolle || undefined} aria-label={titel || undefined} {...rest}>
      {#if blatt}
        <div class="kopf">
          <h2>{titel}</h2>
          <Rundknopf symbol="zu" titel="Schließen" onclick={() => schliesse(true)} />
        </div>
      {/if}
      {@render children?.({ blatt })}
    </div>
  </div>
{/if}

<style>
  /* Die Vorgaben des Browsers für popover zurücknehmen */
  .ebene { position: fixed; inset: auto; margin: 0; padding: 0; border: 0; background: none; color: var(--tinte); overflow: visible;
    width: auto; height: auto; max-width: none; max-height: none; z-index: 60; font: inherit; }

  .ebene:not(.blatt) { left: var(--links); top: var(--oben); width: var(--breite); }
  .ebene:not(.blatt) .tafel { max-height: var(--hoehe); overflow-y: auto; overscroll-behavior: contain; padding: var(--a-2);
    background: var(--grund); border-radius: var(--r-ebene); box-shadow: 0 0 0 1px var(--linie-2); animation: auf .12s ease-out; }
  .oberhalb .tafel { animation-name: aufOben; }

  .blatt { inset: 0; width: 100%; height: 100%; display: grid; align-items: end; }
  .schleier { position: absolute; inset: 0; background: var(--schleier); animation: schleier .16s ease-out; }
  .blatt .tafel { position: relative; max-height: 88dvh; overflow-y: auto; overscroll-behavior: contain;
    padding: 0 var(--a-4) calc(var(--a-4) + env(safe-area-inset-bottom)); background: var(--grund);
    border-radius: var(--r-ebene) var(--r-ebene) 0 0; animation: blatt .2s cubic-bezier(.2, 0, 0, 1); }
  .blatt.voll .tafel { height: 100dvh; max-height: none; border-radius: 0; }
  .kopf { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: var(--a-2);
    height: 56px; background: var(--grund); }
  .kopf h2 { font-size: var(--t-abschnitt); line-height: 1.3; letter-spacing: -.01em; }
  .kopf :global(.rundknopf) { margin-right: -10px; }

  @keyframes auf { from { opacity: 0; transform: translateY(-4px); } }
  @keyframes aufOben { from { opacity: 0; transform: translateY(4px); } }
  @keyframes blatt { from { transform: translateY(24px); opacity: 0; } }
  @keyframes schleier { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .tafel, .schleier, .ebene:not(.blatt) .tafel, .blatt .tafel { animation: none; }
  }
</style>
