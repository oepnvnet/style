import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { SvelteMap } from "svelte/reactivity";
import Zeitfenster from "./Zeitfenster.svelte";
import { begrenze } from "./zeitfenster.ts";

afterEach(cleanup);

function zeige(von = 6, bis = 9) {
  const werte = new SvelteMap([["von", von], ["bis", bis]]);
  const onaendern = vi.fn();
  render(Zeitfenster, { props: { name: "Abfahrt", onaendern,
    get von() { return werte.get("von")!; }, set von(v) { werte.set("von", v); },
    get bis() { return werte.get("bis")!; }, set bis(v) { werte.set("bis", v); } } });
  return { werte, onaendern, knopf: screen.getByRole("button", { name: /Abfahrt/ }) };
}

describe("begrenze", () => {
  it("hält ganze Stunden auf der Achse und eine Stunde Abstand, der bewegte Griff bleibt stehen", () => {
    expect(begrenze(-2, 30)).toEqual({ von: 0, bis: 24 });
    expect(begrenze(9, 9, "von")).toEqual({ von: 8, bis: 9 });
    expect(begrenze(6, 4, "bis")).toEqual({ von: 6, bis: 7 });
    expect(begrenze(24, 24, "von")).toEqual({ von: 23, bis: 24 });
    expect(begrenze(5.6, 8.4)).toEqual({ von: 6, bis: 8 });
  });
});

describe("Zeitfenster", () => {
  it("zeigt das Fenster als Text und öffnet die Achse mit zwei Griffen", async () => {
    const { knopf } = zeige();
    expect(knopf.textContent.trim()).toBe("6 bis 9 Uhr");
    await fireEvent.click(knopf);
    const [ab, bis] = screen.getAllByRole("slider");
    expect(ab.getAttribute("aria-valuetext")).toBe("6 Uhr");
    expect(bis.getAttribute("aria-valuenow")).toBe("9");
  });

  it("die Pfeiltasten bewegen einen Griff um eine Stunde und nie näher als eine Stunde an den anderen", async () => {
    const { knopf, werte, onaendern } = zeige();
    await fireEvent.click(knopf);
    const ab = screen.getByRole("slider", { name: "Ab" });
    await fireEvent.keyDown(ab, { key: "ArrowRight" });
    expect(werte.get("von")).toBe(7);
    expect(onaendern).toHaveBeenLastCalledWith({ von: 7, bis: 9 });
    await fireEvent.keyDown(ab, { key: "ArrowRight" });
    await fireEvent.keyDown(ab, { key: "ArrowRight" });
    expect(werte.get("von")).toBe(8);
    await fireEvent.keyDown(ab, { key: "End" });
    expect(werte.get("von")).toBe(8);
    expect(onaendern).toHaveBeenCalledTimes(2);

    const bis = screen.getByRole("slider", { name: "Bis" });
    await fireEvent.keyDown(bis, { key: "ArrowLeft" });
    expect(werte.get("bis")).toBe(9);
    await fireEvent.keyDown(bis, { key: "End" });
    await fireEvent.keyDown(bis, { key: "ArrowUp" });
    expect(werte.get("bis")).toBe(24);
    await fireEvent.keyDown(ab, { key: "Home" });
    expect(knopf.textContent.trim()).toBe("Ganzer Tag");
  });

  it("ein Vorschlag setzt beide Stunden und ist dann gedrückt", async () => {
    const { knopf, werte, onaendern } = zeige();
    await fireEvent.click(knopf);
    expect(screen.getByRole("button", { name: "Morgens" }).getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(screen.getByRole("button", { name: "Abends" }));
    expect([werte.get("von"), werte.get("bis")]).toEqual([16, 19]);
    expect(onaendern).toHaveBeenCalledWith({ von: 16, bis: 19 });
    expect(screen.getByRole("button", { name: "Abends" }).getAttribute("aria-pressed")).toBe("true");
  });
});
