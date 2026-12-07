// Engraved drawings for the things an oud house sells that are not bottles:
// oud wood chips in a lidded wooden box, and the mabkhara (incense burner),
// on charcoal or electric. Same view box, stroke weights and cartouche as the
// flacons, so every product card reads as one set of plates. Pure: the same
// params always give the same drawing.

import type { MabkharaParams } from "@/lib/flacon";
import type { FlaconDrawing } from "./geometry";
import { type P, type Stroke, circle, ellipse, line, poly, pt, smooth } from "./kit";

const CX = 100;
const BASE = 296;

/** A small deterministic generator, so shards and wisps never change between renders. */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** The pointed horseshoe-arch cartouche the botanical sits in, as on the flacons. */
function arch(x: number, y: number, size: number) {
  const w = size / 2;
  const top = y - size * 0.62;
  const d =
    `M${pt([x - w, y + size * 0.5])}L${pt([x - w, y - size * 0.1])}` +
    `C${pt([x - w * 1.12, top + size * 0.12])} ${pt([x - w * 0.35, top])} ${pt([x, top - size * 0.08])}` +
    `C${pt([x + w * 0.35, top])} ${pt([x + w * 1.12, top + size * 0.12])} ${pt([x + w, y - size * 0.1])}` +
    `L${pt([x + w, y + size * 0.5])}Z`;
  return { d, x, y: y - size * 0.08, size: size * 0.82 };
}

/** A few struck lines for the shadow on the ground. */
function groundShadow(halfWidth: number): Stroke[] {
  return [1, 0.75, 0.5].map((f, i) => {
    const w = halfWidth * 1.2 * f;
    return { d: line([CX - w * 0.6, BASE + 4 + i * 4], [CX + w, BASE + 4 + i * 4]), fine: i > 0 };
  });
}

/** A wood chip: a long splinter with a grain line down it. */
function shard(c: P, angle: number, len: number, w: number): Stroke[] {
  const a = (angle * Math.PI) / 180;
  const u = (s: number, v: number): P => [c[0] + s * Math.cos(a) - v * Math.sin(a), c[1] + s * Math.sin(a) + v * Math.cos(a)];
  return [
    { d: poly([u(-len / 2, 0), u(-len / 4, -w / 2), u(len / 3, -w / 2.4), u(len / 2, 0), u(len / 5, w / 2), u(-len / 3, w / 2.2)], true) },
    { d: line(u(-len / 3, 0.4), u(len / 3, -0.3)), fine: true },
  ];
}

/**
 * Oud wood chips in a lidded box, lid open. The box is seen from the front
 * and a little above: the front face (the body, grained), the opening behind
 * its rim heaped with chips, the lid standing open on its hinges with the
 * cartouche on its inner face, brass corners and a hasp.
 */
export function buildChest(): FlaconDrawing {
  const L = 38;
  const R = 162;
  const TOP = 208;
  const FOOT = 284;
  const body = poly(
    [
      [L, TOP],
      [R, TOP],
      [R, FOOT],
      [R + 4, FOOT],
      [R + 4, FOOT + 8],
      [L - 4, FOOT + 8],
      [L - 4, FOOT],
      [L, FOOT],
    ],
    true,
  );

  // the grain across the front, wandering a little, with one knot
  const inside: Stroke[] = [];
  for (let k = 0, y = TOP + 6; y < FOOT; y += 5.5, k++) {
    const pts: P[] = [];
    for (let x = L - 2; x <= R + 2; x += 12) {
      const knot = Math.exp(-(((x - 120) / 16) ** 2) - (((y - 246) / 10) ** 2)) * 5;
      pts.push([x, y + Math.sin(x * 0.045 + k * 1.7) * 1.3 - knot]);
    }
    inside.push({ d: smooth(pts), fine: true });
  }
  inside.push({ d: ellipse([120, 244], 6, 2.6) });
  // the plinth's moulding
  inside.push({ d: line([L - 4, FOOT + 3], [R + 4, FOOT + 3]), fine: true });

  const outside: Stroke[] = [];
  // the opening, seen from above: back edge and inner rim
  const BACK = 188;
  outside.push({ d: poly([[L, TOP], [L + 12, BACK], [R - 12, BACK], [R, TOP]]) });
  outside.push({ d: poly([[L + 6, TOP - 3], [L + 16, BACK + 3], [R - 16, BACK + 3], [R - 6, TOP - 3]], true), fine: true });

  // the chips, heaped inside the rim
  const r = rand(7);
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const x = L + 22 + t * (R - L - 44) + (r() - 0.5) * 6;
    const y = TOP - 6 - Math.sin(t * Math.PI) * 9 - r() * 3;
    outside.push(...shard([x, y], -30 + r() * 60, 15 + r() * 9, 4 + r() * 2.5));
  }

  // the lid, open on its hinges and leaning back: its inner face toward us
  outside.push({ d: poly([[L + 8, BACK + 1], [L + 14, 100], [R - 14, 100], [R - 8, BACK + 1]], true) });
  outside.push({ d: poly([[L + 17, BACK - 6], [L + 21, 108], [R - 21, 108], [R - 17, BACK - 6]], true), fine: true });
  for (const x of [L + 26, R - 26]) outside.push({ d: poly([[x - 5, BACK - 3], [x + 5, BACK - 3], [x + 5, BACK + 4], [x - 5, BACK + 4]], true) });

  // brass corners and the hasp
  for (const [x, dx] of [
    [L, 1],
    [R, -1],
  ] as const) {
    outside.push({ d: poly([[x, TOP + 14], [x + dx * 0, TOP], [x + dx * 14, TOP]]) });
    outside.push({ d: poly([[x, FOOT - 14], [x, FOOT], [x + dx * 14, FOOT]]) });
  }
  outside.push({ d: poly([[CX - 6, TOP], [CX + 6, TOP], [CX + 6, TOP + 14], [CX - 6, TOP + 14]], true) });
  outside.push({ d: circle([CX, TOP + 18], 3.2) });
  outside.push(...groundShadow((R - L) / 2));

  return { body, inside, outside, cartouche: arch(CX, 150, 42) };
}

/** Right half of the mabkhara, base to rim, as (x, y). */
function mabkharaProfile(): P[] {
  const hw = (w: number, y: number): P => [CX + w, y];
  const bowl: P[] = [];
  // the bowl flares from the collar to the rim on a curve
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    bowl.push(hw(26 + 30 * t ** 1.7, 206 - 48 * t));
  }
  return [
    hw(52, 292),
    hw(52, 284),
    hw(46, 282),
    hw(32, 248),
    hw(35, 248),
    hw(35, 242),
    hw(22, 240),
    hw(14, 226),
    hw(14, 220),
    hw(20, 212),
    hw(26, 212),
    ...bowl,
    hw(58, 158),
    hw(58, 150),
  ];
}

/**
 * The mabkhara: a carved brass burner on a stepped square foot, a waisted
 * neck and a flared bowl. Charcoal: a coal on the rim with a chip of bakhoor
 * on it. Electric: a heating plate in the bowl, a dial on the foot and a cord.
 * Smoke wisps rise from both, unless the page draws its own (the hero).
 */
export function buildMabkhara(p: MabkharaParams, opts: { smoke?: boolean } = {}): FlaconDrawing {
  const right = mabkharaProfile();
  const left = right.map(([x, y]) => [2 * CX - x, y] as P).reverse();
  const body = poly([...right, ...left], true);

  const inside: Stroke[] = [];
  // lattice carved into the foot
  for (let k = -9; k <= 9; k++) {
    inside.push({ d: line([CX + k * 9 - 20, 284], [CX + k * 9 + 20, 248]), fine: true });
    inside.push({ d: line([CX + k * 9 + 20, 284], [CX + k * 9 - 20, 248]), fine: true });
  }
  // flutes on the bowl, following its flare
  for (let k = -6; k <= 6; k++) inside.push({ d: line([CX + k * 3.8, 208], [CX + k * 8.6, 160]), fine: true });
  // light from the upper left: hairlines down the right flank
  for (let k = 0; k < 5; k++) inside.push({ d: line([CX + 40 + k * 3, 292], [CX + 26 + k * 2.4, 248]), fine: true });
  inside.push({ d: line([CX - 35, 245], [CX + 35, 245]) });
  inside.push({ d: line([CX - 26, 209], [CX + 26, 209]) });

  const outside: Stroke[] = [
    // the rim and the bowl's opening
    { d: ellipse([CX, 150], 58, 6) },
    { d: ellipse([CX, 150], 50, 4), fine: true },
  ];
  // the foot's four little feet
  for (const x of [CX - 46, CX + 40]) outside.push({ d: poly([[x, 292], [x, 296], [x + 6, 296], [x + 6, 292]]) });

  if (p.heat === "charcoal") {
    // a coal on the rim, cracked, with a chip of bakhoor resting on it
    outside.push({
      d: smooth(
        [
          [CX - 19, 148],
          [CX - 15, 139],
          [CX - 4, 135],
          [CX + 9, 136],
          [CX + 18, 141],
          [CX + 17, 148],
        ],
        false,
      ),
    });
    outside.push({ d: poly([[CX - 8, 146], [CX - 4, 141], [CX + 1, 143]]), fine: true });
    outside.push({ d: poly([[CX + 6, 147], [CX + 9, 141]]), fine: true });
    outside.push({ d: poly([[CX - 6, 136], [CX - 1, 130], [CX + 8, 131], [CX + 6, 136]], true) });
  } else {
    // a heating plate in the bowl with a chip on it, a dial on the foot, the cord trailing away
    outside.push({ d: ellipse([CX, 146], 30, 3) });
    outside.push({ d: poly([[CX - 7, 145], [CX - 3, 139], [CX + 6, 140], [CX + 5, 145]], true) });
    outside.push({ d: circle([CX + 30, 288], 2.4) });
    outside.push({ d: smooth([[CX + 50, 289], [CX + 64, 292], [CX + 78, 302], [CX + 92, 306]]) });
  }

  if (opts.smoke !== false) {
    // three wisps, struck in fine curling lines
    const r = rand(p.heat === "charcoal" ? 11 : 23);
    for (let w = 0; w < 3; w++) {
      const x0 = CX - 6 + w * 6;
      const pts: P[] = [];
      for (let y = 128, k = 0; y > 40; y -= 11, k++) pts.push([x0 + Math.sin(k * 0.9 + w * 2.1) * (3 + k * 1.6) + (r() - 0.5) * 2, y]);
      outside.push({ d: smooth(pts), fine: w !== 1 });
    }
  }
  outside.push(...groundShadow(52));

  return { body, inside, outside, cartouche: arch(CX, 268, 26) };
}
