import { describe, expect, it } from "vitest";
import { realms } from "../../prisma/seed-data";
import { contrast, luminance, over, scrimOverWorstCase } from "./contrast";
import { beatPalettes, HOUSE, paletteAt } from "./grade";
import { BEAT_WINDOW, REALM_LABEL, SCRIM_BEATS } from "./sequence";

// The story line is set in the ink at 90% (text-realm-ink/90).
const LINE_ALPHA = 0.9;
const TITLE_MIN = 3;
const LINE_MIN = 4.5;

const scrim = scrimOverWorstCase();
const titleContrast = (accent: string) => contrast(accent, scrim);
const lineContrast = (ink: string) => contrast(over(ink, LINE_ALPHA, scrim), scrim);

describe("contrast helpers", () => {
  it("matches the WCAG reference values", () => {
    expect(luminance("#ffffff")).toBeCloseTo(1, 6);
    expect(luminance("#000000")).toBe(0);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 6);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("composites in sRGB", () => {
    expect(over("#000000", 0.5, "#ffffff")).toBe("#808080");
    expect(over("#123456", 1, "#ffffff")).toBe("#123456");
  });
});

describe("beat overlays over the scrim, at the scrim's worst case", () => {
  const cases = [
    { name: "house (descent)", palette: HOUSE },
    ...realms.map((r) => ({ name: r.slug, palette: r.palette })),
  ];

  it.each(cases)("$name: title at least 3:1, story line at least 4.5:1", ({ palette }) => {
    expect(titleContrast(palette.accent)).toBeGreaterThanOrEqual(TITLE_MIN);
    expect(lineContrast(palette.ink)).toBeGreaterThanOrEqual(LINE_MIN);
  });

  it("covers every realm on the home page, the Still-Water Garden included", () => {
    expect(realms.map((r) => r.slug).sort()).toEqual(Object.keys(REALM_LABEL).sort());
  });

  // On the home page the grade blends between beats, so check what is on
  // screen across each scrimmed beat's whole window, not only at its label.
  it("holds across every scrimmed beat's window as the grade blends", () => {
    const palettes = beatPalettes(Object.fromEntries(realms.map((r) => [r.slug, r.palette])));
    for (const label of SCRIM_BEATS) {
      const [a, b] = BEAT_WINDOW[label];
      for (let i = 0; i <= 50; i++) {
        const p = paletteAt(a + ((b - a) * i) / 50, palettes);
        expect(titleContrast(p.accent), `${label} title`).toBeGreaterThanOrEqual(TITLE_MIN);
        expect(lineContrast(p.ink), `${label} line`).toBeGreaterThanOrEqual(LINE_MIN);
      }
    }
  });
});
