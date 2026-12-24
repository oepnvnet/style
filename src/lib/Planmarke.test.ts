import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import Planmarke from "./Planmarke.svelte";

afterEach(cleanup);

const links = (c: HTMLElement, sel: string) => c.querySelector<HTMLElement>(sel)?.style.left;
const breite = (c: HTMLElement, sel: string) => c.querySelector<HTMLElement>(sel)?.style.width;

describe("Planmarke", () => {
  it("setzt den Punkt auf die übliche und den Strich bis zur spätesten Verspätung, auf einer Strecke bis +50 min", () => {
    const { container: c } = render(Planmarke, { meist: 10, spaet: 31, stufe: "schlecht", titel: "Meist 10 Minuten später, spätestens 31" });
    expect(links(c, ".punkt")).toBe("20%");
    expect(breite(c, ".meist")).toBe("20%");
    expect(links(c, ".spaet")).toBe("62%");
    expect(links(c, ".weiter")).toBe("20%");
    expect(breite(c, ".weiter")).toBe("42%");
    expect(c.querySelector<HTMLElement>(".planmarke")!.classList.contains("schlecht")).toBe(true);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Meist 10 Minuten später, spätestens 31");
  });

  it("legt eine pünktliche Fahrt in den Ring und zeichnet keinen Strich", () => {
    const { container: c } = render(Planmarke, { meist: -1, spaet: 0 });
    expect(links(c, ".punkt")).toBe("0%");
    expect(c.querySelector<HTMLElement>(".meist")).toBeNull();
    expect(c.querySelector<HTMLElement>(".weiter")).toBeNull();
    expect(c.querySelector<HTMLElement>(".spaet")).toBeNull();
  });

  it("setzt, was über die Strecke hinausgeht, an den Rand", () => {
    const { container: c } = render(Planmarke, { meist: 70, spaet: 90 });
    expect(links(c, ".punkt")).toBe("100%");
    const { container: d } = render(Planmarke, { meist: 8, spaet: 12, nie: true });
    // Kam an manchen Tagen nicht an: der Strich reicht bis zum Rand und endet mit einem Querstrich statt einem Punkt
    expect(breite(d, ".weiter")).toBe("84%");
    expect(links(d, ".rand")).toBe("100%");
    expect(d.querySelector<HTMLElement>(".spaet")).toBeNull();
  });

  it("zeigt ohne Ankunft nur den Ring und den Strich zum Rand", () => {
    const { container: c } = render(Planmarke, { meist: null, nie: true });
    expect(c.querySelector<HTMLElement>(".punkt")).toBeNull();
    expect(breite(c, ".weiter")).toBe("100%");
  });

  it("beschriftet die Strecke mit Plan, Mitte und Ende", () => {
    const { container: c } = render(Planmarke, { achse: true, max: 60 });
    expect([...c.querySelectorAll("b")].map((b) => b.textContent)).toEqual(["Plan", "+30 min", "+60 min"]);
    expect(c.querySelector<HTMLElement>(".planmarke")!.getAttribute("aria-hidden")).toBe("true");
  });
});
