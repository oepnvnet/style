// Ein Anteil mit und ohne etwas (Regen, Heimspiel, Ferien), als ganze Zahlen von 100. HundertPunkte, Vergleichssaeulen und
// Entfernungsringe zählen damit gleich.

import type { Vergleichswert } from "./typen.ts";

/** mit, sonst: ganze von 100. mehr: so viele kommen dazu. weniger: so viele fallen weg. */
export interface VonHundert { mit: number; sonst: number; mehr: number; weniger: number }

const ganz = (w: number) => Math.max(0, Math.min(100, Math.round(w)));

/** Rundet zuerst, damit sonst + mehr immer die Zahl ergibt, die daneben steht. */
export function vonHundert({ mit, ohne }: Vergleichswert): VonHundert {
  const m = ganz(mit), s = ganz(ohne);
  return { mit: m, sonst: s, mehr: Math.max(0, m - s), weniger: Math.max(0, s - m) };
}

/** Für Titel und Vorleser: "17 von 100 zu spät, sonst 8". */
export function satzHundert(w: Vergleichswert): string {
  const v = vonHundert(w);
  return `${v.mit} von 100 zu spät, sonst ${v.mit === v.sonst ? "genauso viele" : v.sonst}`;
}
