import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { SvelteMap } from "svelte/reactivity";
import Liste from "./Liste.svelte";

afterEach(cleanup);

const zeiten = [
  { wert: "werktags", name: "Werktags" },
  { wert: "samstags", name: "Samstags" },
  { wert: "sonntags", name: "Sonntags" },
  { wert: "alle", name: "An allen Tagen" },
];

function zeige(weitere: { wert?: string; fehler?: string; disabled?: boolean } = {}) {
  const werte = new SvelteMap([["wert", weitere.wert ?? "werktags"]]);
  const stand = { get wert() { return werte.get("wert"); } };
  const onwahl = vi.fn();
  const onchange = vi.fn((e) => e.currentTarget.value);
  render(Liste, { props: { name: "Wann", optionen: zeiten, onwahl, onchange, ...weitere, get wert() { return werte.get("wert")!; }, set wert(w) { werte.set("wert", w); } } });
  return { stand, onwahl, onchange, liste: screen.getByRole<HTMLButtonElement>("combobox", { name: "Wann" }) };
}

const aktiv = (liste: HTMLElement) => document.getElementById(liste.getAttribute("aria-activedescendant")!)?.textContent.trim();

describe("Liste", () => {
  it("zeigt den gewählten Namen, die eigene Liste öffnet am gewählten Eintrag", async () => {
    const { liste } = zeige({ wert: "samstags" });
    expect(liste.textContent.trim()).toBe("Samstags");
    expect(liste.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
    await fireEvent.click(liste);
    const box = screen.getByRole("listbox", { name: "Wann" });
    expect([...box.querySelectorAll<HTMLElement>("[role=option]")].map((o) => o.textContent.trim())).toEqual(zeiten.map((z) => z.name));
    expect(screen.getByRole("option", { selected: true }).textContent.trim()).toBe("Samstags");
    expect(aktiv(liste)).toBe("Samstags");
  });

  it("geht den Weg mit der Tastatur: Pfeile, Pos1, Ende, Buchstaben, Enter, Escape", async () => {
    const { liste, stand, onwahl, onchange } = zeige();
    liste.focus();
    await fireEvent.keyDown(liste, { key: "ArrowDown" });
    expect(liste.getAttribute("aria-expanded")).toBe("true");
    expect(aktiv(liste)).toBe("Werktags");
    await fireEvent.keyDown(liste, { key: "ArrowDown" });
    expect(aktiv(liste)).toBe("Samstags");
    await fireEvent.keyDown(liste, { key: "End" });
    expect(aktiv(liste)).toBe("An allen Tagen");
    await fireEvent.keyDown(liste, { key: "ArrowDown" });
    expect(aktiv(liste)).toBe("An allen Tagen");
    await fireEvent.keyDown(liste, { key: "Home" });
    expect(aktiv(liste)).toBe("Werktags");
    await fireEvent.keyDown(liste, { key: "s" });
    expect(aktiv(liste)).toBe("Samstags");
    await fireEvent.keyDown(liste, { key: "s" });
    expect(aktiv(liste)).toBe("Sonntags");

    await fireEvent.keyDown(liste, { key: "Escape" });
    expect(liste.getAttribute("aria-expanded")).toBe("false");
    expect(stand.wert).toBe("werktags");

    await fireEvent.keyDown(liste, { key: "End" });
    await fireEvent.keyDown(liste, { key: "Enter" });
    expect(stand.wert).toBe("alle");
    expect(onwahl).toHaveBeenCalledWith("alle");
    expect(onchange).toHaveReturnedWith("alle");
    expect(liste.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(liste);
    expect(liste.textContent.trim()).toBe("An allen Tagen");
  });

  it("wählt mit Klick auf eine Option", async () => {
    const { liste, stand } = zeige();
    await fireEvent.click(liste);
    await fireEvent.click(screen.getByRole("option", { name: "Sonntags" }));
    expect(stand.wert).toBe("sonntags");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("gesperrt lässt sich nicht öffnen", async () => {
    const { liste } = zeige({ disabled: true });
    expect(liste.disabled).toBe(true);
    await fireEvent.keyDown(liste, { key: "ArrowDown" });
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
