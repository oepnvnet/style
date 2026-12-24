import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Regler from "./Regler.svelte";

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

afterEach(cleanup);

describe("Regler", () => {
  it("trägt Beschriftung, Bereich und Wert", () => {
    render(Regler, { children: text("Pünktlich bis"), wert: 5, min: 0, max: 15, schritt: 1 });
    const regler = screen.getByRole<HTMLInputElement>("slider", { name: "Pünktlich bis" });
    expect(regler.value).toBe("5");
    expect(regler.min).toBe("0");
    expect(regler.max).toBe("15");
    expect(regler.step).toBe("1");
  });

  it("setzt einen Wert über 100, wenn max es erlaubt", () => {
    render(Regler, { children: text("Halte"), wert: 150, min: 0, max: 200 });
    expect(screen.getByRole<HTMLInputElement>("slider", { name: "Halte" }).value).toBe("150");
  });

  it("meldet jede Bewegung als Zahl und schreibt sie in den gebundenen Wert", async () => {
    let wert = 5;
    const onwechsel = vi.fn();
    render(Regler, { props: { children: text("Pünktlich bis"), min: 0, max: 15, onwechsel, get wert() { return wert; }, set wert(v) { wert = v; } } });
    await fireEvent.input(screen.getByRole<HTMLInputElement>("slider"), { target: { value: "9" } });
    expect(onwechsel).toHaveBeenCalledExactlyOnceWith(9);
    expect(wert).toBe(9);
  });

  it("füllt die Bahn bis zum Wert", async () => {
    render(Regler, { children: text("Pünktlich bis"), wert: 5, min: 0, max: 20 });
    const regler = screen.getByRole<HTMLInputElement>("slider");
    expect(regler.style.getPropertyValue("--anteil")).toBe("0.25");
    await fireEvent.input(regler, { target: { value: "15" } });
    expect(regler.style.getPropertyValue("--anteil")).toBe("0.75");
  });

  it("ist gesperrt, wenn disabled gesetzt ist", () => {
    render(Regler, { children: text("Pünktlich bis"), disabled: true });
    expect(screen.getByRole<HTMLInputElement>("slider").disabled).toBe(true);
  });
});
