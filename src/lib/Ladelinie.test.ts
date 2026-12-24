import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import Ladelinie from "./Ladelinie.svelte";

afterEach(cleanup);

describe("Ladelinie", () => {
  it("mit Anteil nennt sie den Stand in Prozent und füllt sich so weit", () => {
    render(Ladelinie, { anteil: 0.62, name: "Tag laden" });
    const linie = screen.getByRole("progressbar", { name: "Tag laden" });
    expect(linie.getAttribute("aria-valuenow")).toBe("62");
    expect(linie.getAttribute("aria-valuemin")).toBe("0");
    expect(linie.getAttribute("aria-valuemax")).toBe("100");
    expect(linie.querySelector("i")!.style.width).toBe("62%");
  });

  it("hält den Anteil zwischen 0 und 1", () => {
    render(Ladelinie, { anteil: 1.4, name: "Zu viel" });
    render(Ladelinie, { anteil: -0.2, name: "Zu wenig" });
    expect(screen.getByRole("progressbar", { name: "Zu viel" }).getAttribute("aria-valuenow")).toBe("100");
    expect(screen.getByRole("progressbar", { name: "Zu wenig" }).getAttribute("aria-valuenow")).toBe("0");
  });

  it("ohne Anteil nennt sie keinen Wert und wandert", () => {
    render(Ladelinie, {});
    const linie = screen.getByRole("progressbar", { name: "Lädt" });
    expect(linie.hasAttribute("aria-valuenow")).toBe(false);
    expect(linie.querySelector("i")!.classList.contains("unbestimmt")).toBe(true);
  });
});
