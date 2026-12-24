import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import Fahrzeug from "./Fahrzeug.svelte";
import Fahrzeuglegende from "./Fahrzeuglegende.svelte";
import { halbmesser } from "./fahrzeug.ts";
import { stufeVerspaetung } from "./stufe.ts";

describe("stufeVerspaetung", () => {
  it("färbt wie die Tafel: 0 gut, 1 bis 9 zäh, ab 10 schlecht, ohne Zeit ohne", () => {
    expect([-2, 0, 1, 9, 10, 45].map(stufeVerspaetung)).toEqual(["gut", "gut", "zaeh", "zaeh", "schlecht", "schlecht"]);
    expect(stufeVerspaetung(null)).toBe("ohne");
    expect(stufeVerspaetung(NaN)).toBe("ohne");
  });
});

describe("halbmesser", () => {
  it("zeichnet Fernzüge größer als Regionalzüge und Busse am kleinsten", () => {
    expect(halbmesser("zug", "ICE")).toBeGreaterThan(halbmesser("zug", "RE"));
    expect(halbmesser("zug", "RE")).toBeGreaterThan(halbmesser("sbahn"));
    expect(halbmesser("bus")).toBeLessThan(halbmesser("stadtbahn"));
  });
});

describe("Fahrzeug", () => {
  it("zeigt einen gefüllten Punkt in der Farbe der Stufe", () => {
    const { container } = render(Fahrzeug, { stufe: "schlecht", klasse: "bus" });
    const svg = container.querySelector("svg");
    expect(svg!.classList.contains("schlecht")).toBe(true);
    expect(svg!.querySelector<HTMLElement>(".punkt")).not.toBeNull();
    expect(svg!.querySelector<HTMLElement>(".ring")).toBeNull();
  });

  it("zeigt ohne gemeldete Zeiten nur einen Ring", () => {
    const { container } = render(Fahrzeug, { stufe: "ohne" });
    expect(container.querySelector<HTMLElement>(".ring")).not.toBeNull();
    expect(container.querySelector<HTMLElement>(".punkt")).toBeNull();
  });

  it("ist so groß wie auf der Karte und gewählt größer", () => {
    const klein = render(Fahrzeug, { klasse: "bus" }).container.querySelector("svg");
    const gross = render(Fahrzeug, { klasse: "zug", art: "ICE" }).container.querySelector("svg");
    const gewaehlt = render(Fahrzeug, { klasse: "zug", art: "ICE", gewaehlt: true }).container.querySelector("svg");
    expect(+klein!.getAttribute("width")!).toBe(Math.ceil((3 + 1.5) * 2));
    expect(+gross!.getAttribute("width")!).toBe(Math.ceil((5.5 + 1.5) * 2));
    expect(+gewaehlt!.getAttribute("width")!).toBeGreaterThan(+gross!.getAttribute("width")!);
  });
});

describe("Fahrzeuglegende", () => {
  it("nennt alle vier Stufen in Worten", () => {
    const { container } = render(Fahrzeuglegende);
    const zeilen = [...container.querySelectorAll("li")];
    expect(zeilen.map((z) => z.textContent.trim())).toEqual(["pünktlich", "bis 9 Minuten später", "10 Minuten und mehr", "meldet keine Zeiten"]);
    expect(zeilen.map((z) => z.querySelector("svg")!.classList[1])).toEqual(["gut", "zaeh", "schlecht", "ohne"]);
  });
});
