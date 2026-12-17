import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Zeitleiste from "./Zeitleiste.svelte";
import { achse, lage, marken, uhr } from "./zeitleiste.js";

afterEach(cleanup);

const h = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
// Zwei Fahrten: 06:51 ohne Umstieg, 07:27 mit Umstieg, dessen Anschluss an 2 Tagen riss
const ZEILEN = [
  { schluessel: "a", zeit: "06:51", name: "RB79", titel: "06:51", rechts: "13 von 13", stufe: "gut", teile: [{ ab: h("06:51"), an: h("07:23") }], meist: h("07:23"), spaet: h("07:30") },
  { schluessel: "b", zeit: "07:27", name: "RB79 → S4", titel: "07:27", rechts: "11 von 13", stufe: "zaeh", beste: true, hinweis: "Anschluss in Hildesheim an 2 von 13 Tagen verpasst",
    teile: [{ ab: h("07:27"), an: h("07:45"), meist: h("07:47"), spaet: h("07:58") }, { ab: h("07:50"), an: h("08:05") }], meist: h("08:06"), spaet: h("08:40"), verpasst: [0] },
];

describe("zeitleiste.js", () => {
  it("legt die Achse nach der Uhr auf halbe Stunden und begrenzt lange Schwänze", () => {
    expect(achse(ZEILEN)).toEqual({ von: h("06:30"), bis: h("09:00") });
    // Die späteste Ankunft um 08:40 dehnt die Achse nur bis 30 Minuten nach der üblichen (08:06)
    expect(achse([{ ...ZEILEN[0], spaet: h("11:00") }]).bis).toBe(h("08:00"));
    expect(marken({ von: h("06:30"), bis: h("07:30") }).map((k) => [k.text, k.voll])).toEqual([["6:30", false], ["7:00", true], ["7:30", false]]);
    expect(lage({ von: 0, bis: 100 }, 150)).toBe(100);
    // Schmal: fünf Stunden auf 140 Pixeln, nur alle zwei Stunden eine Uhrzeit
    expect(marken({ von: h("06:00"), bis: h("11:00") }, 140).map((k) => k.text)).toEqual(["6:00", "8:00", "10:00"]);
    expect(marken({ von: h("06:30"), bis: h("08:00") }, 600).map((k) => k.text)).toEqual(["6:30", "7:00", "7:30", "8:00"]);
    expect(uhr(1450)).toBe("00:10");
  });
});

describe("Zeitleiste", () => {
  it("lässt jede Fahrt bei ihrer Abfahrt beginnen, so rücken spätere nach rechts", () => {
    const { container } = render(Zeitleiste, { zeilen: ZEILEN });
    const links = [...container.querySelectorAll(".zeile")].map((z) => parseFloat(z.querySelector(".strecke").style.left));
    expect(links[1]).toBeGreaterThan(links[0]);
    // Ankunft laut Plan am Ende des letzten Abschnitts
    const zweite = container.querySelectorAll(".zeile")[1];
    expect(parseFloat(zweite.querySelector(".plan").style.left)).toBeCloseTo(lage(achse(ZEILEN), h("08:05")));
  });

  it("zeichnet Abschnitte mit Umstieg und markiert den verpassten Anschluss an der Abfahrt danach", () => {
    const { container } = render(Zeitleiste, { zeilen: ZEILEN });
    const zweite = container.querySelectorAll(".zeile")[1];
    expect(zweite.querySelectorAll(".strecke")).toHaveLength(2);
    expect(zweite.querySelector(".umstieg").classList.contains("riss")).toBe(true);
    expect(parseFloat(zweite.querySelector(".verpasst").style.left)).toBeCloseTo(lage(achse(ZEILEN), h("07:50")));
    expect(zweite.textContent).toContain("Anschluss in Hildesheim an 2 von 13 Tagen verpasst");
    expect(container.querySelectorAll(".zeile")[0].querySelector(".verpasst")).toBeNull();
    // Der erste Abschnitt kam spätestens 07:58 an, nach der Abfahrt um 07:50: der rote Schwanz reicht dorthin
    expect(zweite.querySelector(".schwanz.klein.riss")).not.toBeNull();
    expect(container.querySelector(".legende").textContent).toContain("Anschluss verpasst");
  });

  it("nennt Umstieg und verpassten Anschluss in der Legende nur, wenn es sie gibt", () => {
    const { container } = render(Zeitleiste, { zeilen: [ZEILEN[0]] });
    expect(container.querySelector(".legende").textContent).not.toMatch(/Umstieg|verpasst/);
  });

  it("klappt eine Zeile auf und zeigt darunter, was die Seite will, mit der Lage auf der Achse", async () => {
    const onwahl = vi.fn();
    const unter = createRawSnippet((z, x) => ({ render: () => `<p>Tage von ${z().zeit} ab ${Math.round(x()(z().teile[0].ab))}</p>` }));
    const { rerender } = render(Zeitleiste, { zeilen: ZEILEN, onwahl, unter });
    await fireEvent.click(screen.getAllByRole("button")[0]);
    expect(onwahl).toHaveBeenCalledWith(ZEILEN[0]);
    await rerender({ zeilen: ZEILEN, onwahl, unter, offen: "a" });
    expect(screen.getAllByRole("button")[0].getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/Tage von 06:51 ab \d+/)).toBeTruthy();
  });
});

it("zeichnet die Ankunft eines Abschnitts nicht, wenn sie vor der Abfahrt danach lag", () => {
  const z = { ...ZEILEN[1], verpasst: [], hinweis: "", teile: [{ ...ZEILEN[1].teile[0], meist: h("07:46"), spaet: h("07:48") }, ZEILEN[1].teile[1]] };
  const { container } = render(Zeitleiste, { zeilen: [z] });
  expect(container.querySelector(".schwanz.klein")).toBeNull();
  expect(container.querySelector(".punkt.klein")).toBeNull();
});
