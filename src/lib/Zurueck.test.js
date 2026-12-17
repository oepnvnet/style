import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Zurueck from "./Zurueck.svelte";

const text = (t) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

afterEach(cleanup);

describe("Zurueck", () => {
  it("ist mit href ein Verweis mit Pfeil", () => {
    render(Zurueck, { href: "/de", children: text("Deutschland") });
    const verweis = screen.getByRole("link", { name: "Deutschland" });
    expect(verweis.getAttribute("href")).toBe("/de");
    expect(verweis.querySelector("svg path").getAttribute("d")).toBe("M12 4.5 6.5 10l5.5 5.5");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("ist ohne href ein Knopf, der onclick ruft", async () => {
    const onclick = vi.fn();
    render(Zurueck, { children: text("Deutschland"), onclick });
    await fireEvent.click(screen.getByRole("button", { name: "Deutschland" }));
    expect(onclick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
