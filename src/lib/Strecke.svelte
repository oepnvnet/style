<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { art, lage } from "./strecke.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    gesamt?: number;
    fertig?: number;
    name?: string;
    onziel?: () => void;
  }

  /**
   * Fortschritt als Fahrt auf einer Linie, in der Sprache der Linie im Fuß: ein Halt je Schritt, die gelbe Scheibe
   * fährt von Halt zu Halt, sobald ein Schritt fertig ist, fährt sanft an und rollt sanft ein, und jeder Halt, den sie
   * erreicht hat, ist gefüllt. Solange ein Schritt läuft, rollt sie langsam auf den nächsten Halt zu, erreicht ihn aber
   * erst, wenn er gemeldet ist (strecke.ts). Sind alle fertig, steht sie am letzten Halt, der einmal kurz aufschlägt;
   * danach ruft sie onziel. Bei reduzierter Bewegung steht sie gleich am gemeldeten Halt.
   * gesamt: Zahl der Schritte (0: noch unbekannt, dann rollt sie vom Anfang los). fertig: Schritte, die fertig sind.
   * name: was hier läuft, für Vorleser. children: der Text darunter, etwa „1 von 13 Werktagen nachgefahren“.
   * Bei vielen Schritten oder wenig Platz werden die Ringe zu Strichen.
   */
  let { gesamt = 0, fertig = 0, name = "Fortschritt", onziel, children, ...rest }: Props = $props();

  const ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let leiste = $state<HTMLElement>();
  let scheibe = $state<HTMLElement>();
  let breite = $state(0);
  let angekommen = $state(false);

  const n = $derived(Math.max(0, Math.floor(gesamt)));
  const f = $derived(Math.max(0, Math.min(Math.floor(fertig), n)));
  const form = $derived(breite > 0 ? art(breite, n) : n > 30 ? "striche" : "ringe");
  // Halte 1 bis n, Halt k bei k/n der Strecke; die Scheibe beginnt am Anfang der Linie
  const halte = $derived(Array.from({ length: n }, (_, i) => i + 1));

  let fahrt = { von: 0, ziel: 0, gesamt: 0 }, seit = 0, jetzt = 0, bild = 0;
  const zeit = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;

  function zeichne() {
    // Unbekannte Zahl: so tun, als wären es zehn Schritte, und auf den ersten zurollen
    const g = fahrt.gesamt || 10;
    jetzt = lage({ ...fahrt, gesamt: g }, zeit() - seit, ruhig);
    if (scheibe) scheibe.style.left = `${(jetzt / g) * 100}%`;
  }

  function schritt() {
    zeichne();
    const fertigGefahren = fahrt.gesamt > 0 && jetzt >= fahrt.gesamt;
    if (fertigGefahren) {
      bild = 0;
      if (!angekommen) {
        angekommen = true;
        // Der letzte Halt schlägt einmal auf, dann ist die Fahrt zu Ende
        setTimeout(() => onziel?.(), ruhig ? 0 : 450);
      }
      return;
    }
    bild = requestAnimationFrame(schritt);
  }

  $effect(() => {
    const neu = { von: jetzt, ziel: f, gesamt: n };
    if (neu.ziel < fahrt.ziel && neu.gesamt === fahrt.gesamt) neu.ziel = fahrt.ziel; // nie zurück
    if (neu.gesamt !== fahrt.gesamt && fahrt.gesamt === 0) neu.von = (jetzt / 10) * neu.gesamt; // gleiche Stelle auf der Linie
    fahrt = neu;
    seit = zeit();
    if (f < n || n === 0) angekommen = false;
    if (typeof requestAnimationFrame !== "function" || ruhig) { zeichne(); if (n > 0 && f >= n && !angekommen) { angekommen = true; onziel?.(); } return; }
    if (!bild) bild = requestAnimationFrame(schritt);
  });

  $effect(() => () => { if (bild) cancelAnimationFrame(bild); bild = 0; });

  $effect(() => {
    if (typeof ResizeObserver !== "function" || !leiste) return;
    const beobachter = new ResizeObserver(([e]) => (breite = e.contentRect.width));
    beobachter.observe(leiste);
    return () => beobachter.disconnect();
  });
</script>

<div class="strecke" {...rest}>
  <div class="linie {form}" bind:this={leiste} role="progressbar" aria-label={name} aria-valuemin="0" aria-valuemax={n || undefined}
    aria-valuenow={n ? f : undefined}>
    <span class="gleis" aria-hidden="true"></span>
    <span class="gefahren" aria-hidden="true" style:width="{n ? (f / n) * 100 : 0}%"></span>
    {#each halte as k (k)}
      <span class="halt" class:vorbei={k <= f} class:ende={k === n && angekommen} style:left="{(k / n) * 100}%" aria-hidden="true"></span>
    {/each}
    <span class="scheibe" bind:this={scheibe} aria-hidden="true"></span>
  </div>
  {#if children}<div class="text">{@render children()}</div>{/if}
</div>

<style>
  /* Ring 16 mit Strich 4 und Scheibe 16: die Linie im Fuß (20 und 5) in kleiner */
  .strecke { --ring: 16px; display: grid; gap: var(--a-3); }
  .linie { position: relative; height: var(--ring); margin: 0 calc(var(--ring) / 2); }
  .gleis, .gefahren { position: absolute; left: 0; top: calc(50% - 1.5px); height: 3px; border-radius: 2px; }
  .gleis { right: 0; background: var(--linie-2); }
  .gefahren { background: var(--tinte); transition: width .5s; }

  /* Ein Halt: Füllung unter der Scheibe, Strich darüber; so liegt die Scheibe im Ring wie im Fuß */
  .linie { isolation: isolate; }
  .halt { position: absolute; top: 0; width: var(--ring); height: var(--ring); margin-left: calc(var(--ring) / -2); }
  .halt::before, .halt::after { content: ""; position: absolute; inset: 0; border-radius: 50%; transition: background-color .3s, box-shadow .3s; }
  .halt::before { z-index: 1; background: var(--linie-grund, var(--grund)); }
  .halt::after { z-index: 3; box-shadow: inset 0 0 0 4px var(--linie-2); }
  .halt.vorbei::before { background: var(--tinte); }
  .halt.vorbei::after { box-shadow: inset 0 0 0 4px var(--tinte); }
  .halt.ende::before, .halt.ende::after { animation: aufschlag .45s ease-out; }
  @keyframes aufschlag { 40% { transform: scale(1.3); } }

  /* Viele Schritte oder wenig Platz: Striche quer über die Linie statt Ringe */
  .striche .halt { top: calc(50% - 6px); width: 2px; height: 12px; margin-left: -1px; border-radius: 1px; background: var(--linie-2); z-index: 1; }
  .striche .halt::before, .striche .halt::after { content: none; }
  .striche .halt.vorbei { background: var(--tinte); }

  .scheibe { position: absolute; z-index: 2; top: 0; left: 0; width: var(--ring); height: var(--ring); margin-left: calc(var(--ring) / -2);
    border-radius: 50%; background: var(--gelb); pointer-events: none; }

  .text { color: var(--tinte-2); font-size: var(--t-text); font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: reduce) {
    .gefahren, .halt::before, .halt::after { transition: none; }
    .halt.ende::before, .halt.ende::after { animation: none; }
  }
</style>
