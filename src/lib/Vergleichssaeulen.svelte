<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Vergleichssaeule, Vergleichsworte } from "./typen.ts";
  import Vergleichsschluessel from "./Vergleichsschluessel.svelte";
  import { satzHundert, vonHundert } from "./hundert.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    werte: Vergleichssaeule[];
    worte?: Vergleichsworte | null;
    name: string;
  }

  /**
   * Der Anteil zu später Fahrten in einer Folge (Stunden vor und nach dem Anpfiff, Stärke des Regens), je Schritt eine Säule
   * ab 0: grau, was sonst zu spät ist, gelb obendrauf, was dazukommt. Fallen welche weg, zeigt ein gestrichelter Rahmen, wie
   * hoch die Säule sonst wäre. Jede Säule trägt ihre Zahl in Prozent, oben drauf oder, im gestrichelten Rahmen, oben im Grau;
   * die mit dem größten Unterschied ist fett. Eine Achse braucht das Bild darum nicht.
   * werte: [{ name, kurz, voll, marke, mit, ohne }], in Prozent. marke: ein Wort unter der Säule („Anpfiff“). voll: der
   * Schritt in Worten für Titel und Vorleser. worte: wie bei HundertPunkte; ohne sie fehlt die Erklärung der Farben, wenn sie
   * gleich darüber schon steht. name: was die Säulen zeigen, für Vorleser. --hoehe am Baustein ändert die Höhe der Säulen.
   */
  let { werte, worte = null, name, ...rest }: Props = $props();

  const saeulen = $derived(werte.map((w) => ({ ...w, v: vonHundert(w) })));
  const oben = $derived(Math.max(1, ...saeulen.map((s) => Math.max(s.v.mit, s.v.sonst))));
  const groesster = $derived(Math.max(...saeulen.map((s) => Math.abs(s.v.mit - s.v.sonst))));
  const stark = $derived(saeulen.findIndex((s) => groesster > 0 && Math.abs(s.v.mit - s.v.sonst) === groesster));
  const marken = $derived(saeulen.some((s) => s.marke));
</script>

{#snippet zahl(n: number, fett: boolean)}<b class:stark={fett}>{n}{#if fett}<small>{String.fromCharCode(160)}%</small>{/if}</b>{/snippet}

<div class="vergleich" {...rest}>
  <div class="saeulen" role="group" aria-label={name} style:--n={saeulen.length}>
    {#each saeulen as s, i}
      {@const wort = `${s.voll ?? s.name}: ${satzHundert(s)}`}
      <span class="spalte" role="img" aria-label={wort} title={wort}>
        {#if !s.v.weniger}{@render zahl(s.v.mit, i === stark)}{/if}
        {#if s.v.mehr}<i class="mehr" style:--h="{(s.v.mehr / oben) * 100}"></i>{/if}
        {#if s.v.weniger}<i class="weniger" style:--h="{(s.v.weniger / oben) * 100}"></i>{/if}
        <i class="sonst" class:ganz={!s.v.mehr} style:--h="{(Math.min(s.v.mit, s.v.sonst) / oben) * 100}">{#if s.v.weniger}{@render zahl(s.v.mit, i === stark)}{/if}</i>
      </span>
    {/each}
  </div>
  <div class="namen" aria-hidden="true" style:--n={saeulen.length}>
    {#each saeulen as s}<span class="lang">{s.name}</span>{/each}
    {#each saeulen as s}<span class="kurz">{s.kurz ?? s.name}</span>{/each}
    {#if marken}{#each saeulen as s}<span class="marke">{s.marke ?? ""}</span>{/each}{/if}
  </div>
  {#if worte}<Vergleichsschluessel {worte} mehr={saeulen.some((s) => s.v.mehr)} weniger={saeulen.some((s) => s.v.weniger)} />{/if}
</div>

<style>
  .vergleich { container-type: inline-size; width: 100%; --platz: var(--hoehe, 184px); --zahl: 28px; }
  .saeulen, .namen { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); column-gap: clamp(3px, 1.4cqi, 16px); }
  .saeulen { height: calc(var(--platz) + var(--zahl)); border-bottom: 1px solid var(--linie-2); }
  .spalte { display: flex; flex-direction: column; justify-content: flex-end; height: 100%; min-width: 0; font-variant-numeric: tabular-nums; }
  b { height: var(--zahl); display: flex; align-items: flex-end; justify-content: center; padding-bottom: 4px; font-size: var(--t-klein); line-height: 20px; font-weight: 500; color: var(--tinte-2); white-space: nowrap; }
  b.stark { font-size: 20px; font-weight: 600; letter-spacing: -.02em; color: var(--tinte); }
  small { font-size: var(--t-klein); }
  /* Im Grau steht die Zahl dunkel, in beiden Farbwelten */
  i b, i b.stark { padding-bottom: 0; color: var(--auf-gelb); font-style: normal; }
  i { flex: none; display: block; width: 100%; height: calc(var(--platz) * var(--h) / 100); transition: height .2s; }
  .sonst { background: var(--tinte-3); }
  .sonst.ganz, .mehr { border-radius: var(--r-saeule) var(--r-saeule) 0 0; }
  /* 2 Pixel Luft zwischen Grau und Gelb: die Grenze ist auch ohne Farbe zu sehen */
  .mehr { background: var(--gelb); background-clip: content-box; padding-bottom: 2px; }
  .weniger { border: 2px dashed var(--tinte-2); border-bottom: 0; border-radius: var(--r-saeule) var(--r-saeule) 0 0; }

  .namen { padding-top: var(--a-2); font-size: var(--t-klein); line-height: 20px; color: var(--tinte-2); }
  .namen span { display: flex; justify-content: center; white-space: nowrap; }
  .kurz { display: none !important; }
  .vergleich > :global(.schluessel) { margin-top: var(--a-3); }
  .marke { font-weight: 600; color: var(--tinte); }
  @container (max-width: 560px) {
    .vergleich > * { --platz: 152px; }
    b.stark { font-size: 16px; }
    b.stark small { display: none; }
    .lang { display: none !important; }
    .kurz { display: flex !important; font-size: 12px; }
    .marke { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { i { transition: none; } }
</style>
