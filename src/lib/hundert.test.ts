import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/svelte";
import Entfernungsringe from "./Entfernungsringe.svelte";
import HundertPunkte from "./HundertPunkte.svelte";
import Vergleichssaeulen from "./Vergleichssaeulen.svelte";
import { vonHundert } from "./hundert.ts";

const SPIEL = { sonst: "auch ohne Spiel", mehr: "mehr am Spieltag", weniger: "weniger am Spieltag" };
const arten = (e: Element) => [...e.querySelectorAll("i")].reduce<Record<string, number>>((n, i) => {
  const a = ["sonst", "mehr", "weniger", "leer"].find((k) => i.classList.contains(k))!;
  return { ...n, [a]: (n[a] ?? 0) + 1 };
}, {});

describe("Mit und ohne", () => {
  it("rundet so, dass sonst und mehr zusammen die gezeigte Zahl ergeben", () => {
    // ungerundet wären es 4,8, also 5 mehr als 7: nicht die 13, die daneben steht
    expect(vonHundert({ mit: 12.5, ohne: 7.4 })).toEqual({ mit: 13, sonst: 7, mehr: 6, weniger: 0 });
    expect(vonHundert({ mit: 6, ohne: 8.7 })).toEqual({ mit: 6, sonst: 9, mehr: 0, weniger: 3 });
  });

  it("zählt hundert Punkte und sagt darunter, wie viele es je Sorte sind", () => {
    const { container } = render(HundertPunkte, { mit: 12.5, ohne: 7.7, worte: SPIEL });
    expect(arten(screen.getByRole("img", { name: "13 von 100 zu spät, sonst 8" }))).toEqual({ sonst: 8, mehr: 5, leer: 87 });
    expect(container.querySelector(".schluessel")!.textContent!.replace(/\s+/g, " ").trim()).toBe("8 auch ohne Spiel 5 mehr am Spieltag");
  });

  it("strichelt, was wegfällt, statt es gelb zu füllen", () => {
    render(HundertPunkte, { mit: 6, ohne: 8.7, worte: SPIEL });
    expect(arten(screen.getByRole("img", { name: "6 von 100 zu spät, sonst 9" }))).toEqual({ sonst: 6, weniger: 3, leer: 91 });
  });

  it("nennt je Säule den Schritt mit beiden Zahlen und hebt die höchste Zahl hervor", () => {
    render(Vergleichssaeulen, { name: "Zu spät je Stunde", worte: SPIEL, werte: [
      { name: "−1", voll: "Eine Stunde vor dem Anpfiff", mit: 17.3, ohne: 8.3 }, { name: "0", marke: "Anpfiff", mit: 6.9, ohne: 6.7 }, { name: "+1", mit: 5, ohne: 9 }, { name: "+3", mit: 17.4, ohne: 9.4 },
    ] });
    const bild = screen.getByRole("group", { name: "Zu spät je Stunde" });
    expect(within(bild).getAllByRole("img").map((s) => s.getAttribute("aria-label"))).toEqual([
      "Eine Stunde vor dem Anpfiff: 17 von 100 zu spät, sonst 8", "0: 7 von 100 zu spät, sonst genauso viele", "+1: 5 von 100 zu spät, sonst 9", "+3: 17 von 100 zu spät, sonst 9",
    ]);
    // gerundet stehen zwei Säulen auf 17: fett ist nur die, die wirklich höher ist
    expect([...bild.querySelectorAll("b")].map((b) => b.classList.contains("stark"))).toEqual([false, false, false, true]);
  });

  it("liest die Ringe von innen nach außen vor", () => {
    render(Entfernungsringe, { name: "Zu späte Busse", werte: [{ name: "0 bis 1 km", mit: 18.2, ohne: 7.4 }, { name: "1 bis 2 km", marke: "2 km", mit: 13.1, ohne: 8 }] });
    const bild = screen.getByRole("img", { name: "Zu späte Busse. 0 bis 1 km: 18 von 100 zu spät, sonst 7; 1 bis 2 km: 13 von 100 zu spät, sonst 8" });
    expect([...bild.querySelectorAll("text")].map((t) => t.textContent)).toEqual(["18", "13", "2 km"]);
  });
});
