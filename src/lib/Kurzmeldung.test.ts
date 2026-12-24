import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet, flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import Kurzmeldung from "./Kurzmeldung.svelte";

afterEach(cleanup);

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe("Kurzmeldung", () => {
  it("meldet sich als Status, mit Haken und Text", () => {
    render(Kurzmeldung, { children: text("Link kopiert") });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Link kopiert");
    expect(status.querySelector("svg")!.dataset.symbol).toBe("haken");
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
