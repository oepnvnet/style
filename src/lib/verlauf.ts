// Rechnungen für den Verlauf: welche Säule eine Beschriftung unter der Achse bekommt und wie eine Zeit heißt.
// Eine Zeit ist ein Tag "2026-12-16", eine Stunde "2026-12-16 08" oder eine Stunde ohne Tag "08" (über mehrere Tage
// zusammengezählt).

import { spaetOben } from "./spaet.ts";

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const WOCHENTAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

/** Eine gelesene Zeit; bei einer Stunde ohne Tag fehlen j, m und t. */
type Zeit = { j: number; m: number; t: number; h: number | null } | { j: null; m: null; t: null; h: number };
type Tag = Extract<Zeit, { t: number }>;

/** Teile einer Zeit: { j, m, t, h } (h null bei einem Tag); null, wenn die Zeit keine ist. */
export function teile(zeit: string | number | null | undefined): Zeit | null {
  const nur = /^(\d{1,2})$/.exec(String(zeit ?? ""));
  if (nur) return { j: null, m: null, t: null, h: +nur[1] };
  const x = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}))?/.exec(String(zeit ?? ""));
  return x ? { j: +x[1], m: +x[2], t: +x[3], h: x[4] == null ? null : +x[4] } : null;
}

const wochentag = (z: Tag) => new Date(Date.UTC(z.j, z.m - 1, z.t)).getUTCDay();

/** Der Name einer Zeit zum Vorlesen und im Titel: „Di, 16. Dezember“ oder „16. Dezember, 8 Uhr“. */
export function zeitName(zeit: string | number | null | undefined) {
  const z = teile(zeit);
  if (!z) return String(zeit ?? "");
  if (z.t == null) return `${z.h} Uhr`;
  const tag = `${z.t}. ${MONATE[z.m - 1]}`;
  return z.h == null ? `${WOCHENTAGE[wochentag(z)]}, ${tag}` : `${tag}, ${z.h} Uhr`;
}

/**
 * Welche Säulen unter der Achse beschriftet werden, damit die Beschriftungen `abstand` Pixel Platz haben:
 * [{ i, text }]. Tage: jeder Tag, jeder zweite, Montage, jeder zweite Montag oder Monatsanfänge („1.12.“, am
 * Monatsanfang der Monat „Dez“). Stunden: alle 1, 2, 3, 6 oder 12 Stunden („8“), um Mitternacht der Tag („17.12.“).
 */
export function marken(zeiten: (string | null | undefined)[], breite: number, abstand = 44): { i: number; text: string }[] {
  const n = zeiten.length;
  if (!n || !(breite > 0)) return [];
  const proSaeule = breite / n;
  const z = zeiten.map(teile).filter((x) => x !== null);
  if (z.length < n) return [];
  const stunden = z[0].h != null;
  const kurz = (x: Tag) => `${x.t}.${x.m}.`;
  if (stunden) {
    const schritt = [1, 2, 3, 6, 12, 24].find((s) => s * proSaeule >= abstand) ?? 24;
    // Mehrere Tage in einer Reihe: um Mitternacht steht der neue Tag („17.12.“); bei einem einzelnen Tag einfach „0“
    const tage = new Set(z.filter((x) => x.t != null).map((x) => `${x.j}-${x.m}-${x.t}`));
    const mehrereTage = tage.size > 1;
    return z.flatMap((x, i) => (x.h! % schritt === 0 ? [{ i, text: x.h === 0 && x.t != null && mehrereTage ? kurz(x) : String(x.h) }] : []));
  }
  const tage = z as Tag[];
  const regeln: [number, (x: Tag, i: number) => boolean][] = [
    [1, () => true],
    [2, (_, i) => i % 2 === 0],
    [7, (x) => wochentag(x) === 1],
    [14, (x, i) => wochentag(x) === 1 && Math.floor(i / 7) % 2 === 0],
    [31, (x) => x.t === 1],
    [92, (x) => x.t === 1 && (x.m - 1) % 3 === 0],
  ];
  const k = regeln.findIndex(([tage]) => tage * proSaeule >= abstand);
  const [, passt] = regeln.at(k)!;
  const monate = k < 0 || k >= 4;
  return tage.flatMap((x, i) => (passt(x, i) ? [{ i, text: monate ? MONATE[x.m - 1].slice(0, 3) : kurz(x) }] : []));
}

/**
 * Die Achse von unten nach oben: { unten, oben }. Säulen beginnen immer bei 0. Anteile (hier schon der Teil, der zu
 * spät kam) bis zur kleinsten runden Obergrenze, die reicht (spaetOben); andere Werte bis zum größten Wert (ohne Wert
 * über 0 bis 1).
 */
export function achse(werte: number[], art: "anteil" | "wert") {
  const w = werte.filter(Number.isFinite);
  if (art === "anteil") return { unten: 0, oben: spaetOben(w) };
  const oben = Math.max(0, ...w);
  return { unten: 0, oben: oben > 0 ? oben : 1 };
}
