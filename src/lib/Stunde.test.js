import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import Stunde from "./Stunde.svelte";

describe("Stunde", () => {
  it("zeigt die Stunde und sagt Vorlesern die Uhr dazu", () => {
    const { container } = render(Stunde, { stunde: 14 });
    const scheibe = container.querySelector(".stunde");
    expect(scheibe.textContent).toBe("14 Uhr");
    expect(scheibe.querySelector(".still").textContent).toBe(" Uhr");
    expect(scheibe.classList.contains("klein")).toBe(false);
  });

  it("wird für Telefone klein", () => {
    const { container } = render(Stunde, { stunde: 7, klein: true });
    expect(container.querySelector(".stunde").classList.contains("klein")).toBe(true);
  });
});
