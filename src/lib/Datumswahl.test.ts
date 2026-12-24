import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { tick, type ComponentProps } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import Datumswahl from "./Datumswahl.svelte";
import { lies, raster, plusMonate } from "./datum.ts";

afterEach(cleanup);

const bild = () => new Promise((r) => setTimeout(r, 30));
const fokus = () => document.activeElement as HTMLElement;

function zeige(props: Partial<Omit<ComponentProps<typeof Datumswahl>, "onwahl" | "bereich">> = {}) {
  const karte = new SvelteMap([["wert", props.wert ?? ""]]);
  const stand = { get wert() { return karte.get("wert"); } };
  const onwahl = vi.fn();
  render(Datumswahl, { props: { name: "Tag", heute: "2026-12-17", min: "2026-10-06", max: "2026-12-17", onwahl, ...props,
    get wert() { return karte.get("wert")!; }, set wert(w) { karte.set("wert", w); } } });
  return { stand, onwahl, feld: screen.getByRole<HTMLInputElement>("combobox", { name: "Tag" }) };
}

describe("datum.ts", () => {
  it("liest deutsch getippte Tage und lehnt unmögliche ab", () => {
    expect(lies("17.12.2026")).toBe("2026-12-17");
    expect(lies("6.10.26")).toBe("2026-10-06");
    expect(lies("1.2.", "2026-12-17")).toBe("2026-02-01");
    expect(lies("31.02.2026")).toBeNull();
    expect(lies("morgen")).toBeNull();
  });

  it("legt den Monat ab Montag in sechs Wochen an", () => {
    const r = raster("2026-12-01");
    expect(r).toHaveLength(42);
    expect(r.slice(0, 2)).toEqual([null, "2026-12-01"]); // 1. Dezember 2026 ist ein Dienstag
    expect(plusMonate("2026-01-31", 1)).toBe("2026-02-28");
  });
});

describe("Datumswahl", () => {
  it("geht den Weg mit der Tastatur: öffnen, wandern, Monat wechseln, wählen, Fokus zurück", async () => {
    const { stand, onwahl, feld } = zeige({ wert: "2026-11-10" });
    feld.focus();
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    await bild();
    expect(screen.getByRole("grid", { name: "November 2026" })).toBeTruthy();
    expect(fokus().dataset.tag).toBe("2026-11-10");

    await fireEvent.keyDown(fokus(), { key: "ArrowRight" });
    await bild();
    expect(fokus().dataset.tag).toBe("2026-11-11");
    await fireEvent.keyDown(fokus(), { key: "ArrowDown" });
    await bild();
    expect(fokus().dataset.tag).toBe("2026-11-18");
    await fireEvent.keyDown(fokus(), { key: "PageDown" });
    await bild();
    expect(screen.getByRole("grid", { name: "Dezember 2026" })).toBeTruthy();
    // Der 18. Dezember liegt nach max: der Fokus bleibt am letzten erlaubten Tag
    expect(fokus().dataset.tag).toBe("2026-12-17");
    await fireEvent.keyDown(fokus(), { key: "Home" });
    await bild();
    expect(fokus().dataset.tag).toBe("2026-12-14");

    await fireEvent.keyDown(fokus(), { key: "Enter" });
    await tick();
    expect(stand.wert).toBe("2026-12-14");
    expect(onwahl).toHaveBeenCalledWith("2026-12-14");
    expect(screen.queryByRole("grid")).toBeNull();
    expect(fokus()).toBe(feld);
    expect(feld.value).toBe("14.12.2026");
  });

  it("lässt Tage vor dem Beginn der Aufzeichnung nicht wählen und Escape schließt ohne Wahl", async () => {
    const { stand, feld } = zeige({ wert: "2026-10-07" });
    feld.focus();
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    await bild();
    await fireEvent.keyDown(fokus(), { key: "ArrowUp" });
    await bild();
    expect(fokus().dataset.tag).toBe("2026-10-06");
    const frueher = screen.getByRole("button", { name: "Montag, 5. Oktober 2026" });
    expect(frueher.getAttribute("aria-disabled")).toBe("true");
    await fireEvent.click(frueher);
    expect(stand.wert).toBe("2026-10-07");
    await fireEvent.keyDown(fokus(), { key: "Escape" });
    await tick();
    expect(screen.queryByRole("grid")).toBeNull();
    expect(fokus()).toBe(feld);
  });

  it("übernimmt getippte Tage und sagt unter dem Feld, was nicht geht", async () => {
    const { stand, feld } = zeige();
    await fireEvent.input(feld, { target: { value: "8.11.2026" } });
    await fireEvent.change(feld);
    expect(stand.wert).toBe("2026-11-08");

    await fireEvent.input(feld, { target: { value: "01.10.2026" } });
    await fireEvent.change(feld);
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toBe("Wähle einen Tag ab dem 06.10.2026.");
    expect(feld.getAttribute("aria-describedby")).toBe(meldung.id);
    expect(stand.wert).toBe("2026-11-08");
  });

  it("wählt im Bereich zwei Tage in beliebiger Reihenfolge", async () => {
    const stand = { von: "", bis: "" };
    const onwahl = vi.fn();
    render(Datumswahl, { props: { name: "Zeitraum", bereich: true, heute: "2026-12-17", onwahl,
      get von() { return stand.von; }, set von(w) { stand.von = w; }, get bis() { return stand.bis; }, set bis(w) { stand.bis = w; } } });
    const feld = screen.getByRole("combobox", { name: "Zeitraum" });
    feld.focus();
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    await bild();
    await fireEvent.click(screen.getByRole("button", { name: "Dienstag, 15. Dezember 2026" }));
    await fireEvent.click(screen.getByRole("button", { name: "Donnerstag, 3. Dezember 2026" }));
    expect(stand).toEqual({ von: "2026-12-03", bis: "2026-12-15" });
    expect(onwahl).toHaveBeenCalledWith({ von: "2026-12-03", bis: "2026-12-15" });
  });
});
