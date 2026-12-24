// @vitest-environment node
import { describe, expect, it } from "vitest";
import { stufe, stufeVonZehn, prozent } from "./stufe.ts";

// Zahl und Prozentzeichen trennt ein geschütztes Leerzeichen
const p = (zahl: string) => `${zahl}${String.fromCharCode(160)}%`;

describe("stufe", () => {
  it("teilt Prozent an 90 und 82, nach dem ganzen Wert, der auch dasteht", () => {
    expect(stufe(100)).toBe("gut");
    expect(stufe(90)).toBe("gut");
    expect(stufe(89.6)).toBe("gut");
    expect(stufe(89.4)).toBe("zaeh");
    expect(stufe(82)).toBe("zaeh");
    expect(stufe(81.5)).toBe("zaeh");
    expect(stufe(81.4)).toBe("schlecht");
    expect(stufe(0)).toBe("schlecht");
  });

  it("teilt n von 10 an 9 und 7", () => {
    expect(stufeVonZehn(10)).toBe("gut");
    expect(stufeVonZehn(9)).toBe("gut");
    expect(stufeVonZehn(8)).toBe("zaeh");
    expect(stufeVonZehn(7)).toBe("zaeh");
    expect(stufeVonZehn(6)).toBe("schlecht");
  });

  it("schreibt Prozent mit Komma und geschütztem Leerzeichen", () => {
    expect(prozent(90.1, 1)).toBe(p("90,1"));
    expect(prozent(6, 1)).toBe(p("6,0"));
    expect(prozent(79)).toBe(p("79"));
    expect(prozent(79.6)).toBe(p("80"));
  });
});
