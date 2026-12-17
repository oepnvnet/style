// Jedes Symbol von oepnv.net kommt aus Lucide (lucide.dev, ISC-Lizenz) und wird nur über Symbol.svelte gezeichnet.
// Ein neues Symbol: das passende aus Lucide hier eintragen, nie selbst zeichnen. Eingebunden wird nur, was hier steht.
import {
  Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Elevator, Info, Link, ListFilter, LoaderCircle, Moon, Plus,
  Search, StairsArrowUpRight, Sun, TriangleAlert, X,
} from "lucide";

/** Name auf Deutsch → Lucide-Symbol als Liste aus [Element, Angaben], Feld 24 × 24. */
export const SYMBOLE = {
  suche: Search,
  zurueck: ChevronLeft,
  weiter: ChevronRight,
  unten: ChevronDown,
  zu: X,
  haken: Check,
  plus: Plus,
  teilen: Link,
  kalender: Calendar,
  uhr: Clock,
  filter: ListFilter,
  info: Info,
  warnung: TriangleAlert,
  aufzug: Elevator,
  rolltreppe: StairsArrowUpRight,
  sonne: Sun,
  mond: Moon,
  laden: LoaderCircle,
};

/** Die zwei Größen in Pixeln: normal neben Text und in allem, was 44 hoch ist; klein in dichten Zeilen und im Kästchen. */
export const GROESSEN = { normal: 20, klein: 16 };

/** Strich in Pixeln auf dem Bildschirm, gleich in jeder Größe. */
export const STRICH = 1.75;
