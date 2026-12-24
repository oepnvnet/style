// Rechnung hinter Strecke.svelte: wo die gelbe Scheibe auf der Strecke steht, gemessen in Halten.
// Halt 0 ist der Anfang der Linie, Halt k ist erreicht, wenn k Schritte fertig sind.

/** So weit fährt die Scheibe höchstens in den laufenden Schritt hinein, bevor er fertig gemeldet ist. */
export const UNTERWEGS = 0.6;
/** Zeitkonstante, mit der sie sich dabei dieser Grenze nähert, und wie lange sie anfährt (Sekunden). */
const ROLLEN_S = 5, ANFAHREN_S = 0.8;

/** Wie lange die Fahrt von `von` nach `ziel` dauert: eine halbe Sekunde, für jeden weiteren Halt etwas mehr. */
export const dauer = (von: number, ziel: number) => Math.min(1.6, 0.55 + 0.2 * Math.max(0, ziel - von - 1));

const weich = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2); // anfahren und bremsen
const raus = (u: number) => 1 - (1 - u) ** 3; // schon in Fahrt: nur bremsen

/**
 * Lage der Scheibe in Halten, t Sekunden nachdem sie bei `von` war und `ziel` Schritte fertig wurden.
 * Erst fährt sie nach `ziel` (am Halt anfahrend, unterwegs nur bremsend) und hält dort. Ist noch nicht alles fertig
 * (ziel < gesamt), rollt sie danach langsam weiter Richtung nächsten Halt, kommt aber nie über ziel + UNTERWEGS:
 * sie zeigt Bewegung, aber nie mehr Fortschritt als gemeldet. ruhig: ohne Bewegung, sie steht gleich auf ziel.
 */
export function lage({ von, ziel, gesamt }: { von: number; ziel: number; gesamt: number }, t: number, ruhig = false) {
  ziel = Math.max(0, Math.min(ziel, gesamt));
  if (ruhig) return ziel;
  const d = von < ziel ? dauer(von, ziel) : 0;
  if (t < d) {
    const u = Math.max(0, t / d);
    return von + (ziel - von) * (Number.isInteger(von) ? weich(u) : raus(u));
  }
  if (ziel >= gesamt) return ziel;
  // War sie schon unterwegs und ist nichts fertig geworden, rollt sie von dort weiter
  const start = Math.max(von, ziel); // nie zurück
  const u = t - d;
  const ab = start - ziel; // schon gefahrener Teil des laufenden Schritts
  const weg = (UNTERWEGS - ab) * (1 - Math.exp(-u / ROLLEN_S)) * (ab > 0 ? 1 : 1 - Math.exp(-u / ANFAHREN_S));
  return start + Math.max(0, weg);
}

/** Wie die Halte gezeichnet werden: als Ringe, solange sie mindestens `platz` Pixel auseinander stehen, sonst als Striche. */
export const art = (breite: number, gesamt: number, platz = 24) => (gesamt > 0 && breite / gesamt >= platz && gesamt <= 30 ? "ringe" : "striche");
