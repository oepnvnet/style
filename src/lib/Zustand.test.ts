import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Zustand from "./Zustand.svelte";

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe("Zustand", () => {
  it("zeigt das Wort und trägt die Stufe als Klasse", () => {
    render(Zustand, { stufe: "schlecht", children: text("außer Betrieb") });
    const el = screen.getByText("außer Betrieb").parentElement;
    expect(el!.classList.contains("zustand")).toBe(true);
    expect(el!.classList.contains("schlecht")).toBe(true);
    expect(el!.classList.contains("gut")).toBe(false);
  });

  it("ist ohne Angabe gut", () => {
    render(Zustand, { children: text("in Betrieb") });
    expect(screen.getByText("in Betrieb").parentElement!.classList.contains("gut")).toBe(true);
  });
});
