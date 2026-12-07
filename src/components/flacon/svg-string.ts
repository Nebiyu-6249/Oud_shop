// The engraved drawing as a standalone SVG document, with its colours written
// in, for places that cannot use the page's CSS: the OG images.

import type { FlaconParams } from "@/lib/flacon";
import { botanical } from "./botanicals";
import { VIEW_H, VIEW_W, buildFlacon } from "./geometry";
import type { Stroke } from "./kit";

const strokes = (list: Stroke[], weight: number) =>
  list.map((s) => `<path d="${s.d}" stroke-width="${(s.fine ? weight * 0.45 : weight).toFixed(3)}"/>`).join("");

export function flaconSvg(params: FlaconParams, colours: { ink: string; base: string }): string {
  const f = buildFlacon(params);
  const c = f.cartouche;
  const scale = c.size / 100;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="${VIEW_W * 2}" height="${VIEW_H * 2}" ` +
    `fill="none" stroke="${colours.ink}" stroke-linecap="round" stroke-linejoin="round">` +
    `<defs><clipPath id="c"><path d="${f.body}"/></clipPath></defs>` +
    `<g clip-path="url(#c)">${strokes(f.inside, 1.1)}</g>` +
    `<path d="${f.body}" stroke-width="1.6"/>` +
    strokes(f.outside, 1.2) +
    `<path d="${c.d}" stroke-width="1.1" fill="${colours.base}"/>` +
    `<g transform="translate(${c.x - c.size / 2} ${c.y - c.size / 2}) scale(${scale})">${strokes(botanical(params.ornament), 1.1 / scale / 1.6)}</g>` +
    `</svg>`
  );
}
