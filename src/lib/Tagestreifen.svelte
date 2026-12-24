<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { Streifentag } from "./typen.ts";
  import type { SymbolName } from "./symbole.ts";
  import Symbol from "./Symbol.svelte";

  interface Props extends HTMLAttributes<HTMLElement> {
    tage?: Streifentag[];
    eng?: number;
    name?: string;
    mehr?: string;
  }

  /**
   * Eine Abfahrt Tag für Tag: je Tag eine Marke mit Datum, Ankunft und wie viel später. Die Marke sagt den Zustand:
   * "gut" (pünktlich, Haken), "zaeh" (etwas später), "schlecht" (spät oder nicht angekommen), "verpasst" (Anschluss
   * verpasst, Kreuz im Ring), "ausfall" (fiel aus, gefüllt mit Kreuz), "ohne" (keine Zeiten gemeldet, leerer Ring). Die Stufen kommen von stufeVerspaetung,
   * wie auf der Tafel. Bei vielen Tagen (mehr als `eng`) wird es eine Reihe aus Marken; Datum, Ankunft und Text stehen
   * dann unter der Reihe für die Marke, auf die man zeigt, tippt oder mit Tab geht, sonst für den letzten Tag.
   * tage: [{ tag (Schlüssel), name („Mo 14.12.“), kurz („Mo“, unter der Marke in der Reihe), zeit („07:42“),
   *   text („+1 min“), zustand, titel (ganzer Satz für Vorleser), href (die Fahrt an diesem Tag im Einzelnen) }].
   * name: Name der Liste für Vorleser. mehr: Text des Verweises auf den Tag im Einzelnen in der Reihe.
   */
  let { tage = [], eng = 7, name = "", mehr = "Diese Fahrt ansehen", ...rest }: Props = $props();

  const reihe = $derived(tage.length > eng);
  let gezeigt = $state<string | null>(null);
  const aktiv = $derived(tage.find((t) => t.tag === gezeigt) ?? tage.at(-1));
  const zeichen: Partial<Record<Streifentag["zustand"], SymbolName>> = { gut: "haken", verpasst: "zu", ausfall: "zu" };
</script>

{#snippet marke(t: Streifentag)}
  <span class="marke {t.zustand}" aria-hidden="true">{#if zeichen[t.zustand]}<Symbol name={zeichen[t.zustand]!} groesse={16} />{/if}</span>
{/snippet}

{#if reihe}
  <div class="tagestreifen reihe" {...rest}>
    <ul class="marken" aria-label={name || undefined}>
      {#each tage as t (t.tag)}
        <li>
          <button type="button" class="tag" class:an={aktiv?.tag === t.tag} aria-label={t.titel || `${t.name}: ${t.zeit}, ${t.text}`}
            onpointerenter={() => (gezeigt = t.tag)} onfocus={() => (gezeigt = t.tag)} onclick={() => (gezeigt = t.tag)}>
            {@render marke(t)}
            {#if t.kurz}<span class="kurz" aria-hidden="true">{t.kurz}</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
    {#if aktiv}
      <p class="gewaehlt" aria-live="polite">
        <span class="name">{aktiv.name}</span>
        <b>{aktiv.zeit}</b>
        <span class="text {aktiv.zustand}">{aktiv.text}</span>
        {#if aktiv.href}<a href={aktiv.href}>{mehr}</a>{/if}
      </p>
    {/if}
  </div>
{:else}
  <ul class="tagestreifen einzeln" aria-label={name || undefined} {...rest}>
    {#each tage as t (t.tag)}
      <li>
        <svelte:element this={t.href ? "a" : "span"} class="tag" href={t.href} title={t.href ? t.titel : undefined}>
          <span class="name" aria-hidden={t.titel ? "true" : undefined}>{t.name}</span>
          {@render marke(t)}
          <b class="zeit" aria-hidden={t.titel ? "true" : undefined}>{t.zeit}</b>
          <span class="text {t.zustand}" aria-hidden={t.titel ? "true" : undefined}>{t.text}</span>
          {#if t.titel}<span class="vorlesen">{t.titel}</span>{/if}
        </svelte:element>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .marke { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; color: var(--grund); background: var(--f, transparent); }
  .marke.gut { --f: var(--f-gut); }
  .marke.zaeh { --f: var(--f-zaeh); }
  .marke.schlecht, .marke.ausfall { --f: var(--f-schlecht); }
  .marke.verpasst { border: 2px solid var(--schlecht); color: var(--schlecht); }
  .marke.ohne { border: 2px solid var(--linie-2); }
  .text { color: var(--tinte-2); }
  .text.zaeh { color: var(--zaeh); }
  .text.schlecht, .text.verpasst, .text.ausfall { color: var(--schlecht); }
  .text.ausfall { font-weight: 600; }

  /* Wenige Tage: jeder mit Datum, darunter Marke, Ankunft und Text; sie brechen um, wie Platz ist */
  .einzeln { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: var(--a-4) var(--a-3); margin: 0; padding: 0; list-style: none; }
  .einzeln .tag { display: grid; grid-template-columns: 24px auto; grid-template-rows: auto auto auto; gap: 0 var(--a-2); align-items: center; justify-content: start;
    padding: var(--a-1) var(--a-2) var(--a-1) var(--a-1); margin: calc(-1 * var(--a-1)); border-radius: var(--a-2); color: inherit; text-decoration: none;
    font-variant-numeric: tabular-nums; }
  .einzeln .name { grid-column: 1 / -1; font-size: var(--t-klein); color: var(--tinte-2); white-space: nowrap; }
  .einzeln .marke { grid-row: 2 / 4; align-self: start; margin-top: 2px; }
  .einzeln .zeit { font-weight: 600; line-height: 1.4; }
  .einzeln .text { grid-column: 2; font-size: var(--t-klein); line-height: 1.3; white-space: nowrap; }
  .einzeln a.tag:hover { background: var(--flaeche); }
  .einzeln a.tag:hover .name { color: var(--tinte); }
  .vorlesen { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Viele Tage: eine Reihe aus Marken, die umbricht; darunter der gezeigte Tag */
  .reihe { display: grid; gap: var(--a-2); }
  .marken { display: flex; flex-wrap: wrap; gap: var(--a-1) 2px; margin: 0; padding: 0; list-style: none; }
  .reihe .tag { display: grid; justify-items: center; gap: 2px; min-width: 32px; padding: var(--a-1) 0; border: 0; border-radius: var(--a-2); background: none; cursor: pointer; }
  .reihe .tag.an { background: var(--flaeche); }
  .kurz { font-size: 11px; line-height: 1.2; color: var(--tinte-3); }
  .tag.an .kurz { color: var(--tinte); }
  .gewaehlt { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--a-2); min-height: 1.45em; font-size: var(--t-klein); font-variant-numeric: tabular-nums; }
  .gewaehlt .name { color: var(--tinte-2); }
  .gewaehlt b { font-size: var(--t-text); font-weight: 600; }
  .gewaehlt a { color: var(--tinte-2); text-decoration: underline; text-decoration-color: var(--linie-2); text-underline-offset: 3px; }
  .gewaehlt a:hover { color: var(--tinte); }
</style>
