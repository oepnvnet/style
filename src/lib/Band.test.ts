import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import Band from "./Band.svelte";
import type { Stufe } from "./typen.ts";

const TEILE: { name: string; anteil: number; stufe?: Stufe }[] = [
  { name: "pünktlich", anteil: 90.1, stufe: "gut" },
  { name: "6 bis 15 Minuten", anteil: 6, stufe: "zaeh" },
  { name: "mehr als 15", anteil: 2.5, stufe: "schlecht" },
  { name: "ausgefallen", anteil: 1.4 },
];
// Zahl und Prozentzeichen trennt ein geschütztes Leerzeichen
const p = (zahl: string) => `${zahl}${String.fromCharCode(160)}%`;

describe("Band", () => {
  it("schreibt jeden Teil als Zeile mit Namen und Anteil, ohne Schlüssel", () => {
    const { container } = render(Band, { teile: TEILE });
    const zeilen = [...container.querySelectorAll("li")].map((li) => [li.querySelector<HTMLElement>(".name")!.textContent, li.querySelector("b")!.textContent]);
    expect(zeilen).toEqual([
      ["pünktlich", p("90,1")],
      ["6 bis 15 Minuten", p("6,0")],
      ["mehr als 15", p("2,5")],
      ["ausgefallen", p("1,4")],
    ]);
    expect(container.querySelector<HTMLElement>(".schluessel")).toBeNull();
  });

  it("gibt jedem Balken die Länge seines Anteils von 100, die Farbe seiner Stufe und zeigt die Achse 0 bis 100 %", () => {
    const { container } = render(Band, { teile: TEILE });
    const balken = [...container.querySelectorAll<HTMLElement>(".bahn i")];
    expect(balken.map((s) => s.style.width)).toEqual(["90.1%", "6%", "2.5%", "1.4%"]);
    expect(balken.map((s) => s.dataset.stufe)).toEqual(["gut", "zaeh", "schlecht", "neutral"]);
    expect(balken.map((s) => s.style.getPropertyValue("--f"))).toEqual(["var(--f-gut)", "var(--f-zaeh)", "var(--f-schlecht)", "var(--tinte-2)"]);
    // Wert steht in derselben Skala direkt am Ende seines Balkens, darunter die Achse 0 % bis 100 %
    expect(container.querySelector<HTMLElement>(".skala b")!.textContent).toBe(p("90,1"));
    expect([...container.querySelectorAll<HTMLElement>(".achse .skala span")].map((s) => s.textContent)).toEqual([p("0"), p("100")]);
  });
});
