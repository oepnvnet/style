// Wie viele zu spät kamen, für Säulen von 0 an. Pünktlichkeit liegt fast immer zwischen 80 und 98 %: auf einer
// Achse von 0 bis 100 % wären alle Säulen gleich hoch. Gezeichnet wird darum, was sich ändert: der Anteil, der zu
// spät kam oder ausfiel (100 minus pünktlich), auf einer Achse bis zu einem runden Wert, der gerade reicht.

/** Mögliche Obergrenzen der Achse in Prozent; die Mitte ist immer ganz. */
export const OBERGRENZEN = [10, 20, 30, 40, 50, 60, 80, 100];

/** Zu spät oder ausgefallen in Prozent, aus dem pünktlichen Anteil: 100 minus pünktlich, zwischen 0 und 100. */
export const spaet = (puenktlich: number) => Math.max(0, Math.min(100, 100 - puenktlich));

/** Die kleinste runde Obergrenze, unter der jeder Wert Platz hat: spaetOben([3, 18.4]) ergibt 20. */
export const spaetOben = (werte: number[]) => {
  const m = Math.max(0, ...werte.filter(Number.isFinite));
  return OBERGRENZEN.find((o) => o >= m) ?? 100;
};
