import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import Stunde from "./Stunde.svelte";

describe("Stunde", () => {
  it("zeigt die Stunde und sagt Vorlesern die Uhr dazu", () => {
    const { container } = render(Stunde, { stunde: 14 });
    const scheibe = container.querySelector<HTMLElement>(".stunde");
    expect(scheibe!.textContent).toBe("14 Uhr");
    expect(scheibe!.querySelector<HTMLElement>(".still")!.textContent).toBe(" Uhr");
    expect(scheibe!.classList.contains("klein")).toBe(false);
  });

  it("zeigt die Stunde am Zifferblatt: 18 Uhr unten, 0 und 12 Uhr oben", () => {
    const zeiger = (stunde: number) => render(Stunde, { stunde }).container.querySelector<HTMLElement>(".zeiger")!.getAttribute("transform");
    expect(zeiger(18)).toBe("rotate(180 32 32)");
    expect(zeiger(3)).toBe("rotate(90 32 32)");
    expect(zeiger(0)).toBe("rotate(0 32 32)");
    expect(zeiger(12)).toBe("rotate(0 32 32)");
  });

  it("zeichnet elf leise Striche und einen Zeiger, vor Vorlesern verborgen", () => {
    const { container } = render(Stunde, { stunde: 14 });
    expect(container.querySelectorAll<HTMLElement>(".strich").length).toBe(11);
    expect(container.querySelectorAll<HTMLElement>(".zeiger").length).toBe(1);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("wird für Telefone klein", () => {
    const { container } = render(Stunde, { stunde: 7, klein: true });
    expect(container.querySelector<HTMLElement>(".stunde")!.classList.contains("klein")).toBe(true);
  });
});
