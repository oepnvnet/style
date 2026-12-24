import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import Balkenliste from "./Balkenliste.svelte";

afterEach(cleanup);

const text = (c: HTMLElement) => [...c.querySelectorAll("li")].map((li) => li.textContent.replace(/\s+/g, " ").trim());

describe("Balkenliste", () => {
  it("ordnet den größten Wert nach oben und schreibt ihn mit dem gegebenen Format", () => {
    const { container } = render(Balkenliste, {
      zeilen: [{ name: "RB 1", wert: 2.25 }, { name: "RE 4", wert: 6.5 }, { name: "S 1", wert: 0 }],
      format: (w) => `${w.toLocaleString("de-DE")} min`,
    });
    expect(text(container)).toEqual(["RE 4 6,5 min", "RB 1 2,25 min", "S 1 0 min"]);
  });

  it("ordnet aufsteigend oder wie gegeben, und ein eigener Text steht statt der Zahl", () => {
    const zeilen = [{ name: "b", wert: 3, text: "drei" }, { name: "a", wert: 1 }, { name: "c", wert: 2 }];
    const { container, rerender } = render(Balkenliste, { zeilen, ordnung: "aufsteigend" });
    expect(text(container)).toEqual(["a 1", "c 2", "b drei"]);
    rerender({ zeilen, ordnung: "gegeben" });
    return Promise.resolve().then(() => expect(text(container)).toEqual(["b drei", "a 1", "c 2"]));
  });

  it("misst die Balken am größten Wert oder an bis, Werte unter null ohne Balken", () => {
    const { container, rerender } = render(Balkenliste, { zeilen: [{ name: "a", wert: 10 }, { name: "b", wert: 5 }, { name: "c", wert: -2 }] });
    const breiten = () => [...container.querySelectorAll<HTMLElement>(".bahn i")].map((i) => i.style.width);
    expect(breiten()).toEqual(["100%", "50%", "0%"]);
    rerender({ zeilen: [{ name: "a", wert: 10 }, { name: "b", wert: 5 }], bis: 100 });
    return Promise.resolve().then(() => expect(breiten()).toEqual(["10%", "5%"]));
  });

  it("färbt nur Zeilen mit stufe", () => {
    const { container } = render(Balkenliste, { zeilen: [{ name: "a", wert: 95, stufe: "gut" }, { name: "b", wert: 3 }] });
    expect([...container.querySelectorAll<HTMLElement>(".bahn i")].map((i) => ["gut", "zaeh", "schlecht"].filter((s) => i.classList.contains(s)))).toEqual([["gut"], []]);
  });

  it("zeigt erst anzahl Zeilen und auf Knopfdruck alle", async () => {
    const zeilen = Array.from({ length: 12 }, (_, i) => ({ name: `L${i}`, wert: 12 - i }));
    const { container } = render(Balkenliste, { zeilen, anzahl: 5, menge: "Linien" });
    expect(container.querySelectorAll("li")).toHaveLength(5);
    await fireEvent.click(screen.getByRole("button", { name: "Alle 12 Linien zeigen" }));
    expect(container.querySelectorAll("li")).toHaveLength(12);
    await fireEvent.click(screen.getByRole("button", { name: "Weniger zeigen" }));
    expect(container.querySelectorAll("li")).toHaveLength(5);
  });

  it("zeigt eine einzelne übrige Zeile gleich mit", () => {
    const zeilen = Array.from({ length: 6 }, (_, i) => ({ name: `L${i}`, wert: i }));
    const { container } = render(Balkenliste, { zeilen, anzahl: 5 });
    expect(container.querySelectorAll("li")).toHaveLength(6);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("macht Namen mit href zu Verweisen und andere Zeilen mit onwahl zu Knöpfen", async () => {
    const onwahl = vi.fn();
    render(Balkenliste, { zeilen: [{ name: "Köln Hbf", wert: 4, href: "/ort/K%C3%B6ln%20Hbf" }, { name: "Bonn", wert: 2 }], onwahl });
    expect(screen.getByRole("link", { name: /Köln Hbf/ }).getAttribute("href")).toBe("/ort/K%C3%B6ln%20Hbf");
    await fireEvent.click(screen.getByRole("button", { name: /Bonn/ }));
    expect(onwahl).toHaveBeenCalledWith({ name: "Bonn", wert: 2 });
  });

  it("gibt langen Namen mit breit mehr Platz", () => {
    const { container } = render(Balkenliste, { zeilen: [{ name: "Köln Messe/Deutz Bf → Köln Hbf", wert: 1 }], breit: true });
    expect(container.querySelector<HTMLElement>(".balkenliste")!.classList.contains("breit")).toBe(true);
  });

  it("bricht lange Namen mit umbruch um, statt sie abzuschneiden", () => {
    const { container } = render(Balkenliste, { zeilen: [{ name: "Linie 3, GVB Verkehrs- und Betriebsgesellschaft Gera", wert: 1 }], umbruch: true });
    expect(container.querySelector<HTMLElement>(".balkenliste")!.classList.contains("umbruch")).toBe(true);
    const ohne = render(Balkenliste, { zeilen: [{ name: "x", wert: 1 }] }).container;
    expect(ohne.querySelector<HTMLElement>(".balkenliste")!.classList.contains("umbruch")).toBe(false);
  });

  it("zeigt bei Anteilen bis 100 die 0-bis-100-%-Achse und setzt jeden Wert ans Balkenende", () => {
    const { container } = render(Balkenliste, { zeilen: [{ name: "ICE 50", wert: 13, text: "13 %", stufe: "schlecht" }], bis: 100 });
    expect(container.querySelector<HTMLElement>(".balkenliste")!.classList.contains("prozent")).toBe(true);
    expect([...container.querySelectorAll<HTMLElement>(".achse .skala span")].map((s) => s.textContent)).toEqual(["0\u00a0%", "100\u00a0%"]);
    expect(container.querySelector<HTMLElement>(".skala .wert")!.textContent).toBe("13 %");
  });

  it("ohne href und onwahl ist keine Zeile bedienbar", () => {
    render(Balkenliste, { zeilen: [{ name: "a", wert: 1 }] });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
