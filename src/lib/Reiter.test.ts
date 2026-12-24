import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import Reiter from "./Reiter.svelte";

const seiten = [{ wert: "ueberblick", name: "Überblick" }, { wert: "reise", name: "Reise" }, { wert: "zahlen", name: "Zahlen" }];

afterEach(cleanup);

describe("Reiter", () => {
  it("zeigt die aktuelle Seite an", () => {
    render(Reiter, { seiten, wert: "reise", name: "Seiten" });
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reise" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: "Überblick" }).hasAttribute("aria-current")).toBe(false);
  });

  it("wechselt per Klick und meldet den Wert", async () => {
    const onwahl = vi.fn();
    render(Reiter, { seiten, wert: "ueberblick", name: "Seiten", onwahl });
    await fireEvent.click(screen.getByRole("button", { name: "Zahlen" }));
    expect(onwahl).toHaveBeenCalledExactlyOnceWith("zahlen");
    expect(screen.getByRole("button", { name: "Zahlen" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: "Überblick" }).hasAttribute("aria-current")).toBe(false);
  });

  it("wird mit href zu Verweisen", () => {
    const mitZiel = seiten.map((s) => ({ ...s, href: `/${s.wert}` }));
    render(Reiter, { seiten: mitZiel, wert: "zahlen", name: "Seiten" });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Reise" }).getAttribute("href")).toBe("/reise");
    expect(screen.getByRole("link", { name: "Zahlen" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Reise" }).hasAttribute("aria-current")).toBe(false);
  });

  it("schreibt die Seite in den gebundenen Wert", async () => {
    let wert = "ueberblick";
    render(Reiter, { props: { seiten, name: "Seiten", get wert() { return wert; }, set wert(v) { wert = v; } } });
    await fireEvent.click(screen.getByRole("button", { name: "Reise" }));
    expect(wert).toBe("reise");
  });
});
