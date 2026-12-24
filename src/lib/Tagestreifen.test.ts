import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import Tagestreifen from "./Tagestreifen.svelte";
import type { Streifentag } from "./typen.ts";

afterEach(cleanup);

const DREI: Streifentag[] = [
  { tag: "2026-12-14", name: "Mo 14.12.", kurz: "Mo", zeit: "07:42", text: "+1 min", zustand: "zaeh", href: "/a" },
  { tag: "2026-12-15", name: "Di 15.12.", kurz: "Di", zeit: "07:41", text: "pünktlich", zustand: "gut", titel: "Di 15.12.: pünktlich um 07:41 da" },
  { tag: "2026-12-16", name: "Mi 16.12.", kurz: "Mi", zeit: "08:31", text: "verpasst", zustand: "verpasst" },
];

const DREIZEHN: Streifentag[] = Array.from({ length: 13 }, (_, i) => ({ tag: `2026-12-${String(i + 1).padStart(2, "0")}`, name: `Tag ${i + 1}`, kurz: String(i + 1),
  zeit: `07:${String(40 + i).padStart(2, "0")}`, text: `+${i} min`, zustand: i ? "zaeh" : "gut", href: `/t${i}` }));

describe("Tagestreifen", () => {
  it("zeigt wenige Tage je mit Datum, Ankunft und Text, Haken und Kreuz nach Zustand", () => {
    const { container: c } = render(Tagestreifen, { tage: DREI, name: "06:32 RE5 an jedem Tag" });
    expect(screen.getByRole("list", { name: "06:32 RE5 an jedem Tag" })).toBeTruthy();
    const tage = [...c.querySelectorAll("li")];
    expect(tage).toHaveLength(3);
    expect(tage[0].textContent).toContain("Mo 14.12.");
    expect(tage[0].textContent).toContain("07:42");
    expect(tage[0].querySelector("a")!.getAttribute("href")).toBe("/a");
    expect(tage[0].querySelector<HTMLElement>(".marke")!.classList.contains("zaeh")).toBe(true);
    expect(tage[1].querySelector<HTMLElement>('[data-symbol="haken"]')).toBeTruthy();
    expect(tage[2].querySelector<HTMLElement>('[data-symbol="zu"]')).toBeTruthy();
    expect(tage[2].querySelector<HTMLElement>(".text")!.classList.contains("verpasst")).toBe(true);
    // Ein Tag ohne Verweis ist kein Verweis; mit titel hören Vorleser den ganzen Satz
    expect(tage[1].querySelector("a")).toBeNull();
    expect(tage[1].querySelector<HTMLElement>(".vorlesen")!.textContent).toBe("Di 15.12.: pünktlich um 07:41 da");
    expect(c.querySelector("button")).toBeNull();
  });

  it("macht aus vielen Tagen eine Reihe und nennt Zeit und Text des Tages, auf den man zeigt", async () => {
    const { container: c } = render(Tagestreifen, { tage: DREIZEHN });
    const knoepfe = screen.getAllByRole("button");
    expect(knoepfe).toHaveLength(13);
    // Zuerst steht der letzte Tag da
    expect(c.querySelector<HTMLElement>(".gewaehlt")!.textContent).toContain("Tag 13");
    await fireEvent.focus(knoepfe[2]);
    expect(c.querySelector<HTMLElement>(".gewaehlt")!.textContent).toContain("07:42");
    expect(c.querySelector<HTMLElement>(".gewaehlt")!.textContent).toContain("+2 min");
    await fireEvent.pointerEnter(knoepfe[5]);
    expect(c.querySelector<HTMLElement>(".gewaehlt b")!.textContent).toBe("07:45");
    await fireEvent.click(knoepfe[0]);
    expect(c.querySelector<HTMLElement>(".gewaehlt b")!.textContent).toBe("07:40");
    expect(c.querySelector<HTMLElement>(".gewaehlt a")!.getAttribute("href")).toBe("/t0");
    expect(knoepfe[0].getAttribute("aria-label")).toBe("Tag 1: 07:40, +0 min");
  });

  it("wechselt erst über `eng` Tagen zur Reihe", () => {
    render(Tagestreifen, { tage: DREIZEHN.slice(0, 7) });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    cleanup();
    render(Tagestreifen, { tage: DREIZEHN.slice(0, 8) });
    expect(screen.getAllByRole("button")).toHaveLength(8);
  });
});
