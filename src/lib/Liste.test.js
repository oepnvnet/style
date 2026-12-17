import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Liste from "./Liste.svelte";

afterEach(cleanup);

const zeiten = [
  { wert: "frueh", name: "Werktags, 6 bis 9 Uhr" },
  { wert: "spaet", name: "Werktags, 15 bis 19 Uhr" },
  { wert: "wochenende", name: "Am Wochenende" },
];

describe("Liste", () => {
  it("zeigt die Optionen mit ihren Namen und den gebundenen Wert", () => {
    render(Liste, { name: "Wann", optionen: zeiten, wert: "spaet" });
    const liste = screen.getByRole("combobox", { name: "Wann" });
    expect([...liste.options].map((o) => o.textContent)).toEqual(zeiten.map((z) => z.name));
    expect(liste.value).toBe("spaet");
  });

  it("gibt die Wahl an wert weiter", async () => {
    let wert = "frueh";
    render(Liste, { props: { name: "Wann", optionen: zeiten, get wert() { return wert; }, set wert(w) { wert = w; } } });
    const liste = screen.getByRole("combobox", { name: "Wann" });
    liste.value = "wochenende";
    await fireEvent.change(liste);
    expect(wert).toBe("wochenende");
  });

  it("gesperrt lässt sich nicht bedienen", () => {
    render(Liste, { name: "Wann", optionen: zeiten, disabled: true });
    expect(screen.getByRole("combobox", { name: "Wann" }).disabled).toBe(true);
  });
});
