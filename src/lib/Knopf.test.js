import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Knopf from "./Knopf.svelte";

const text = (t) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe("Knopf", () => {
  it("ruft onclick beim Klick", async () => {
    const onclick = vi.fn();
    render(Knopf, { children: text("Prüfen"), onclick });
    await fireEvent.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("nimmt beim Laden keinen Klick an und meldet sich als beschäftigt", async () => {
    const onclick = vi.fn();
    render(Knopf, { children: text("Prüft"), laedt: true, onclick });
    const knopf = screen.getByRole("button", { name: "Prüft" });
    knopf.click(); // wie ein Mensch: gesperrte Knöpfe geben keinen Klick weiter
    expect(onclick).not.toHaveBeenCalled();
    expect(knopf.getAttribute("aria-busy")).toBe("true");
    expect(knopf.disabled).toBe(true);
    expect(knopf.querySelector(".dreh svg").dataset.symbol).toBe("laden");
  });

  it("trägt die Art als Klasse, Haupt ist die Vorgabe", () => {
    render(Knopf, { children: text("Eins") });
    render(Knopf, { children: text("Zwei"), art: "zweit" });
    expect(screen.getByRole("button", { name: "Eins" }).classList.contains("haupt")).toBe(true);
    expect(screen.getByRole("button", { name: "Zwei" }).classList.contains("zweit")).toBe(true);
    expect(screen.getByRole("button", { name: "Zwei" }).classList.contains("haupt")).toBe(false);
  });

  it("wird mit href zum Verweis, gesperrt bleibt er ein Knopf", () => {
    render(Knopf, { children: text("Weiter"), href: "/reise" });
    render(Knopf, { children: text("Gesperrt"), href: "/reise", disabled: true });
    expect(screen.getByRole("link", { name: "Weiter" }).getAttribute("href")).toBe("/reise");
    expect(screen.getByRole("button", { name: "Gesperrt" }).disabled).toBe(true);
  });
});
