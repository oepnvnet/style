<script>
  /**
   * Runder Auswahlpunkt mit Beschriftung, für „eine von mehreren“.
   * gruppe: der gewählte Wert der ganzen Gruppe, bindbar. wert: der Wert dieses Punkts.
   * name: gemeinsamer Name aller Punkte einer Gruppe. children: die Beschriftung.
   */
  let { gruppe = $bindable(), wert, name, disabled = false, children, onchange, ...rest } = $props();

  function wechsle(e) {
    gruppe = wert;
    onchange?.(e);
  }
</script>

<label class="punktwahl" class:gesperrt={disabled}>
  <input type="radio" {name} value={wert} checked={gruppe === wert} {disabled} onchange={wechsle} {...rest} />
  {@render children?.()}
</label>

<style>
  .punktwahl { height: var(--h); display: inline-flex; align-items: center; gap: var(--a-2); font-weight: 500; white-space: nowrap; cursor: pointer; }
  input { appearance: none; flex: none; width: 22px; height: 22px; margin: 0; border: 1.5px solid var(--linie-2); border-radius: 50%; background: none;
    display: grid; place-items: center; cursor: pointer; transition: border-color .12s; }
  input:checked { border-color: var(--tinte); }
  input:checked::after { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--tinte); }

  .gesperrt { color: var(--tinte-3); cursor: default; }
  .gesperrt input { border-color: var(--linie); cursor: default; }
  .gesperrt input:checked { border-color: var(--tinte-3); }
  .gesperrt input:checked::after { background: var(--tinte-3); }
</style>
