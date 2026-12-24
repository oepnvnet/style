<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import { zeiger } from "./uhr.ts";

  /**
   * Die Bahnhofsuhr am Ende der Linie im Fuß, in deutscher Zeit. Sie geht wie eine Uhr am Bahnsteig: der Sekundenzeiger
   * tickt in 58 Sekunden einmal herum und steht zwischen den Schritten, wartet oben, und zur vollen Minute springt der
   * Minutenzeiger weiter (uhr.ts). Jedes Bild rechnet aus der Uhrzeit, so geht sie nach einem Tab im Hintergrund oder
   * dem Ruhezustand sofort wieder richtig. Sie läuft nur, solange sie zu sehen ist. Bei reduzierter Bewegung springen
   * die Zeiger nur noch auf ihre Stellung.
   */
  let { ...rest }: SVGAttributes<SVGSVGElement> = $props();

  const STRICHE = Array.from({ length: 12 }, (_, i) => i * 30);
  const ruhig = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let z = $state(zeiger(new Date(), ruhig));
  let uhr: SVGSVGElement;

  $effect(() => {
    let bild = 0, takt: ReturnType<typeof setInterval> | undefined;
    const stelle = () => { z = zeiger(new Date(), ruhig); };
    const lauf = () => { stelle(); bild = requestAnimationFrame(lauf); };
    const halt = () => { cancelAnimationFrame?.(bild); clearInterval(takt); bild = 0; takt = undefined; };
    const laufe = (an: boolean) => {
      halt();
      if (!an) return;
      stelle();
      // Ohne Bewegung reicht ein Blick alle Zehntelsekunde: die Zeiger springen ohnehin
      if (ruhig || typeof requestAnimationFrame !== "function") takt = setInterval(stelle, 100);
      else bild = requestAnimationFrame(lauf);
    };
    if (typeof IntersectionObserver !== "function") { laufe(true); return halt; }
    const blick = new IntersectionObserver(([e]) => laufe(e.isIntersecting));
    blick.observe(uhr);
    return () => { blick.disconnect(); halt(); };
  });
</script>

<svg class="uhr" bind:this={uhr} viewBox="0 0 64 64" role="img" aria-label="Es ist {z.text} Uhr in Deutschland" {...rest}>
  <circle cx="32" cy="32" r="32" class="blatt" />
  {#each STRICHE as w (w)}
    <line class="strich" class:viertel={w % 90 === 0} x1="32" y1="4.5" x2="32" y2={w % 90 === 0 ? 10 : 8} transform="rotate({w} 32 32)" />
  {/each}
  <line class="stunde" x1="32" y1="35" x2="32" y2="17" transform="rotate({z.stunde} 32 32)" />
  <line class="minute" x1="32" y1="36" x2="32" y2="9" transform="rotate({z.minute} 32 32)" />
  <!-- Sekundenzeiger mit der Kelle an der Spitze -->
  <g class="sekunde" transform="rotate({z.sekunde} 32 32)">
    <line x1="32" y1="39" x2="32" y2="15" />
    <circle cx="32" cy="15" r="2.6" />
  </g>
  <circle cx="32" cy="32" r="1.8" class="achse" />
</svg>

<style>
  .uhr { width: 64px; height: 64px; flex: none; display: block; }
  .blatt { fill: var(--gelb); }
  .strich { stroke: var(--auf-gelb); stroke-width: 1.5; stroke-linecap: round; opacity: .45; }
  .strich.viertel { stroke-width: 2.2; opacity: 1; }
  .stunde, .minute { stroke: var(--auf-gelb); stroke-linecap: round; }
  .stunde { stroke-width: 4; }
  .minute { stroke-width: 3; }
  .sekunde line { stroke: var(--auf-gelb); stroke-width: 1.2; stroke-linecap: round; }
  .sekunde circle { fill: var(--auf-gelb); }
  .achse { fill: var(--auf-gelb); }
</style>
