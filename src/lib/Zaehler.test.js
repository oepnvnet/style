import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { tick } from "svelte";
import Zaehler from "./Zaehler.svelte";
import { drehung, naechster, rolle, verwischung } from "./zaehler.js";

afterEach(cleanup);

// Die gezeigte Zahl aus den Bändern: jedes ist um (Ziffer / 11) seiner Höhe nach oben geschoben
const gezeigt = (wurzel) => Number([...wurzel.querySelectorAll(".band")]
  .map((b) => Math.floor((-parseFloat(/translateY\((-?[\d.]+)%/.exec(b.style.transform)?.[1] ?? "0") * 11) / 100 + 1e-6) % 10).join(""));
const faecher = (wurzel) => [...wurzel.querySelectorAll(".fach")];

describe("zaehler.js", () => {
  it("dreht wie ein Zählwerk: höhere Stellen nur, wenn alle darunter auf 9 stehen", () => {
    expect(drehung(1299.5, 4)).toEqual([1, 2.5, 9.5, 9.5]);
    expect(drehung(1234.25, 4)).toEqual([1, 2, 3, 4.25]);
  });

  it("geht nie zurück und holt ein Ziel weit voraus weich auf", () => {
    expect(naechster(5000, 4000, 100, 0.1)).toBeGreaterThan(5000);
    expect(naechster(5000, 4000, 0, 0.1)).toBe(5000);
    const weich = naechster(1000, 2000, 10, 0.016);
    expect(weich).toBeGreaterThan(1000);
    expect(weich).toBeLessThan(1200);
    expect(naechster(1000, 1001, 100, 0.016)).toBe(1001);
  });
});

describe("Zaehler", () => {
  it("behält Fächer und Breite, wenn sich die Zahl ändert, und geht nie zurück", async () => {
    const { container, rerender } = render(Zaehler, { wert: 4234651177, rate: 0 });
    const wurzel = container.querySelector(".zaehler");
    await tick();
    expect(gezeigt(wurzel)).toBe(4234651177);
    expect(faecher(wurzel)).toHaveLength(10);
    expect(wurzel.querySelectorAll(".punkt")).toHaveLength(3);
    const breite = wurzel.querySelector(".ziffern").style.getPropertyValue("--fach");
    expect(breite).toMatch(/em$/);

    await rerender({ wert: 4234651999, rate: 0 });
    await tick();
    expect(gezeigt(wurzel)).toBe(4234651999);
    expect(faecher(wurzel)).toHaveLength(10);
    expect(wurzel.querySelector(".ziffern").style.getPropertyValue("--fach")).toBe(breite);

    // Eine kleinere Messung lässt die Zahl stehen
    await rerender({ wert: 4234000000, rate: 0 });
    await new Promise((r) => setTimeout(r, 60));
    expect(gezeigt(wurzel)).toBe(4234651999);

    // Mit einer Stelle mehr wird er breiter
    await rerender({ wert: 10000000000, rate: 0 });
    await tick();
    await tick();
    expect(faecher(wurzel)).toHaveLength(11);
    expect(wurzel.querySelectorAll(".punkt")).toHaveLength(3);
  });

  it("sagt Vorlesern die Zahl als Text", () => {
    const { container } = render(Zaehler, { wert: 4234651177, rate: 253 });
    const ansage = container.querySelector("[aria-live=polite]");
    expect(ansage.textContent).toBe("4.234.651.177");
    expect(container.querySelector(".ziffern").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("rollende Ziffer", () => {
  it("rollt vorwärts über die 0 und kommt an, ohne je zurückzugehen", () => {
    let lage = 9, schritte = 0;
    const gesehen = [];
    while (lage !== 0 && schritte++ < 200) { lage = rolle(lage, 0, 1 / 60, 0.12).lage; gesehen.push(lage); }
    expect(lage).toBe(0);
    // erst über 9,x, dann 0: kein Wert zwischen 1 und 8 dazwischen
    expect(gesehen.every((x) => x >= 9 || x === 0)).toBe(true);
    expect(schritte).toBeLessThan(80); // gut eine Sekunde bei 60 Bildern
  });

  it("verwischt, solange sie rollt, und steht scharf, wenn sie angekommen ist", () => {
    const { tempo } = rolle(3, 4, 1 / 60, 0.12);
    expect(verwischung(tempo, 10)).toBeGreaterThan(5);
    expect(verwischung(rolle(4, 4, 1 / 60, 0.12).tempo, 10)).toBe(0);
    expect(verwischung(700, 10)).toBe(10);
  });
});

