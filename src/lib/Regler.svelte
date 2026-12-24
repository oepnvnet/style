<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  interface Props extends HTMLInputAttributes {
    wert?: number;
    min?: number;
    max?: number;
    schritt?: number;
    onwechsel?: (wert: number) => void;
  }

  /**
   * Regler für einen Zahlenwert, die Beschriftung steht darüber.
   * wert: die Zahl, bindbar. min, max, schritt: der Bereich. children: die Beschriftung, darf den Wert nennen.
   * onwechsel(wert) läuft bei jeder Bewegung.
   */
  let { wert = $bindable(0), min = 0, max = 100, schritt = 1, disabled = false, children, onwechsel, oninput, ...rest }: Props = $props();

  // Anteil von 0 bis 1; Chromium malt damit den gefüllten Teil der Bahn, Firefox nimmt ::-moz-range-progress
  const anteil = $derived(max > min ? Math.min(1, Math.max(0, (wert - min) / (max - min))) : 0);

  function bewege(e: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    wert = Number(e.currentTarget.value);
    onwechsel?.(wert);
    oninput?.(e as Parameters<NonNullable<typeof oninput>>[0]);
  }
</script>

<label class="regler" class:gesperrt={disabled}>
  <span>{@render children?.()}</span>
  <input {...rest} type="range" {min} {max} step={schritt} value={wert} {disabled} oninput={bewege} style:--anteil={anteil} />
</label>

<style>
  .regler { display: grid; width: 100%; min-width: 0; font-weight: 500; }
  /* 44 hoch wie alles Bedienbare; der obere Rand rückt unter die Beschriftung, damit der Knauf nah an ihr bleibt */
  input { appearance: none; width: 100%; height: var(--h); margin: calc(-1 * var(--a-2)) 0 0; background: none; cursor: pointer; }
  input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px;
    background: linear-gradient(to right, var(--tinte) calc(11px + var(--anteil) * (100% - 22px)), var(--linie) 0); }
  input::-webkit-slider-thumb { appearance: none; box-sizing: border-box; width: 22px; height: 22px; margin-top: -8px; border-radius: 50%;
    border: 3px solid var(--grund); background: var(--tinte); box-shadow: 0 0 0 1.5px var(--tinte); }
  input::-moz-range-track { height: 6px; border-radius: 3px; background: var(--linie); }
  input::-moz-range-progress { height: 6px; border-radius: 3px; background: var(--tinte); }
  input::-moz-range-thumb { box-sizing: border-box; width: 22px; height: 22px; border-radius: 50%; border: 3px solid var(--grund); background: var(--tinte);
    box-shadow: 0 0 0 1.5px var(--tinte); }
  /* Der Fokusring liegt um den Knauf, nicht um die ganze Bahn */
  input:focus-visible { outline: 0; }
  input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--fokus); outline-offset: 2px; }
  input:focus-visible::-moz-range-thumb { outline: 2px solid var(--fokus); outline-offset: 2px; }

  .gesperrt { color: var(--tinte-3); }
  .gesperrt input { cursor: default; }
  .gesperrt input::-webkit-slider-runnable-track { background: linear-gradient(to right, var(--tinte-3) calc(11px + var(--anteil) * (100% - 22px)), var(--linie) 0); }
  .gesperrt input::-webkit-slider-thumb { background: var(--tinte-3); box-shadow: 0 0 0 1.5px var(--tinte-3); }
  .gesperrt input::-moz-range-progress { background: var(--tinte-3); }
  .gesperrt input::-moz-range-thumb { background: var(--tinte-3); box-shadow: 0 0 0 1.5px var(--tinte-3); }
</style>
