import { describe, expect, it } from "vitest";
import { render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import Fahrt from "./Fahrt.svelte";

const fahrt = (props: Partial<ComponentProps<typeof Fahrt>>) => {
  const { container } = render(Fahrt, { minute: "02", linie: "ICE 617", ziel: "München Hbf", ...props });
  const zeile = container.querySelector("small");
  const gleis = container.querySelector<HTMLElement>(".gleis");
  return {
    el: container.querySelector<HTMLElement>(".fahrt"),
    text: zeile!.textContent,
    gleis: gleis?.textContent ?? "",
    wechsel: gleis?.classList.contains("wechsel") ?? false,
    stufe: zeile!.className.split(" ").find((k) => ["gut", "zaeh", "schlecht", "ohne"].includes(k)),
    punkt: zeile!.querySelector<HTMLElement>(".punkt"),
  };
};

describe("Fahrt", () => {
  it("zeigt ganze Uhrzeiten und trennt Gleis und Verspätung einzeilig", () => {
    const { container } = render(Fahrt, { props: { zeit: "15:07", linie: "RE5", ziel: "Hildesheim Hauptbahnhof", gleis: "4", verspaetung: 3, einzeilig: true } });
    const el = container.querySelector<HTMLElement>(".fahrt");
    expect(el!.classList.contains("einzeilig")).toBe(true);
    expect(el!.querySelector<HTMLElement>(".minute")!.textContent).toBe("15:07");
    expect(el!.querySelector<HTMLElement>(".linie")!.textContent).toBe("RE5");
    expect(el!.querySelector<HTMLElement>(".ziel")!.textContent).toBe("Hildesheim Hauptbahnhof");
    expect(el!.querySelector<HTMLElement>(".gleis")!.textContent).toBe("Gleis 4");
    expect(el!.querySelector("small")!.textContent).toBe("3 Minuten später");
    // Gleis steht außerhalb des gefärbten Zustands
    expect(el!.querySelector("small")!.contains(el!.querySelector<HTMLElement>(".gleis"))).toBe(false);
  });

  it("zeigt Minute, Linie und Ziel", () => {
    const { el } = fahrt({ gleis: "5" });
    expect(el!.querySelector<HTMLElement>(".minute")!.textContent).toBe("02");
    expect(el!.querySelector<HTMLElement>(".linie")!.textContent).toBe("ICE 617");
    expect(el!.querySelector<HTMLElement>(".ziel")!.textContent).toBe("München Hbf");
  });

  it("pünktlich laut Meldung ist gut", () => {
    expect(fahrt({ gleis: "5", verspaetung: 0 })).toMatchObject({ gleis: "Gleis 5", text: "pünktlich", stufe: "gut" });
  });

  it("ohne Meldung sagt sie nach Fahrplan und zeichnet nur einen Ring", () => {
    const ohne = fahrt({ gleis: "5" });
    expect(ohne).toMatchObject({ gleis: "Gleis 5", text: "nach Fahrplan", stufe: "ohne" });
    expect(ohne.punkt).not.toBeNull();
    expect(fahrt({ verspaetung: null })).toMatchObject({ gleis: "", text: "nach Fahrplan" });
    expect(fahrt({ gleis: "8", neuesGleis: "7" })).toMatchObject({ gleis: "Gleis 7 statt 8", wechsel: true, text: "nach Fahrplan" });
  });

  it("bis 9 Minuten ist zäh", () => {
    expect(fahrt({ gleis: "9", verspaetung: 6 })).toMatchObject({ gleis: "Gleis 9", text: "6 Minuten später", stufe: "zaeh" });
    expect(fahrt({ gleis: "9", verspaetung: 9 }).stufe).toBe("zaeh");
    expect(fahrt({ gleis: "9", verspaetung: 1 }).text).toBe("1 Minute später");
  });

  it("ab 10 Minuten ist schlecht", () => {
    expect(fahrt({ gleis: "2", verspaetung: 14 })).toMatchObject({ gleis: "Gleis 2", text: "14 Minuten später", stufe: "schlecht" });
    expect(fahrt({ gleis: "2", verspaetung: 10 }).stufe).toBe("schlecht");
  });

  it("hebt den Gleiswechsel getrennt von der Verspätung hervor", () => {
    expect(fahrt({ gleis: "8", neuesGleis: "7", verspaetung: 0 })).toMatchObject({ gleis: "Gleis 7 statt 8", wechsel: true, text: "pünktlich", stufe: "gut" });
  });

  it("ohne Gleis bleibt nur die Zeit", () => {
    expect(fahrt({ verspaetung: 3 })).toMatchObject({ gleis: "", text: "3 Minuten später" });
  });

  it("eine ausgefallene Fahrt ist durchgestrichen und schlecht", () => {
    const { el, gleis, text, stufe } = fahrt({ gleis: "11", verspaetung: 4, ausfall: true });
    expect(gleis).toBe("");
    expect(text).toBe("fiel aus");
    expect(stufe).toBe("schlecht");
    expect(el!.classList.contains("aus")).toBe(true);
    // Auch ohne Farbe zu sehen: ein Kreuz statt des Punkts, und der Text sagt, was los ist
    expect(el!.querySelector("[data-symbol=ausfall]")).not.toBeNull();
    expect(el!.querySelector(".punkt")).toBeNull();
    expect(fahrt({ ausfall: "hält hier nicht" }).text).toBe("hält hier nicht");
  });
});
