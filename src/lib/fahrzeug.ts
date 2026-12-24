// Wie groß ein Fahrzeug auf Karten gezeichnet wird. Die Karte von oepnv.net (WebGL) und das Zeichen in Legende und
// Fenster nehmen beide diese Maße, damit Legende und Karte gleich aussehen.

import type { Fahrzeugklasse } from "./typen.ts";

/** Arten des Fernverkehrs: Sie werden am größten gezeichnet. */
export const FERNZUEGE = new Set(["ICE", "IC", "EC", "ECE", "TGV", "RJ", "RJX", "NJ", "EN", "FLX", "ES", "D"]);

/**
 * Halbmesser in CSS-Pixeln bei mittlerem Zoom. klasse wie beim Server: zug, sbahn, stadtbahn, bus, faehre, sonst.
 * art: die Zugart (ICE, RE …); Fernzüge sind größer als Regionalzüge.
 */
export function halbmesser(klasse: Fahrzeugklasse, art = "") {
  if (klasse === "zug") return FERNZUEGE.has(art) ? 5.5 : 4.5;
  return { sbahn: 4, stadtbahn: 3.5, faehre: 4, bus: 3, sonst: 3 }[klasse] ?? 3;
}

/** Breite des hellen Rands um jedes Fahrzeug, in CSS-Pixeln: trennt Punkte, die sich überlappen. */
export const RAND = 1.5;
