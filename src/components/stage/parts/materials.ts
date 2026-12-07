// Shared procedural materials. Brass is fully metallic with roughness varied
// by painted wear, never glossy.

import * as THREE from "three";
import { canvasTexture, paintWear, rand } from "../engrave";

let wear: THREE.Texture | null = null;

/** One tiling wear map shared by every brass part. */
export function wearMap() {
  wear ??= canvasTexture(paintWear(512, 11), { repeat: 3 });
  return wear;
}

export function brass(color = "#b08d57", roughness = 1) {
  return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: wearMap() });
}


function canvas(size: number, paint: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d")!, size);
  return c;
}

const cache = new Map<string, THREE.Material>();
const once = <T extends THREE.Material>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

/** Roughness for stone: weathered patches, from honed (darker) to raw (lighter), so the sheen varies. */
function stoneRoughness() {
  const r = rand(57);
  return canvasTexture(
    canvas(256, (ctx, s) => {
      ctx.fillStyle = "rgb(222,222,222)";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) {
        const v = Math.round(160 + r() * 95);
        ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        ctx.beginPath();
        ctx.arc(r() * s, r() * s, 6 + r() * 30, 0, Math.PI * 2);
        ctx.fill();
      }
    }),
    { repeat: 2 },
  );
}

/**
 * Dressed stone: mottled, with chisel marks cut deep enough to catch the
 * lamp, and roughness that varies across the face. With vertexColors the
 * geometry's per-vertex tint colours it (the map's tint is then a light grey).
 */
export function stone(tint = "#8a8478", opts: { vertexColors?: boolean } = {}) {
  return once(`stone${tint}${opts.vertexColors ? ":vc" : ""}`, () => {
    const r = rand(21);
    const tex = canvasTexture(
      canvas(256, (ctx, s) => {
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 1400; i++) {
          const v = 90 + r() * 80;
          ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.05 + r() * 0.08})`;
          ctx.fillRect(r() * s, r() * s, 1 + r() * 6, 1 + r() * 3);
        }
        ctx.strokeStyle = "rgba(40,36,30,0.26)";
        for (let i = 0; i < 90; i++) {
          const x = r() * s;
          const y = r() * s;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 6 + r() * 10, y + (r() - 0.5) * 3);
          ctx.stroke();
        }
      }),
      { srgb: true, repeat: 2 },
    );
    return new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 3,
      roughness: 1,
      roughnessMap: stoneRoughness(),
      metalness: 0,
      vertexColors: opts.vertexColors ?? false,
    });
  });
}

/** Carved wood with a long grain. */
export function wood(tint = "#6e4a2a") {
  return once(`wood${tint}`, () => {
    const r = rand(33);
    const tex = canvasTexture(
      canvas(256, (ctx, s) => {
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 90; i++) {
          const y = r() * s;
          const dark = r() > 0.5;
          ctx.strokeStyle = dark ? `rgba(30,18,8,${0.15 + r() * 0.2})` : `rgba(200,150,100,${0.06 + r() * 0.08})`;
          ctx.lineWidth = 0.5 + r() * 2;
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x <= s; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 2.5);
          ctx.stroke();
        }
      }),
      { srgb: true, repeat: 1 },
    );
    return new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.8, roughness: 0.72, metalness: 0 });
  });
}

/** Dark tanned leather with a line of saddle stitching. */
export function leather() {
  return once("leather", () => {
    const r = rand(44);
    const tex = canvasTexture(
      canvas(256, (ctx, s) => {
        ctx.fillStyle = "#4a2b18";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 3000; i++) {
          ctx.fillStyle = r() > 0.5 ? "rgba(20,10,4,0.12)" : "rgba(120,80,50,0.07)";
          ctx.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2);
        }
        ctx.strokeStyle = "#c8a46a";
        ctx.lineWidth = 2;
        for (const y of [18, s - 18]) for (let x = 4; x < s; x += 14) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 7, y);
          ctx.stroke();
        }
      }),
      { srgb: true, repeat: 1 },
    );
    return new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.78, metalness: 0 });
  });
}

/**
 * Glazed tile: an eight-pointed star in turquoise on terracotta, cream lines
 * between. The glaze is dark and muted, so the lamp and the grade shape it,
 * and its roughness varies: glossy glaze, pooled patches a little rougher,
 * matt grout. The grout also sits a little below the glaze (the bump).
 */
export function tile() {
  return once("tile", () => {
    const s = 256;
    const c = s / 2;
    const star = (ctx: CanvasRenderingContext2D, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 - Math.PI / 2;
        const rr = i % 2 ? r * 0.55 : r;
        ctx.lineTo(c + rr * Math.cos(a), c + rr * Math.sin(a));
      }
      ctx.closePath();
    };
    // one pattern, painted in three ways: colour, roughness and relief
    const paint = (ctx: CanvasRenderingContext2D, ground: string, glaze: [string, string], line: string) => {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, s, s);
      for (const [r, fill] of [
        [s * 0.46, glaze[0]],
        [s * 0.2, glaze[1]],
      ] as const) {
        star(ctx, r);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.strokeStyle = line;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, s - 6, s - 6);
    };
    const r = rand(63);
    const color = canvas(s, (ctx) => {
      paint(ctx, "#7a4f3e", ["#3b6b66", "#c4b9a2"], "#c4b9a2");
      // the glaze is never quite even: faint darker pooling and paler thin spots
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = r() > 0.5 ? "rgba(20,14,10,0.06)" : "rgba(255,240,220,0.04)";
        ctx.beginPath();
        ctx.arc(r() * s, r() * s, 6 + r() * 22, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const rough = canvas(s, (ctx) => {
      // glaze glossy (dark), grout lines matt (light)
      paint(ctx, "rgb(80,80,80)", ["rgb(70,70,70)", "rgb(95,95,95)"], "rgb(235,235,235)");
      for (let i = 0; i < 120; i++) {
        const v = Math.round(60 + r() * 90);
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.beginPath();
        ctx.arc(r() * s, r() * s, 4 + r() * 18, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const relief = canvas(s, (ctx) => paint(ctx, "#ffffff", ["#ffffff", "#ffffff"], "#9a9a9a"));
    return new THREE.MeshStandardMaterial({
      map: canvasTexture(color, { srgb: true }),
      roughness: 1,
      roughnessMap: canvasTexture(rough),
      bumpMap: canvasTexture(relief),
      bumpScale: 1.5,
      metalness: 0,
    });
  });
}

/** Pale carved stone for the arches. */
export const carved = () => stone("#cdbd9c");

export function glass() {
  return once("glass", () => new THREE.MeshStandardMaterial({ color: "#cfe2dc", roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38 }));
}

export function water() {
  return once("water", () => new THREE.MeshStandardMaterial({ color: "#0e3836", roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.92 }));
}

export function brassOnce(color = "#b08d57") {
  return once(`brass${color}`, () => brass(color));
}
