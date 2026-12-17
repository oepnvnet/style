// Rechnungen für den Vergleich der Orte nach Pünktlichkeit. Die Bausteine zeichnen nur, was hier herauskommt.

/** Orte mit Anteil, beste zuerst; gleiche Anteile teilen sich den Platz (1, 2, 2, 4). */
export function rangliste(orte) {
  const sortiert = orte.filter((o) => Number.isFinite(o?.anteil)).sort((a, b) => b.anteil - a.anteil || a.name.localeCompare(b.name, "de"));
  let platz = 0;
  return sortiert.map((ort, i) => {
    if (i === 0 || ort.anteil !== sortiert[i - 1].anteil) platz = i + 1;
    return { ort, platz };
  });
}

/**
 * Ausschnitt einer Rangliste: die ersten `oben`, der gewählte Ort mit `umgebung` Nachbarn je Seite und die letzten `unten`.
 * Dazwischen steht je eine Lücke { luecke: Zahl der ausgelassenen Orte }. Ohne gewählten Ort nur Anfang und Ende.
 */
export function ausschnitt(liste, gewaehlt, { oben = 3, unten = 3, umgebung = 2 } = {}) {
  const n = liste.length;
  const zeigen = new Set();
  for (let i = 0; i < Math.min(oben, n); i++) zeigen.add(i);
  for (let i = Math.max(0, n - unten); i < n; i++) zeigen.add(i);
  const g = liste.findIndex((z) => z.ort.name === gewaehlt);
  if (g >= 0) for (let i = Math.max(0, g - umgebung); i <= Math.min(n - 1, g + umgebung); i++) zeigen.add(i);
  // Eine Lücke von genau einem Ort zeigt den Ort selbst, das ist kürzer als die Lücke
  const indizes = [...zeigen].sort((a, b) => a - b);
  for (let k = 1; k < indizes.length; k++) if (indizes[k] - indizes[k - 1] === 2) zeigen.add(indizes[k] - 1);
  const zeilen = [];
  let vorher = -1;
  for (const i of [...zeigen].sort((a, b) => a - b)) {
    if (i - vorher > 1) zeilen.push({ luecke: i - vorher - 1 });
    zeilen.push(liste[i]);
    vorher = i;
  }
  return zeilen;
}

/**
 * Orte in Gruppen zu je fünf Prozentpunkten, die beste Gruppe zuerst. 100 % zählt zu „95 bis 100“.
 * Zwei und mehr leere Gruppen nacheinander werden eine Zeile { von, bis, orte: [] }.
 */
export function gruppen(orte, breite = 5) {
  const mit = orte.filter((o) => Number.isFinite(o?.anteil));
  if (!mit.length) return [];
  const unterste = Math.min(100 - breite, Math.floor(Math.min(...mit.map((o) => o.anteil)) / breite) * breite);
  const liste = [];
  for (let von = 100 - breite; von >= unterste; von -= breite) {
    const drin = mit.filter((o) => Math.min(100 - breite, Math.floor(o.anteil / breite) * breite) === von).sort((a, b) => b.anteil - a.anteil);
    liste.push({ von, bis: von + breite, orte: drin });
  }
  const zeilen = [];
  for (const g of liste) {
    const letzte = zeilen.at(-1);
    if (!g.orte.length && letzte && !letzte.orte.length) letzte.von = g.von;
    else zeilen.push(g);
  }
  return zeilen;
}

