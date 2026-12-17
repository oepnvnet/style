import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet, flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import Kurzmeldung from "./Kurzmeldung.svelte";
import { SYMBOLE } from "./symbole.js";

afterEach(cleanup);

const text = (t) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

// So wie der Browser das Symbol aus symbole.js schreibt, damit der Vergleich nicht an /> und </path> hängt
const form = (name) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.innerHTML = SYMBOLE[name];
  return svg.innerHTML;
};

describe("Kurzmeldung", () => {
  it("meldet sich als Status, mit Haken und Text", () => {
    render(Kurzmeldung, { children: text("Link kopiert") });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Link kopiert");
    expect(status.querySelector("svg").innerHTML).toBe(form("haken"));
  });

  it("die Statusregion bleibt, nur der Inhalt kommt und geht mit sichtbar", () => {
    const stand = new SvelteMap([["sichtbar", false]]);
    render(Kurzmeldung, { props: { children: text("Link kopiert"), get sichtbar() { return stand.get("sichtbar"); } } });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    stand.set("sichtbar", true);
    flushSync();
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("Link kopiert");
    stand.set("sichtbar", false);
    flushSync();
    expect(status.textContent).toBe("");
  });
});
