// Rechnungen für die Zeitleiste: die Achse nach Uhrzeit und ihre Marken. Zeiten sind Minuten seit Mitternacht des
// ersten Tags; nach Mitternacht geht es über 1440 hinaus.

/** „07:42“ aus Minuten, auch über Mitternacht: 1450 → „00:10“. */
export const uhr = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`;

/**
 * Die Achse: { von, bis } auf halbe Stunden gerundet, vom frühesten Abfahrt bis zur spätesten geplanten oder üblichen
 * Ankunft. Lange Schwänze (die späteste Ankunft) dehnen sie um höchstens `rand` Minuten; was darüber liegt, läuft an den
 * Rand.
 */
export function achse(zeilen, rand = 30) {
  const ab = [], an = [], spaet = [];
  for (const z of zeilen) {
    for (const t of z.teile ?? []) { ab.push(t.ab); an.push(t.an); if (t.meist != null) an.push(t.meist); if (t.spaet != null) spaet.push(t.spaet); }
    if (z.meist != null) an.push(z.meist);
    if (z.spaet != null) spaet.push(z.spaet);
  }
  if (!ab.length) return { von: 0, bis: 60 };
  const ende = Math.max(...an);
  const von = Math.floor(Math.min(...ab) / 30) * 30;
  const bis = Math.ceil(Math.min(Math.max(ende, ...spaet), ende + rand) / 30) * 30;
  return { von, bis: Math.max(bis, von + 30) };
}

/** Die Marken der Achse alle 30 Minuten: [{ m, text, voll }]; voll heißt zur vollen Stunde. */
export function marken({ von, bis }) {
  const aus = [];
  for (let m = von; m <= bis; m += 30) aus.push({ m, text: uhr(m).replace(/^0/, ""), voll: m % 60 === 0 });
  return aus;
}

/** Wo eine Zeit auf der Achse liegt, in Prozent; was darüber hinaus läuft, steht am Rand. */
export const lage = ({ von, bis }, m) => Math.max(0, Math.min(100, ((m - von) / (bis - von)) * 100));
