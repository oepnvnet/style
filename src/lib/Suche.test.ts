import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import Suche from "./Suche.svelte";

afterEach(cleanup);

const gruppen = [
  { name: "Bahnhöfe", eintraege: [
    { wert: "koblenz-hbf", name: "Koblenz Hbf", zusatz: "Rheinland-Pfalz" },
    { wert: "koblenz-stadtmitte", name: "Koblenz Stadtmitte", zusatz: "Rheinland-Pfalz" },
  ] },
  { name: "Linien", eintraege: [
    { wert: "re-5", name: "RE 5", zusatz: "Wesel nach Koblenz" },
    { wert: "rb-26", name: "RB 26", zusatz: "Köln nach Mainz" },
  ] },
];

// Bindet wert wie bind:wert in einer Seite: reaktiv (SvelteMap, Runen gibt es nur in .svelte.js) und zum Nachsehen
function zeige(weitere = {}) {
  const werte = new SvelteMap([["wert", ""]]);
  const stand = { get wert() { return werte.get("wert"); } };
  const onwahl = vi.fn();
  const onsuche = vi.fn();
  render(Suche, { props: { name: "Ort, Linie oder Verbund", gruppen, onwahl, onsuche, get wert() { return werte.get("wert")!; }, set wert(w) { werte.set("wert", w); }, ...weitere } });
  const feld = screen.getByRole<HTMLInputElement>("combobox", { name: "Ort, Linie oder Verbund" });
  return { stand, onwahl, onsuche, feld };
}

async function tippe(feld: HTMLElement, text: string) {
  feld.focus();
  await fireEvent.input(feld, { target: { value: text } });
}

const markiert = (feld: HTMLElement) => document.getElementById(feld.getAttribute("aria-activedescendant")!)?.querySelector("b")!.textContent;

describe("Suche", () => {
  it("hält jeden Treffer in einer Zeile und behält das letzte Stück des Namens ganz", async () => {
    const lang = [{ name: "Orte", eintraege: [{ wert: "a", name: "Bad Salzdetfurth/Südstadtcenter" }, { wert: "b", name: "Bebra" }] }];
    const { feld } = zeige({ gruppen: lang });
    await tippe(feld, "bad");
    const [erster, zweiter] = screen.getAllByRole("option");
    expect(erster.querySelector("b")!.title).toBe("Bad Salzdetfurth/Südstadtcenter");
    expect(erster.querySelector<HTMLElement>(".anfang")!.textContent).toBe("Bad Salzdetfurth/");
    expect(erster.querySelector<HTMLElement>(".ende")!.textContent).toBe("Südstadtcenter");
    expect(zweiter.querySelector<HTMLElement>(".ende")).toBeNull();
    expect(zweiter.querySelector("b")!.textContent).toBe("Bebra");
  });

  it("zeigt den Hinweis einer Gruppe unter ihren Einträgen und auch ohne Einträge", async () => {
    const { feld } = zeige({ gruppen: [{ ...gruppen[0], hinweis: "lädt noch" }, { name: "Züge", eintraege: [], hinweis: "Züge laden gerade nicht." }] });
    await tippe(feld, "kobl");
    expect(screen.getByRole("group", { name: "Bahnhöfe" }).textContent).toContain("lädt noch");
    expect(screen.getByRole("group", { name: "Züge" }).textContent).toContain("Züge laden gerade nicht.");
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("behält den angesteuerten Eintrag, wenn darüber eine Gruppe dazukommt", async () => {
    const stand = new SvelteMap([["gruppen", [gruppen[1]]]]);
    const onwahl = vi.fn();
    render(Suche, { props: { name: "Ort", wert: "r", onwahl, get gruppen() { return stand.get("gruppen")!; } } });
    const feld = screen.getByRole<HTMLInputElement>("combobox", { name: "Ort" });
    await tippe(feld, "rb");
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    expect(markiert(feld)).toBe("RB 26");
    stand.set("gruppen", gruppen);
    flushSync();
    expect(markiert(feld)).toBe("RB 26");
    await fireEvent.keyDown(feld, { key: "Enter" });
    expect(onwahl.mock.calls[0][0].wert).toBe("rb-26");
  });

  it("öffnet die Liste erst mit Text und meldet jede Eingabe", async () => {
    const { feld, onsuche } = zeige();
    expect(feld.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
    await tippe(feld, "kobl");
    expect(onsuche).toHaveBeenCalledWith("kobl");
    expect(feld.getAttribute("aria-expanded")).toBe("true");
    const liste = screen.getByRole("listbox");
    expect(feld.getAttribute("aria-controls")).toBe(liste.id);
    expect(screen.getAllByRole("option").map((o) => o.querySelector("b")!.textContent)).toEqual(["Koblenz Hbf", "Koblenz Stadtmitte", "RE 5", "RB 26"]);
    expect(screen.getByRole("group", { name: "Linien" })).toBeTruthy();
  });

  it("bleibt zu, wenn es keine Vorschläge gibt", async () => {
    const { feld } = zeige({ gruppen: [{ name: "Bahnhöfe", eintraege: [] }] });
    await tippe(feld, "xyz");
    expect(feld.getAttribute("aria-expanded")).toBe("false");
    expect(feld.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("wandert mit den Pfeiltasten über die Gruppen und wählt mit Enter", async () => {
    const { feld, onwahl, stand } = zeige();
    await tippe(feld, "kobl");
    expect(markiert(feld)).toBe("Koblenz Hbf");
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    expect(markiert(feld)).toBe("RE 5");
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    await fireEvent.keyDown(feld, { key: "ArrowUp" });
    expect(markiert(feld)).toBe("RE 5");
    expect(screen.getByRole("option", { selected: true }).querySelector("b")!.textContent).toBe("RE 5");
    await fireEvent.keyDown(feld, { key: "Enter" });
    expect(onwahl).toHaveBeenCalledTimes(1);
    expect(onwahl).toHaveBeenCalledWith(gruppen[1].eintraege[0]);
    expect(stand.wert).toBe("RE 5");
    expect(feld.getAttribute("aria-expanded")).toBe("false");
  });

  it("springt am Ende zum Anfang und vom Anfang ans Ende", async () => {
    const { feld } = zeige();
    await tippe(feld, "kobl");
    await fireEvent.keyDown(feld, { key: "ArrowUp" });
    expect(markiert(feld)).toBe("RB 26");
    await fireEvent.keyDown(feld, { key: "ArrowDown" });
    expect(markiert(feld)).toBe("Koblenz Hbf");
  });

  it("wählt mit einem Klick auf den Eintrag", async () => {
    const { feld, onwahl, stand } = zeige();
    await tippe(feld, "kobl");
    await fireEvent.click(screen.getByTitle("Koblenz Stadtmitte"));
    expect(onwahl).toHaveBeenCalledWith(gruppen[0].eintraege[1]);
    expect(stand.wert).toBe("Koblenz Stadtmitte");
  });

  it("Escape schließt erst die Liste und leert beim zweiten Mal den Text", async () => {
    const { feld, onwahl, onsuche, stand } = zeige();
    await tippe(feld, "kobl");
    await fireEvent.keyDown(feld, { key: "Escape" });
    expect(feld.getAttribute("aria-expanded")).toBe("false");
    expect(stand.wert).toBe("kobl");
    await fireEvent.keyDown(feld, { key: "Escape" });
    expect(stand.wert).toBe("");
    expect(onsuche).toHaveBeenLastCalledWith("");
    expect(onwahl).not.toHaveBeenCalled();
  });

  it("der Leeren-Knopf erscheint mit Text und leert das Feld", async () => {
    const { feld, stand } = zeige();
    expect(screen.queryByRole("button", { name: "Suche leeren" })).toBeNull();
    await tippe(feld, "kobl");
    await fireEvent.click(screen.getByRole("button", { name: "Suche leeren" }));
    expect(stand.wert).toBe("");
    expect(feld.value).toBe("");
    expect(document.activeElement).toBe(feld);
    expect(screen.queryByRole("button", { name: "Suche leeren" })).toBeNull();
  });

  it("sagt in der Liste, wenn nichts passt, und Escape schließt diese Zeile zuerst", async () => {
    const { feld, stand } = zeige({ gruppen: [], hinweis: "Nichts gefunden. Anders schreiben oder weniger Buchstaben eingeben." });
    await tippe(feld, "xyz");
    expect(screen.getByRole("status").textContent).toBe("Nichts gefunden. Anders schreiben oder weniger Buchstaben eingeben.");
    expect(feld.getAttribute("aria-expanded")).toBe("true");
    await fireEvent.keyDown(feld, { key: "Escape" });
    expect(screen.queryByRole("status")).toBeNull();
    expect(stand.wert).toBe("xyz");
  });

  it("zeigt einen Fehler direkt unter dem Feld und verknüpft ihn", () => {
    const { feld } = zeige({ fehler: "Die Suche antwortet gerade nicht. Gleich noch einmal versuchen." });
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toBe("Die Suche antwortet gerade nicht. Gleich noch einmal versuchen.");
    expect(feld.getAttribute("aria-invalid")).toBe("true");
    expect(feld.getAttribute("aria-describedby")).toBe(meldung.id);
  });
});
