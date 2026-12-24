// Wo ein Tippen zu welchem Punkt gehört: jeder Punkt bekommt eine Fläche um sich, groß genug für einen Finger. Liegen
// Punkte enger, endet jede Fläche auf der Mitte zwischen beiden; so trifft ein Tippen immer den nächsten Punkt.

export type Ecke = [x: number, y: number];

const ECKEN = 16;

/** Je Punkt die Ecken seiner Fläche: ein Kreis (als Sechzehneck) mit dem Radius, beschnitten an den Nachbarn. */
export function trefferflaechen(punkte: Ecke[], radius: number): Ecke[][] {
  const r = radius / Math.cos(Math.PI / ECKEN); // die Kanten berühren den Kreis von außen
  return punkte.map(([px, py]) => {
    let flaeche: Ecke[] = Array.from({ length: ECKEN }, (_, i) => [px + r * Math.cos((2 * Math.PI * i) / ECKEN), py + r * Math.sin((2 * Math.PI * i) / ECKEN)]);
    for (const [qx, qy] of punkte) {
      const dx = qx - px, dy = qy - py, abstand = Math.hypot(dx, dy);
      if (!abstand || abstand >= 2 * r) continue;
      // Wie weit eine Ecke jenseits der Mittellinie liegt; bis 0 gehört sie zu diesem Punkt
      const jenseits = ([x, y]: Ecke) => ((x - px) * dx + (y - py) * dy) / abstand - abstand / 2;
      flaeche = flaeche.flatMap((a, i) => {
        const b = flaeche[(i + 1) % flaeche.length], ja = jenseits(a), jb = jenseits(b);
        const t = ja / (ja - jb), schnitt: Ecke = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        return ja <= 0 ? (jb <= 0 ? [a] : [a, schnitt]) : jb <= 0 ? [schnitt] : [];
      });
    }
    return flaeche;
  });
}
