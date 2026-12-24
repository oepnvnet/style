import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Tagesreihe from "./Tagesreihe.svelte";
import type { Stufe } from "./typen.ts";

afterEach(cleanup);

const TAGE: { tag: string; stufe: Stufe | ""; text: string }[] = [
  { tag: "2026-12-14", stufe: "", text: "14. Dezember: keine Messung" },
  { tag: "2026-12-15", stufe: "gut", text: "15. Dezember: ohne Störung" },
  { tag: "2026-12-16", stufe: "zaeh", text: "16. Dezember: 15 Minuten gestört" },
  { tag: "2026-12-17", stufe: "schlecht", text: "17. Dezember: 2 Stunden ausgefallen" },
];

describe("Tagesreihe", () => {
  it("zeichnet je Tag eine Säule in seiner Stufe, Tage ohne Messung als Strich", () => {
    const { container } = render(Tagesreihe, { tage: TAGE, name: "Seite" });
    const saeulen = [...container.querySelectorAll<HTMLElement>(".tag")];
    expect(saeulen.map((s) => [...s.classList].find((k) => k !== "tag" && !k.startsWith("s-")))).toEqual(["leer", "gut", "zaeh", "schlecht"]);
  });

  it("nennt Vorlesern, an wie vielen gemessenen Tagen es gestört war", () => {
    render(Tagesreihe, { tage: TAGE, name: "Seite" });
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Seite: an 2 von 3 gemessenen Tagen gestört");
    cleanup();
    render(Tagesreihe, { tage: TAGE.slice(0, 2), name: "Seite" });
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Seite: an allen 1 gemessenen Tagen ohne Störung");
  });

  it("beschriftet die Enden und zeigt mit den Pfeiltasten den Text eines Tages", async () => {
    const { container } = render(Tagesreihe, { tage: TAGE, name: "Seite" });
    expect(container.querySelector<HTMLElement>(".unter")!.textContent).toBe("vor 4 TagenHeute");
    const reihe = screen.getByRole("img");
    reihe.focus();
    await fireEvent.keyDown(reihe, { key: "ArrowLeft" });
    expect(container.querySelector<HTMLElement>(".unter")!.textContent).toBe("17. Dezember: 2 Stunden ausgefallen");
    await fireEvent.keyDown(reihe, { key: "ArrowLeft" });
    expect(container.querySelector<HTMLElement>(".unter")!.textContent).toBe("16. Dezember: 15 Minuten gestört");
    expect(container.querySelectorAll<HTMLElement>(".tag")[2].classList.contains("gewaehlt")).toBe(true);
    await fireEvent.keyDown(reihe, { key: "Escape" });
    expect(container.querySelector<HTMLElement>(".unter")!.textContent).toBe("vor 4 TagenHeute");
  });
});
