<script>
  /**
   * Eine Abfahrt der Tafel. minute: "02". linie: "ICE 617". ziel: "München Hbf".
   * gleis und neuesGleis: bei einem Wechsel steht "Gleis 7 statt 8" da.
   * verspaetung in Minuten aus der Echtzeit, 0 heißt pünktlich. Ohne verspaetung (null) gab es keine Echtzeit:
   * dann steht „ohne Echtzeit“ da, leise und mit leerem Ring statt Punkt, denn ob die Fahrt pünktlich war, weiß niemand.
   * ausfall: die Fahrt fiel aus. Die Zeile darunter setzt der Baustein selbst zusammen.
   * einzeilig: alles in einer Zeile (Minute, Linie, Ziel, rechts Gleis und Verspätung), für eine Tafel in einer Spalte,
   * die man in einem Zug von links nach rechts liest; das Ziel bekommt den ganzen übrigen Platz.
   */
  let { minute, linie, ziel, gleis = "", neuesGleis = "", verspaetung = null, ausfall = false, einzeilig = false, ...rest } = $props();

  const zustand = $derived.by(() => {
    if (ausfall) return { text: "fiel aus", stufe: "schlecht" };
    const ort = neuesGleis ? `Gleis ${neuesGleis} statt ${gleis}` : gleis ? `Gleis ${gleis}` : "";
    const echtzeit = Number.isFinite(verspaetung);
    const wann = !echtzeit ? "ohne Echtzeit" : verspaetung > 0 ? `${verspaetung} ${verspaetung === 1 ? "Minute" : "Minuten"} später` : "pünktlich";
    const stufe = !echtzeit ? "ohne" : verspaetung >= 10 ? "schlecht" : verspaetung > 0 ? "zaeh" : "gut";
    return { text: ort ? `${ort}, ${wann}` : wann, stufe };
  });
</script>

<div class="fahrt" class:aus={ausfall} class:einzeilig {...rest}>
  <span class="minute">{minute}</span>
  <b class="linie">{linie}</b>
  <b class="ziel" title={ziel}>{ziel}</b>
  <small class={zustand.stufe}><i class="punkt" aria-hidden="true"></i>{zustand.text}</small>
</div>

<style>
  /* Zwei Zeilen fester Höhe: oben Minute, Linie, Ziel auf einer Grundlinie, darunter der Zustand unter der Linie */
  .fahrt { display: grid; grid-template-columns: 32px 72px minmax(0, 1fr); grid-template-rows: 24px 16px; column-gap: var(--a-2); align-items: baseline;
    min-width: 0; font-variant-numeric: tabular-nums; }
  .minute { font-size: var(--t-lesen); font-weight: 600; line-height: 24px; }
  b { font-weight: 600; line-height: 24px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  small { grid-column: 2 / -1; font-size: var(--t-klein); line-height: 16px; color: var(--tinte-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Der Punkt vor dem Zustand: gefüllt in der Farbe der Stufe, ohne Echtzeit nur ein Ring */
  .punkt { display: inline-block; width: 8px; height: 8px; margin-right: var(--a-1); border-radius: 50%; background: var(--f); vertical-align: 1px; }
  .gut { color: var(--gut); --f: var(--f-gut); }
  .zaeh { color: var(--zaeh); --f: var(--f-zaeh); }
  .schlecht { color: var(--schlecht); --f: var(--f-schlecht); }
  .ohne { color: var(--tinte-2); }
  .ohne .punkt { background: none; border: 1.5px solid var(--linie-2); }
  .aus .minute, .aus b { text-decoration: line-through; color: var(--tinte-2); }

  /* Eine Zeile: Minute, Linie, Ziel so breit wie Platz ist, rechts Gleis und Zustand */
  .einzeilig { grid-template-columns: 32px 88px minmax(0, 1fr) auto; grid-template-rows: 32px; column-gap: var(--a-3); }
  .einzeilig b, .einzeilig .minute { line-height: 32px; }
  .einzeilig small { grid-column: auto; line-height: 32px; text-align: right; }
</style>
