// The engraved bands carry real Arabic: the instrument's name and the four
// realms' names (nameAr, from the seed), each pair parted by an 8-point star.
//
// DRAFT: like every Arabic string on the site (see messages/ar.json and
// prisma/seed-data.ts), this band text was written by the developer and
// needs review by a native Arabic speaker before launch.
//
// Everything here is pure layout. A band is an axis segment: degrees round a
// ring, or units along the rim's straight strip. Arabic reads right to left,
// and on a ring drawn clockwise (y down) "right" at the top is the higher
// angle, so the first phrase always takes the high end of the axis.

import { polar } from "@/components/flacon/kit";
import type { EngravedText } from "./geometry";

export const INSTRUMENT_AR = "أسطرلاب";

/** The phrases of the band, in reading order. */
export const inscription = (realmNamesAr: string[]) => [INSTRUMENT_AR, ...realmNamesAr];

/**
 * Advance width of Arabic text in Reem Kufi, in ems, for where it cannot be
 * measured (the server-rendered SVG). Calibrated against the real font; it
 * errs wide, so an estimated phrase never overflows its slot.
 */
export function estimateEm(text: string): number {
  let w = 0;
  for (const ch of text) w += ch === " " ? EM.space : EM.letter;
  return w;
}
export const EM = { letter: 0.5, space: 0.28 };

/**
 * Reem Kufi's ink sits this share of the size above the middle of its em box
 * (it reaches 0.79 above and 0.44 below). Renderers set text on the em box's
 * middle, lowered by this much, so the letters sit centred on the band.
 */
export const KUFI_RAISE = 0.172;

/** The star between phrases, as a share of the font size: its slot width and its radius. */
export const STAR = { width: 1.3, radius: 0.32 };

export type Slot = { text: string; from: number; to: number };
export type BandLayout = { slots: Slot[]; stars: number[]; slack: number };

/**
 * Lays phrases along [from, to]: one slot per phrase, sized by its width plus
 * an equal share of the slack, with a star between neighbours. A closed band
 * (a full ring, or a strip that tiles) also has a star at its seam, which
 * sits at both ends. Negative slack means the phrases do not fit.
 */
export function layoutBand(
  phrases: string[],
  width: (text: string) => number,
  from: number,
  to: number,
  star: number,
  closed = false,
): BandLayout {
  const n = phrases.length;
  const widths = phrases.map(width);
  const stars = closed ? n : n - 1;
  const slack = to - from - widths.reduce((a, b) => a + b, 0) - stars * star;
  const extra = slack / n;
  const slots: Slot[] = [];
  const marks: number[] = [];
  let x = to;
  if (closed) {
    marks.push(to, from);
    x -= star / 2;
  }
  phrases.forEach((text, i) => {
    const w = widths[i] + extra;
    slots.push({ text, from: x - w, to: x });
    x -= w;
    if (i < n - 1) {
      marks.push(x - star / 2);
      x -= star;
    }
  });
  return { slots, stars: marks, slack };
}

/**
 * Centres of a phrase's words, laid right to left about `mid`: whole words,
 * never single letters, so the script stays joined.
 */
export function placeWords(words: string[], widths: number[], space: number, mid: number): number[] {
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  let x = mid + total / 2;
  return widths.map((w) => {
    const c = x - w / 2;
    x -= w + space;
    return c;
  });
}

/**
 * Splits phrases, in order, into `n` runs whose estimated lengths are as even
 * as possible: for bands broken into segments, like the wear ring's.
 */
export function splitRuns(phrases: string[], n: number, width: (text: string) => number, star: number): string[][] {
  const len = (run: string[]) => run.reduce((a, p) => a + width(p), 0) + Math.max(0, run.length - 1) * star;
  let best: string[][] = [];
  let bestMax = Infinity;
  // every way of cutting the list into n non-empty runs; the lists are tiny
  const cut = (start: number, left: number, acc: string[][]) => {
    if (left === 1) {
      const runs = [...acc, phrases.slice(start)];
      const max = Math.max(...runs.map(len));
      if (runs.every((r) => r.length) && max < bestMax) {
        bestMax = max;
        best = runs;
      }
      return;
    }
    for (let end = start + 1; end <= phrases.length - left + 1; end++) cut(end, left - 1, [...acc, phrases.slice(start, end)]);
  };
  if (n >= phrases.length) return phrases.map((p) => [p]);
  cut(0, n, []);
  return best;
}

/** Width of text in drawing units at a font size; measured by canvas, so linear in size. */
export type Measure = (text: string, size: number) => number;

/** A phrase's words at `size`, shrunk if the phrase would overflow `room`. */
function fitWords(text: string, size: number, room: number, measure: Measure) {
  const words = text.split(" ");
  const at = (z: number) => ({
    widths: words.map((w) => measure(w, z)),
    space: measure(" ", z),
  });
  let z = size;
  let m = at(z);
  const total = m.widths.reduce((a, b) => a + b, 0) + m.space * (words.length - 1);
  if (total > room) {
    z = (size * room) / total;
    m = at(z);
  }
  return { words, size: z, ...m };
}

/**
 * The words of each slot along a ring of radius r (slots in degrees), as
 * engraved texts: each whole word set straight on the tangent at its centre,
 * right to left, upright at the top of the ring.
 */
export function arcWords(slots: Slot[], r: number, size: number, measure: Measure): EngravedText[] {
  const deg = 180 / (Math.PI * r);
  return slots.flatMap((s) => {
    const f = fitWords(s.text, size, ((s.to - s.from) / deg) * 0.96, measure);
    const centres = placeWords(f.words, f.widths.map((w) => w * deg), f.space * deg, (s.from + s.to) / 2);
    return f.words.map((text, i) => {
      const [x, y] = polar([0, 0], r - KUFI_RAISE * f.size, centres[i]);
      return { text, x, y, rotate: centres[i] + 90, size: f.size, font: "kufi" as const, dir: "rtl" as const };
    });
  });
}

/** The words of each slot along a straight band (slots in units along x), centred on line y. */
export function lineWords(slots: Slot[], y: number, size: number, measure: Measure): EngravedText[] {
  return slots.flatMap((s) => {
    const f = fitWords(s.text, size, (s.to - s.from) * 0.96, measure);
    const centres = placeWords(f.words, f.widths, f.space, (s.from + s.to) / 2);
    return f.words.map((text, i) => ({
      text,
      x: centres[i],
      y: y + KUFI_RAISE * f.size,
      rotate: 0,
      size: f.size,
      font: "kufi" as const,
      dir: "rtl" as const,
    }));
  });
}
