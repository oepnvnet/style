import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Haken from "./Haken.svelte";

const text = (t) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

afterEach(cleanup);

describe("Haken", () => {
  it("ist ein Kästchen, das die Beschriftung als Namen trägt", () => {
    render(Haken, { children: text("S-Bahn") });
    expect(screen.getByRole("checkbox", { name: "S-Bahn" }).checked).toBe(false);
  });

  it("zeigt den Zustand an, der Haken ist das Lucide-Symbol direkt hinter dem Kästchen", () => {
    render(Haken, { children: text("ICE und IC"), an: true });
    const kaestchen = screen.getByRole("checkbox", { name: "ICE und IC" });
    expect(kaestchen.checked).toBe(true);
    expect(kaestchen.nextElementSibling.dataset.symbol).toBe("haken");
  });

  it("hakt per Klick auf die Beschriftung an und schreibt in den gebundenen Wert", async () => {
    let an = false;
    const onchange = vi.fn();
    render(Haken, { props: { children: text("Regionalverkehr"), onchange, get an() { return an; }, set an(v) { an = v; } } });
    await fireEvent.click(screen.getByText("Regionalverkehr"));
    expect(an).toBe(true);
    expect(onchange).toHaveBeenCalledTimes(1);
    await fireEvent.click(screen.getByRole("checkbox", { name: "Regionalverkehr" }));
    expect(an).toBe(false);
  });

  it("bleibt gesperrt, wie er ist", () => {
    let an = false;
    render(Haken, { props: { children: text("Fernbusse"), disabled: true, get an() { return an; }, set an(v) { an = v; } } });
    const kaestchen = screen.getByRole("checkbox", { name: "Fernbusse" });
    kaestchen.click();
    expect(kaestchen.checked).toBe(false);
    expect(an).toBe(false);
  });
});
