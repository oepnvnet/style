<script>
  /**
   * Kästchen mit Beschriftung, für „mehrere von vielen“.
   * an: angehakt, bindbar. children: die Beschriftung. Weitere Angaben wie `name` oder `onchange` gehen an das Kästchen.
   */
  let { an = $bindable(false), disabled = false, children, ...rest } = $props();
</script>

<label class="haken" class:gesperrt={disabled}>
  <input type="checkbox" bind:checked={an} {disabled} {...rest} />
  {@render children?.()}
</label>

<style>
  .haken { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-2); font-weight: 500; white-space: nowrap; cursor: pointer; }
  input { appearance: none; flex: none; width: 22px; height: 22px; margin: 0; border: 1.5px solid var(--linie-2); border-radius: 7px; background: none;
    display: grid; place-items: center; cursor: pointer; transition: background-color .12s, border-color .12s; }
  input:checked { background: var(--tinte); border-color: var(--tinte); }
  input:checked::after { content: ""; width: 11px; height: 6px; border: solid var(--grund); border-width: 0 0 2.2px 2.2px; transform: translateY(-1.5px) rotate(-45deg); }

  .gesperrt { color: var(--tinte-3); cursor: default; }
  .gesperrt input { border-color: var(--linie); cursor: default; }
  .gesperrt input:checked { background: var(--tinte-3); border-color: var(--tinte-3); }
</style>
