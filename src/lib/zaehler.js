// Rechnung hinter Zaehler.svelte: wohin der Zähler läuft und welche Ziffern er zeigt.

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

/** Die Ziffern der ganzen Zahl in v von der höchsten Stelle zur Einerstelle, auf `stellen` Stellen. */
export function ziffern(v, stellen) {
  const x = Math.floor(Math.max(0, v));
  return Array.from({ length: stellen }, (_, i) => Math.floor(x / 10 ** (stellen - 1 - i)) % 10);
}

/** 4.234.651.177 */
export const lesbar = (v) => Math.floor(Math.max(0, v)).toLocaleString("de-DE");
