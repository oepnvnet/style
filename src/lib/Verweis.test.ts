import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Verweis from "./Verweis.svelte";

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

afterEach(cleanup);

describe("Verweis", () => {
  it("ist ein Verweis mit Ziel und Text", () => {
    render(Verweis, { href: "/quellen", children: text("17 Quellen") });
    const verweis = screen.getByRole("link", { name: "17 Quellen" });
    expect(verweis.getAttribute("href")).toBe("/quellen");
    expect(verweis.classList.contains("verweis")).toBe(true);
  });

  it("gibt weitere Angaben an den Verweis weiter", () => {
    render(Verweis, { props: { href: "https://example.org", target: "_blank", rel: "noopener", children: text("Quelle") } });
    const verweis = screen.getByRole("link", { name: "Quelle" });
    expect(verweis.getAttribute("target")).toBe("_blank");
    expect(verweis.getAttribute("rel")).toBe("noopener");
  });
});
