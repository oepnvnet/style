import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import Kreuztabelle from "./Kreuztabelle.svelte";

afterEach(cleanup);

const STUFEN = ["gut", "zaeh", "schlecht", "leer", "ton1", "ton2", "ton3", "ton4"];
const klassen = (c: HTMLElement) => [...c.querySelectorAll("td")].map((td) => STUFEN.find((s) => td.classList.contains(s)));
const texte = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>("tbody tr")].map((tr) => [...tr.children].map((x) => x.textContent.trim()));

describe("Kreuztabelle", () => {
  it("setzt Zeilen und Spalten mit ihren Werten und färbt Anteile nach Stufe", () => {
    const { container } = render(Kreuztabelle, {
      zeilen: ["7 Uhr", "8 Uhr"], spalten: ["Mo", "Di"], ecke: "%",
      werte: [[{ wert: 93.4 }, { wert: 85 }], [{ wert: 71.2 }, null]],
    });
    expect([...container.querySelectorAll<HTMLElement>("thead th")].map((t) => t.textContent)).toEqual(["%", "Mo", "Di"]);
    expect(texte(container)).toEqual([["7 Uhr", "93", "85"], ["8 Uhr", "71", "–"]]);
    expect(klassen(container)).toEqual(["gut", "zaeh", "schlecht", "leer"]);
  });

  it("tönt Werte nach ihrer Größe in vier Stufen und schreibt eine Nachkommastelle", () => {
    const { container } = render(Kreuztabelle, {
      zeilen: ["a"], spalten: ["1", "2", "3", "4"], art: "wert",
      werte: [[{ wert: 0.5 }, { wert: 4 }, { wert: 6.2 }, { wert: 8 }]],
    });
    expect(klassen(container)).toEqual(["ton1", "ton2", "ton4", "ton4"]);
    expect(texte(container)[0]).toEqual(["a", "0,5", "4", "6,2", "8"]);
  });

  it("zeigt Zellen mit wenig Daten blass und nennt bei Anteilen die Farben in einfachen Worten", () => {
    const { container } = render(Kreuztabelle, { zeilen: ["a"], spalten: ["1", "2"], werte: [[{ wert: 90, blass: true }, { wert: 91 }]] });
    expect([...container.querySelectorAll("td")].map((td) => td.classList.contains("blass"))).toEqual([true, false]);
    expect(container.querySelector<HTMLElement>(".farben")!.textContent.replace(/\s+/g, " ").trim()).toBe("meist pünktlich öfter zu spät oft zu spät");
  });

  it("macht Namen und Zellen mit href zu Verweisen", () => {
    render(Kreuztabelle, {
      zeilen: [{ name: "RE 1", href: "/linie/RE%201" }], spalten: [{ name: "Mo" }],
      werte: [[{ wert: 90, text: "90 %", href: "/erkunden?linie=RE+1&wochentag=Mo" }]],
    });
    expect(screen.getByRole("link", { name: "RE 1" }).getAttribute("href")).toBe("/linie/RE%201");
    expect(screen.getByRole("link", { name: "90 %" }).getAttribute("href")).toBe("/erkunden?linie=RE+1&wochentag=Mo");
  });
});
