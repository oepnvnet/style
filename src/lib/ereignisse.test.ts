import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Liste from "./Liste.svelte";
import Regler from "./Regler.svelte";
import Schalter from "./Schalter.svelte";
import Suche from "./Suche.svelte";

// Eine Seite darf jedem Steuerelement einen eigenen Empfänger mitgeben, ohne dass es selbst aufhört zu arbeiten
afterEach(cleanup);
const text = createRawSnippet(() => ({ render: () => "<span>Text</span>" }));

it("die Suche meldet das Getippte, auch wenn die Seite oninput, onkeydown und onblur mithört", async () => {
  const onsuche = vi.fn(), eigene = { oninput: vi.fn(), onkeydown: vi.fn(), onblur: vi.fn() };
  render(Suche, { name: "Von", onsuche, gruppen: [{ name: "Orte", eintraege: [{ wert: "a", name: "Köln" }, { wert: "b", name: "Kölln" }] }], ...eigene });
  const feld = screen.getByRole("combobox");
  await fireEvent.input(feld, { target: { value: "kö" } });
  expect(onsuche).toHaveBeenCalledWith("kö");
  await fireEvent.keyDown(feld, { key: "ArrowDown" });
  expect(screen.getAllByRole("option")[1].getAttribute("aria-selected")).toBe("true");
  await fireEvent.blur(feld);
  expect(screen.queryByRole("option")).toBeNull();
  for (const f of Object.values(eigene)) expect(f).toHaveBeenCalledTimes(1);
});

it("der Regler meldet jede Bewegung, auch mit eigenem oninput", async () => {
  const onwechsel = vi.fn(), oninput = vi.fn();
  render(Regler, { children: text, wert: 5, onwechsel, oninput });
  await fireEvent.input(screen.getByRole("slider"), { target: { value: "8" } });
  expect(onwechsel).toHaveBeenCalledWith(8);
  expect(oninput).toHaveBeenCalledTimes(1);
});

it("der Schalter schaltet, auch mit eigenem onclick", async () => {
  const onclick = vi.fn();
  render(Schalter, { children: text, onclick });
  await fireEvent.click(screen.getByRole("switch"));
  expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
  expect(onclick).toHaveBeenCalledTimes(1);
});

it("die Liste öffnet mit Klick und Taste, auch mit eigenen Empfängern", async () => {
  const eigene = { onclick: vi.fn(), onkeydown: vi.fn() };
  render(Liste, { name: "Tage", optionen: [{ wert: "a", name: "Werktags" }], ...eigene });
  const knopf = screen.getByRole("combobox");
  await fireEvent.click(knopf);
  expect(knopf.getAttribute("aria-expanded")).toBe("true");
  await fireEvent.keyDown(knopf, { key: "Escape" });
  expect(knopf.getAttribute("aria-expanded")).toBe("false");
  for (const f of Object.values(eigene)) expect(f).toHaveBeenCalledTimes(1);
});
