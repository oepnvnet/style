import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Rundknopf from "./Rundknopf.svelte";

afterEach(cleanup);

describe("Rundknopf", () => {
  it("trägt den Titel als Namen und als Hinweis", () => {
    render(Rundknopf, { symbol: "teilen", titel: "Teilen" });
    const knopf = screen.getByRole<HTMLButtonElement>("button", { name: "Teilen" });
    expect(knopf.getAttribute("aria-label")).toBe("Teilen");
    expect(knopf.getAttribute("title")).toBe("Teilen");
    expect(knopf.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("ruft onclick beim Klick", async () => {
    const onclick = vi.fn();
    render(Rundknopf, { symbol: "zu", titel: "Schließen", onclick });
    await fireEvent.click(screen.getByRole<HTMLButtonElement>("button", { name: "Schließen" }));
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("nimmt gesperrt keinen Klick an", () => {
    const onclick = vi.fn();
    render(Rundknopf, { symbol: "plus", titel: "Hinzufügen", disabled: true, onclick });
    const knopf = screen.getByRole<HTMLButtonElement>("button", { name: "Hinzufügen" });
    knopf.click();
    expect(onclick).not.toHaveBeenCalled();
    expect(knopf.disabled).toBe(true);
  });
});
