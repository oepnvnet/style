// Stunden eines Zeitfensters auf der Achse 0 bis 24. Für Zeitfenster.svelte.

/** Die Vorschläge unter der Achse. */
export const VORSCHLAEGE = [
  { name: "Morgens", von: 6, bis: 9 },
  { name: "Mittags", von: 11, bis: 14 },
  { name: "Abends", von: 16, bis: 19 },
  { name: "Ganzer Tag", von: 0, bis: 24 },
];

/**
 * Ganze Stunden, von in 0 bis 23, bis in 1 bis 24, mindestens eine Stunde dazwischen.
 * bewegt: "von" oder "bis", der Griff, der gerade bewegt wird; er bleibt am anderen stehen, statt ihn zu schieben.
 */
export function begrenze(von: number, bis: number, bewegt: "von" | "bis" = "von") {
  let v = Math.min(23, Math.max(0, Math.round(von)));
  let b = Math.min(24, Math.max(1, Math.round(bis)));
  if (b - v < 1) {
    if (bewegt === "bis") b = v + 1;
    else v = b - 1;
  }
  return { von: v, bis: b };
}

/** „6 bis 9 Uhr“, „Ganzer Tag“ */
export const beschreibe = (von: number, bis: number) => (von === 0 && bis === 24 ? "Ganzer Tag" : `${von} bis ${bis} Uhr`);
