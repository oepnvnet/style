import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Linie from "./Linie.svelte";

afterEach(cleanup);

const HALTE = [
  { wert: "ueberblick", name: "Überblick", href: "/" },
  { wert: "reise", name: "Reise", href: "/verbindung" },
  { wert: "zahlen", name: "Zahlen", href: "/zahlen" },
];
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Wartet, bis die Feder die Scheibe hingesetzt hat (höchstens 5 s)
const bisSteht = async (el: HTMLElement | null, wert: string) => { for (let i = 0; i < 100 && el!.style.transform !== wert; i++) await warte(50); };
// jsdom hat kein PointerEvent: ein MouseEvent mit pointerType tut es
const zeiger = (el: Element | null, art: string, clientX: number, pointerType = "mouse") => el!.dispatchEvent(Object.assign(new MouseEvent(art, { clientX, bubbles: art === "pointermove" }), { pointerType }));

// jsdom kennt kein Layout: die Leiste ist 900 breit, die Halte stehen alle 300 Pixel (Ringmitten bei 10, 310, 610)
function zeige(aktuell = "reise") {
  const { container } = render(Linie, { halte: HALTE, aktuell });
  const leiste = container.querySelector("nav");
  leiste!.getBoundingClientRect = () => new DOMRect(0, 0, 900, 60);
  [...leiste!.querySelectorAll("a")].forEach((a, i) => (a.getBoundingClientRect = () => new DOMRect(i * 300, 0, 300, 60)));
  const scheibe = container.querySelector<HTMLElement>(".scheibe");
  const flaeche = container.querySelector<HTMLElement>(".linie");
  return { leiste, scheibe, flaeche };
}

describe("Linie", () => {
  it("markiert die aktuelle Seite", () => {
    zeige("zahlen");
    expect(screen.getByRole("link", { name: "Zahlen" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Reise" }).hasAttribute("aria-current")).toBe(false);
  });

  it("fährt zum Halt, dem der Zeiger am nächsten ist, steht nie dazwischen und kehrt beim Verlassen zurück", () => {
    const { scheibe, flaeche } = zeige("ueberblick");
    zeiger(flaeche, "pointerenter", 0);
    zeiger(flaeche, "pointermove", 150);
    expect(scheibe!.dataset.ziel).toBe("10"); // noch näher am ersten Halt
    zeiger(flaeche, "pointermove", 170);
    expect(scheibe!.dataset.ziel).toBe("310"); // ab der Mitte zwischen zwei Halten
    zeiger(flaeche, "pointermove", 470);
    expect(scheibe!.dataset.ziel).toBe("610");
    zeiger(flaeche, "pointermove", 2000);
    expect(scheibe!.dataset.ziel).toBe("610");

    zeiger(flaeche, "pointerleave", 440);
    expect(scheibe!.dataset.ziel).toBe("10");
  });

  it("der Tastaturfokus führt die Scheibe, Touch bewegt sie nicht", async () => {
    const { scheibe, flaeche } = zeige("ueberblick");
    await fireEvent.focus(screen.getByRole("link", { name: "Zahlen" }));
    expect(scheibe!.dataset.ziel).toBe("610");
    await fireEvent.focusOut(screen.getByRole("link", { name: "Zahlen" }), { relatedTarget: null });
    expect(scheibe!.dataset.ziel).toBe("10");
    zeiger(flaeche, "pointerenter", 470, "touch");
    zeiger(flaeche, "pointermove", 470, "touch");
    expect(scheibe!.dataset.ziel).toBe("10");
  });

  it("die Scheibe steht genau mittig im Ring ihres Halts", async () => {
    const { scheibe, flaeche } = zeige("ueberblick");
    // Neu messen, nachdem die Halte ihre Maße haben; der Ring von „Reise“ beginnt bei 300 und ist 20 breit
    await fireEvent.focus(screen.getByRole("link", { name: "Reise" }));
    await bisSteht(scheibe, "translateX(300px)");
    expect(scheibe!.style.transform).toBe("translateX(300px)");
    zeiger(flaeche, "pointerleave", 0);
    await bisSteht(scheibe, "translateX(0px)");
    expect(scheibe!.style.transform).toBe("translateX(0px)");
  });
});
