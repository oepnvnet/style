import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import Geruest from "./Geruest.svelte";

afterEach(cleanup);

describe("Geruest", () => {
  it("zeigt so viele Zeilen wie verlangt, die letzte kurz, und ist für Vorleser unsichtbar", () => {
    const { container } = render(Geruest, { zeilen: 4 });
    const geruest = container.querySelector<HTMLElement>(".geruest");
    expect(geruest!.getAttribute("aria-hidden")).toBe("true");
    const zeilen = [...geruest!.querySelectorAll("i")];
    expect(zeilen).toHaveLength(4);
    expect(zeilen.at(-1)!.style.width).toBe("52%");
    expect(geruest!.querySelector<HTMLElement>(".kopf")).toBeNull();
  });

  it("mit kopf kommt eine Überschriftzeile davor", () => {
    const { container } = render(Geruest, { zeilen: 2, kopf: true });
    const zeilen = [...container.querySelectorAll<HTMLElement>(".geruest i")];
    expect(zeilen).toHaveLength(3);
    expect(zeilen[0].classList.contains("kopf")).toBe(true);
  });
});
