import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Hinweis from "./Hinweis.svelte";

afterEach(cleanup);

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));
const symbolVon = (el: HTMLElement | null) => el!.querySelector("svg")!.dataset.symbol;

describe("Hinweis", () => {
  it("zur Sache: Info-Symbol, wird nicht laut gemeldet", () => {
    const { container } = render(Hinweis, { children: text("Für heute liegen Daten bis 14 Uhr vor.") });
    const hinweis = container.querySelector<HTMLElement>(".hinweis");
    expect(hinweis!.textContent).toContain("Für heute liegen Daten bis 14 Uhr vor.");
    expect(hinweis!.classList.contains("sache")).toBe(true);
    expect(symbolVon(hinweis)).toBe("info");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Vorsicht: Warnsymbol in der Farbe für zäh, ohne Alarm", () => {
    const { container } = render(Hinweis, { art: "vorsicht", children: text("Die Zahlen sind deshalb unsicher.") });
    const hinweis = container.querySelector<HTMLElement>(".hinweis");
    expect(hinweis!.classList.contains("vorsicht")).toBe(true);
    expect(symbolVon(hinweis)).toBe("warnung");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ein Fehler wird vorgelesen und trägt das Warnsymbol", () => {
    render(Hinweis, { art: "fehler", children: text("Die Abfahrten ließen sich nicht laden, weil der Server nicht geantwortet hat.") });
    const alarm = screen.getByRole("alert");
    expect(alarm.textContent).toContain("weil der Server nicht geantwortet hat");
    expect(alarm.classList.contains("fehler")).toBe(true);
    expect(symbolVon(alarm)).toBe("warnung");
  });
});
