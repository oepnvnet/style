import { describe, expect, it, vi } from "vitest";
import { render, within, fireEvent } from "@testing-library/svelte";
import Tagesverlauf from "./Tagesverlauf.svelte";

const TAG = [.14, .1, .08, .1, .16, .3, .5, .72, .62, .42, .36, .34, .4, .46, .44, .56, .78, 1, .84, .58, .42, .32, .24, .18];
const WERTE = TAG.map((last) => ({ anteil: Math.round(98 - last * 19), last }));
const p = (zahl: number) => `${zahl}${String.fromCharCode(160)}%`;

const wahlbar = (props = {}) => {
  const onwahl = vi.fn();
  const { container } = render(Tagesverlauf, { werte: WERTE, wahlbar: true, onwahl, ...props });
  const knoepfe = within(container).getAllByRole("button");
  const an = () => knoepfe.map((k, h) => (k.getAttribute("aria-pressed") === "true" ? h : -1)).filter((h) => h >= 0);
  return { container, knoepfe, onwahl, an };
};

describe("Tagesverlauf", () => {
  it("zeichnet 24 Säulen ab 0, hoch nach dem Teil, der zu spät kam, bis zu einer runden Obergrenze, farbig nach Stufe", () => {
    // 17 Uhr ganz pünktlich, 3 Uhr 27 % zu spät: die Achse reicht bis 30 %, nicht bis 100 %
    const werte = WERTE.map((w, h) => (h === 17 ? { anteil: 100, last: 0.1 } : h === 3 ? { anteil: 73, last: 1 } : w));
    const { container } = render(Tagesverlauf, { werte });
    const saeulen = [...container.querySelectorAll<HTMLElement>(".saeule")];
    expect(saeulen).toHaveLength(24);
    expect(saeulen[17].style.getPropertyValue("--hoehe")).toBe("0%");
    expect(parseFloat(saeulen[3].style.getPropertyValue("--hoehe"))).toBeCloseTo(90);
    expect(parseFloat(saeulen[0].style.getPropertyValue("--hoehe"))).toBeCloseTo((5 / 30) * 100);
    // Die Stunde mit den meisten Verspätungen ist die höchste Säule
    const hoehen = saeulen.map((s) => parseFloat(s.style.getPropertyValue("--hoehe")));
    expect(hoehen.indexOf(Math.max(...hoehen))).toBe(3);
    expect(saeulen[0].classList.contains("gut")).toBe(true); // 95 %
    expect(saeulen[16].classList.contains("zaeh")).toBe(true); // 83 %
    expect(saeulen[3].classList.contains("schlecht")).toBe(true); // 73 %
    expect([...container.querySelectorAll<HTMLElement>(".achse span")].map((s) => s.textContent)).toEqual([`${p(30)}zu spät`, p(15), p(0)]);
  });

  it("reicht an einem schlechten Tag bis 100 % und zeigt kleine Werte sichtbar an", () => {
    const werte = WERTE.map((w, h) => (h === 8 ? { anteil: 1 } : h === 9 ? { anteil: 99.9 } : w));
    const { container } = render(Tagesverlauf, { werte });
    expect([...container.querySelectorAll<HTMLElement>(".achse span")].map((s) => s.textContent)).toEqual([`${p(100)}zu spät`, p(50), p(0)]);
    expect(container.querySelectorAll<HTMLElement>(".saeule")[8].style.getPropertyValue("--hoehe")).toBe("99%");
    expect(container.querySelectorAll<HTMLElement>(".saeule")[9].style.getPropertyValue("--hoehe")).toBe("2%");
  });

  it("nennt jede Stunde im Titel und verzichtet auf schwebende Zahlen über den Säulen", () => {
    const werte = WERTE.map((w, h) => (h === 6 ? { anteil: 75, last: 0.2 } : w));
    const { container } = render(Tagesverlauf, { werte });
    const spalten = within(container).getAllByRole("img");
    expect(spalten[17].getAttribute("aria-label")).toBe(`17 Uhr: ${p(21)} zu spät`);
    expect(spalten[17].getAttribute("title")).toBe(`17 Uhr: ${p(21)} zu spät`);
    expect(container.querySelectorAll("em")).toHaveLength(0);
    expect(within(container).queryAllByRole("button")).toHaveLength(0);
  });

  it("beschriftet die Stunden 0, 3, 6 bis 21", () => {
    const { container } = render(Tagesverlauf, { werte: WERTE });
    const marken = [...container.querySelectorAll<HTMLElement>(".stunden > span")].map((s) => s.textContent).filter(Boolean);
    expect(marken).toEqual(["0", "3", "6", "9", "12", "15", "18", "21"]);
  });

  it("beginnt mit ab bei einer anderen Stunde, läuft über Mitternacht weiter und nennt die letzten 24 Stunden", () => {
    const { container } = render(Tagesverlauf, { werte: WERTE, ab: 6 });
    const marken = [...container.querySelectorAll<HTMLElement>(".stunden > span")].map((s) => s.textContent);
    expect(marken.filter(Boolean)).toEqual(["6", "9", "12", "15", "18", "21", "0 Uhr", "3"]);
    expect(marken[18]).toBe("0 Uhr");
    expect(container.querySelector<HTMLElement>(".zeitraum")!.textContent).toBe("Letzte 24 Stunden");
    const spalten = [...container.querySelectorAll<HTMLElement>(".saeulen .spalte")];
    expect(spalten[0].getAttribute("aria-label")).toMatch(/^6 Uhr: /);
    expect(spalten[23].getAttribute("aria-label")).toMatch(/^5 Uhr: /);
  });

  it("wählt mit einem Klick die Stunde davor, sie selbst und die danach", async () => {
    const { knoepfe, onwahl, an } = wahlbar();
    await fireEvent.click(knoepfe[17]);
    expect(onwahl).toHaveBeenLastCalledWith(16);
    expect(an()).toEqual([16, 17, 18]);
    expect(knoepfe[15].querySelector<HTMLElement>(".saeule")!.classList.contains("blass")).toBe(true);
    expect(knoepfe[16].querySelector<HTMLElement>(".saeule")!.classList.contains("blass")).toBe(false);
  });

  it("hält das Fenster an beiden Enden im Tag", async () => {
    const { knoepfe, onwahl, an } = wahlbar();
    await fireEvent.click(knoepfe[0]);
    expect(onwahl).toHaveBeenLastCalledWith(0);
    expect(an()).toEqual([0, 1, 2]);
    await fireEvent.click(knoepfe[23]);
    expect(onwahl).toHaveBeenLastCalledWith(21);
    expect(an()).toEqual([21, 22, 23]);
  });

  it("verschiebt das Fenster mit den Pfeiltasten", async () => {
    const { knoepfe, onwahl, an } = wahlbar({ gewaehlt: 14 });
    expect(an()).toEqual([14, 15, 16]);
    expect(knoepfe[15].tabIndex).toBe(0);
    await fireEvent.keyDown(knoepfe[15], { key: "ArrowRight" });
    expect(onwahl).toHaveBeenLastCalledWith(15);
    expect(an()).toEqual([15, 16, 17]);
    expect(document.activeElement).toBe(knoepfe[16]);
    await fireEvent.keyDown(knoepfe[16], { key: "Home" });
    await fireEvent.keyDown(knoepfe[1], { key: "ArrowLeft" });
    expect(an()).toEqual([0, 1, 2]);
  });

  it("blendet ohne Wahl nichts ab", () => {
    const { container, an } = wahlbar();
    expect(an()).toEqual([]);
    expect(container.querySelectorAll<HTMLElement>(".blass")).toHaveLength(0);
  });

  it("zeichnet eine Stunde mit zu wenig Fahrten nicht als schlechte Stunde, sie bleibt aber wählbar", async () => {
    const onwahl = vi.fn();
    const werte = Array.from({ length: 24 }, (_, h) => (h === 1 ? { anteil: 0, wenig: true } : { anteil: 92 }));
    const { container } = render(Tagesverlauf, { werte, wahlbar: true, onwahl });
    expect(container.querySelectorAll(".saeule")).toHaveLength(23);
    expect(container.querySelector(".achse .oben")!.textContent).toContain("10");
    const eins = within(container).getByRole("button", { name: "1 Uhr: zu wenig Fahrten für eine Aussage" });
    await fireEvent.click(eins);
    expect(onwahl).toHaveBeenCalledWith(0);
  });

  it("zeigt die Wahl auch an Stunden, die noch keinen Wert haben", () => {
    const { container } = render(Tagesverlauf, { werte: Array.from({ length: 20 }, () => ({ anteil: 92 })), wahlbar: true, gewaehlt: 19 });
    expect([...container.querySelectorAll(".ohne")].map((o) => o.classList.contains("an"))).toEqual([true, true, false, false]);
  });

  it("zeichnet ohne Werte die leere Achse und sagt, dass noch keine Daten da sind", () => {
    const { container } = render(Tagesverlauf, { werte: [] });
    expect(container.querySelectorAll<HTMLElement>(".saeule")).toHaveLength(0);
    expect(container.querySelectorAll<HTMLElement>(".ohne")).toHaveLength(24);
    expect(container.querySelector<HTMLElement>(".keine")!.textContent).toBe("Noch keine Daten");
    expect(container.querySelectorAll("em")).toHaveLength(0);
    const marken = [...container.querySelectorAll<HTMLElement>(".stunden > span")].map((s) => s.textContent).filter(Boolean);
    expect(marken).toEqual(["0", "3", "6", "9", "12", "15", "18", "21"]);
  });

  it("zeichnet an einem angefangenen Tag nur die Stunden mit Wert", () => {
    const frueh = [...WERTE.slice(0, 4), { anteil: 88 }, null];
    const { container } = render(Tagesverlauf, { werte: frueh });
    const spalten = within(container).getAllByRole("img");
    expect(spalten).toHaveLength(24);
    expect(container.querySelectorAll<HTMLElement>(".saeule")).toHaveLength(5);
    expect(spalten[4].querySelector<HTMLElement>(".saeule")).not.toBeNull();
    expect(spalten[5].querySelector<HTMLElement>(".saeule")).toBeNull();
    expect(spalten[5].getAttribute("aria-label")).toBe("5 Uhr: keine Daten");
    expect(spalten[23].querySelector<HTMLElement>(".ohne")).not.toBeNull();
    expect(container.querySelector<HTMLElement>(".keine")).toBeNull();
  });

  it("bindet die Knöpfe ohne Warnung", async () => {
    const warnung = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { knoepfe } = wahlbar({ gewaehlt: 3 });
      await fireEvent.keyDown(knoepfe[4], { key: "ArrowRight" });
      expect(document.activeElement).toBe(knoepfe[5]);
      const texte = warnung.mock.calls.map((a) => a.join(" "));
      expect(texte.filter((t) => t.includes("binding_property_non_reactive"))).toEqual([]);
    } finally {
      warnung.mockRestore();
    }
  });
});
