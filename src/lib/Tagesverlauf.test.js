import { describe, expect, it, vi } from "vitest";
import { render, within, fireEvent } from "@testing-library/svelte";
import Tagesverlauf from "./Tagesverlauf.svelte";

const TAG = [.14, .1, .08, .1, .16, .3, .5, .72, .62, .42, .36, .34, .4, .46, .44, .56, .78, 1, .84, .58, .42, .32, .24, .18];
const WERTE = TAG.map((last) => ({ anteil: Math.round(98 - last * 19), last }));
const p = (zahl) => `${zahl}${String.fromCharCode(160)}%`;

const wahlbar = (props = {}) => {
  const onwahl = vi.fn();
  const { container } = render(Tagesverlauf, { werte: WERTE, wahlbar: true, onwahl, ...props });
  const knoepfe = within(container).getAllByRole("button");
  const an = () => knoepfe.map((k, h) => (k.getAttribute("aria-pressed") === "true" ? h : -1)).filter((h) => h >= 0);
  return { container, knoepfe, onwahl, an };
};

describe("Tagesverlauf", () => {
  it("zeichnet 24 Säulen mit Höhe nach Last und Farbe nach Anteil", () => {
    const { container } = render(Tagesverlauf, { werte: WERTE });
    const saeulen = [...container.querySelectorAll(".saeule")];
    expect(saeulen).toHaveLength(24);
    expect(parseFloat(saeulen[17].style.height)).toBeGreaterThan(parseFloat(saeulen[2].style.height));
    expect(saeulen[17].style.height).toBe("100%");
    expect(saeulen[0].classList.contains("gut")).toBe(true); // 95 %
    expect(saeulen[16].classList.contains("zaeh")).toBe(true); // 83 %
    expect(saeulen[17].classList.contains("schlecht")).toBe(true); // 79 %
  });

  it("nennt jede Stunde und schreibt den Anteil an die höchste Säule", () => {
    const { container } = render(Tagesverlauf, { werte: WERTE });
    const spalten = within(container).getAllByRole("img");
    expect(spalten[17].getAttribute("aria-label")).toBe(`17 Uhr: ${p(79)} pünktlich`);
    expect(spalten[17].getAttribute("title")).toBe(`17 Uhr: ${p(79)} pünktlich`);
    const worte = container.querySelectorAll("em");
    expect(worte).toHaveLength(1);
    expect(worte[0].textContent).toBe(p(79));
    expect(spalten[17].contains(worte[0])).toBe(true);
    expect(within(container).queryAllByRole("button")).toHaveLength(0);
  });

  it("beschriftet die Stunden 0, 3, 6 bis 21", () => {
    const { container } = render(Tagesverlauf, { werte: WERTE });
    const marken = [...container.querySelectorAll(".stunden span")].map((s) => s.textContent).filter(Boolean);
    expect(marken).toEqual(["0", "3", "6", "9", "12", "15", "18", "21"]);
  });

  it("wählt mit einem Klick die Stunde davor, sie selbst und die danach", async () => {
    const { knoepfe, onwahl, an } = wahlbar();
    await fireEvent.click(knoepfe[17]);
    expect(onwahl).toHaveBeenLastCalledWith(16);
    expect(an()).toEqual([16, 17, 18]);
    expect(knoepfe[15].querySelector(".saeule").classList.contains("blass")).toBe(true);
    expect(knoepfe[16].querySelector(".saeule").classList.contains("blass")).toBe(false);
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
    expect(container.querySelectorAll(".blass")).toHaveLength(0);
  });
});
