import { describe, expect, it, vi } from "vitest";
import { render, within, fireEvent } from "@testing-library/svelte";
import Deutschlandkarte from "./Deutschlandkarte.svelte";
import { lage } from "./daten/laender.ts";

const ORTE = [
  { name: "Köln", lon: 6.96, lat: 50.94, anteil: 80, gewicht: 3 },
  { name: "Berlin", lon: 13.4, lat: 52.52, anteil: 92, gewicht: 3 },
  { name: "Dresden", lon: 13.74, lat: 51.05, anteil: 85, gewicht: 3 },
  { name: "Kassel", lon: 9.48, lat: 51.31, anteil: 88, gewicht: 2 },
  { name: "Bonn", lon: 7.1, lat: 50.73, anteil: 93, gewicht: 1 },
];
const p = (zahl: number) => `${zahl}${String.fromCharCode(160)}%`;

const karte = (props = {}) => {
  const onwahl = vi.fn();
  const { container } = render(Deutschlandkarte, { orte: ORTE, onwahl, ...props });
  const ort = (name: string) => within(container).getByRole("button", { name: new RegExp(`^${name}:`) });
  return { container, onwahl, ort };
};

describe("Deutschlandkarte", () => {
  it("zeichnet 16 Länder und je Ort einen Punkt", () => {
    const { container } = karte();
    expect(container.querySelectorAll<SVGElement>("path.land")).toHaveLength(16);
    expect(within(container).getAllByRole("button")).toHaveLength(5);
    expect(container.querySelectorAll<SVGElement>("circle.punkt")).toHaveLength(5);
  });

  it("setzt jeden Punkt an seine Lage, alle gleich groß, farbig nach Anteil", () => {
    const { ort } = karte();
    const koeln = ort("Köln").querySelector<HTMLElement>(".punkt");
    const [x, y] = lage(6.96, 50.94);
    expect(+koeln!.getAttribute("cx")!).toBeCloseTo(x);
    expect(+koeln!.getAttribute("cy")!).toBeCloseTo(y);
    expect(koeln!.classList.contains("schlecht")).toBe(true);
    // Die Größe trägt keine Bedeutung, die das Bild nicht sagt: Köln (gewicht 3) wie Bonn (gewicht 1)
    expect(new Set(["Köln", "Kassel", "Bonn"].map((n) => ort(n).querySelector<HTMLElement>(".punkt")!.getAttribute("r"))).size).toBe(1);
    expect(ort("Bonn").querySelector<HTMLElement>(".punkt")!.classList.contains("gut")).toBe(true);
  });

  it("färbt die Prozente am Namen wie den Punkt, statt die Farben darunter zu erklären (#2)", () => {
    const { container } = render(Deutschlandkarte, { orte: [{ name: "Köln", lon: 6.96, lat: 50.94, anteil: 78, gewicht: 3 }, { name: "Kiel", lon: 10.13, lat: 54.31, anteil: 96, gewicht: 3 }] });
    expect([...container.querySelectorAll("text.name tspan")].map((t) => [t.textContent, t.classList[0]])).toEqual([["78\u00a0%", "schlecht"], ["96\u00a0%", "gut"]]);
    expect(container.querySelector(".farben")).toBeNull();
  });

  it("lässt Orte außerhalb Deutschlands weg", () => {
    const mitAusland = [...ORTE, { name: "Prag", lon: 14.43, lat: 50.08, anteil: 88, gewicht: 3 }, { name: "Warschau", lon: 21.01, lat: 52.23, anteil: 88, gewicht: 3 }];
    const { container } = render(Deutschlandkarte, { orte: mitAusland });
    expect(container.querySelectorAll<SVGElement>("circle.punkt")).toHaveLength(6); // Prag liegt knapp im Kasten, Warschau nicht
    expect(within(container).queryByRole("button", { name: /^Warschau:/ })).toBeNull();
  });

  it("färbt nach eigener Stufe mit eigenem Text und eigener Legende, für andere Werte als die Pünktlichkeit", () => {
    const orte = ORTE.map((o, i) => ({ ...o, stufe: ["gut", "zaeh", "schlecht", "zaeh", "gut"][i], text: `${i + 1} min im Mittel` }));
    const legende = [{ stufe: "gut", text: "kleinstes Viertel" }, { stufe: "zaeh", text: "Mitte" }, { stufe: "schlecht", text: "größtes Viertel" }];
    const { container, ort } = karte({ orte, legende });
    expect(ort("Köln").getAttribute("aria-label")).toBe("Köln: 1 min im Mittel");
    expect(ort("Dresden").querySelector<HTMLElement>(".punkt")!.classList.contains("schlecht")).toBe(true);
    expect(container.querySelector<HTMLElement>(".farben")!.textContent.replace(/\s+/g, " ").trim()).toBe("kleinstes Viertel Mitte größtes Viertel");
  });

  it("nennt jeden Ort mit seinem Anteil", () => {
    const { ort } = karte();
    expect(ort("Köln").getAttribute("aria-label")).toBe(`Köln: ${p(80)} pünktlich`);
    expect(ort("Köln").querySelector("title")!.textContent).toBe(`Köln: ${p(80)} pünktlich`);
  });

  it("beschriftet nur die großen Orte, rechts oder auf Wunsch links", () => {
    const { container } = karte({ beschriftungLinks: ["Köln"] });
    const namen = [...container.querySelectorAll<SVGElement>("text.name")];
    expect(namen.map((t) => t.textContent)).toEqual([`Köln ${p(80)}`, `Berlin ${p(92)}`, `Dresden ${p(85)}`]);
    const [koeln, berlin] = namen;
    expect(koeln.getAttribute("text-anchor")).toBe("end");
    expect(+koeln.getAttribute("x")!).toBeLessThan(lage(6.96, 50.94)[0]);
    expect(berlin.getAttribute("text-anchor")).toBe("start");
    expect(+berlin.getAttribute("x")!).toBeGreaterThan(lage(13.4, 52.52)[0]);
  });

  it("setzt eine Beschriftung nicht rechts, wenn sie dort aus der Karte liefe", () => {
    const { container } = karte();
    const dresden = [...container.querySelectorAll<SVGElement>("text.name")].find((t) => t.textContent.startsWith("Dresden"));
    expect(dresden!.getAttribute("text-anchor")).not.toBe("start");
    expect(+dresden!.getAttribute("x")!).toBeLessThanOrEqual(lage(13.74, 51.05)[0]);
  });

  it("weicht mit der Beschriftung einem Punkt rechts daneben aus", () => {
    const allein = [{ name: "Erfurt", lon: 11.03, lat: 50.98, anteil: 91, gewicht: 3 }];
    const { container: frei } = render(Deutschlandkarte, { orte: allein });
    expect(frei.querySelector<SVGElement>("text.name")!.getAttribute("text-anchor")).toBe("start");
    const nachbar = { name: "Weimar", lon: 11.33, lat: 50.98, anteil: 91, gewicht: 1 };
    const { container: eng } = render(Deutschlandkarte, { orte: [...allein, nachbar] });
    expect(eng.querySelector<SVGElement>("text.name")!.getAttribute("text-anchor")).toBe("end");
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
    expect(container.querySelectorAll<SVGElement>("circle.ring")).toHaveLength(1);
    expect(ort("Kassel").querySelector<HTMLElement>(".ring")).not.toBeNull();
    expect(ort("Kassel").getAttribute("aria-current")).toBe("true");
  });

  describe("im Gedränge an der Ruhr", () => {
    // Einwohner in Tausend als rang
    const RUHR = [
      { name: "Gelsenkirchen", lon: 7.1, lat: 51.51, anteil: 84, gewicht: 3, rang: 260 },
      { name: "Bochum", lon: 7.22, lat: 51.48, anteil: 86, gewicht: 3, rang: 365 },
      { name: "Wuppertal", lon: 7.15, lat: 51.26, anteil: 83, gewicht: 3, rang: 355 },
      { name: "Duisburg", lon: 6.76, lat: 51.43, anteil: 81, gewicht: 3, rang: 500 },
      { name: "Essen", lon: 7.01, lat: 51.46, anteil: 82, gewicht: 3, rang: 580 },
      { name: "Dortmund", lon: 7.47, lat: 51.51, anteil: 88, gewicht: 3, rang: 590 },
      { name: "Düsseldorf", lon: 6.78, lat: 51.23, anteil: 85, gewicht: 3, rang: 620 },
      { name: "Köln", lon: 6.96, lat: 50.94, anteil: 80, gewicht: 3, rang: 1080 },
    ];
    // Das Feld einer Beschriftung, geschätzt wie im Baustein: 19 Einheiten Schrift, 0,62 je Zeichen
    const feld = (t: SVGElement): [number, number, number, number] => {
      const w = t.textContent!.length * 19 * 0.62, x = +t.getAttribute("x")!, y = +t.getAttribute("y")!;
      const x0 = { start: x, end: x - w, middle: x - w / 2 }[t.getAttribute("text-anchor") as "start" | "end" | "middle"];
      return [x0, y - 14, x0 + w, y + 4];
    };
    const schnitt = (a: number[], b: number[]) => Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);
    const namen = (container: HTMLElement) => [...container.querySelectorAll<SVGElement>("text.name")];

    it("lässt keine Beschriftung über eine andere laufen und keine aus der Karte", () => {
      const { container } = render(Deutschlandkarte, { orte: RUHR });
      const felder = namen(container).map(feld);
      expect(felder.length).toBeGreaterThan(1);
      expect(felder.length).toBeLessThan(RUHR.length);
      for (const [i, a] of felder.entries()) {
        expect(a[0]).toBeGreaterThanOrEqual(0);
        expect(a[1]).toBeGreaterThanOrEqual(0);
        expect(a[2]).toBeLessThanOrEqual(700);
        expect(a[3]).toBeLessThanOrEqual(790);
        for (const b of felder.slice(i + 1)) expect(schnitt(a, b)).toBe(false);
      }
    });

    it("hält 8 Pixel zwischen Beschriftungen und legt keine über einen Punkt, auch keinen unbeschrifteten", () => {
      // Wie auf der Seite: mittlere Orte beschriftet, kleine Orte ohne Namen dazwischen
      const ORTE_RUHR = [
        ...RUHR.map((o) => ({ ...o, gewicht: ["Köln", "Dortmund"].includes(o.name) ? 3 : o.name === "Düsseldorf" || o.name === "Essen" ? 2 : 1 })),
        { name: "Mülheim", lon: 6.88, lat: 51.43, anteil: 90, gewicht: 1 },
        { name: "Oberhausen", lon: 6.86, lat: 51.47, anteil: 87, gewicht: 1 },
        { name: "Neuss", lon: 6.69, lat: 51.2, anteil: 91, gewicht: 1 },
        { name: "Hagen", lon: 7.47, lat: 51.36, anteil: 86, gewicht: 1 },
        { name: "Solingen", lon: 7.08, lat: 51.17, anteil: 89, gewicht: 1 },
        { name: "Leverkusen", lon: 7.0, lat: 51.03, anteil: 88, gewicht: 1 },
      ];
      const { container } = render(Deutschlandkarte, { orte: ORTE_RUHR, beschriften: 2 });
      const texte = namen(container);
      expect(texte.map((t) => t.textContent.split(" ")[0])).toEqual(expect.arrayContaining(["Köln", "Dortmund"]));
      const felder = texte.map(feld);
      // Ohne Messung ist die Karte 480 Pixel breit: ein Pixel sind 19/13 Einheiten
      const luft = (8 * 19) / 13;
      for (const [i, a] of felder.entries()) {
        for (const b of felder.slice(i + 1)) expect(schnitt([a[0] - luft, a[1] - luft, a[2] + luft, a[3] + luft], b)).toBe(false);
      }
      for (const [i, a] of felder.entries()) {
        const eigener = texte[i].textContent.split(" ")[0];
        for (const kreis of container.querySelectorAll<SVGElement>("circle.punkt")) {
          if (kreis.closest(".ort")!.getAttribute("aria-label")!.startsWith(`${eigener}:`)) continue;
          const [cx, cy, r] = ["cx", "cy", "r"].map((n) => +kreis.getAttribute(n)!);
          expect(schnitt(a, [cx - r, cy - r, cx + r, cy + r]), `${eigener} über einem Punkt`).toBe(false);
        }
      }
    });

    it("beschriftet die größten Orte zuerst, gleich in welcher Reihenfolge sie kommen", () => {
      const vorwaerts = namen(render(Deutschlandkarte, { orte: RUHR }).container).map((t) => t.textContent.split(" ")[0]);
      const rueckwaerts = namen(render(Deutschlandkarte, { orte: [...RUHR].reverse() }).container).map((t) => t.textContent.split(" ")[0]);
      // Acht große Punkte dicht an dicht: nur wo Platz ist, ohne einen Punkt zu verdecken, bleibt eine Beschriftung
      expect([...vorwaerts].sort()).toEqual(["Dortmund", "Essen", "Köln"]);
      expect([...rueckwaerts].sort()).toEqual([...vorwaerts].sort());
    });

    it("folgt dem rang, nicht der Lage", () => {
      const umgekehrt = RUHR.map((o) => ({ ...o, rang: 2000 - o.rang }));
      const namenUm = namen(render(Deutschlandkarte, { orte: umgekehrt }).container).map((t) => t.textContent.split(" ")[0]);
      expect(namenUm).toContain("Gelsenkirchen");
      expect(namenUm).not.toContain("Essen");
    });

    it("setzt die Beschriftungen bei jedem Zeichnen gleich", () => {
      const lage = () => namen(render(Deutschlandkarte, { orte: RUHR, gewaehlt: "Bochum" }).container).map((t) => [t.textContent, t.getAttribute("x"), t.getAttribute("y"), t.getAttribute("text-anchor")]);
      expect(lage()).toEqual(lage());
    });

    it("der gewählte Ort behält im Gedränge seinen Namen, kleinere Beschriftungen weichen (#3)", () => {
      // Ohne Wahl fällt Bochum zwischen Essen und Dortmund weg
      expect(namen(render(Deutschlandkarte, { orte: RUHR }).container).map((t) => t.textContent.split(" ")[0])).not.toContain("Bochum");
      for (const gewaehlt of ["Bochum", "Gelsenkirchen", "Wuppertal"]) {
        const texte = namen(render(Deutschlandkarte, { orte: RUHR, gewaehlt }).container);
        expect(texte.map((t) => t.textContent.split(" ")[0])).toContain(gewaehlt);
        const felder = texte.map(feld);
        for (const [i, a] of felder.entries()) for (const b of felder.slice(i + 1)) expect(schnitt(a, b)).toBe(false);
      }
      // Auch ein kleiner Ort, der sonst nie beschriftet wird
      const klein = [...RUHR, { name: "Herne", lon: 7.22, lat: 51.54, anteil: 90, gewicht: 1 }];
      expect(namen(render(Deutschlandkarte, { orte: klein, gewaehlt: "Herne" }).container).map((t) => t.textContent.split(" ")[0])).toContain("Herne");
    });

    it("beschriftet auf Wunsch auch mittlere Orte", () => {
      const { container } = render(Deutschlandkarte, { orte: ORTE, beschriften: 2 });
      expect(namen(container).map((t) => t.textContent.split(" ")[0])).toContain("Kassel");
    });
  });
});
