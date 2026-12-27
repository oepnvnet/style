import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Kopf from "./Kopf.svelte";
import { freieKante, passend } from "./kopf.ts";

afterEach(cleanup);

const SEITEN = [
  { wert: "ueberblick", name: "Überblick", href: "/" },
  { wert: "karte", name: "Karte", href: "/karte" },
  { wert: "reise", name: "Reise", href: "/verbindung" },
  { wert: "zahlen", name: "Zahlen", href: "/zahlen" },
];
const MEHR = [
  { wert: "lage", name: "Lage", href: "/lage" },
  { wert: "quellcode", name: "Quellcode", href: "https://github.com/oepnvnet", extern: true },
];
const bild = () => new Promise((r) => setTimeout(r, 30));

describe("passend", () => {
  it("nimmt von vorn so viele Einträge, wie neben „Mehr“ passen", () => {
    // 4 Einträge à 80 mit 24 Abstand: alle vier brauchen 392, dazu 24 + 60 für Mehr
    expect(passend([80, 80, 80, 80], 476, 60, 24)).toBe(4);
    expect(passend([80, 80, 80, 80], 475, 60, 24)).toBe(3);
    expect(passend([80, 80, 80, 80], 100, 60, 24)).toBe(0);
    // Ohne weitere Einträge braucht es Mehr nur, wenn nicht alle passen
    expect(passend([80, 80], 184, 60, 24, false)).toBe(2);
    expect(passend([80, 80], 183, 60, 24, false)).toBe(1);
  });
});

describe("freieKante", () => {
  const leiste = [{ left: 184, right: 256 }, { left: 284, right: 326 }, { left: 352, right: 395 }, { left: 419, right: 473 }];
  it("schneidet keinen Eintrag der Leiste an", () => {
    expect(freieKante(391, leiste, 12)).toBe(407);
    expect(freieKante(400, leiste, 12)).toBe(407); // dicht dahinter
    expect(freieKante(410, leiste, 12)).toBe(410); // in der Lücke: der nächste ist ganz verdeckt
    expect(freieKante(685, leiste, 12)).toBe(685);
    expect(freieKante(176, leiste, 12)).toBe(176); // vor der Leiste
  });
});

describe("Kopf", () => {
  it("lässt mit suche={false} Suchfeld und Suchknopf weg, „/“ springt nirgendwohin", async () => {
    render(Kopf, { eintraege: SEITEN, aktuell: "zahlen", suche: false });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Suchen" })).toBeNull();
    await fireEvent.keyDown(window, { key: "/" });
    expect(document.activeElement).toBe(document.body);
    // Wechsel hell/dunkel und die Seiten bleiben
    expect(screen.getAllByRole("button", { name: /anzeigen/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Zahlen" }).length).toBeGreaterThan(0);
  });

  it("zeigt die Seiten aus der Angabe und markiert die aktuelle", () => {
    render(Kopf, { eintraege: SEITEN, mehr: MEHR, aktuell: "reise" });
    const leiste = screen.getAllByRole("navigation", { name: "Seiten" })[0];
    const verweise = [...leiste.querySelectorAll("a")];
    expect(verweise.map((a) => a.textContent.trim())).toEqual(["Überblick", "Karte", "Reise", "Zahlen"]);
    expect(verweise[2].getAttribute("aria-current")).toBe("page");
    expect(verweise[2].getAttribute("href")).toBe("/verbindung");
  });

  it("Mehr öffnet die weiteren Einträge mit dem Fokus darin, Escape schließt und gibt ihn zurück", async () => {
    render(Kopf, { eintraege: SEITEN, mehr: MEHR, aktuell: "reise" });
    const mehr = screen.getByRole("button", { name: "Mehr" });
    expect(mehr.getAttribute("aria-expanded")).toBe("false");
    mehr.focus();
    await fireEvent.click(mehr);
    await bild();
    const lage = screen.getByRole("link", { name: "Lage" });
    expect(document.activeElement).toBe(lage);
    const quellcode = screen.getByRole("link", { name: "Quellcode" });
    expect(quellcode.getAttribute("target")).toBe("_blank");
    await fireEvent.keyDown(lage, { key: "Escape" });
    expect(screen.queryByRole("link", { name: "Lage" })).toBeNull();
    expect(document.activeElement).toBe(mehr);
  });

  it("„/“ springt in die Suche, nicht aber beim Tippen in einem Feld", async () => {
    render(Kopf, { eintraege: SEITEN, mehr: MEHR, aktuell: "reise" });
    const feld = screen.getByRole("combobox", { name: "Suche" });
    await fireEvent.keyDown(document.body, { key: "/" });
    await bild();
    expect(document.activeElement).toBe(feld);
    const ereignis = new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true });
    feld.dispatchEvent(ereignis);
    expect(ereignis.defaultPrevented).toBe(false);
  });

  it("wechselt hell und dunkel am html-Element", async () => {
    document.documentElement.dataset.modus = "hell";
    render(Kopf, { eintraege: SEITEN, aktuell: "reise" });
    await fireEvent.click(screen.getAllByRole("button", { name: "Dunkel anzeigen" })[0]);
    expect(document.documentElement.dataset.modus).toBe("dunkel");
    delete document.documentElement.dataset.modus;
  });
});
