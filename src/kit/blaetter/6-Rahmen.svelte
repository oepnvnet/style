<script>
  import Linie from "../../lib/Linie.svelte";

  const HALTE = [
    { wert: "ueberblick", name: "Überblick", href: "#rahmen" },
    { wert: "reise", name: "Reise", href: "#rahmen" },
    { wert: "zahlen", name: "Zahlen", href: "#rahmen" },
  ];
</script>

<h3>Fuß</h3>
<div class="zeile" id="fuss-linie"><span class="was">Die Seiten als Linie</span><div class="probe breit">
  <footer class="fuss"><Linie halte={HALTE} aktuell="reise" /></footer>
</div></div>

<style>
  /* Wie im Fuß der Seiten: ein leicht abgesetzter Grund, die Ringe nehmen ihn als Füllung */
  .fuss { --linie-grund: color-mix(in srgb, var(--flaeche) 60%, var(--grund)); background: var(--linie-grund); padding: var(--a-6) var(--a-5) var(--a-5); }
  .breit { max-width: 720px; }
</style>
