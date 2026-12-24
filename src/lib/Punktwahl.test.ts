import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import Punktwahl from "./Punktwahl.svelte";

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

// Zwei Punkte, die wie mit bind:gruppe an einem gemeinsamen Wert hängen
function gruppeMit(start: string, gesperrt = false) {
  const stand = { gruppe: start };
  const props = (wert: string, name: string, disabled = false) => ({
    props: { wert, name: "tage", disabled, children: text(name), get gruppe() { return stand.gruppe; }, set gruppe(v) { stand.gruppe = v; } },
  });
  render(Punktwahl, props("werktags", "Werktags"));
  render(Punktwahl, props("wochenende", "Am Wochenende", gesperrt));
  return stand;
}

afterEach(cleanup);

describe("Punktwahl", () => {
  it("hakt den Punkt an, dessen Wert gewählt ist, und trägt den Namen der Gruppe", () => {
    gruppeMit("werktags");
    const werktags = screen.getByRole<HTMLInputElement>("radio", { name: "Werktags" });
    expect(werktags.checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Am Wochenende" }).checked).toBe(false);
    expect(werktags.name).toBe("tage");
    expect(werktags.value).toBe("werktags");
  });

  it("schreibt den Wert des geklickten Punkts in die Gruppe", async () => {
    const stand = gruppeMit("werktags");
    await fireEvent.click(screen.getByText("Am Wochenende"));
    expect(stand.gruppe).toBe("wochenende");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Am Wochenende" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Werktags" }).checked).toBe(false);
  });

  it("gibt onchange weiter", async () => {
    const onchange = vi.fn();
    render(Punktwahl, { wert: "feiertags", name: "tage", children: text("Feiertags"), onchange });
    await fireEvent.click(screen.getByRole<HTMLInputElement>("radio", { name: "Feiertags" }));
    expect(onchange).toHaveBeenCalledTimes(1);
  });

  it("bleibt gesperrt, wie er ist", () => {
    const stand = gruppeMit("werktags", true);
    const gesperrt = screen.getByRole<HTMLInputElement>("radio", { name: "Am Wochenende" });
    gesperrt.click();
    expect(gesperrt.checked).toBe(false);
    expect(stand.gruppe).toBe("werktags");
  });
});
