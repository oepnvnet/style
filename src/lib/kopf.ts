// Wie viele Einträge passen in die Leiste des Kopfs. Für Kopf.svelte.

/**
 * Zahl der Einträge von vorn, die nebeneinander in `platz` passen; dahinter steht immer der Knopf „Mehr“
 * (`mehrBreite`), wenn es Weiteres gibt oder nicht alle passen. abstand: Lücke zwischen zwei Einträgen.
 */
export function passend(breiten: number[], platz: number, mehrBreite: number, abstand: number, mitMehr = true) {
  const summe = (n: number) => breiten.slice(0, n).reduce((s, b) => s + b, 0) + Math.max(0, n - 1) * abstand;
  if (!mitMehr && summe(breiten.length) <= platz) return breiten.length;
  let n = breiten.length;
  while (n > 0 && summe(n) + abstand + mehrBreite > platz) n--;
  return n;
}
