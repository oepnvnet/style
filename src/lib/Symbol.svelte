<script>
  import { SYMBOLE } from "./symbole.js";

  /** name: ein Schlüssel aus symbole.js. groesse in Pixeln. Ohne `titel` ist das Symbol Schmuck und für Vorleser unsichtbar. */
  let { name, groesse = 20, titel = "", ...rest } = $props();
</script>

<svg
  class="symbol"
  width={groesse}
  height={groesse}
  viewBox="0 0 20 20"
  role={titel ? "img" : undefined}
  aria-label={titel || undefined}
  aria-hidden={titel ? undefined : "true"}
  {...rest}
>
  {@html SYMBOLE[name] ?? ""}
</svg>

<style>
  .symbol { display: block; flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
</style>
