import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { Search } from "lucide";
import Symbol from "./Symbol.svelte";
import { SYMBOLE, type SymbolName } from "./symbole.ts";

afterEach(cleanup);

describe("Symbol", () => {
  it("zeichnet das Lucide-Symbol des Namens, 20 groß mit 1,75 Pixel Strich", () => {
    const { container } = render(Symbol, { name: "suche" });
    const svg = container.querySelector("svg");
    expect(svg!.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg!.getAttribute("width")).toBe("20");
    expect(Number(svg!.getAttribute("stroke-width")) * (20 / 24)).toBeCloseTo(1.75);
    const teile = [...svg!.children].map((el) => [el.tagName, Object.fromEntries([...el.attributes].filter((a) => !["xmlns", "class"].includes(a.name)).map((a) => [a.name, a.value]))]);
    expect(teile).toEqual(Search);
    // Als SVG-Elemente, sonst zeichnet der Browser nichts
    expect(svg!.firstElementChild!.namespaceURI).toBe("http://www.w3.org/2000/svg");
  });

  it("hält den Strich auch klein bei 1,75 Pixeln", () => {
    const { container } = render(Symbol, { name: "aufzug", groesse: "klein" });
    const svg = container.querySelector("svg");
    expect(svg!.getAttribute("width")).toBe("16");
    expect(Number(svg!.getAttribute("stroke-width")) * (16 / 24)).toBeCloseTo(1.75);
  });

  it("ist ohne titel für Vorleser unsichtbar, mit titel ein Bild", () => {
    const { container } = render(Symbol, { name: "info", titel: "Hinweis" });
    const svg = container.querySelector("svg");
    expect(svg!.getAttribute("role")).toBe("img");
    expect(svg!.getAttribute("aria-label")).toBe("Hinweis");
    cleanup();
    const ohne = render(Symbol, { name: "info" }).container.querySelector("svg");
    expect(ohne!.getAttribute("aria-hidden")).toBe("true");
  });

  it("wirft bei einem unbekannten Namen, statt leer zu bleiben", () => {
    expect(() => render(Symbol, { name: "fahrrad" as SymbolName })).toThrow(/Symbol "fahrrad" gibt es nicht/);
    expect(() => render(Symbol, { name: "toString" as SymbolName })).toThrow(/gibt es nicht/);
  });

  it("wirft bei einer Größe außerhalb der zwei Stufen", () => {
    expect(() => render(Symbol, { name: "suche", groesse: 24 as 20 })).toThrow(/Symbolgröße 24/);
  });

  it("füllt das Zeichen einer fremden Marke, statt es zu streichen", () => {
    const { container } = render(Symbol, { name: "bluesky", titel: "Bluesky" });
    const pfad = container.querySelector<SVGElement>("svg[data-symbol=bluesky] path");
    expect(pfad!.getAttribute("fill")).toBe("currentColor");
    expect(pfad!.getAttribute("stroke")).toBe("none");
    expect(pfad!.getAttribute("d")).toMatch(/^M5\.202 2\.857/);
  });

  it("jeder Name zeigt auf ein Lucide-Symbol oder ein Markenzeichen", () => {
    for (const [name, knoten] of Object.entries(SYMBOLE)) {
      expect(Array.isArray(knoten), name).toBe(true);
      expect(knoten.length, name).toBeGreaterThan(0);
      for (const [element] of knoten) expect(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse"], name).toContain(element);
    }
  });
});
