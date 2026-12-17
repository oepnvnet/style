import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Wahl from "./Wahl.svelte";

const optionen = [{ wert: "gestern", name: "Gestern" }, { wert: "heute", name: "Heute" }, { wert: "datum", name: "Datum" }];
const knopf = (name) => screen.getByRole("radio", { name });

afterEach(cleanup);

describe("Wahl", () => {
  it("ist eine benannte Gruppe, nur die gewählte Option ist mit Tab erreichbar", () => {
    render(Wahl, { optionen, wert: "heute", name: "Tag" });
    expect(screen.getByRole("radiogroup", { name: "Tag" })).toBeTruthy();
    expect(knopf("Heute").getAttribute("aria-checked")).toBe("true");
    expect(knopf("Gestern").getAttribute("aria-checked")).toBe("false");
    expect(knopf("Heute").tabIndex).toBe(0);
    expect(knopf("Gestern").tabIndex).toBe(-1);
    expect(knopf("Datum").tabIndex).toBe(-1);
  });

  it("ohne Wahl ist die erste Option mit Tab erreichbar", () => {
    render(Wahl, { optionen, name: "Tag" });
    expect(knopf("Gestern").tabIndex).toBe(0);
    expect(knopf("Heute").tabIndex).toBe(-1);
  });

  it("wählt per Klick und meldet den Wert", async () => {
    const onwahl = vi.fn();
    render(Wahl, { optionen, wert: "gestern", name: "Tag", onwahl });
    await fireEvent.click(knopf("Datum"));
    expect(onwahl).toHaveBeenCalledExactlyOnceWith("datum");
    expect(knopf("Datum").getAttribute("aria-checked")).toBe("true");
    expect(knopf("Gestern").getAttribute("aria-checked")).toBe("false");
    expect(knopf("Datum").tabIndex).toBe(0);
  });

  it("meldet nichts, wenn die gewählte Option noch einmal geklickt wird", async () => {
    const onwahl = vi.fn();
    render(Wahl, { optionen, wert: "gestern", name: "Tag", onwahl });
    await fireEvent.click(knopf("Gestern"));
    expect(onwahl).not.toHaveBeenCalled();
  });

  it("Pfeiltasten wählen die nächste Option, am Ende geht es vorn weiter", async () => {
    const onwahl = vi.fn();
    render(Wahl, { optionen, wert: "heute", name: "Tag", onwahl });
    knopf("Heute").focus();
    await fireEvent.keyDown(knopf("Heute"), { key: "ArrowRight" });
    expect(knopf("Datum").getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(knopf("Datum"));
    await fireEvent.keyDown(knopf("Datum"), { key: "ArrowRight" });
    expect(knopf("Gestern").getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(knopf("Gestern"));
    await fireEvent.keyDown(knopf("Gestern"), { key: "ArrowLeft" });
    expect(knopf("Datum").getAttribute("aria-checked")).toBe("true");
    expect(onwahl.mock.calls).toEqual([["datum"], ["gestern"], ["datum"]]);
  });

  it("Pos1 und Ende springen an den Rand", async () => {
    render(Wahl, { optionen, wert: "heute", name: "Tag" });
    await fireEvent.keyDown(knopf("Heute"), { key: "End" });
    expect(knopf("Datum").getAttribute("aria-checked")).toBe("true");
    await fireEvent.keyDown(knopf("Datum"), { key: "Home" });
    expect(knopf("Gestern").getAttribute("aria-checked")).toBe("true");
  });

  it("schreibt die Wahl in den gebundenen Wert", async () => {
    let wert = "gestern";
    render(Wahl, { props: { optionen, name: "Tag", get wert() { return wert; }, set wert(v) { wert = v; } } });
    await fireEvent.click(knopf("Heute"));
    expect(wert).toBe("heute");
  });
});
