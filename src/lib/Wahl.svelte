<script lang="ts" generics="W extends string | number | boolean | null">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Option } from "./typen.ts";
  import { untrack } from "svelte";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    optionen?: Option<W>[];
    wert?: W;
    name?: string;
    onwahl?: (wert: W) => void;
  }

  /**
   * Eine von wenigen, etwa Gestern, Heute, Datum. Alle Optionen liegen in einer umrandeten Spur so hoch und rund wie
   * ein Feld; die gewählte ist die gefüllte Pille darin, die beim Wechsel zur neuen Option gleitet (bei reduzierter
   * Bewegung springt sie). Wird es eng, rollt die Spur waagrecht, und die gewählte Option steht immer ganz im Bild.
   * optionen: Liste aus { wert, name }. wert: die gewählte Option, bindbar.
   * name: Name der Gruppe für Vorleser. onwahl(wert) läuft nach jeder Wahl. Pfeiltasten wechseln die Wahl.
   */
  let { optionen = [], wert = $bindable(), name = "", onwahl, ...rest }: Props = $props();

  // Nur eine Option ist mit Tab erreichbar: die gewählte, sonst die erste
  const gewaehlt = $derived(optionen.findIndex((o) => o.wert === wert));
  const fokus = $derived(Math.max(0, gewaehlt));

  let gruppe = $state<HTMLElement>();
  let pille = $state<{ links: number; breite: number } | null>(null); // { links, breite } der gewählten Option in Pixeln
  let gleitet = $state(false); // erst nach dem ersten Setzen gleitet die Pille, sonst flöge sie beim Laden herein

  function miss() {
    const b = gewaehlt >= 0 ? gruppe?.children[gewaehlt + 1] as HTMLElement : null; // children[0] ist die Pille
    const neu = b ? { links: b.offsetLeft, breite: b.offsetWidth } : null;
    if (neu?.links !== pille?.links || neu?.breite !== pille?.breite) pille = neu;
  }

  // Rollt die Spur, bis die gewählte Option ganz zu sehen ist: sonst stünde die Wahl auf schmalen Schirmen außerhalb
  function zeige() {
    const b = gewaehlt >= 0 ? gruppe?.children[gewaehlt + 1] as HTMLElement : null;
    if (!gruppe || !b) return;
    const links = b.offsetLeft, rechts = links + b.offsetWidth, rand = 4;
    if (links - rand < gruppe.scrollLeft) gruppe.scrollLeft = Math.max(0, links - rand);
    else if (rechts + rand > gruppe.scrollLeft + gruppe.clientWidth) gruppe.scrollLeft = rechts + rand - gruppe.clientWidth;
  }

  $effect(() => {
    gewaehlt; optionen;
    untrack(() => {
      miss();
      zeige();
      if (!gleitet && pille && typeof requestAnimationFrame === "function") requestAnimationFrame(() => (gleitet = true));
    });
  });

  // Schrift und Breite können sich ändern: neu messen
  $effect(() => {
    if (typeof ResizeObserver !== "function") return;
    const beobachter = new ResizeObserver(() => miss());
    beobachter.observe(gruppe!);
    return () => beobachter.disconnect();
  });

  function waehle(o: Option<W>) {
    if (o.wert === wert) return;
    wert = o.wert;
    onwahl?.(o.wert);
  }

  function taste(e: KeyboardEvent, i: number) {
    const schritt = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number | undefined>)[e.key];
    let ziel: number;
    if (schritt) ziel = (i + schritt + optionen.length) % optionen.length;
    else if (e.key === "Home") ziel = 0;
    else if (e.key === "End") ziel = optionen.length - 1;
    else return;
    e.preventDefault();
    waehle(optionen[ziel]);
    (gruppe!.children[ziel + 1] as HTMLElement | undefined)?.focus();
  }
</script>

<div class="wahl" class:gemessen={!!pille} class:gleitet role="radiogroup" aria-label={name || undefined} bind:this={gruppe} {...rest}>
  <span class="pille" aria-hidden="true" style:transform={pille ? `translateX(${pille.links}px)` : undefined} style:width={pille ? `${pille.breite}px` : undefined}></span>
  {#each optionen as o, i (o.wert)}
    <button
      type="button"
      role="radio"
      aria-checked={o.wert === wert}
      tabindex={i === fokus ? 0 : -1}
      onclick={() => waehle(o)}
      onkeydown={(e) => taste(e, i)}
    ><span data-name={o.name}>{o.name}</span></button>
  {/each}
</div>

<style>
  /* Die Spur: Rand, Höhe und Rundung wie ein Feld; die Optionen liegen 3 Pixel innen */
  .wahl { position: relative; isolation: isolate; display: inline-flex; flex: none; max-width: 100%; height: var(--h); padding: 3px; gap: 2px;
    border-radius: var(--r); box-shadow: inset 0 0 0 1px var(--linie-2); overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  .wahl::-webkit-scrollbar { display: none; }
  .wahl button { position: relative; z-index: 1; flex: none; height: 100%; padding: 0 15px; border: 0; border-radius: calc(var(--r) - 3px);
    background: none; color: var(--tinte); font-weight: 500; white-space: nowrap; cursor: pointer; transition: color .15s, background-color .12s; }
  .wahl button:hover:not([aria-checked="true"]) { background: color-mix(in srgb, var(--tinte) 7%, transparent); }
  .wahl button:focus-visible { outline: 2px solid var(--fokus); outline-offset: -2px; }
  .wahl button[aria-checked="true"] { color: var(--grund); font-weight: 600; cursor: default; }
  /* Bis die Pille gemessen ist, trägt die gewählte Option die Füllung selbst */
  .wahl:not(.gemessen) button[aria-checked="true"] { background: var(--tinte); }
  .wahl button[aria-checked="true"]:focus-visible { outline-color: var(--gelb); }

  .pille { position: absolute; z-index: 0; top: 3px; bottom: 3px; left: 0; width: 0; border-radius: calc(var(--r) - 3px);
    background: var(--tinte); pointer-events: none; }
  .wahl:not(.gemessen) .pille { display: none; }
  .gleitet .pille { transition: transform .26s cubic-bezier(.3, .7, .3, 1), width .26s cubic-bezier(.3, .7, .3, 1); }
  @media (prefers-reduced-motion: reduce) { .gleitet .pille, .wahl button { transition: none; } }

  /* Hält die Breite des fetten Schnitts frei, damit nichts springt, wenn die Wahl wechselt */
  .wahl button > span { display: inline-grid; }
  .wahl button > span::after { content: attr(data-name); font-weight: 600; height: 0; overflow: hidden; visibility: hidden; }
  @media (max-width: 480px) {
    .wahl button { padding: 0 9px; font-size: 13.5px; }
  }
</style>
