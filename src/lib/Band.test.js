import { describe, expect, it } from "vitest";
import { render, within } from "@testing-library/svelte";
import Band from "./Band.svelte";

const TEILE = [
  { name: "pünktlich", anteil: 90.1, stufe: "gut" },
  { name: "6 bis 15 Minuten", anteil: 6, stufe: "zaeh" },
  { name: "mehr als 15", anteil: 2.5, stufe: "schlecht" },
  { name: "ausgefallen", anteil: 1.4 },
];
// Zahl und Prozentzeichen trennt ein geschütztes Leerzeichen
const p = (zahl) => `${zahl}${String.fromCharCode(160)}%`;

describe("Band", () => {
  it("liest alle Teile in deutscher Schreibweise vor", () => {
    const { container } = render(Band, { teile: TEILE });
    const band = within(container).getByRole("img");
    expect(band.getAttribute("aria-label")).toBe(`pünktlich ${p("90,1")}, 6 bis 15 Minuten ${p("6,0")}, mehr als 15 ${p("2,5")}, ausgefallen ${p("1,4")}`);
  });

  it("gibt jedem Teil seine Breite und Stufe", () => {
    const { container } = render(Band, { teile: TEILE });
    const stuecke = [...within(container).getByRole("img").querySelectorAll("i")];
    expect(stuecke.map((s) => s.style.flexGrow)).toEqual(["90.1", "6", "2.5", "1.4"]);
    expect(stuecke.map((s) => s.dataset.stufe)).toEqual(["gut", "zaeh", "schlecht", "neutral"]);
    expect(stuecke.map((s) => s.style.getPropertyValue("--f"))).toEqual(["var(--f-gut)", "var(--f-zaeh)", "var(--f-schlecht)", "var(--tinte-2)"]);
  });

  it("schreibt den Schlüssel mit Komma und einer Stelle", () => {
    const { container } = render(Band, { teile: TEILE });
    const zeilen = [...container.querySelectorAll(".schluessel span")].map((s) => [s.firstChild.textContent, s.querySelector("b").textContent]);
    expect(zeilen).toEqual([
      ["pünktlich", p("90,1")],
      ["6 bis 15 Minuten", p("6,0")],
      ["mehr als 15", p("2,5")],
      ["ausgefallen", p("1,4")],
    ]);
  });
});
