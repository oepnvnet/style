<script lang="ts">
  import type { Component } from "svelte";
  import Zeichen from "../lib/Zeichen.svelte";
  import Symbol from "../lib/Symbol.svelte";

  // Jede Datei in blaetter/ ist ein Blatt; die Zahl vorn im Namen bestimmt die Reihenfolge.
  const dateien = import.meta.glob<{ default: Component }>("./blaetter/*.svelte", { eager: true });
  const blaetter = Object.entries(dateien)
    .map(([pfad, modul]) => {
      const [, nr, name] = pfad.match(/(\d+)-(.+)\.svelte$/)!;
      return { nr, name: name.replaceAll("ue", "ü"), anker: name.toLowerCase(), Blatt: modul.default };
    })
    .sort((a, b) => Number(a.nr) - Number(b.nr));

  // ?nur=2 zeigt ein Blatt allein, ?modus=dunkel beginnt dunkel (für Bildschirmfotos)
  const frage = new URLSearchParams(location.search);
  const nur = frage.get("nur");
  let dunkel = $state(frage.get("modus") === "dunkel" || (!frage.get("modus") && matchMedia("(prefers-color-scheme: dark)").matches));
  $effect(() => {
    document.documentElement.dataset.modus = dunkel ? "dunkel" : "hell";
  });
</script>

<div class="kit">
  <header class="kit-kopf">
    <Zeichen />
    <nav aria-label="Blätter">
      {#each blaetter as b}<a href="#{b.anker}">{b.name}</a>{/each}
    </nav>
    <button class="modus" aria-label={dunkel ? "Hell" : "Dunkel"} onclick={() => (dunkel = !dunkel)}>
      <Symbol name={dunkel ? "sonne" : "mond"} />
    </button>
  </header>

  {#each blaetter.filter((b) => !nur || b.nr === nur) as b}
    <section class="blatt" id={b.anker}>
      <h2>{b.name}</h2>
      <b.Blatt />
    </section>
  {/each}
</div>

<style>
  .modus { width: var(--h); height: var(--h); border-radius: 50%; border: 0; background: none; color: var(--tinte); display: grid; place-items: center; cursor: pointer; margin-right: -12px; }
  .modus:hover { background: var(--flaeche); }
</style>
