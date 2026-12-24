// @vitest-environment node
import { expect, it } from "vitest";
import { trefferflaechen, type Ecke } from "./treffer.ts";

// Ob ein Punkt in einem konvexen Vieleck liegt
const drin = (f: Ecke[], [x, y]: Ecke) => f.every(([ax, ay], i) => { const [bx, by] = f[(i + 1) % f.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-9; });

it("gibt jedem Punkt eine Fläche für den Finger und teilt sie zwischen engen Nachbarn in der Mitte", () => {
  const [a, b, allein] = trefferflaechen([[100, 100], [120, 100], [400, 400]], 47);
  expect([[353.5, 400], [446.5, 400], [400, 353.5], [433, 433]].every((p) => drin(allein, p as Ecke))).toBe(true);
  // Zwischen a und b entscheidet, wer näher ist; auch weit neben den Punkten
  expect([drin(a, [109, 100]), drin(b, [109, 100])]).toEqual([true, false]);
  expect([drin(a, [111, 130]), drin(b, [111, 130])]).toEqual([false, true]);
  expect(drin(a, [60, 100])).toBe(true);
});
