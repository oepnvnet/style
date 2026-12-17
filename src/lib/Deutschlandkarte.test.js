import { describe, expect, it, vi } from "vitest";
import { render, within, fireEvent } from "@testing-library/svelte";
import Deutschlandkarte from "./Deutschlandkarte.svelte";
import { lage } from "./daten/laender.js";

const ORTE = [
  { name: "Köln", lon: 6.96, lat: 50.94, anteil: 80, gewicht: 3 },
  { name: "Berlin", lon: 13.4, lat: 52.52, anteil: 92, gewicht: 3 },
  { name: "Dresden", lon: 13.74, lat: 51.05, anteil: 85, gewicht: 3 },
  { name: "Kassel", lon: 9.48, lat: 51.31, anteil: 88, gewicht: 2 },
  { name: "Bonn", lon: 7.1, lat: 50.73, anteil: 93, gewicht: 1 },
];
const p = (zahl) => `${zahl}${String.fromCharCode(160)}%`;

const karte = (props = {}) => {
  const onwahl = vi.fn();
  const { container } = render(Deutschlandkarte, { orte: ORTE, onwahl, ...props });
  const ort = (name) => within(container).getByRole("button", { name: new RegExp(`^${name}:`) });
  return { container, onwahl, ort };
};

describe("Deutschlandkarte", () => {
  it("zeichnet 16 Länder und je Ort einen Punkt", () => {
    const { container } = karte();
    expect(container.querySelectorAll("path.land")).toHaveLength(16);
    expect(within(container).getAllByRole("button")).toHaveLength(5);
    expect(container.querySelectorAll("circle.punkt")).toHaveLength(5);
  });

  it("setzt jeden Punkt an seine Lage, groß nach Gewicht, farbig nach Anteil", () => {
    const { ort } = karte();
    const koeln = ort("Köln").querySelector(".punkt");
    const [x, y] = lage(6.96, 50.94);
    expect(+koeln.getAttribute("cx")).toBeCloseTo(x);
    expect(+koeln.getAttribute("cy")).toBeCloseTo(y);
    expect(koeln.getAttribute("r")).toBe("10");
    expect(koeln.classList.contains("schlecht")).toBe(true);
    expect(ort("Kassel").querySelector(".punkt").getAttribute("r")).toBe("7");
    expect(ort("Bonn").querySelector(".punkt").getAttribute("r")).toBe("4.5");
    expect(ort("Bonn").querySelector(".punkt").classList.contains("gut")).toBe(true);
  });

  it("nennt jeden Ort mit seinem Anteil", () => {
    const { ort } = karte();
    expect(ort("Köln").getAttribute("aria-label")).toBe(`Köln: ${p(80)} pünktlich`);
    expect(ort("Köln").querySelector("title").textContent).toBe(`Köln: ${p(80)} pünktlich`);
  });

  it("beschriftet nur die großen Orte, rechts oder auf Wunsch links", () => {
    const { container } = karte({ beschriftungLinks: ["Köln"] });
    const namen = [...container.querySelectorAll("text.name")];
    expect(namen.map((t) => t.textContent)).toEqual([`Köln ${p(80)}`, `Berlin ${p(92)}`, `Dresden ${p(85)}`]);
    const [koeln, berlin] = namen;
    expect(koeln.getAttribute("text-anchor")).toBe("end");
    expect(+koeln.getAttribute("x")).toBeLessThan(lage(6.96, 50.94)[0]);
    expect(berlin.getAttribute("text-anchor")).toBe("start");
    expect(+berlin.getAttribute("x")).toBeGreaterThan(lage(13.4, 52.52)[0]);
  });

  it("setzt eine Beschriftung nicht rechts, wenn sie dort aus der Karte liefe", () => {
    const { container } = karte();
    const dresden = [...container.querySelectorAll("text.name")].find((t) => t.textContent.startsWith("Dresden"));
    expect(dresden.getAttribute("text-anchor")).not.toBe("start");
    expect(+dresden.getAttribute("x")).toBeLessThanOrEqual(lage(13.74, 51.05)[0]);
  });

  it("weicht mit der Beschriftung einem Punkt rechts daneben aus", () => {
    const allein = [{ name: "Erfurt", lon: 11.03, lat: 50.98, anteil: 91, gewicht: 3 }];
    const { container: frei } = render(Deutschlandkarte, { orte: allein });
    expect(frei.querySelector("text.name").getAttribute("text-anchor")).toBe("start");
    const nachbar = { name: "Weimar", lon: 11.33, lat: 50.98, anteil: 91, gewicht: 1 };
    const { container: eng } = render(Deutschlandkarte, { orte: [...allein, nachbar] });
    expect(eng.querySelector("text.name").getAttribute("text-anchor")).toBe("end");
  });

  it("meldet den Ort bei Klick, Enter und Leertaste", async () => {
    const { ort, onwahl } = karte();
    await fireEvent.click(ort("Berlin"));
    expect(onwahl).toHaveBeenLastCalledWith(ORTE[1]);
    await fireEvent.keyDown(ort("Kassel"), { key: "Enter" });
    expect(onwahl).toHaveBeenLastCalledWith(ORTE[3]);
    await fireEvent.keyDown(ort("Bonn"), { key: " " });
    expect(onwahl).toHaveBeenLastCalledWith(ORTE[4]);
    await fireEvent.keyDown(ort("Bonn"), { key: "a" });
    expect(onwahl).toHaveBeenCalledTimes(3);
    expect(ort("Bonn").getAttribute("tabindex")).toBe("0");
  });

  it("legt einen Ring um den gewählten Ort", () => {
    const { container, ort } = karte({ gewaehlt: "Kassel" });
    expect(container.querySelectorAll("circle.ring")).toHaveLength(1);
    expect(ort("Kassel").querySelector(".ring")).not.toBeNull();
    expect(ort("Kassel").getAttribute("aria-current")).toBe("true");
  });
});
