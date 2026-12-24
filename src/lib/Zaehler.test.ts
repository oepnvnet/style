import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { tick } from "svelte";
import Zaehler from "./Zaehler.svelte";
import { band, drehung, naechster, rolle, stand, verwischung } from "./zaehler.ts";

afterEach(cleanup);

// Die gezeigte Zahl aus den Bändern: jedes ist um (Ziffer / 11) seiner Höhe nach oben geschoben
const gezeigt = (wurzel: HTMLElement | null) => Number([...wurzel!.querySelectorAll<HTMLElement>(".band")]
  .map((b) => Math.floor((-parseFloat(/translateY\((-?[\d.]+)%/.exec(b.style.transform)?.[1] ?? "0") * 11) / 100 + 1e-6) % 10).join(""));
const faecher = (wurzel: HTMLElement | null) => [...wurzel!.querySelectorAll<HTMLElement>(".fach")];

describe("zaehler.ts", () => {
  it("dreht wie ein Zählwerk: höhere Stellen nur, wenn alle darunter auf 9 stehen", () => {
    expect(drehung(1299.5, 4)).toEqual([1, 2.5, 9.5, 9.5]);
    expect(drehung(1234.25, 4)).toEqual([1, 2, 3, 4.25]);
  });

  it("geht nie zurück und holt ein Ziel weit voraus weich auf", () => {
    expect(naechster(5000, 4000, 100, 0.1)).toBe(5000); // weit voraus: steht
    expect(naechster(5000, 4950, 100, 0.1)).toBeGreaterThan(5000); // knapp voraus: läuft langsamer weiter
    expect(naechster(5000, 4950, 100, 0.1)).toBeLessThan(5010);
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
    const wurzel = container.querySelector<HTMLElement>(".zaehler");
    await tick();
    expect(gezeigt(wurzel)).toBe(4234651177);
    expect(faecher(wurzel)).toHaveLength(10);
    expect(wurzel!.querySelectorAll<HTMLElement>(".punkt")).toHaveLength(3);
    const breite = wurzel!.querySelector<HTMLElement>(".ziffern")!.style.getPropertyValue("--fach");
    expect(breite).toMatch(/em$/);

    await rerender({ wert: 4234651999, rate: 0 });
    await new Promise((r) => setTimeout(r, 3500)); // holt die größere Messung weich ein
    expect(gezeigt(wurzel)).toBe(4234651999);
    expect(faecher(wurzel)).toHaveLength(10);
    expect(wurzel!.querySelector<HTMLElement>(".ziffern")!.style.getPropertyValue("--fach")).toBe(breite);

    // Eine kleinere Messung lässt die Zahl stehen
    await rerender({ wert: 4234000000, rate: 0 });
    await new Promise((r) => setTimeout(r, 60));
    expect(gezeigt(wurzel)).toBe(4234651999);

  });

  it("wird mit einer Stelle mehr um ein Fach breiter", async () => {
    const { container, rerender } = render(Zaehler, { wert: 9999999999, rate: 0 });
    const wurzel = container.querySelector<HTMLElement>(".zaehler");
    await tick();
    expect(faecher(wurzel)).toHaveLength(10);
    await rerender({ wert: 10000000000, rate: 0 });
    await new Promise((r) => setTimeout(r, 400));
    expect(faecher(wurzel)).toHaveLength(11);
    expect(wurzel!.querySelectorAll<HTMLElement>(".punkt")).toHaveLength(3);
  });

  it("sagt Vorlesern die Zahl als Text", () => {
    const { container } = render(Zaehler, { wert: 4234651177, rate: 253 });
    const ansage = container.querySelector<HTMLElement>("[aria-live=polite]");
    expect(ansage!.textContent).toBe("4.234.651.177");
    expect(container.querySelector<HTMLElement>(".ziffern")!.getAttribute("aria-hidden")).toBe("true");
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

describe("Takt der Messungen", () => {
  // Wie das Bild im Zähler: jedes Bild rückt den gezeigten Wert mit naechster zum Stand der letzten Messung vor
  type Reihe = [number, number][];
  function lauf(messungen: { wert: number; rate: number; zeit: number }[], ende: number, pausen: Reihe = []) {
    const takt = 60_000, bild = 1000 / 60;
    let gezeigt = messungen[0].wert, basis = messungen[0], letzte: number | null = 0;
    const reihe: Reihe = [];
    for (let t = 0; t <= ende; t += bild) {
      const m = messungen.findLast((x) => x.zeit <= t)!;
      if (m !== basis) basis = m;
      // Reiter im Hintergrund: kein Bild; danach beginnt der Zähler wie nach visibilitychange mit dt = 0
      if (pausen.some(([a, b]) => t > a && t < b)) { letzte = null; continue; }
      const dt = letzte === null ? 0 : Math.min((t - letzte) / 1000, 0.1);
      letzte = t;
      gezeigt = naechster(gezeigt, stand(basis.wert, basis.rate, basis.zeit, t, takt), basis.rate, dt);
      reihe.push([t, gezeigt]);
    }
    return reihe;
  }
  const steigt = (reihe: Reihe) => reihe.every(([, v], i) => i === 0 || v >= reihe[i - 1][1]);

  it("läuft bis zum erwarteten Stand, wartet dort auf eine späte Messung und geht nie zurück", () => {
    // 100 je Sekunde; die zweite Messung kommt 15 s zu spät und liegt unter dem, was der Zähler schon zeigt
    const reihe = lauf([{ wert: 1000, rate: 100, zeit: 0 }, { wert: 6500, rate: 100, zeit: 75_000 }, { wert: 15_000, rate: 100, zeit: 140_000 }], 160_000);
    expect(steigt(reihe)).toBe(true);
    const bei = (s: number) => reihe.findLast(([t]) => t <= s * 1000)![1];
    expect(bei(30)).toBeCloseTo(4000, -1);
    expect(Math.max(...reihe.filter(([t]) => t < 75_000).map(([, v]) => v))).toBeLessThanOrEqual(7000);
    expect(bei(60)).toBeGreaterThan(6950);
    expect(bei(74)).toBe(7000);
    // Die kleinere Messung holt ihn erst ein, dann zählt er weiter
    expect(bei(77)).toBeLessThan(7000 + 100);
    expect(bei(100)).toBeCloseTo(6500 + 2500, -2);
    // Eine größere Messung holt er weich ein, ohne Sprung
    const sprung = Math.max(...reihe.slice(1).map(([, v], i) => v - reihe[i][1]));
    expect(sprung).toBeLessThan(400);
  });

  it("nach Minuten im Hintergrund holt er weich auf und geht nie zurück", () => {
    const reihe = lauf([{ wert: 1000, rate: 100, zeit: 0 }, { wert: 6900, rate: 100, zeit: 60_000 }, { wert: 30_000, rate: 100, zeit: 300_000 }], 320_000, [[20_000, 310_000]]);
    expect(steigt(reihe)).toBe(true);
    const danach = reihe.filter(([t]) => t >= 310_000);
    expect(danach[1][1] - danach[0][1]).toBeLessThan(2000); // kein Sprung: er holt die 27.000 in gut einer Sekunde auf
    expect(danach.at(-1)![1]).toBeGreaterThan(30_000);
  });

  it("ein schnelles Band dreht in kleinen Schritten vorwärts, nie scheinbar zurück", () => {
    // 380 je Sekunde: die Einer drehen 6,3 Ziffern je Bild weiter
    let lage = 0;
    for (let i = 1; i < 120; i++) {
      const ziel = drehung(1000 + (380 * i) / 60, 4)[3];
      const neu = band(lage, ziel, 1 / 60, 380, 0.12, 12);
      const schritt = (((neu.lage - lage) % 10) + 10) % 10;
      expect(schritt).toBeGreaterThan(0);
      expect(schritt).toBeLessThan(1);
      expect(neu.tempo).toBeGreaterThanOrEqual(6); // ganz unscharf
      lage = neu.lage;
    }
  });
});
