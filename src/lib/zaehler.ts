// Rechnung hinter Zaehler.svelte: wohin der Zähler läuft und wie weit jede Ziffer gedreht ist.

/** So lange vor der erwarteten nächsten Messung beginnt der Zähler zu bremsen (Sekunden). */
export const BREMSE_S = 1;

/**
 * Der Stand zur Zeit `jetzt` (ms), gemessen war `wert` zur Zeit `seit` (ms), dazu kommen `rate` je Sekunde.
 * takt: in diesem Abstand (ms) kommt die nächste Messung. Dann läuft der Stand nur bis wert + rate · takt: eine
 * Sekunde davor bremst er gleichmäßig und steht dort, bis die nächste Messung kommt. Ohne takt läuft er weiter.
 */
export function stand(wert: number, rate: number, seit: number, jetzt: number, takt = 0) {
  const e = Math.max(0, jetzt - seit) / 1000;
  if (!(takt > 0)) return wert + rate * e;
  const T = takt / 1000, tau = Math.min(BREMSE_S, T / 2);
  if (e <= T - tau) return wert + rate * e;
  const u = Math.min(e - (T - tau), 2 * tau); // in 2·tau fällt das Tempo gleichmäßig von rate auf 0
  return wert + rate * (T - tau + u - (u * u) / (4 * tau));
}

/** So viele Sekunden mit der Rate darf der Zähler einer kleineren Messung voraus sein, bevor er ganz steht. */
export const VORSPRUNG_S = 2;

/**
 * Der nächste gezeigte Wert nach dt Sekunden. Er geht nie zurück. Liegt das Ziel darunter (eine neue Messung war
 * kleiner), läuft er langsamer, je weiter er voraus ist, und steht ab VORSPRUNG_S Sekunden Vorsprung, bis das Ziel
 * ihn einholt. Liegt das Ziel weit voraus (nach einer Pause oder einer neuen Messung), holt er es in etwa einer
 * Sekunde weich auf, ohne darüber hinaus zu laufen.
 */
export function naechster(gezeigt: number, ziel: number, rate: number, dt: number) {
  if (!(dt > 0)) return gezeigt;
  if (ziel < gezeigt) {
    const vorsprung = gezeigt - ziel;
    return gezeigt + rate * dt * Math.max(0, 1 - vorsprung / (rate * VORSPRUNG_S || 1));
  }
  const luecke = ziel - gezeigt;
  if (luecke <= Math.max(rate * dt * 2, 0.5)) return ziel;
  return Math.min(ziel, gezeigt + rate * dt + luecke * (1 - Math.exp(-dt / 0.3)));
}

/** Zahl der Ziffern des ganzzahligen Teils, mindestens eine. */
export const stellenVon = (v: number) => Math.max(1, String(Math.floor(Math.max(0, v))).length);

/**
 * Wie weit jede Ziffer gedreht ist, von der höchsten zur Einerstelle, wie in einem Zählwerk: die Einer drehen
 * stetig mit, jede höhere Stelle dreht erst, wenn alle Stellen darunter auf 9 stehen, und dann mit deren letztem
 * Stück. 0 bis unter 10; 9,5 heißt halb zwischen 9 und 0.
 */
export function drehung(v: number, stellen: number) {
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
export function rolle(alt: number, ziel: number, dt: number, tau: number) {
  const weg = (((ziel - alt) % 10) + 10) % 10;
  if (!(dt > 0)) return { lage: ziel, tempo: 0 };
  const schritt = weg < 0.002 ? weg : weg * (1 - Math.exp(-dt / tau));
  return { lage: (alt + schritt) % 10, tempo: schritt / dt };
}

/** Schneller als so viele Ziffern je Sekunde dreht kein Band sichtbar: es läse sich sonst rückwärts (Speichenrad). */
export const HOECHSTENS = 24;

/**
 * Ein Bild eines Bands: von `alt` vorwärts zu `ziel` (0 bis unter 10). proSekunde: wie schnell die Stelle beim
 * Wert gerade dreht. Langsame Stellen rollen weich (rolle); schnelle laufen mit höchstens HOECHSTENS Ziffern je
 * Sekunde vorwärts, so ist jeder Schritt deutlich kleiner als eine halbe Runde und das Band dreht nie scheinbar zurück.
 */
export function band(alt: number, ziel: number, dt: number, proSekunde: number, tau: number, direkt: number) {
  if (!(dt > 0)) return { lage: alt, tempo: 0 };
  if (proSekunde < direkt) return rolle(alt, ziel, dt, tau);
  const weg = (((ziel - alt) % 10) + 10) % 10;
  const schritt = Math.min(weg, HOECHSTENS * dt);
  return { lage: (alt + schritt) % 10, tempo: Math.max(proSekunde, schritt / dt) };
}

/** Senkrechte Unschärfe in Pixeln für ein Band, das tempo Ziffern je Sekunde dreht: ab 6 je Sekunde die volle `grenze`. */
export const verwischung = (tempo: number, grenze: number) => grenze * Math.min(1, Math.max(0, tempo) / 6);

/** 4.234.651.177 */
export const lesbar = (v: number) => Math.floor(Math.max(0, v)).toLocaleString("de-DE");
