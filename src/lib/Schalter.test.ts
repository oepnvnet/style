import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Schalter from "./Schalter.svelte";

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

afterEach(cleanup);

describe("Schalter", () => {
  it("ist ein Schalter mit Namen und Zustand", () => {
    render(Schalter, { children: text("Busse zeigen") });
    const schalter = screen.getByRole("switch", { name: "Busse zeigen" });
    expect(schalter.getAttribute("aria-checked")).toBe("false");
  });

  it("schaltet per Klick um und meldet den neuen Zustand", async () => {
    const onwechsel = vi.fn();
    render(Schalter, { children: text("Fernverkehr zeigen"), an: true, onwechsel });
    const schalter = screen.getByRole("switch", { name: "Fernverkehr zeigen" });
    await fireEvent.click(schalter);
    expect(schalter.getAttribute("aria-checked")).toBe("false");
    await fireEvent.click(schalter);
    expect(schalter.getAttribute("aria-checked")).toBe("true");
    expect(onwechsel.mock.calls).toEqual([[false], [true]]);
  });

  it("bleibt gesperrt, wie er ist", () => {
    const onwechsel = vi.fn();
    render(Schalter, { children: text("Fähren zeigen"), disabled: true, onwechsel });
    const schalter = screen.getByRole("switch", { name: "Fähren zeigen" });
    schalter.click();
    expect(schalter.getAttribute("aria-checked")).toBe("false");
    expect(onwechsel).not.toHaveBeenCalled();
  });

  it("schreibt den Zustand in den gebundenen Wert", async () => {
    let an = false;
    render(Schalter, { props: { children: text("Busse zeigen"), get an() { return an; }, set an(v) { an = v; } } });
    await fireEvent.click(screen.getByRole("switch", { name: "Busse zeigen" }));
    expect(an).toBe(true);
  });
});
