<script>
  /**
   * Eine Abfahrt der Tafel. minute: "02". linie: "ICE 617". ziel: "München Hbf".
   * gleis und neuesGleis: bei einem Wechsel steht "Gleis 7 statt 8" da. verspaetung in Minuten, 0 heißt pünktlich.
   * ausfall: die Fahrt fiel aus. Die Zeile darunter setzt der Baustein selbst zusammen.
   */
  let { minute, linie, ziel, gleis = "", neuesGleis = "", verspaetung = 0, ausfall = false, ...rest } = $props();

  const zustand = $derived.by(() => {
    if (ausfall) return { text: "fiel aus", stufe: "schlecht" };
    const ort = neuesGleis ? `Gleis ${neuesGleis} statt ${gleis}` : gleis ? `Gleis ${gleis}` : "";
    const wann = verspaetung > 0 ? `${verspaetung} ${verspaetung === 1 ? "Minute" : "Minuten"} später` : "pünktlich";
    return { text: ort ? `${ort}, ${wann}` : wann, stufe: verspaetung >= 10 ? "schlecht" : verspaetung > 0 ? "zaeh" : "gut" };
  });
</script>

<div class="fahrt" class:aus={ausfall} {...rest}>
  <span class="minute">{minute}</span>
  <b class="linie">{linie}</b>
  <b class="ziel" title={ziel}>{ziel}</b>
  <small class={zustand.stufe}>{zustand.text}</small>
</div>

<style>
  /* Zwei Zeilen fester Höhe: oben Minute, Linie, Ziel auf einer Grundlinie, darunter der Zustand unter der Linie */
  .fahrt { display: grid; grid-template-columns: 32px 72px minmax(0, 1fr); grid-template-rows: 24px 16px; column-gap: var(--a-2); align-items: baseline;
    min-width: 0; font-variant-numeric: tabular-nums; }
  .minute { font-size: var(--t-lesen); font-weight: 600; line-height: 24px; }
  b { font-weight: 600; line-height: 24px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  small { grid-column: 2 / -1; font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gut { color: var(--gut); }
  .zaeh { color: var(--zaeh); }
  .schlecht { color: var(--schlecht); }
  .aus .minute, .aus b { text-decoration: line-through; color: var(--tinte-2); }
</style>
