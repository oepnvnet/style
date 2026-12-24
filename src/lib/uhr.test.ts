// @vitest-environment node
import { describe, expect, it } from "vitest";
import { RUNDE_S, SCHRITT_S, sekundenWinkel, zeiger } from "./uhr.ts";

// 14:30 UTC ist im Dezember 15:30 in Deutschland
const um = (s: number) => zeiger(new Date(Date.UTC(2026, 11, 17, 14, 30) + s * 1000));
const nah = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe("Bahnhofsuhr", () => {
  it("der Sekundenzeiger braucht 58 Sekunden für die Runde", () => {
    expect(RUNDE_S).toBe(58);
    nah(sekundenWinkel(29), (29 / 58) * 360);
    nah(sekundenWinkel(14.5), 90);
    nah(sekundenWinkel(43.5), 270);
  });

  it("steht zwischen zwei Takten still und geht in Schritten zu 6 Grad", () => {
    // Zwischen dem Takt bei 29,0 s und dem nächsten bei 29,97 s bleibt er stehen
    nah(sekundenWinkel(29.2), 180);
    nah(sekundenWinkel(29.8), 180);
    const mitten = sekundenWinkel(29 + 58 / 60 - SCHRITT_S / 2);
    expect(mitten).toBeGreaterThan(180);
    expect(mitten).toBeLessThan(186);
    nah(sekundenWinkel(29 + 58 / 60), 186);
    // Jeder Winkel, den er hält, ist ein Vielfaches von 6
    for (let s = 0; s < 58; s += 0.37) {
      const w = sekundenWinkel(s, true);
      nah(w % 6, 0);
    }
  });

  it("wartet von 58 bis 59,99 Sekunden oben", () => {
    for (const s of [58, 58.5, 59, 59.5, 59.99]) expect(sekundenWinkel(s)).toBe(0);
    expect(um(59.99).sekunde).toBe(0);
    expect(sekundenWinkel(57.5)).toBeGreaterThan(348);
  });

  it("der Minutenzeiger steht in der Minute still und springt zur vollen Minute um 6 Grad", () => {
    expect(um(0.5).minute).toBe(180);
    expect(um(29).minute).toBe(180);
    expect(um(59.99).minute).toBe(180);
    expect(um(60.5).minute).toBe(186);
    // Während des Sprungs ist er auf dem Weg und schwingt ein wenig über
    const weg = [0.03, 0.06, 0.1, 0.15, 0.2, 0.25].map((s) => um(60 + s).minute);
    expect(weg[0]).toBeGreaterThan(180);
    expect(Math.max(...weg)).toBeGreaterThan(186);
    expect(Math.max(...weg)).toBeLessThan(187);
  });

  it("der Stundenzeiger rückt mit dem Minutenzeiger", () => {
    expect(um(30).stunde).toBe(105);
    expect(um(60.5).stunde).toBe(105.5);
  });

  it("bei reduzierter Bewegung springen die Zeiger ohne Weg", () => {
    const z = zeiger(new Date(Date.UTC(2026, 11, 17, 14, 31) + 100), true);
    expect(z.minute).toBe(186);
    expect(sekundenWinkel(29 + 58 / 60 - SCHRITT_S / 2, true)).toBe(180);
  });

  it("zeigt deutsche Zeit, auch im Sommer und um Mitternacht", () => {
    expect(um(0).text).toBe("15:30");
    expect(zeiger(new Date("2026-06-17T22:05:30.000Z")).text).toBe("00:05");
    const zwoelf = zeiger(new Date("2026-12-17T23:00:00.030Z")); // 0:00, mitten im Sprung von 23:59
    expect(zwoelf.minute).toBeGreaterThan(354);
    expect(zwoelf.stunde).toBeGreaterThan(359);
  });
});
