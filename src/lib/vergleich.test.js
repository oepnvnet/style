import { describe, expect, it } from "vitest";
import { rangliste, ausschnitt, gruppen } from "./vergleich.js";

const orte = (werte) => Object.entries(werte).map(([name, anteil]) => ({ name, anteil }));
const namen = (zeilen) => zeilen.map((z) => (z.luecke ? `+${z.luecke}` : z.ort.name));

describe("rangliste", () => {
  it("sortiert absteigend, gleiche Anteile teilen den Platz, ohne Anteil fällt weg", () => {
    const l = rangliste(orte({ Ulm: 41, Kiel: 96, Hof: 90, Jena: 96, Gera: NaN }));
    expect(l.map((z) => [z.ort.name, z.platz])).toEqual([["Jena", 1], ["Kiel", 1], ["Hof", 3], ["Ulm", 4]]);
  });
});

describe("ausschnitt", () => {
  const liste = rangliste(Array.from({ length: 20 }, (_, i) => ({ name: `O${i}`, anteil: 99 - i })));

  it("zeigt Anfang, den gewählten Ort mit Nachbarn und das Ende, dazwischen Lücken mit Zahl", () => {
    expect(namen(ausschnitt(liste, "O10"))).toEqual(["O0", "O1", "O2", "+5", "O8", "O9", "O10", "O11", "O12", "+4", "O17", "O18", "O19"]);
  });

  it("ohne gewählten Ort nur Anfang und Ende", () => {
    expect(namen(ausschnitt(liste, null))).toEqual(["O0", "O1", "O2", "+14", "O17", "O18", "O19"]);
  });

  it("eine Lücke von einem Ort zeigt den Ort selbst", () => {
    expect(namen(ausschnitt(liste, "O6"))).toEqual(["O0", "O1", "O2", "O3", "O4", "O5", "O6", "O7", "O8", "+8", "O17", "O18", "O19"]);
  });

  it("kurze Listen bleiben ganz", () => {
    expect(namen(ausschnitt(liste.slice(0, 5), "O2"))).toEqual(["O0", "O1", "O2", "O3", "O4"]);
  });
});

describe("gruppen", () => {
  it("fasst je fünf Prozentpunkte, 100 gehört zur obersten, leere Gruppen nacheinander werden eine Zeile", () => {
    const g = gruppen(orte({ A: 100, B: 96, C: 91.5, D: 90, E: 41.2 }));
    expect(g.map((x) => [x.von, x.bis, x.orte.map((o) => o.name)])).toEqual([
      [95, 100, ["A", "B"]],
      [90, 95, ["C", "D"]],
      [45, 90, []],
      [40, 45, ["E"]],
    ]);
  });

  it("ohne Orte keine Gruppen", () => {
    expect(gruppen([])).toEqual([]);
  });
});
