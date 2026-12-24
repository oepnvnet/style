// Rechnungen für den Vergleich der Orte nach Pünktlichkeit. Die Bausteine zeichnen nur, was hier herauskommt.

import type { Ranglistenort } from "./typen.ts";

/** Ein Ort mit seinem Platz, oder eine Lücke mit der Zahl der ausgelassenen Orte. */
export interface Platz<O> { ort: O; platz: number; luecke?: undefined }
export interface Luecke { luecke: number; ort?: undefined; platz?: undefined }

/** Orte mit Anteil, beste zuerst; gleiche Anteile teilen sich den Platz (1, 2, 2, 4). */
export function rangliste<O extends Ranglistenort>(orte: O[]): Platz<O>[] {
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
export function ausschnitt<O extends Ranglistenort>(liste: Platz<O>[], gewaehlt: string | null | undefined, { oben = 3, unten = 3, umgebung = 2 } = {}): (Platz<O> | Luecke)[] {
  const n = liste.length;
  const zeigen = new Set<number>();
  for (let i = 0; i < Math.min(oben, n); i++) zeigen.add(i);
  for (let i = Math.max(0, n - unten); i < n; i++) zeigen.add(i);
  const g = liste.findIndex((z) => z.ort.name === gewaehlt);
  if (g >= 0) for (let i = Math.max(0, g - umgebung); i <= Math.min(n - 1, g + umgebung); i++) zeigen.add(i);
  // Eine Lücke von genau einem Ort zeigt den Ort selbst, das ist kürzer als die Lücke
  const indizes = [...zeigen].sort((a, b) => a - b);
  for (let k = 1; k < indizes.length; k++) if (indizes[k] - indizes[k - 1] === 2) zeigen.add(indizes[k] - 1);
  const zeilen: (Platz<O> | Luecke)[] = [];
  let vorher = -1;
  for (const i of [...zeigen].sort((a, b) => a - b)) {
    if (i - vorher > 1) zeilen.push({ luecke: i - vorher - 1 });
    zeilen.push(liste[i]);
    vorher = i;
  }
  return zeilen;
}

