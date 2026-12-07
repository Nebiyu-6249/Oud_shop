import { describe, expect, it } from "vitest";
import { realms } from "../../../prisma/seed-data";
import { estimateEm, inscription, INSTRUMENT_AR, layoutBand, placeWords, splitRuns } from "./inscription";
import { wearRing } from "./geometry";

const PHRASES = inscription(realms.map((r) => r.nameAr));

// Reem Kufi advances measured in Chrome, in ems (canvas measureText at 100px).
const MEASURED: Record<string, number> = {
  "أسطرلاب": 3.36,
  "صومعة الصقيع": 5.513,
  "بستان الماء الساكن": 6.635,
  "أتون الجمر": 3.13,
  "خان القوافل": 4.035,
};

describe("the inscription", () => {
  it("is the instrument's name and the four realms' Arabic names, in order", () => {
    expect(PHRASES).toEqual([INSTRUMENT_AR, "صومعة الصقيع", "بستان الماء الساكن", "أتون الجمر", "خان القوافل"]);
  });

  it("estimates every phrase at least as wide as Reem Kufi sets it", () => {
    for (const p of PHRASES) expect(estimateEm(p)).toBeGreaterThanOrEqual(MEASURED[p]);
  });
});

describe("layoutBand", () => {
  const w = (s: string) => s.length;

  it("puts the first phrase at the high end and fills the segment exactly", () => {
    const { slots, stars, slack } = layoutBand(["aaaa", "bb", "c"], w, 10, 30, 2);
    expect(slack).toBe(20 - 7 - 4);
    expect(slots.map((s) => s.text)).toEqual(["aaaa", "bb", "c"]);
    expect(slots[0].to).toBe(30);
    expect(slots[2].from).toBeCloseTo(10, 9);
    // slots run high to low with a star's width between neighbours
    expect(slots[0].from - slots[1].to).toBeCloseTo(2, 9);
    expect(stars).toHaveLength(2);
    stars.forEach((s, i) => expect(s).toBeCloseTo((slots[i].from + slots[i + 1].to) / 2, 9));
    // every slot is wide enough for its phrase
    for (const s of slots) expect(s.to - s.from).toBeGreaterThanOrEqual(w(s.text));
  });

  it("closes a ring with a star at the seam", () => {
    const { slots, stars } = layoutBand(["ab", "cd"], w, 0, 360, 4, true);
    expect(stars).toContain(360);
    expect(stars).toContain(0);
    expect(slots[0].to).toBe(358);
    expect(slots[1].from).toBeCloseTo(2, 9);
  });

  it("reports when the phrases do not fit", () => {
    expect(layoutBand(["abcdef"], w, 0, 4, 1).slack).toBeLessThan(0);
  });
});

describe("placeWords", () => {
  it("lays whole words right to left about the centre", () => {
    const c = placeWords(["one", "two"], [4, 2], 1, 0);
    // total 7: the first word spans [-0.5, 3.5] after the right edge at 3.5
    expect(c).toEqual([1.5, -2.5]);
    expect(c[0]).toBeGreaterThan(c[1]);
  });
});

describe("splitRuns", () => {
  it("keeps the order and balances the runs", () => {
    const runs = splitRuns(PHRASES, 3, estimateEm, 1.3);
    expect(runs.flat()).toEqual(PHRASES);
    expect(runs).toHaveLength(3);
    expect(runs.every((r) => r.length > 0)).toBe(true);
  });
});

describe("the wear ring's band", () => {
  const ring = wearRing(["Day", "Either", "Night"], ["day", "any", "night"], PHRASES);

  it("engraves every phrase once, whole, in Reem Kufi slots inside the ring", () => {
    const texts = ring.bands!.flatMap((b) => b.slots.map((s) => s.text));
    expect(texts).toEqual(PHRASES);
    for (const b of ring.bands!) {
      expect(b.r).toBeGreaterThan(0.365);
      expect(b.r).toBeLessThan(0.535);
      // every phrase fits its slot at the band's size, by the conservative estimate
      for (const s of b.slots) {
        const arc = (((s.to - s.from) * Math.PI) / 180) * b.r;
        expect(estimateEm(s.text) * b.size).toBeLessThanOrEqual(arc + 1e-9);
      }
    }
  });
});
