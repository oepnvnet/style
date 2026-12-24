import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Feld from "./Feld.svelte";

afterEach(cleanup);

describe("Feld", () => {
  it("ist mit seinem Namen erreichbar und gibt Getipptes an wert weiter", async () => {
    let wert = "";
    render(Feld, { props: { name: "Von", platzhalter: "Bahnhof oder Haltestelle", get wert() { return wert; }, set wert(w) { wert = w; } } });
    const feld = screen.getByRole<HTMLInputElement>("textbox", { name: "Von" });
    expect(feld.placeholder).toBe("Bahnhof oder Haltestelle");
    await fireEvent.input(feld, { target: { value: "Köln Hbf" } });
    expect(wert).toBe("Köln Hbf");
  });

  it("zeigt den Fehler, meldet ihn und verknüpft ihn mit dem Feld", () => {
    render(Feld, { name: "Nach", wert: "Koblentz", fehler: "Diesen Halt kenne ich nicht. Wähle einen Vorschlag aus der Liste." });
    const feld = screen.getByRole<HTMLInputElement>("textbox", { name: "Nach" });
    const meldung = screen.getByRole<HTMLInputElement>("alert");
    expect(meldung.textContent).toBe("Diesen Halt kenne ich nicht. Wähle einen Vorschlag aus der Liste.");
    expect(feld.getAttribute("aria-invalid")).toBe("true");
    expect(feld.getAttribute("aria-describedby")).toBe(meldung.id);
    expect(meldung.id).not.toBe("");
  });

  it("ohne Fehler ist das Feld gültig und ohne Meldung", () => {
    render(Feld, { name: "Nach", wert: "Koblenz Hbf" });
    const feld = screen.getByRole<HTMLInputElement>("textbox", { name: "Nach" });
    expect(feld.hasAttribute("aria-invalid")).toBe(false);
    expect(feld.hasAttribute("aria-describedby")).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("gesperrt nimmt es keine Eingabe an, type und weitere Angaben landen am input", () => {
    render(Feld, { name: "Wann", wert: "Werktags", disabled: true });
    render(Feld, { name: "Tag", type: "date", wert: "2026-12-16", required: true });
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Wann" }).disabled).toBe(true);
    const tag = screen.getByLabelText<HTMLInputElement>("Tag");
    expect(tag.type).toBe("date");
    expect(tag.value).toBe("2026-12-16");
    expect(tag.required).toBe(true);
  });
});
