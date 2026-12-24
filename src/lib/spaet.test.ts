// @vitest-environment node
import { describe, expect, it } from "vitest";
import { spaet, spaetOben } from "./spaet.ts";

describe("spaet", () => {
  it("zählt alles, was nicht pünktlich war, als zu spät, zwischen 0 und 100", () => {
    expect(spaet(82)).toBe(18);
    expect(spaet(100)).toBe(0);
    expect(spaet(104)).toBe(0);
    expect(spaet(-3)).toBe(100);
  });

  it("nimmt die kleinste runde Obergrenze, die reicht", () => {
    expect(spaetOben([2, 18.4])).toBe(20);
    expect(spaetOben([20])).toBe(20);
    expect(spaetOben([20.1])).toBe(30);
    expect(spaetOben([61])).toBe(80);
    expect(spaetOben([])).toBe(10);
    expect(spaetOben([NaN, 5])).toBe(10);
  });
});
