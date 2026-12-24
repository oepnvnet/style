import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Leer from "./Leer.svelte";

afterEach(cleanup);

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe("Leer", () => {
  it("sagt, was fehlt, dazu den leiseren Satz und die Aktion", async () => {
    const weiter = vi.fn();
    const aktion = createRawSnippet(() => ({
      render: () => `<button>Zum 6. Oktober</button>`,
      setup: (knopf) => { knopf.addEventListener("click", weiter); },
    }));
    const { container } = render(Leer, { titel: "Für den 3. Oktober gibt es keine Aufzeichnung.", children: text("oepnv.net zeichnet seit dem 6. Oktober 2026 auf."), aktion });
    expect(container.querySelector<HTMLElement>(".titel")!.textContent).toBe("Für den 3. Oktober gibt es keine Aufzeichnung.");
    expect(container.querySelector<HTMLElement>(".text")!.textContent).toBe("oepnv.net zeichnet seit dem 6. Oktober 2026 auf.");
    await fireEvent.click(screen.getByRole("button", { name: "Zum 6. Oktober" }));
    expect(weiter).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("als Fehler wird der Bereich vorgelesen", () => {
    render(Leer, { fehler: true, titel: "Die Seite ließ sich nicht laden, weil die Verbindung abgebrochen ist." });
    expect(screen.getByRole("alert").textContent).toContain("weil die Verbindung abgebrochen ist");
  });

  it("ohne Satz und Aktion bleibt nur der Titel", () => {
    const { container } = render(Leer, { titel: "Keine Fahrten." });
    expect(container.querySelector<HTMLElement>(".text")).toBeNull();
    expect(container.querySelector<HTMLElement>(".aktion")).toBeNull();
  });
});
