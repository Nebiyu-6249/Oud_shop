// WCAG contrast, and the scrim behind the home-page beat overlays.

import { HOUSE } from "./grade";

type RGB = [number, number, number];

const channels = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** WCAG 2 relative luminance of a #rrggbb colour. */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two opaque colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `fg` at `alpha` over an opaque `bg`, composited the way browsers do (in sRGB). */
export function over(fg: string, alpha: number, bg: string): string {
  const F = channels(fg);
  const B = channels(bg);
  return toHex(F.map((v, i) => v * alpha + B[i] * (1 - alpha)) as RGB);
}

/**
 * The scrim: the house night at this opacity behind the beat text, fading out
 * past the text's far edge. The page and the contrast test both read it here.
 */
export const SCRIM = { color: HOUSE.base, alpha: 0.85 };

export const scrimCss = () => {
  const [r, g, b] = channels(SCRIM.color);
  return `rgb(${r} ${g} ${b} / ${SCRIM.alpha})`;
};

/**
 * The scrim as the text sees it. The canvas under it can be anything from
 * black to a blown highlight, so the test takes the worst case: white.
 */
export const scrimOverWorstCase = () => over(SCRIM.color, SCRIM.alpha, "#ffffff");
