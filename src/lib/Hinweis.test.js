import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Hinweis from "./Hinweis.svelte";
import { SYMBOLE } from "./symbole.js";

afterEach(cleanup);

const text = (t) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));
// So wie der Browser das Symbol aus symbole.js schreibt, damit der Vergleich nicht an /> und </path> hängt
const form = (name) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.innerHTML = SYMBOLE[name];
  return svg.innerHTML;
};
const symbolVon = (el) => el.querySelector("svg").innerHTML;

describe("Hinweis", () => {
  it("zur Sache: Info-Symbol, wird nicht laut gemeldet", () => {
    const { container } = render(Hinweis, { children: text("Für heute liegen Daten bis 14 Uhr vor.") });
    const hinweis = container.querySelector(".hinweis");
    expect(hinweis.textContent).toContain("Für heute liegen Daten bis 14 Uhr vor.");
    expect(hinweis.classList.contains("sache")).toBe(true);
    expect(symbolVon(hinweis)).toBe(form("info"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Vorsicht: Warnsymbol in der Farbe für zäh, ohne Alarm", () => {
    const { container } = render(Hinweis, { art: "vorsicht", children: text("Die Zahlen sind deshalb unsicher.") });
    const hinweis = container.querySelector(".hinweis");
    expect(hinweis.classList.contains("vorsicht")).toBe(true);
    expect(symbolVon(hinweis)).toBe(form("warnung"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ein Fehler wird vorgelesen und trägt das Warnsymbol", () => {
    render(Hinweis, { art: "fehler", children: text("Die Abfahrten ließen sich nicht laden, weil der Server nicht geantwortet hat.") });
    const alarm = screen.getByRole("alert");
    expect(alarm.textContent).toContain("weil der Server nicht geantwortet hat");
    expect(alarm.classList.contains("fehler")).toBe(true);
    expect(symbolVon(alarm)).toBe(form("warnung"));
  });
});
