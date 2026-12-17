<script>
  import Symbol from "./Symbol.svelte";
  import { achse, lage, marken } from "./zeitleiste.js";

  /**
   * Abfahrten nach der Uhr, wie ein Bildfahrplan: jede Zeile eine Fahrt, ihr Balken beginnt bei der Abfahrt und endet
   * bei der geplanten Ankunft, darum rücken die Zeilen nach rechts. Am Ende ein Strich für die Ankunft laut Plan, ein
   * Punkt für die übliche Ankunft und ein dünner Schwanz bis zur spätesten.
   * zeilen: [{ schluessel, zeit („07:42“), name („RB79“), titel (für Vorleser), beste, rechts („13 von 13“), stufe
   *   ("gut", "zaeh", "schlecht"), hinweis, teile: [{ ab, an, meist, spaet }], meist, spaet, nie, verpasst: [i] }].
   *   Zeiten in Minuten seit Mitternacht. teile sind die Abschnitte mit Umstieg dazwischen; meist und spaet eines
   *   Abschnitts sagen, wann er üblich und spätestens ankam; gezeichnet nur, wo das nach der Abfahrt des nächsten lag. verpasst: die Umstiege (nach teile[i]), die rissen.
   *   nie: an manchen Tagen kam die Fahrt nie an, der Schwanz reicht bis zum Rand.
   * offen: schluessel der aufgeklappten Zeile; unter(zeile, x): was unter ihr steht, x(minuten) die Lage auf der Achse in
   * Prozent. Der Platz darunter ist ein Raster mit denselben Spalten (grid-column: 1 / -1; grid-template-columns: subgrid).
   * onwahl(zeile): eine Zeile gewählt.
   */
  let { zeilen = [], offen = "", onwahl, unter, ...rest } = $props();

  const a = $derived(achse(zeilen));
  // Die Achse misst ihre Breite und setzt so viele Uhrzeiten, wie Platz haben
  let kopfSpur = $state();
  let breite = $state(Infinity);
  $effect(() => {
    if (!kopfSpur || typeof ResizeObserver === "undefined") return;
    const r = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) breite = e.contentRect.width; });
    r.observe(kopfSpur);
    return () => r.disconnect();
  });
  const m = $derived(marken(a, breite));
  const x = (t) => lage(a, t);
  const umstiege = $derived(zeilen.some((z) => (z.teile?.length ?? 0) > 1));
  const gerissen = $derived(zeilen.some((z) => z.verpasst?.length));
</script>

<div class="zeitleiste" {...rest}>
  <div class="kopf" aria-hidden="true">
    <span></span>
    <span class="spur" bind:this={kopfSpur}>{#each m as k (k.m)}<span class="marke" class:links={x(k.m) < 3} class:rechts={x(k.m) > 97} style:left="{x(k.m)}%">{k.text}</span>{/each}</span>
    <span class="r">pünktlich</span>
  </div>

  {#each zeilen as z (z.schluessel)}
    {@const auf = offen === z.schluessel}
    {@const teile = z.teile ?? []}
    {@const ende = teile.at(-1)}
    <svelte:element this={onwahl ? "button" : "div"} type={onwahl ? "button" : undefined} class="zeile" class:beste={z.beste}
      aria-expanded={onwahl ? auf : undefined} aria-label={z.titel} onclick={onwahl ? () => onwahl(z) : undefined}>
      <span class="zeit"><b class="uhr">{z.zeit}</b><span class="name">{z.name}</span></span>
      <span class="spur" aria-hidden="true">
        {#each m as k (k.m)}<i class="gitter" style:left="{x(k.m)}%"></i>{/each}
        {#each teile as t, i (i)}
          <i class="strecke" style:left="{x(t.ab)}%" style:width="{Math.max(0.6, x(t.an) - x(t.ab))}%"></i>
          {#if i < teile.length - 1}
            {@const weiter = teile[i + 1]}
            {@const riss = z.verpasst?.includes(i)}
            <i class="umstieg" class:riss style:left="{x(t.an)}%" style:width="{Math.max(0, x(weiter.ab) - x(t.an))}%"></i>
            <!-- Wann der Abschnitt ankam, zählt nur, wenn es über die Abfahrt danach hinausging: dann wurde es knapp -->
            {#if t.spaet != null && t.spaet > weiter.ab}
              <i class="schwanz klein riss" style:left="{x(Math.min(t.meist ?? t.spaet, weiter.ab))}%" style:width="{Math.max(0, x(t.spaet) - x(Math.min(t.meist ?? t.spaet, weiter.ab)))}%"></i>
              {#if t.meist != null && t.meist > weiter.ab}<i class="punkt klein riss" style:left="{x(t.meist)}%"></i>{/if}
            {/if}
            {#if riss}<i class="verpasst" style:left="{x(weiter.ab)}%"></i>{/if}
          {/if}
        {/each}
        {#if ende}
          {#if z.meist != null}<i class="schwanz" style:left="{x(z.meist)}%" style:width="{Math.max(0, (z.nie ? 100 : x(z.spaet ?? z.meist)) - x(z.meist))}%"></i>{/if}
          <!-- Der Strich der geplanten Ankunft liegt über dem Punkt: kam die Fahrt pünktlich, steht er mitten darin -->
          {#if z.meist != null}<i class="punkt {z.stufe ?? ''}" style:left="{x(z.meist)}%"></i>{/if}
          <i class="plan" style:left="{x(ende.an)}%"></i>
        {/if}
      </span>
      <span class="r {z.stufe ?? ''}">{z.rechts ?? ""}</span>
      {#if onwahl}<span class="pfeil" class:auf><Symbol name="unten" /></span>{:else}<span></span>{/if}
      {#if z.hinweis}<span class="hinweis">{z.hinweis}</span>{/if}
    </svelte:element>
    {#if auf && unter}<div class="unter">{@render unter(z, x)}</div>{/if}
  {/each}

  <div class="legende">
    <span><i class="k-strecke"></i>Fahrt laut Plan</span>
    <span><i class="k-plan"></i>Ankunft laut Plan</span>
    <span><i class="k-punkt"></i>so kam sie meist an</span>
    <span><i class="k-schwanz"></i>spätestens</span>
    {#if umstiege}<span><i class="k-umstieg"></i>Umstieg</span>{/if}
    {#if gerissen}<span><i class="k-verpasst"></i>Anschluss verpasst</span>{/if}
  </div>
</div>

<style>
  /* Spalten: Abfahrt mit Linie, die Spur nach der Uhr, pünktliche Tage, der Pfeil */
  .zeitleiste { --zeit: 132px; --rechts: 76px; display: grid; grid-template-columns: var(--zeit) minmax(0, 1fr) var(--rechts) 20px; column-gap: var(--a-3);
    font-variant-numeric: tabular-nums; }
  .kopf, .zeile, .unter, .legende { grid-column: 1 / -1; }
  .kopf, .zeile { display: grid; grid-template-columns: subgrid; }

  .kopf { height: 24px; font-size: var(--t-klein); color: var(--tinte-2); }
  .kopf .spur { position: relative; }
  .marke { position: absolute; top: 0; translate: -50% 0; white-space: nowrap; line-height: 20px; }
  .marke.links { translate: 0 0; }
  .marke.rechts { translate: -100% 0; }
  .kopf .r { grid-column: 3; text-align: right; line-height: 20px; }

  .zeile { min-height: var(--h); align-items: center; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; border-radius: var(--r); }
  button.zeile { cursor: pointer; }
  button.zeile:hover .uhr, .zeile[aria-expanded="true"] .uhr { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; }
  button.zeile:focus-visible { outline: 2px solid var(--fokus); outline-offset: 2px; }
  .zeit { display: flex; align-items: center; gap: var(--a-2); min-width: 0; }
  .uhr { width: var(--h); height: var(--h); flex: none; display: grid; place-items: center; border-radius: 50%; font-size: 14px; font-weight: 600; letter-spacing: -.02em; }
  .beste .uhr { background: var(--gelb); color: var(--auf-gelb); }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--t-klein); color: var(--tinte-2); }

  .spur { position: relative; height: var(--h); }
  .spur i { position: absolute; top: 50%; }
  .gitter { top: 0 !important; bottom: 0; width: 1px; background: var(--linie); }
  /* Die Fahrt laut Plan: ein Balken von der Abfahrt bis zur Ankunft; dazwischen gestrichelt der Umstieg */
  .strecke { height: 8px; margin-top: -4px; border-radius: 4px; background: var(--linie-2); }
  .umstieg { height: 0; margin-top: -1px; border-top: 2px dotted var(--tinte-3); }
  .umstieg.riss { border-top-color: var(--schlecht); }
  .plan { width: 3px; height: 22px; margin: -11px 0 0 -1.5px; border-radius: 2px; background: var(--tinte); }
  .schwanz { height: 4px; margin-top: -2px; border-radius: 2px; background: var(--tinte-3); opacity: .6; }
  .schwanz.klein { height: 3px; margin-top: 6px; }
  .schwanz.riss { background: var(--f-schlecht); opacity: .8; }
  .punkt { width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; background: var(--f, var(--tinte-3)); box-shadow: 0 0 0 2px var(--grund); }
  .punkt.klein { width: 8px; height: 8px; margin: 4px 0 0 -4px; background: var(--tinte-3); box-shadow: none; }
  .punkt.klein.riss { background: var(--f-schlecht); }
  /* Der verpasste Anschluss: ein Ring an der Abfahrt, die nicht mehr zu erreichen war */
  .verpasst { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; border: 2.5px solid var(--schlecht); background: var(--grund); }
  .gut { --f: var(--f-gut); color: var(--gut); }
  .zaeh { --f: var(--f-zaeh); color: var(--zaeh); }
  .schlecht { --f: var(--f-schlecht); color: var(--schlecht); }

  .r { font-size: var(--t-klein); font-weight: 600; white-space: nowrap; text-align: right; }
  .pfeil { display: grid; place-items: center; color: var(--tinte-2); transition: rotate .12s; }
  .pfeil.auf { rotate: 180deg; }
  .hinweis { grid-column: 2 / 4; margin: -6px 0 var(--a-2); font-size: var(--t-klein); line-height: 1.35; color: var(--schlecht); }
  .unter { display: grid; grid-template-columns: subgrid; padding: var(--a-1) 0 var(--a-3); }

  .legende { display: flex; flex-wrap: wrap; gap: var(--a-1) var(--a-5); margin-top: var(--a-3); font-size: var(--t-klein); color: var(--tinte-2); }
  .legende span { display: inline-flex; align-items: center; gap: var(--a-2); }
  .legende i { display: block; }
  .k-strecke { width: 20px; height: 8px; border-radius: 4px; background: var(--linie-2); }
  .k-plan { width: 3px; height: 14px; border-radius: 2px; background: var(--tinte); }
  .k-punkt { width: 12px; height: 12px; border-radius: 50%; background: var(--f-gut); }
  .k-schwanz { width: 20px; height: 4px; border-radius: 2px; background: var(--tinte-3); opacity: .6; }
  .k-umstieg { width: 20px; border-top: 2px dotted var(--tinte-3); }
  .k-verpasst { width: 10px; height: 10px; border-radius: 50%; border: 2.5px solid var(--schlecht); }

  /* Telefon: schmalere Spalten, nur die vollen Stunden an der Achse */
  @media (max-width: 560px) {
    .zeitleiste { --zeit: 104px; --rechts: 56px; column-gap: var(--a-2); grid-template-columns: var(--zeit) minmax(0, 1fr) var(--rechts) 0; }
    /* Uhrzeit und Linie untereinander: die Spur bekommt die Breite */
    .zeitleiste { --zeit: 64px; }
    .zeit { flex-direction: column; align-items: flex-start; gap: 0; }
    .uhr { width: auto; height: 24px; padding: 0 6px; margin-left: -6px; border-radius: 12px; }
    .name { max-width: 100%; font-size: 12px; line-height: 16px; }
    .punkt { width: 14px; height: 14px; margin: -7px 0 0 -7px; }
    .plan { height: 18px; margin-top: -9px; }
    .pfeil { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .pfeil { transition: none; } }
</style>
