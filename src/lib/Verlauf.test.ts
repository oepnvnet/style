import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import Verlauf from "./Verlauf.svelte";
import { achse, marken, zeitName } from "./verlauf.ts";

afterEach(cleanup);

const tage = (von: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(von + "T12:00:00Z") + i * 864e5).toISOString().slice(0, 10));
const P = String.fromCharCode(160) + "%";

describe("verlauf.ts", () => {
  it("nennt Tage mit Wochentag und Stunden mit Uhrzeit", () => {
    expect(zeitName("2026-12-16")).toBe("Mi, 16. Dezember");
    expect(zeitName("2026-12-16 08")).toBe("16. Dezember, 8 Uhr");
  });

  it("beschriftet so dicht, wie Platz ist: jeden Tag, Montage oder Monatsanfänge", () => {
    const z = tage("2026-12-01", 14);
    expect(marken(z, 14 * 50).map((m) => m.text)).toHaveLength(14);
    expect(marken(z, 14 * 10).map((m) => m.text)).toEqual(["7.12.", "14.12."]); // Montage
    const jahr = tage("2026-01-01", 365);
    expect(marken(jahr, 600).map((m) => m.text)).toEqual(["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]);
    expect(marken(jahr, 200).map((m) => m.text)).toEqual(["Jan", "Apr", "Jul", "Okt"]);
  });

  it("beschriftet Stunden in Schritten und Mitternacht nur beim Tageswechsel mit dem Tag", () => {
    const z = Array.from({ length: 24 }, (_, i) => { const h = (14 + i) % 24; return `2026-12-${i + 14 < 24 ? 16 : 17} ${String(h).padStart(2, "0")}`; });
    expect(marken(z, 24 * 8).map((m) => m.text)).toEqual(["18", "17.12.", "6", "12"]);
    const einTag = Array.from({ length: 24 }, (_, h) => `2026-12-16 ${String(h).padStart(2, "0")}`);
    expect(marken(einTag, 24 * 8).map((m) => m.text)).toEqual(["0", "6", "12", "18"]);
  });

  it("kennt Stunden ohne Tag", () => {
    expect(zeitName("08")).toBe("8 Uhr");
    const z = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
    expect(marken(z, 24 * 8).map((m) => m.text)).toEqual(["0", "6", "12", "18"]);
  });

  it("legt die Achse immer ab 0 an: zu spät bis zur kleinsten runden Grenze, Werte bis zum größten Wert", () => {
    expect(achse([9, 15], "anteil")).toEqual({ unten: 0, oben: 20 });
    expect(achse([9, 36.5], "anteil")).toEqual({ unten: 0, oben: 40 });
    expect(achse([2], "anteil")).toEqual({ unten: 0, oben: 10 });
    expect(achse([70], "anteil")).toEqual({ unten: 0, oben: 80 });
    expect(achse([2, 7.5], "wert")).toEqual({ unten: 0, oben: 7.5 });
    expect(achse([], "wert")).toEqual({ unten: 0, oben: 1 });
  });
});

describe("Verlauf", () => {
  it("zeichnet je Tag den Teil, der zu spät kam, ab 0 %, färbt nach der Stufe der Pünktlichkeit, ohne schwebende Zahlen", () => {
    const werte = [{ zeit: "2026-12-14", wert: 92 }, { zeit: "2026-12-15", wert: 80 }, { zeit: "2026-12-16", wert: null }];
    const { container } = render(Verlauf, { werte });
    const s = [...container.querySelectorAll<HTMLElement>(".spalte")];
    expect(s.map((x) => x.getAttribute("aria-label"))).toEqual([`Mo, 14. Dezember: 8${P} zu spät`, `Di, 15. Dezember: 20${P} zu spät`, "Mi, 16. Dezember: keine Daten"]);
    expect(s[0].querySelector<HTMLElement>(".saeule")!.classList.contains("gut")).toBe(true);
    expect(s[1].querySelector<HTMLElement>(".saeule")!.classList.contains("schlecht")).toBe(true);
    expect(s[2].querySelector<HTMLElement>(".ohne")).not.toBeNull();
    expect(container.querySelector("em")).toBeNull();
    // 8 % und 20 % zu spät: die Achse reicht bis 20 %, der schlechtere Tag ist die volle Säule
    expect(s[0].querySelector<HTMLElement>(".saeule")!.style.getPropertyValue("--hoehe")).toBe("40%");
    expect(s[1].querySelector<HTMLElement>(".saeule")!.style.getPropertyValue("--hoehe")).toBe("100%");
    expect([...container.querySelectorAll<HTMLElement>(".achse span")].map((x) => x.textContent)).toEqual([`20${P}zu spät`, `10${P}`, `0${P}`]);
  });

  it("zeigt Werte grau von 0 an, ohne Farben-Zeile", () => {
    const werte = [{ zeit: "2026-12-14", wert: 2 }, { zeit: "2026-12-15", wert: 8, text: "8 min" }];
    const { container } = render(Verlauf, { werte, art: "wert" });
    const s = [...container.querySelectorAll<HTMLElement>(".saeule")];
    expect(s.map((x) => x.style.getPropertyValue("--hoehe"))).toEqual(["25%", "100%"]);
    expect(s.some((x) => ["gut", "zaeh", "schlecht"].some((k) => x.classList.contains(k)))).toBe(false);
    expect(container.querySelector("em")).toBeNull();
  });

  it("macht Säulen zu Verweisen oder Knöpfen und meldet die Wahl", async () => {
    const onwahl = vi.fn();
    const werte = [{ zeit: "2026-12-14", wert: 90 }, { zeit: "2026-12-15", wert: 95 }];
    render(Verlauf, { werte, onwahl, gewaehlt: "2026-12-15" });
    const knoepfe = screen.getAllByRole("button");
    expect(knoepfe.map((k) => k.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
    await fireEvent.click(knoepfe[0]);
    expect(onwahl).toHaveBeenCalledWith(werte[0]);
    cleanup();
    render(Verlauf, { werte: werte.map((w) => ({ ...w, href: `/?tag=${w.zeit}` })) });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/?tag=2026-12-14", "/?tag=2026-12-15"]);
  });

  it("sagt, wenn es noch keine Daten gibt", () => {
    render(Verlauf, { werte: [{ zeit: "2026-12-14", wert: null }, { zeit: "2026-12-15", wert: null }] });
    expect(screen.getByText("Keine Daten")).toBeTruthy();
  });

  it("zeichnet einen ausgefallenen Tag gestreift statt als Säule bis 100 % und sagt, was das heißt", () => {
    const { container } = render(Verlauf, { werte: [{ zeit: "2026-12-14", wert: 92, zusatz: "2 von 9 Halten fielen aus" }, { zeit: "2026-12-15", wert: 0, ausfall: true }] });
    expect(container.querySelector(".achse")!.textContent).toContain("10");
    expect([...container.querySelectorAll(".spalte")].map((s) => s.getAttribute("title"))).toEqual([expect.stringMatching(/zu spät, 2 von 9 Halten fielen aus$/), "Di, 15. Dezember: fiel aus"]);
    expect(container.querySelectorAll(".saeulen .ausfall")).toHaveLength(1);
    expect(container.querySelector(".erklaert")!.textContent).toBe("fiel aus");
  });
});
