// @vitest-environment node
import { describe, expect, it } from "vitest";
import { rangliste, ausschnitt } from "./vergleich.ts";

const orte = (werte: Record<string, number>) => Object.entries(werte).map(([name, anteil]) => ({ name, anteil }));
const namen = (zeilen: ReturnType<typeof ausschnitt>) => zeilen.map((z) => (z.ort ? z.ort.name : `+${z.luecke}`));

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
