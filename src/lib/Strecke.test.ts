import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import Strecke from "./Strecke.svelte";
import { UNTERWEGS, art, dauer, lage } from "./strecke.ts";

afterEach(cleanup);

describe("strecke.ts", () => {
  it("fährt bei einem fertigen Schritt zum nächsten Halt, sanft an und sanft hinein", () => {
    const f = { von: 0, ziel: 1, gesamt: 13 }, d = dauer(0, 1);
    expect(lage(f, 0)).toBe(0);
    expect(lage(f, d * 0.1)).toBeLessThan(0.02); // fährt langsam an
    expect(lage(f, d * 0.5)).toBeCloseTo(0.5, 5);
    expect(1 - lage(f, d * 0.9)).toBeLessThan(0.02); // rollt langsam ein
    expect(lage(f, d)).toBe(1);
  });

  it("ist unterwegs, solange ein Schritt läuft, aber nie weiter als gemeldet", () => {
    const f = { von: 1, ziel: 1, gesamt: 13 };
    const reihe = [0, 0.5, 1, 3, 10, 60, 600].map((t) => lage(f, t));
    expect(reihe[1]).toBeGreaterThan(1); // bewegt sich schon nach einer halben Sekunde
    reihe.forEach((x, i) => i && expect(x).toBeGreaterThanOrEqual(reihe[i - 1]));
    expect(Math.max(...reihe)).toBeLessThanOrEqual(1 + UNTERWEGS);
    expect(Math.max(...reihe)).toBeLessThan(2);
  });

  it("fährt aus der Fahrt heraus weiter zum gemeldeten Halt, ohne zurückzusetzen", () => {
    const mitten = lage({ von: 3, ziel: 3, gesamt: 13 }, 4);
    const f = { von: mitten, ziel: 5, gesamt: 13 };
    expect(lage(f, 0)).toBe(mitten);
    expect(lage(f, 0.05)).toBeGreaterThan(mitten);
    expect(lage(f, dauer(mitten, 5))).toBe(5);
  });

  it("bleibt am letzten Halt stehen und steht bei reduzierter Bewegung gleich am gemeldeten Halt", () => {
    expect(lage({ von: 13, ziel: 13, gesamt: 13 }, 30)).toBe(13);
    expect(lage({ von: 2, ziel: 4, gesamt: 13 }, 0, true)).toBe(4);
    expect(lage({ von: 4, ziel: 4, gesamt: 13 }, 30, true)).toBe(4);
  });

  it("zeichnet Striche statt Ringe, wenn es eng wird", () => {
    expect(art(1000, 13)).toBe("ringe");
    expect(art(328, 13)).toBe("ringe");
    expect(art(300, 13)).toBe("striche");
    expect(art(2000, 60)).toBe("striche");
  });
});

describe("Strecke", () => {
  it("zeigt die Halte und wie viele fertig sind", async () => {
    const { container, rerender } = render(Strecke, { gesamt: 13, fertig: 1, name: "Werktage nachfahren" });
    const balken = screen.getByRole("progressbar", { name: "Werktage nachfahren" });
    expect(balken.getAttribute("aria-valuemax")).toBe("13");
    expect(balken.getAttribute("aria-valuenow")).toBe("1");
    expect(container.querySelectorAll<HTMLElement>(".halt")).toHaveLength(13);
    expect(container.querySelectorAll<HTMLElement>(".halt.vorbei")).toHaveLength(1);
    await rerender({ gesamt: 13, fertig: 5 });
    await tick();
    expect(balken.getAttribute("aria-valuenow")).toBe("5");
    expect(container.querySelectorAll<HTMLElement>(".halt.vorbei")).toHaveLength(5);
  });

  it("meldet erst nach der Ankunft am letzten Halt, dass die Fahrt zu Ende ist", async () => {
    let zuEnde = 0;
    const { rerender } = render(Strecke, { gesamt: 3, fertig: 2, onziel: () => zuEnde++ });
    await new Promise((r) => setTimeout(r, 300));
    expect(zuEnde).toBe(0);
    await rerender({ gesamt: 3, fertig: 3, onziel: () => zuEnde++ });
    await new Promise((r) => setTimeout(r, 300));
    expect(zuEnde).toBe(0); // noch unterwegs
    await new Promise((r) => setTimeout(r, 1200));
    expect(zuEnde).toBe(1);
  });
});
