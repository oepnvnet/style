import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Blase from "./Blase.svelte";

afterEach(cleanup);

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe("Blase", () => {
  it("ist ein Tooltip mit dem Text und nimmt eine id für aria-describedby an", () => {
    render(Blase, { children: text("17 Uhr: 79 % pünktlich"), id: "blase-17" });
    const blase = screen.getByRole("tooltip");
    expect(blase.textContent).toBe("17 Uhr: 79 % pünktlich");
    expect(blase.id).toBe("blase-17");
  });
});
