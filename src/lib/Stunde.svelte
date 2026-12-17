<script>
  /** Die gelbe Stundenscheibe der Abfahrtstafel. stunde: 0 bis 23. klein: 48 statt 64 Pixel, für Telefone. */
  let { stunde, klein = false, ...rest } = $props();
</script>

<span class="stunde" class:klein {...rest}>{stunde}<span class="still">{" Uhr"}</span></span>

<style>
  .stunde { width: 64px; height: 64px; border-radius: 50%; background: var(--gelb); color: var(--auf-gelb); display: grid; place-items: center; flex: none; position: relative;
    font-size: 26px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
  .klein { width: 48px; height: 48px; font-size: 21px; }
  /* nur für Vorleser */
  .still { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
