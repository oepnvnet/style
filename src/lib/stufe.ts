// Drei Stufen für Pünktlichkeit. Jeder Baustein, der Farbe nach Pünktlichkeit vergibt, fragt hier.

import type { Fahrtstufe, Stufe } from "./typen.ts";

/**
 * anteil in Prozent: ab 90 gut, ab 82 zäh, darunter schlecht. Es zählt der ganze Prozentwert, wie ihn prozent() schreibt,
 * damit Farbe und Zahl zusammenpassen: 89,6 steht als „90 %“ da und ist gut.
 */
export const stufe = (anteil: number): Stufe => {
  const ganz = Math.round(anteil);
  return ganz >= 90 ? "gut" : ganz >= 82 ? "zaeh" : "schlecht";
};

/**
 * Stufe einer einzelnen Fahrt nach ihrer Verspätung in Minuten, wie Tafel und Karte sie färben: 0 (oder früher)
 * gut, 1 bis 9 zäh, ab 10 schlecht. Ohne Angabe (null) kam keine Zeit vom Fahrzeug: "ohne".
 */
export const stufeVerspaetung = (minuten: number | null | undefined): Fahrtstufe =>
  minuten == null || !Number.isFinite(minuten) ? "ohne" : minuten >= 10 ? "schlecht" : minuten > 0 ? "zaeh" : "gut";

/** n von 10: ab 9 gut, ab 7 zäh, darunter schlecht. */
export const stufeVonZehn = (n: number): Stufe => (n >= 9 ? "gut" : n >= 7 ? "zaeh" : "schlecht");

/** Geschütztes Leerzeichen: hält Zahl und Prozentzeichen in einer Zeile. */
export const SCHUTZ = String.fromCharCode(160);

/** Prozent in deutscher Schreibweise: prozent(90.1, 1) ergibt "90,1 %". */
export const prozent = (anteil: number, stellen = 0) =>
  anteil.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen }) + SCHUTZ + "%";
