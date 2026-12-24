import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Wahl from "./Wahl.svelte";

const optionen = [{ wert: "gestern", name: "Gestern" }, { wert: "heute", name: "Heute" }, { wert: "datum", name: "Datum" }];
const knopf = (name: string) => screen.getByRole("radio", { name });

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

  it("eine Spur um alle Optionen, die gefüllte Pille gleitet zur gewählten", async () => {
    const { container } = render(Wahl, { optionen, wert: "gestern", name: "Tag" });
    const gruppe = screen.getByRole("radiogroup", { name: "Tag" });
    // jsdom kennt kein Layout: jede Option ist 80 breit und liegt 3 + 82 · i vom Rand der Spur
    [...gruppe.querySelectorAll("button")].forEach((b, i) => {
      Object.defineProperty(b, "offsetLeft", { value: 3 + 82 * i });
      Object.defineProperty(b, "offsetWidth", { value: 80 });
    });
    const pille = container.querySelector<HTMLElement>(".pille");
    await fireEvent.click(knopf("Datum"));
    expect(pille!.style.transform).toBe("translateX(167px)");
    expect(pille!.style.width).toBe("80px");
    expect(gruppe.classList.contains("gemessen")).toBe(true);
    // Die Pille ist eine, nicht eine Füllung je Option
    expect(container.querySelectorAll<HTMLElement>(".pille")).toHaveLength(1);
  });
  it("rollt die Spur, bis die gewählte Option ganz zu sehen ist", () => {
    // jsdom misst nichts: jede Option 100 px breit nebeneinander, die Spur 250 px breit
    const vier = [...optionen, { wert: "woche", name: "Woche" }];
    const P = HTMLElement.prototype;
    const alt = ["offsetLeft", "offsetWidth", "clientWidth", "scrollLeft"].map((k): [string, PropertyDescriptor | undefined] => [k, Object.getOwnPropertyDescriptor(P, k) ?? Object.getOwnPropertyDescriptor(Element.prototype, k)]);
    const rolle = new WeakMap();
    Object.defineProperty(P, "offsetLeft", { configurable: true, get() { return this.tagName === "BUTTON" ? ([...this.parentElement.children].indexOf(this) - 1) * 100 : 0; } });
    Object.defineProperty(P, "offsetWidth", { configurable: true, get() { return this.tagName === "BUTTON" ? 100 : 0; } });
    Object.defineProperty(P, "clientWidth", { configurable: true, get() { return this.getAttribute("role") === "radiogroup" ? 250 : 0; } });
    Object.defineProperty(P, "scrollLeft", { configurable: true, get() { return rolle.get(this) ?? 0; }, set(w) { rolle.set(this, w); } });
    try {
      render(Wahl, { optionen: vier, wert: "woche", name: "Zeitraum" });
      const spur = screen.getByRole("radiogroup");
      // Woche liegt bei 300 bis 400 px: die Spur rollt so weit, dass ihr rechter Rand zu sehen ist
      expect(spur.scrollLeft).toBe(400 + 4 - 250);
    } finally {
      for (const [k, d] of alt) d ? Object.defineProperty(P, k, d) : Reflect.deleteProperty(P, k);
    }
  });
});
