import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import Fahrt from "./Fahrt.svelte";

const fahrt = (props) => {
  const { container } = render(Fahrt, { minute: "02", linie: "ICE 617", ziel: "München Hbf", ...props });
  const zeile = container.querySelector("small");
  return { el: container.querySelector(".fahrt"), text: zeile.textContent, stufe: zeile.className.split(" ").find((k) => ["gut", "zaeh", "schlecht", "ohne"].includes(k)), punkt: zeile.querySelector(".punkt") };
};

describe("Fahrt", () => {
  it("steht einzeilig in einer Reihe mit dem Zustand am Ende", () => {
    const { container } = render(Fahrt, { props: { minute: "07", linie: "RE5", ziel: "Hildesheim Hauptbahnhof", gleis: "4", verspaetung: 3, einzeilig: true } });
    const el = container.querySelector(".fahrt");
    expect(el.classList.contains("einzeilig")).toBe(true);
    expect([...el.children].map((k) => k.textContent.trim())).toEqual(["07", "RE5", "Hildesheim Hauptbahnhof", "Gleis 4, 3 Minuten später"]);
  });

  it("zeigt Minute, Linie und Ziel", () => {
    const { el } = fahrt({ gleis: "5" });
    expect(el.querySelector(".minute").textContent).toBe("02");
    expect(el.querySelector(".linie").textContent).toBe("ICE 617");
    expect(el.querySelector(".ziel").textContent).toBe("München Hbf");
  });

  it("pünktlich laut Echtzeit ist gut", () => {
    expect(fahrt({ gleis: "5", verspaetung: 0 })).toMatchObject({ text: "Gleis 5, pünktlich", stufe: "gut" });
  });

  it("ohne Echtzeit sagt sie nicht pünktlich und zeichnet nur einen Ring", () => {
    const ohne = fahrt({ gleis: "5" });
    expect(ohne).toMatchObject({ text: "Gleis 5, ohne Echtzeit", stufe: "ohne" });
    expect(ohne.punkt).not.toBeNull();
    expect(fahrt({ verspaetung: null }).text).toBe("ohne Echtzeit");
    expect(fahrt({ gleis: "8", neuesGleis: "7" }).text).toBe("Gleis 7 statt 8, ohne Echtzeit");
  });

  it("bis 9 Minuten ist zäh", () => {
    expect(fahrt({ gleis: "9", verspaetung: 6 })).toMatchObject({ text: "Gleis 9, 6 Minuten später", stufe: "zaeh" });
    expect(fahrt({ gleis: "9", verspaetung: 9 }).stufe).toBe("zaeh");
    expect(fahrt({ gleis: "9", verspaetung: 1 }).text).toBe("Gleis 9, 1 Minute später");
  });

  it("ab 10 Minuten ist schlecht", () => {
    expect(fahrt({ gleis: "2", verspaetung: 14 })).toMatchObject({ text: "Gleis 2, 14 Minuten später", stufe: "schlecht" });
    expect(fahrt({ gleis: "2", verspaetung: 10 }).stufe).toBe("schlecht");
  });

  it("nennt den Gleiswechsel", () => {
    expect(fahrt({ gleis: "8", neuesGleis: "7", verspaetung: 0 })).toMatchObject({ text: "Gleis 7 statt 8, pünktlich", stufe: "gut" });
  });

  it("ohne Gleis bleibt nur die Zeit", () => {
    expect(fahrt({ verspaetung: 3 }).text).toBe("3 Minuten später");
  });

  it("eine ausgefallene Fahrt ist durchgestrichen und schlecht", () => {
    const { el, text, stufe } = fahrt({ gleis: "11", verspaetung: 4, ausfall: true });
    expect(text).toBe("fiel aus");
    expect(stufe).toBe("schlecht");
    expect(el.classList.contains("aus")).toBe(true);
  });
});
