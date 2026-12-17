// Rechnen mit Tagen als Text JJJJ-MM-TT, ohne Uhrzeit und ohne Zeitzone. Für Datumswahl.

export const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const WOCHENTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

const zwei = (n) => String(n).padStart(2, "0");

/** JJJJ-MM-TT aus Jahr, Monat (1 bis 12) und Tag. */
export const iso = (j, m, t) => `${String(j).padStart(4, "0")}-${zwei(m)}-${zwei(t)}`;

/** { j, m, t } aus JJJJ-MM-TT, null bei allem anderen. */
export function teile(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  if (!m) return null;
  const [j, mo, t] = [+m[1], +m[2], +m[3]];
  return gibtEs(j, mo, t) ? { j, m: mo, t } : null;
}

const utc = (s) => { const d = teile(s); return Date.UTC(d.j, d.m - 1, d.t); };
const ausUtc = (ms) => { const d = new Date(ms); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };

export const tageImMonat = (j, m) => new Date(Date.UTC(j, m, 0)).getUTCDate();
const gibtEs = (j, m, t) => m >= 1 && m <= 12 && t >= 1 && t <= tageImMonat(j, m);

/** Heute am Ort des Geräts. */
export function heute(jetzt = new Date()) {
  return iso(jetzt.getFullYear(), jetzt.getMonth() + 1, jetzt.getDate());
}

/** Wochentag, Montag = 0. */
export const wochentag = (s) => (new Date(utc(s)).getUTCDay() + 6) % 7;

export const plusTage = (s, n) => ausUtc(utc(s) + n * 86400000);

/** n Monate weiter; der Tag bleibt, soweit es ihn im Zielmonat gibt (31. Januar + 1 = 28. Februar). */
export function plusMonate(s, n) {
  const d = teile(s);
  const z = d.j * 12 + (d.m - 1) + n;
  const j = Math.floor(z / 12), m = (z % 12) + 1;
  return iso(j, m, Math.min(d.t, tageImMonat(j, m)));
}

/** Erster Tag des Monats. */
export const monatVon = (s) => s.slice(0, 8) + "01";

/** Ein Monat als 42 Felder, sechs Wochen ab Montag; Tage außerhalb des Monats sind null. */
export function raster(monat) {
  const d = teile(monat);
  const vorn = wochentag(iso(d.j, d.m, 1));
  const n = tageImMonat(d.j, d.m);
  return Array.from({ length: 42 }, (_, i) => {
    const t = i - vorn + 1;
    return t >= 1 && t <= n ? iso(d.j, d.m, t) : null;
  });
}

/** 17.12.2026 */
export function zeige(s) {
  const d = teile(s);
  return d ? `${zwei(d.t)}.${zwei(d.m)}.${d.j}` : "";
}

/** Mittwoch, 17. Dezember 2026 */
export function lang(s) {
  const d = teile(s);
  return d ? `${WOCHENTAGE[wochentag(s)]}, ${d.t}. ${MONATE[d.m - 1]} ${d.j}` : "";
}

/**
 * Getippter Tag als JJJJ-MM-TT. Versteht 17.12.2026, 17.12.26, 1.2.2026, 17.12. (dieses Jahr) und 2026-12-17.
 * null, wenn es den Tag nicht gibt oder der Text keiner ist.
 */
export function lies(text, bezug = heute()) {
  const s = (text ?? "").trim();
  if (teile(s)) return s;
  const m = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{2}|\d{4})?$/.exec(s);
  if (!m) return null;
  let j = m[3] ? +m[3] : teile(bezug).j;
  if (m[3]?.length === 2) j += 2000;
  return gibtEs(j, +m[2], +m[1]) ? iso(j, +m[2], +m[1]) : null;
}

/** Der Tag zwischen min und max (beide leer erlaubt). */
export function begrenze(s, min, max) {
  if (min && s < min) return min;
  if (max && s > max) return max;
  return s;
}
