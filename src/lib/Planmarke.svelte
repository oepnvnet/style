<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Stufe } from "./typen.ts";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    meist?: number | null;
    spaet?: number | null;
    nie?: boolean;
    max?: number;
    stufe?: Stufe;
    titel?: string;
    achse?: boolean;
  }

  /**
   * Wie spät eine Fahrt gegen den Plan ankommt, als eine kleine Marke auf einer Strecke vom Plan bis +max Minuten:
   * der Ring ist die Ankunft laut Plan, der Punkt die übliche, ein dünner Strich reicht bis zur spätesten. Mehrere
   * Marken untereinander teilen die Strecke, darum ist sie immer gleich lang. Was über max liegt, steht am Rand.
   * meist, spaet: Minuten später als geplant (0 oder weniger: wie geplant); meist null: kam nie an.
   * nie: an manchen Tagen kam die Fahrt nicht an; der Strich reicht dann bis zum Rand und endet mit einem Querstrich.
   * stufe: "gut", "zaeh" oder "schlecht" färbt Punkt und Strich. titel: was Vorleser hören.
   * achse: statt einer Marke die Beschriftung der Strecke („Plan“, „+25 min“, „+50 min“), für über den Marken.
   */
  let { meist = null, spaet = null, nie = false, max = 50, stufe = "gut", titel = "", achse = false, ...rest }: Props = $props();

  // Lage auf der Strecke in Prozent, 0 bis 100
  const lage = (m: number) => (Math.min(max, Math.max(0, m)) / max) * 100;
  const punkt = $derived(meist == null ? null : lage(meist));
  const ende = $derived(nie ? 100 : spaet == null ? punkt : Math.max(punkt ?? 0, lage(spaet)));
  const halb = $derived(Math.round(max / 2));
</script>

{#if achse}
  <div class="planmarke achse" aria-hidden="true" {...rest}>
    <span class="spur">
      <b class="links">Plan</b>
      <b class="mitte" style:left="50%">+{halb} min</b>
      <b class="rechts" style:left="100%">+{max} min</b>
    </span>
  </div>
{:else}
  <div class="planmarke {stufe}" role={titel ? "img" : undefined} aria-label={titel || undefined} aria-hidden={titel ? undefined : "true"} {...rest}>
    <span class="spur">
      <i class="strecke"></i>
      <i class="teil" style:left="50%"></i>
      {#if ende != null && ende > (punkt ?? 0)}<i class="weiter" style:left="{punkt ?? 0}%" style:width="{ende - (punkt ?? 0)}%"></i>{/if}
      {#if punkt != null && punkt > 0}<i class="meist" style:width="{punkt}%"></i>{/if}
      {#if nie}<i class="rand" style:left="100%"></i>{:else if ende != null && ende > (punkt ?? 0)}<i class="spaet" style:left="{ende}%"></i>{/if}
      {#if punkt != null}<i class="punkt" style:left="{punkt}%"></i>{/if}
      <i class="plan"></i>
    </span>
  </div>
{/if}

<style>
  /* Ring und Punkt ragen 7 px über die Strecke hinaus: die Spur lässt links und rechts so viel Platz */
  .planmarke { position: relative; height: 16px; min-width: 120px; padding: 0 7px; }
  .spur { position: relative; display: block; height: 100%; }
  .spur i { position: absolute; top: 50%; display: block; }
  .strecke { left: 0; right: 0; height: 2px; margin-top: -1px; border-radius: 1px; background: var(--linie); }
  .teil { width: 2px; height: 8px; margin: -4px 0 0 -1px; border-radius: 1px; background: var(--linie); }
  .meist { left: 0; height: 4px; margin-top: -2px; border-radius: 2px; background: var(--f); }
  .weiter { height: 2px; margin-top: -1px; border-radius: 1px; background: var(--f); opacity: .45; }
  .spaet { width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%; background: var(--f); }
  .rand { width: 2px; height: 10px; margin: -5px 0 0 -1px; border-radius: 1px; background: var(--f); }
  .punkt { width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: var(--f); }
  .plan { left: 0; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; border: 2px solid var(--tinte); }
  .gut { --f: var(--f-gut); }
  .zaeh { --f: var(--f-zaeh); }
  .schlecht { --f: var(--f-schlecht); }

  .achse { height: 16px; font-size: 12px; line-height: 16px; color: var(--tinte-3); white-space: nowrap; }
  .achse b { position: absolute; top: 0; font-weight: 400; }
  .achse .links { left: -7px; }
  .achse .mitte { translate: -50% 0; }
  .achse .rechts { translate: -100% 0; }
</style>
