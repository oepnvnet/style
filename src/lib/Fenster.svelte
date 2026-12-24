<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLDialogAttributes } from "svelte/elements";
  import Rundknopf from "./Rundknopf.svelte";

  interface Props extends HTMLDialogAttributes {
    offen?: boolean;
    titel: string;
    knoepfe?: Snippet;
    onzu?: () => void;
  }

  /**
   * Fenster über der Seite, gebaut auf <dialog>: Der Browser hält den Fokus darin und schließt es mit Escape.
   * Auf dem Telefon (bis 640 Pixel breit) kommt es als Blatt von unten, wie Liste und Datumswahl.
   * offen: mit bind:offen gebunden; Escape und ein Klick neben das Fenster setzen es auf false.
   * Oben rechts steht der Knopf zum Schließen, er bleibt beim Scrollen stehen.
   * titel: Überschrift. children: der Inhalt. knoepfe: Knöpfe unten rechts, der Hauptknopf zuletzt.
   * onzu: kommt, sobald das Fenster zugeht.
   */
  let { offen = $bindable(false), titel, children, knoepfe, onzu, onclose, onpointerdown, onclick, ...rest }: Props = $props();

  const id = $props.id();
  let fenster: HTMLDialogElement;
  let druckDraussen = false;

  $effect(() => {
    if (offen && !fenster.open) fenster.showModal();
    else if (!offen && fenster.open) fenster.close();
  });

  type Fensterereignis<E extends Event> = E & { currentTarget: EventTarget & HTMLDialogElement };
  function zu(e: Fensterereignis<Event>) {
    offen = false;
    onzu?.();
    onclose?.(e);
  }

  // Der Inhalt füllt das ganze Fenster, ein Klick auf <dialog> selbst traf also den Hintergrund.
  // Nur wenn Druck und Loslassen beide dort waren: wer im Feld Text markiert und draußen loslässt, schließt nichts.
  function druck(e: Fensterereignis<PointerEvent>) {
    druckDraussen = e.target === fenster;
    onpointerdown?.(e);
  }
  function klick(e: Fensterereignis<MouseEvent>) {
    if (e.target === fenster && druckDraussen) fenster.close();
    druckDraussen = false;
    onclick?.(e);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog {...rest} bind:this={fenster} class="fenster" aria-labelledby="{id}-titel" onclose={zu} onpointerdown={druck} onclick={klick}>
  <div class="innen">
    <div class="kopf">
      <!-- Der Fokus beginnt beim Titel, nicht beim Knopf zum Schließen: Vorleser nennen zuerst, worum es geht -->
      <!-- svelte-ignore a11y_autofocus, a11y_no_noninteractive_tabindex -->
      <h2 id="{id}-titel" tabindex="-1" autofocus>{titel}</h2>
      <Rundknopf symbol="zu" titel="Schließen" onclick={() => fenster.close()} />
    </div>
    {#if children}<div class="inhalt">{@render children()}</div>{/if}
    {#if knoepfe}<div class="knoepfe">{@render knoepfe()}</div>{/if}
  </div>
</dialog>

<style>
  .fenster { width: calc(100% - 2 * var(--a-4)); max-width: 440px; max-height: calc(100% - 2 * var(--a-4)); padding: 0; margin: auto;
    border: 0; border-radius: var(--r-ebene); box-shadow: 0 0 0 1px var(--linie-2); background: var(--grund); color: var(--tinte); overflow: auto; }
  .fenster::backdrop { background: var(--schleier); }

  .innen { padding: var(--a-5); }
  /* Die Überschrift steht mittig zum Knopf; er ragt in den Rand, damit sein Kreuz auf der Flucht des Inhalts endet */
  .kopf { position: sticky; top: 0; z-index: 1; display: flex; align-items: flex-start; justify-content: space-between; gap: var(--a-3);
    margin: -10px -12px var(--a-2) 0; background: var(--grund); }
  h2 { font-size: 20px; line-height: 1.3; letter-spacing: -.02em; padding: 9px 0; outline: 0; }
  .inhalt { display: grid; gap: var(--a-4); }
  .knoepfe { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--a-2); margin-top: var(--a-5); }

  /* Auf dem Telefon ein Blatt von unten über die ganze Breite, wie die Ebene von Liste und Datumswahl */
  @media (max-width: 640px) {
    .fenster { width: 100%; max-width: none; max-height: 88dvh; margin: auto 0 0; border-radius: var(--r-ebene) var(--r-ebene) 0 0;
      box-shadow: none; overscroll-behavior: contain; }
    .fenster[open] { animation: blatt .2s cubic-bezier(.2, 0, 0, 1); }
    .fenster[open]::backdrop { animation: schleier .16s ease-out; }
    .innen { padding: var(--a-5) var(--a-4) calc(var(--a-4) + env(safe-area-inset-bottom)); }
  }
  @keyframes blatt { from { transform: translateY(24px); opacity: 0; } }
  @keyframes schleier { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .fenster[open], .fenster[open]::backdrop { animation: none; } }
</style>
