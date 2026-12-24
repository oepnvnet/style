import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/svelte";
import ZehnPunkte from "./ZehnPunkte.svelte";

const punkte = (bild: HTMLElement) => [...bild.querySelectorAll("i")];

describe("ZehnPunkte", () => {
  it("füllt so viele Punkte, wie der Anteil sagt, und nennt ihn", () => {
    render(ZehnPunkte, { von: 7 });
    const bild = screen.getByRole("img", { name: "7 von 10" });
    expect(punkte(bild)).toHaveLength(10);
    expect(punkte(bild).filter((p) => !p.classList.contains("leer"))).toHaveLength(7);
    expect(punkte(bild).slice(0, 7).every((p) => !p.classList.contains("leer"))).toBe(true);
  });

  it("bleibt zwischen 0 und 10", () => {
    render(ZehnPunkte, { von: 12 });
    render(ZehnPunkte, { von: -1 });
    expect(punkte(screen.getByRole("img", { name: "10 von 10" })).filter((p) => p.classList.contains("leer"))).toHaveLength(0);
    expect(punkte(screen.getByRole("img", { name: "0 von 10" })).filter((p) => p.classList.contains("leer"))).toHaveLength(10);
  });

  it("nimmt die Größe in Pixeln", () => {
    render(ZehnPunkte, { von: 9, groesse: 12 });
    expect(screen.getByRole("img", { name: "9 von 10" }).style.getPropertyValue("--g")).toBe("12px");
  });
});
