import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet, flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import Fenster from "./Fenster.svelte";

afterEach(cleanup);

// jsdom kennt <dialog>, aber weder showModal() noch close(). Die Ersatzteile tun, was der Browser tut:
// open setzen und beim Schließen das Ereignis close schicken. Escape schließt im Browser über genau dieses close().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const inhalt = createRawSnippet(() => ({ render: () => `<p>Der Link zeigt Köln Hbf am 16. Dezember.</p>` }));
const knoepfe = createRawSnippet(() => ({ render: () => `<button>Link kopieren</button>` }));

function zeige(offen = false) {
  const stand = new SvelteMap([["offen", offen]]);
  const onzu = vi.fn();
  render(Fenster, { props: { titel: "Ansicht teilen", children: inhalt, knoepfe, onzu, get offen() { return stand.get("offen")!; }, set offen(o) { stand.set("offen", o); } } });
  const fenster = document.querySelector("dialog")!;
  return { stand, onzu, fenster };
}

describe("Fenster", () => {
  it("öffnet modal, sobald offen wahr wird, mit Titel als Namen", () => {
    const zeigeModal = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    const { stand, fenster } = zeige();
    expect(fenster.open).toBe(false);
    stand.set("offen", true);
    flushSync();
    expect(zeigeModal).toHaveBeenCalledTimes(1);
    expect(fenster.open).toBe(true);
    const dialog = screen.getByRole("dialog", { name: "Ansicht teilen" });
    expect(dialog.textContent).toContain("Der Link zeigt Köln Hbf am 16. Dezember.");
    expect(screen.getByRole("button", { name: "Link kopieren" })).toBeTruthy();
    zeigeModal.mockRestore();
  });

  it("geht zu, wenn die Seite offen auf false setzt, und meldet es", () => {
    const { stand, onzu, fenster } = zeige(true);
    expect(fenster.open).toBe(true);
    stand.set("offen", false);
    flushSync();
    expect(fenster.open).toBe(false);
    expect(onzu).toHaveBeenCalledTimes(1);
  });

  it("Escape (der Browser ruft close) setzt offen auf false und meldet es", () => {
    const { stand, onzu, fenster } = zeige(true);
    fenster.close();
    flushSync();
    expect(stand.get("offen")).toBe(false);
    expect(onzu).toHaveBeenCalledTimes(1);
  });

  it("hat einen Knopf, der es schließt", async () => {
    const { stand, onzu } = zeige(true);
    await fireEvent.click(screen.getByRole("button", { name: "Schließen" }));
    expect(stand.get("offen")).toBe(false);
    expect(onzu).toHaveBeenCalledTimes(1);
  });

  it("ein Klick neben das Fenster schließt es, ein Klick hinein nicht", async () => {
    const { stand, onzu, fenster } = zeige(true);
    const absatz = screen.getByText("Der Link zeigt Köln Hbf am 16. Dezember.");
    await fireEvent.pointerDown(absatz);
    await fireEvent.click(absatz);
    expect(fenster.open).toBe(true);
    // Druck im Inhalt, Loslassen draußen: so endet das Markieren von Text, das schließt nichts
    await fireEvent.pointerDown(absatz);
    await fireEvent.click(fenster);
    expect(fenster.open).toBe(true);
    expect(stand.get("offen")).toBe(true);

    await fireEvent.pointerDown(fenster);
    await fireEvent.click(fenster);
    expect(fenster.open).toBe(false);
    expect(stand.get("offen")).toBe(false);
    expect(onzu).toHaveBeenCalledTimes(1);
  });
});
