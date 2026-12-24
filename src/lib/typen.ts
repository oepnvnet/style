// Typen, die mehrere Bausteine teilen.

/** Die drei Stufen der Pünktlichkeit; jede hat ihre Farbe. */
export type Stufe = "gut" | "zaeh" | "schlecht";

/** Stufe einer einzelnen Fahrt: "ohne", wenn das Fahrzeug keine Zeiten gemeldet hat. */
export type Fahrtstufe = Stufe | "ohne";

/** Klasse eines Fahrzeugs, wie der Server sie nennt. */
export type Fahrzeugklasse = "zug" | "sbahn" | "stadtbahn" | "bus" | "faehre" | "sonst";

/** Eine Option von Wahl und Liste. */
export interface Option<W> { wert: W; name: string }

/** Eine Seite in Kopf und Linie. extern: öffnet in einem neuen Reiter. */
export interface Seite { wert: string; name: string; href: string; extern?: boolean }

/** Ein Vorschlag der Suche; wert ist frei, die Suche reicht den ganzen Eintrag weiter. */
export interface Sucheintrag { wert?: unknown; name: string; zusatz?: string | null }
/** hinweis: leise Zeile unter den Einträgen der Gruppe, etwa dass sie noch lädt oder gerade nicht lädt. */
export interface Suchgruppe<E extends Sucheintrag = Sucheintrag> { name: string; eintraege: E[]; hinweis?: string }

/** Ein Ort auf der Deutschlandkarte: mit anteil, oder mit eigener stufe und eigenem text. */
export interface Kartenort {
  name: string; lon: number; lat: number; anteil?: number | null; gewicht?: number; rang?: number | null; stufe?: Stufe | null; text?: string | null;
}

/** Ein Ort der Rangliste. */
export interface Ranglistenort { name: string; anteil: number }

/** Eine Zeile der Balkenliste. */
export interface Balkenzeile { name: string; wert: number | null; text?: string | null; href?: string | null; stufe?: Stufe | "" | null }

/** Eine Säule im Verlauf. */
export interface Verlaufswert {
  zeit: string; wert: number | null; text?: string | null; stufe?: Stufe | "" | null; blass?: boolean; wenig?: boolean; ausfall?: boolean; zusatz?: string; href?: string | null;
}

/** Kopf einer Zeile oder Spalte der Kreuztabelle. */
export type Kreuzkopf = string | { name: string; href?: string | null };
/** Eine Zelle der Kreuztabelle. */
export interface Kreuzzelle { wert: number | null; text?: string | null; href?: string | null; blass?: boolean }

/** Ein Tag im Tagestreifen. */
export interface Streifentag {
  tag: string; name: string; kurz?: string; zeit: string; text: string; zustand: Fahrtstufe | "verpasst" | "ausfall"; titel?: string; href?: string | null;
}

/** Ein Anteil in Prozent mit einem Ereignis (Regen, Heimspiel) und sonst. */
export interface Vergleichswert { mit: number; ohne: number }
/** Was sonst, mehr und weniger in einer Zeichnung heißen: "auch ohne Spiel", "mehr am Spieltag". */
export interface Vergleichsworte { sonst: string; mehr: string; weniger: string }
/** Eine Säule der Vergleichssaeulen. name steht unter ihr, kurz ersetzt ihn auf schmalen Schirmen, voll lesen Vorleser. */
export interface Vergleichssaeule extends Vergleichswert { name: string; kurz?: string; voll?: string; marke?: string }
/** Ein Ring der Entfernungsringe, von innen nach außen. marke steht an seinem äußeren Rand. */
export interface Vergleichsring extends Vergleichswert { name: string; marke?: string }
