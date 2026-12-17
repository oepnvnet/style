// Die drei Vorschläge zum Vergleich der Orte: Rangliste, Strahl, Gruppen
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import Rangliste from "./Rangliste.svelte";
import Strahl from "./Strahl.svelte";
import Gruppen from "./Gruppen.svelte";

afterEach(cleanup);

// 30 Orte von 97 abwärts, Ulm weit unten
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const ORTE = [...Array.from({ length: 29 }, (_, i) => ({ name: `Ort ${i + 1}`, anteil: 97 - i * 0.5 })), { name: "Ulm", anteil: 41 }];

describe("Rangliste", () => {
  it("zeigt Platz, Namen und Anteil, den gewählten Ort mit Nachbarn und Ulm am Ende", () => {
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ort 15" });
    const zeilen = [...container.querySelectorAll("li.ort")].map((li) => li.textContent.replace(/\s+/g, " ").trim());
    expect(zeilen).toEqual([
      "1 Ort 1 97 %", "2 Ort 2 97 %", "3 Ort 3 96 %",
      "13 Ort 13 91 %", "14 Ort 14 91 %", "15 Ort 15 90 %", "16 Ort 16 90 %", "17 Ort 17 89 %",
      "28 Ort 28 84 %", "29 Ort 29 83 %", "30 Ulm 41 %",
    ]);
    expect(container.querySelector("[aria-current]").textContent).toContain("Ort 15");
    expect([...container.querySelectorAll(".luecke")].map((l) => l.textContent)).toEqual(["9 weitere Orte", "10 weitere Orte"]);
  });

  it("der Balken ist so lang wie der Anteil", () => {
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ulm" });
    expect(container.querySelector("[aria-current] .bahn i").style.width).toBe("41%");
  });

  it("zeigt auf Knopfdruck alle Orte und meldet die Wahl eines Orts", async () => {
    const onwahl = vi.fn();
    const { container } = render(Rangliste, { orte: ORTE, gewaehlt: "Ort 15", onwahl });
    await fireEvent.click(screen.getByRole("button", { name: "Alle 30 Orte zeigen" }));
    expect(container.querySelectorAll("li.ort")).toHaveLength(30);
    expect(container.querySelector(".luecke")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /Ulm/ }));
    expect(onwahl).toHaveBeenCalledWith(ORTE.at(-1));
    await fireEvent.click(screen.getByRole("button", { name: "Weniger zeigen" }));
    expect(container.querySelectorAll("li.ort")).toHaveLength(11);
  });
});

describe("Strahl", () => {
  it("jeder Ort ein Strich, benannt sind der gewählte Ort und die Enden, soweit Platz ist", () => {
    const { container } = render(Strahl, { orte: ORTE, gewaehlt: "Ort 25" });
    expect(container.querySelectorAll("line.ort")).toHaveLength(30);
    expect([...container.querySelectorAll("text.name")].map(text)).toEqual(["Ort 25 85 %", "Ulm 41 %", "Ort 1 97 %"]);
    expect(text(container.querySelector("text.name.an"))).toBe("Ort 25 85 %");
  });

  it("die Achse reicht vom schlechtesten Ort bis 100 % und sagt es auch dem Vorleser", () => {
    const { container } = render(Strahl, { orte: ORTE, gewaehlt: "Ort 15" });
    expect([...container.querySelectorAll("text.marke")].map(text)).toEqual(["40 %", "60 %", "80 %", "100 %"]);
    expect(container.querySelector("svg").getAttribute("aria-label").replace(/\s+/g, " ")).toBe(
      "Ort 15: 90 % pünktlich, Platz 15 von 30. 30 Orte zwischen 41 % (Ulm) und 97 % (Ort 1) pünktlich.",
    );
  });

  it("ein Name, der den gewählten überdecken würde, entfällt", () => {
    const { container } = render(Strahl, { orte: ORTE, gewaehlt: "Ort 2" });
    expect([...container.querySelectorAll("text.name")].map(text)).toEqual(["Ort 2 97 %", "Ulm 41 %"]);
  });
});

describe("Gruppen", () => {
  it("zählt Orte je fünf Prozentpunkte, nennt den gewählten in seiner Gruppe und einzelne Orte beim Namen", () => {
    const { container } = render(Gruppen, { orte: ORTE, gewaehlt: "Ort 15" });
    const zeilen = [...container.querySelectorAll("li")].map((li) => li.textContent.replace(/\s+/g, " ").trim());
    expect(zeilen).toEqual(["95 bis 100 % 5 Orte", "90 bis 95 % 10 Orte, mit Ort 15", "85 bis 90 % 10 Orte", "80 bis 85 % 4 Orte", "45 bis 80 % keine Orte", "40 bis 45 % Ulm 41 %"]);
    expect(container.querySelector("li.an").textContent).toContain("90 bis 95");
  });
});
