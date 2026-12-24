// Stellung der Zeiger einer Bahnhofsuhr für einen Zeitpunkt, in deutscher Ortszeit.
//
// Der Sekundenzeiger macht 60 Schritte zu 6 Grad in RUNDE_S Sekunden, jeder Schritt dauert SCHRITT_S und endet genau
// auf seinem Takt; dazwischen steht er. Oben wartet er bis zur vollen Minute. Dann springt der Minutenzeiger in
// SPRUNG_S um eine Minute weiter (mit einem kleinen Überschwingen) und der Stundenzeiger mit ihm.

const BERLIN = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** So lange braucht der Sekundenzeiger für die Runde; den Rest der Minute wartet er oben. */
export const RUNDE_S = 58;
/** Dauer eines Schritts des Sekundenzeigers und des Sprungs des Minutenzeigers. */
export const SCHRITT_S = 0.12;
export const SPRUNG_S = 0.3;

const TAKT = RUNDE_S / 60;
const raus = (t: number) => 1 - (1 - t) ** 3;
// Schnell hin, ein wenig darüber hinaus, zurück: endet genau auf 1
const federnd = (t: number) => { const c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

/** Winkel des Sekundenzeigers bei s Sekunden der Minute (0 ≤ s < 60), in Grad ab 12 Uhr, 0 bis unter 360. */
export function sekundenWinkel(s: number, ruhig = false) {
  if (s >= RUNDE_S) return 0;
  // Takt k liegt bei k·TAKT; der Schritt dorthin beginnt SCHRITT_S vorher
  const k = Math.floor(s / TAKT + 1e-9); // erreichter Takt
  const naechster = (k + 1) * TAKT;
  const vor = naechster - s; // Zeit bis zum nächsten Takt
  let winkel = k * 6;
  if (!ruhig && vor < SCHRITT_S) winkel += 6 * raus(1 - vor / SCHRITT_S);
  return winkel % 360;
}

/** Anteil des Minutensprungs, der bei s Sekunden der Minute noch fehlt (0 = gesprungen), mit Überschwingen. */
function sprungRest(s: number, ruhig: boolean) {
  if (ruhig || s >= SPRUNG_S) return 0;
  return 1 - federnd(s / SPRUNG_S);
}

/**
 * zeiger(zeitpunkt, ruhig) → { stunde, minute, sekunde, text }: Winkel in Grad ab 12 Uhr, text als "07:09".
 * ruhig: bei reduzierter Bewegung springen alle Zeiger ohne Weg und ohne Überschwingen.
 */
export function zeiger(zeitpunkt: Date, ruhig = false) {
  const teile = Object.fromEntries(BERLIN.formatToParts(zeitpunkt).map((t) => [t.type, t.value]));
  const h = Number(teile.hour), m = Number(teile.minute);
  const s = zeitpunkt.getUTCSeconds() + zeitpunkt.getUTCMilliseconds() / 1000; // Sekunden sind in jeder Zeitzone gleich
  const minuten = (h % 12) * 60 + m - sprungRest(s, ruhig); // Minuten seit 12 Uhr, der Sprung eingerechnet
  return {
    stunde: (((minuten * 0.5) % 360) + 360) % 360,
    minute: (((minuten * 6) % 360) + 360) % 360,
    sekunde: sekundenWinkel(s, ruhig),
    text: `${teile.hour}:${teile.minute}`,
  };
}
