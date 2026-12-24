import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import Rangliste from "./Rangliste.svelte";

afterEach(cleanup);

// 30 Orte von 97 abwärts, Ulm weit unten
const ORTE = [...Array.from({ length: 29 }, (_, i) => ({ name: `Ort ${i + 1}`, anteil: 97 - i * 0.5 })), { name: "Ulm", anteil: 41 }];

describe("Rangliste", () => {
  it("zeigt Platz, Namen und Anteil, den gewählten Ort mit Nachbarn und Ulm am Ende", () => {
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ort 15" });
    const zeilen = [...container.querySelectorAll<HTMLElement>("li.ort")].map((li) => li.textContent.replace(/\s+/g, " ").trim());
    expect(zeilen).toEqual([
      "1 Ort 1 97 %", "2 Ort 2 97 %", "3 Ort 3 96 %",
      "13 Ort 13 91 %", "14 Ort 14 91 %", "15 Ort 15 90 %", "16 Ort 16 90 %", "17 Ort 17 89 %",
      "28 Ort 28 84 %", "29 Ort 29 83 %", "30 Ulm 41 %",
    ]);
    expect(container.querySelector<HTMLElement>("[aria-current]")!.textContent).toContain("Ort 15");
    expect([...container.querySelectorAll<HTMLElement>(".luecke")].map((l) => l.textContent)).toEqual(["9 weitere Orte", "10 weitere Orte"]);
  });

  it("der Balken ist so lang wie der Anteil", () => {
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ulm" });
    expect(container.querySelector<HTMLElement>("[aria-current] .bahn i")!.style.width).toBe("41%");
  });

  it("zeigt auf Knopfdruck alle Orte und meldet die Wahl eines Orts", async () => {
    const onwahl = vi.fn();
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ort 15", onwahl });
    await fireEvent.click(screen.getByRole("button", { name: "Alle 30 Orte zeigen" }));
    expect(container.querySelectorAll<HTMLElement>("li.ort")).toHaveLength(30);
    expect(container.querySelector<HTMLElement>(".luecke")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /Ulm/ }));
    expect(onwahl).toHaveBeenCalledWith(ORTE.at(-1));
    await fireEvent.click(screen.getByRole("button", { name: "Weniger zeigen" }));
    expect(container.querySelectorAll<HTMLElement>("li.ort")).toHaveLength(11);
  });

  it("nennt Platz, Ort und Anteil, gleiche Anteile teilen den Platz", () => {
    const gleich = [{ name: "Jena", anteil: 90 }, { name: "Kiel", anteil: 90 }, { name: "Hof", anteil: 89.6 }];
    render(Rangliste, { orte: gleich, onwahl: () => {} });
    const namen = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(namen).toEqual([`Platz 1: Jena, 90${String.fromCharCode(160)}% pünktlich`, `Platz 1: Kiel, 90${String.fromCharCode(160)}% pünktlich`, `Platz 3: Hof, 90${String.fromCharCode(160)}% pünktlich`]);
  });

  it("färbt jeden Balken nach seiner Stufe und nennt auf Wunsch Halte statt Orte", () => {
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ort 15", menge: "Halte" });
    const balken = [...container.querySelectorAll<HTMLElement>("li.ort .bahn i")];
    expect(balken[0].classList.contains("gut")).toBe(true);
    expect(balken.at(-1)!.classList.contains("schlecht")).toBe(true);
    expect([...container.querySelectorAll<HTMLElement>(".luecke")].map((l) => l.textContent)).toEqual(["9 weitere Halte", "10 weitere Halte"]);
    expect(screen.getByRole("button", { name: "Alle 30 Halte zeigen" })).toBeTruthy();
    expect(container.querySelector<HTMLElement>("li.ort .skala .wert")!.textContent).toBe(`97${String.fromCharCode(160)}%`);
  });

  it("ohne onwahl sind die Zeilen keine Knöpfe", () => {
    render(Rangliste, { orte: ORTE.slice(0, 4) });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
