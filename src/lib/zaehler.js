// Rechnung hinter Zaehler.svelte: wohin der Zähler läuft und wie weit jede Ziffer gedreht ist.

/** Der Stand zur Zeit `jetzt` (ms), gemessen war `wert` zur Zeit `seit` (ms), dazu kommen `rate` je Sekunde. */
export const stand = (wert, rate, seit, jetzt) => wert + (rate * Math.max(0, jetzt - seit)) / 1000;

/**
 * Der nächste gezeigte Wert nach dt Sekunden. Er geht nie zurück: liegt das Ziel darunter (eine neue Messung war
 * kleiner), läuft er mit halber Rate weiter, bis das Ziel ihn einholt. Liegt das Ziel weit voraus (nach einer
 * Pause oder einer neuen Messung), holt er es in etwa einer Sekunde weich auf.
 */
export function naechster(gezeigt, ziel, rate, dt) {
  if (!(dt > 0)) return gezeigt;
  if (ziel < gezeigt) return gezeigt + rate * dt * 0.5;
  const luecke = ziel - gezeigt;
  if (luecke <= rate * dt * 2 + 1e-9) return ziel;
  return Math.min(ziel, gezeigt + rate * dt + luecke * (1 - Math.exp(-dt / 0.3)));
}

/** Zahl der Ziffern des ganzzahligen Teils, mindestens eine. */
export const stellenVon = (v) => Math.max(1, String(Math.floor(Math.max(0, v))).length);

/**
 * Wie weit jede Ziffer gedreht ist, von der höchsten zur Einerstelle, wie in einem Zählwerk: die Einer drehen
 * stetig mit, jede höhere Stelle dreht erst, wenn alle Stellen darunter auf 9 stehen, und dann mit deren letztem
 * Stück. 0 bis unter 10; 9,5 heißt halb zwischen 9 und 0.
 */
export function drehung(v, stellen) {
  const x = Math.max(0, v);
  const bruch = x - Math.floor(x);
  return Array.from({ length: stellen }, (_, i) => {
    const k = stellen - 1 - i;
    const p = 10 ** k;
    const ziffer = Math.floor(x / p) % 10;
    if (k === 0) return ziffer + bruch;
    const darunter = Math.floor(x) % p;
    return darunter === p - 1 ? ziffer + bruch : ziffer;
  });
}

/**
 * Ein Schritt einer rollenden Ziffer: von `alt` (0 bis unter 10) vorwärts zu `ziel`, nie zurück; liegt das Ziel
 * darunter, geht der Weg über die 0. Nach dt Sekunden ist der Weg zum Anteil 1 − e^(−dt/tau) geschafft.
 * Ergebnis: { lage, tempo } mit tempo in Ziffern je Sekunde.
 */
export function rolle(alt, ziel, dt, tau) {
  const weg = (((ziel - alt) % 10) + 10) % 10;
  if (!(dt > 0)) return { lage: ziel, tempo: 0 };
  const schritt = weg < 0.002 ? weg : weg * (1 - Math.exp(-dt / tau));
  return { lage: (alt + schritt) % 10, tempo: schritt / dt };
}

/** Senkrechte Unschärfe in Pixeln für ein Band, das tempo Ziffern je Sekunde dreht: ab 6 je Sekunde die volle `grenze`. */
export const verwischung = (tempo, grenze) => grenze * Math.min(1, Math.max(0, tempo) / 6);

/** 4.234.651.177 */
export const lesbar = (v) => Math.floor(Math.max(0, v)).toLocaleString("de-DE");
