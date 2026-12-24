<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Stufe } from "./typen.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    tage?: { tag: string; stufe?: Stufe | "" | null; text?: string }[];
    name?: string;
    links?: string;
    rechts?: string;
  }

  /**
   * Eine Reihe von Tagen, etwa die Verfügbarkeit eines Dienstes über 90 Tage: je Tag eine Säule, der älteste links.
   * tage: [{ tag, stufe, text }]; tag als JJJJ-MM-TT, stufe "gut", "zaeh", "schlecht" oder leer (keine Messung),
   * text sagt, was an dem Tag war („16. Dezember: 15 Minuten gestört“). Gute Tage sind ruhig grau, nur Störungen
   * tragen Farbe; Tage ohne Messung sind ein niedriger Strich, so unterscheidet sie auch die Form.
   * Zeigen, Tippen oder die Pfeiltasten wählen einen Tag; sein Text steht dann unter der Reihe statt der Achse.
   * name: wofür die Reihe steht (für Vorleser). links, rechts: Beschriftung der Enden.
   */
  let { tage = [], name = "Tage", links, rechts = "Heute", ...rest }: Props = $props();

  let gewaehlt = $state<number | null>(null);
  let reihe = $state<HTMLElement>();

  const anfang = $derived(links ?? `vor ${tage.length} Tagen`);
  const gestoert = $derived(tage.filter((t) => t.stufe === "zaeh" || t.stufe === "schlecht").length);
  const gemessen = $derived(tage.filter((t) => t.stufe).length);
  const beschreibung = $derived(
    !gemessen ? `${name}: keine Messung` : gestoert === 0 ? `${name}: an allen ${gemessen} gemessenen Tagen ohne Störung`
      : `${name}: an ${gestoert} von ${gemessen} gemessenen Tagen gestört`,
  );
  const wort = $derived(gewaehlt == null ? null : (tage[gewaehlt]?.text ?? tage[gewaehlt]?.tag));

  // Der Tag unter dem Zeiger: die Reihe ist gleichmäßig geteilt, also genügt die Lage im Rechteck
  function zeige(e: PointerEvent) {
    if (!reihe || !tage.length) return;
    const r = reihe.getBoundingClientRect();
    gewaehlt = Math.max(0, Math.min(tage.length - 1, Math.floor(((e.clientX - r.left) / r.width) * tage.length)));
  }
  function taste(e: KeyboardEvent) {
    const letzt = tage.length - 1;
    const jetzt = gewaehlt ?? letzt + 1;
    const ziel = ({ ArrowLeft: jetzt - 1, ArrowRight: jetzt + 1, Home: 0, End: letzt } as Record<string, number | undefined>)[e.key];
    if (ziel === undefined) {
      if (e.key === "Escape") gewaehlt = null;
      return;
    }
    e.preventDefault();
    gewaehlt = Math.max(0, Math.min(letzt, ziel));
  }
</script>

<div class="tagesreihe" {...rest}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div class="saeulen" bind:this={reihe} role="img" aria-label={beschreibung} tabindex="0" style:--anzahl={tage.length}
    onpointermove={zeige} onpointerdown={zeige} onpointerleave={(e) => { if (e.pointerType === "mouse") gewaehlt = null; }}
    onkeydown={taste} onblur={() => (gewaehlt = null)}>
    {#each tage as t, i (t.tag)}
      <span class="tag {t.stufe || 'leer'}" class:gewaehlt={i === gewaehlt}></span>
    {/each}
  </div>
  <div class="unter" aria-live="polite">
    {#if wort}
      <span class="wort">{wort}</span>
    {:else}
      <span aria-hidden="true">{anfang}</span><span aria-hidden="true">{rechts}</span>
    {/if}
  </div>
</div>

<style>
  .tagesreihe { min-width: 0; }
  /* Säulen teilen die Breite; 90 Tage passen auch auf 328 Pixel (2,6 Pixel je Säule) */
  .saeulen { display: grid; grid-template-columns: repeat(var(--anzahl), minmax(0, 1fr)); gap: 2px; align-items: end; height: 32px;
    cursor: default; touch-action: pan-y; border-radius: var(--r-saeule); }
  .tag { height: 100%; border-radius: var(--r-saeule); background: var(--linie-2); }
  .tag.zaeh { background: var(--f-zaeh); }
  .tag.schlecht { background: var(--f-schlecht); }
  .tag.leer { height: 6px; background: var(--linie); }
  .tag.gewaehlt { background: var(--tinte); }
  .tag.leer.gewaehlt { background: var(--tinte-2); }
  .unter { display: flex; justify-content: space-between; gap: var(--a-2); height: 20px; margin-top: var(--a-1);
    font-size: var(--t-klein); line-height: 20px; color: var(--tinte-2); white-space: nowrap; }
  .wort { color: var(--tinte); overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 480px) { .saeulen { gap: 1px; } }
</style>
