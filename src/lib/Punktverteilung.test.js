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
    const { lage } = verteilung();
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
});
