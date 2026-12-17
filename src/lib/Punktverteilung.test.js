import { describe, expect, it, vi } from "vitest";
import { render, within, fireEvent } from "@testing-library/svelte";
import Punktverteilung from "./Punktverteilung.svelte";

const ORTE = [
  { name: "Bonn", anteil: 85.2, gewicht: 1 },
  { name: "Köln", anteil: 85, gewicht: 3 },
  { name: "Kassel", anteil: 84.8, gewicht: 2 },
  { name: "Berlin", anteil: 92, gewicht: 3 },
  { name: "Trier", anteil: 80, gewicht: 1 },
];
const p = (zahl) => `${zahl}${String.fromCharCode(160)}%`;

const verteilung = (props = {}) => {
  const onwahl = vi.fn();
  const { container } = render(Punktverteilung, { orte: ORTE, onwahl, ...props });
  const punkt = (name) => within(container).getByRole("button", { name: new RegExp(`^${name}:`) }).querySelector(".punkt");
  const lage = (name) => [+punkt(name).getAttribute("cx"), +punkt(name).getAttribute("cy")];
  return { container, onwahl, punkt, lage };
};

describe("Punktverteilung", () => {
  it("zeichnet je Ort einen Punkt in der Farbe seiner Stufe", () => {
    const { container, punkt } = verteilung();
    expect(within(container).getAllByRole("button")).toHaveLength(5);
    expect(punkt("Berlin").classList.contains("gut")).toBe(true);
    expect(punkt("Köln").classList.contains("zaeh")).toBe(true);
    expect(punkt("Trier").classList.contains("schlecht")).toBe(true);
  });

  it("stapelt Orte mit gleichem ganzen Prozent übereinander, große unten", () => {
    const { lage } = verteilung();
    const [koeln, kassel, bonn] = [lage("Köln"), lage("Kassel"), lage("Bonn")];
    expect(kassel[0]).toBe(koeln[0]);
    expect(bonn[0]).toBe(koeln[0]);
    expect(koeln[1] - kassel[1]).toBe(16);
    expect(kassel[1] - bonn[1]).toBe(16);
    expect(lage("Berlin")[1]).toBe(koeln[1]);
  });

  it("setzt die Punkte auf der Achse nach ihrem Anteil", () => {
    const { lage } = verteilung({ von: 78, bis: 98 });
    expect(lage("Trier")[0]).toBeCloseTo(8 + (2 / 20) * 624);
    expect(lage("Berlin")[0]).toBeCloseTo(8 + (14 / 20) * 624);
    expect(lage("Trier")[0]).toBeLessThan(lage("Köln")[0]);
  });

  it("beschriftet die Achse bei 80, 85, 90 und 95 Prozent", () => {
    const { container } = verteilung();
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual([p(80), p(85), p(90), p(95)]);
  });

  it("nennt jeden Ort und meldet ihn bei Klick und Enter", async () => {
    const { container, onwahl } = verteilung();
    const koeln = within(container).getByRole("button", { name: `Köln: ${p(85)} pünktlich` });
    expect(koeln.querySelector("title").textContent).toBe(`Köln: ${p(85)} pünktlich`);
    await fireEvent.click(koeln);
    expect(onwahl).toHaveBeenLastCalledWith(ORTE[1]);
    await fireEvent.keyDown(koeln, { key: "Enter" });
    expect(onwahl).toHaveBeenCalledTimes(2);
  });

  it("leitet die Achse aus den Daten ab und rundet auf Marken", () => {
    const { container, lage } = verteilung();
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual([p(80), p(85), p(90), p(95)]);
    expect(lage("Trier")[0]).toBeCloseTo(8);
    expect(lage("Berlin")[0]).toBeCloseTo(8 + (12 / 15) * 624);
  });

  it("zieht die Achse bis zu einem Ort weit unten, ohne Punkte neben die Achse zu setzen", () => {
    const orte = [...ORTE, { name: "Ulm", anteil: 41, gewicht: 1 }, { name: "Jena", anteil: 95, gewicht: 1 }];
    const { container, lage } = verteilung({ orte });
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual([p(40), p(60), p(80), p(100)]);
    for (const { name } of orte) {
      expect(lage(name)[0]).toBeGreaterThanOrEqual(8);
      expect(lage(name)[0]).toBeLessThanOrEqual(632);
    }
    // Ulm sitzt höchstens einen Prozentpunkt neben 41 %, im Stapel von zwei Prozent
    expect(Math.abs(lage("Ulm")[0] - (8 + (1 / 60) * 624))).toBeLessThanOrEqual(624 / 60 + 0.01);
    // Auf der weiten Achse teilen sich nahe Orte einen Stapel, statt sich zu überdecken
    const punkte = [...container.querySelectorAll(".punkt")].map((c) => [+c.getAttribute("cx"), +c.getAttribute("cy")]);
    for (const [ax, ay] of punkte) for (const [bx, by] of punkte) if (ay === by && ax !== bx) expect(Math.abs(ax - bx)).toBeGreaterThanOrEqual(13);
  });

  it("setzt an beide Enden einer abgeleiteten Achse eine Marke", () => {
    const { container } = verteilung({ orte: [{ name: "Ulm", anteil: 79 }, { name: "Jena", anteil: 97 }] });
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual([p(75), p(80), p(85), p(90), p(95), p(100)]);
  });

  it("hält die Achse mindestens 10 Prozentpunkte weit", () => {
    const { container } = verteilung({ orte: [{ name: "Ulm", anteil: 90.4 }, { name: "Jena", anteil: 91 }] });
    const marken = [...container.querySelectorAll("text")].map((t) => parseInt(t.textContent));
    expect(marken.at(-1) - marken[0]).toBeGreaterThanOrEqual(10);
    expect(marken[0]).toBeLessThanOrEqual(90);
    expect(marken.at(-1)).toBeGreaterThanOrEqual(91);
  });

  it("setzt bei vorgegebener Achse einen Ort außerhalb als Ring an den Rand", () => {
    const orte = [...ORTE, { name: "Ulm", anteil: 41, gewicht: 1 }];
    const { container, punkt, lage } = verteilung({ orte, von: 80, bis: 95 });
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual([p(80), p(85), p(90), p(95)]);
    expect(lage("Ulm")[0]).toBeCloseTo(8);
    expect(punkt("Ulm").classList.contains("draussen")).toBe(true);
    expect(punkt("Trier").classList.contains("draussen")).toBe(false);
    expect(within(container).getByRole("button", { name: `Ulm: ${p(41)} pünktlich` })).not.toBeNull();
  });
});
