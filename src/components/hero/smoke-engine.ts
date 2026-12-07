// Smoke from the hero's mabkhara: particles in a 2D canvas carried up a curl
// noise field, warm white on the dark ground. Once after it starts, and when
// the visitor hovers the burner, the smoke gathers for about a second and a
// half into the word عود, drawn in Reem Kufi on an offscreen canvas and
// sampled into points, then lets go. When the 3D stage comes up it billows,
// so the rim beat appears through it.
//
// Plain DOM and canvas, no dependencies: this chunk is loaded at idle time,
// after the first paint, and must stay small.

export type SmokeHost = {
  canvas: HTMLCanvasElement;
  /** The element the canvas covers; hovering it gathers the word. */
  host: HTMLElement;
  /** Where smoke leaves the coal, as fractions of the host box. */
  emitter: { x: number; y: number };
  /** The word's centre and height, as fractions of the host box. */
  word: { x: number; y: number; h: number };
  /** False while the hero is scrolled away: the loop idles. */
  active: () => boolean;
};

const WORD = "عود";
const GATHER = { in: 0.4, hold: 0.75, out: 0.35 };
const GATHER_MS = (GATHER.in + GATHER.hold + GATHER.out) * 1000;

/** A smooth stream function and its curl: divergence-free swirls that never bunch up. */
function curl(x: number, y: number, t: number, out: Float32Array) {
  const a = 0.011;
  const b = 0.017;
  // psi = sin(a x + .3t) cos(b y - .2t) + .6 sin(.023 (x + y) - .5t)
  const s1 = Math.sin(a * x + 0.3 * t);
  const c1 = Math.cos(a * x + 0.3 * t);
  const s2 = Math.sin(b * y - 0.2 * t);
  const c2 = Math.cos(b * y - 0.2 * t);
  const c3 = Math.cos(0.023 * (x + y) - 0.5 * t);
  const dpsidx = a * c1 * c2 + 0.6 * 0.023 * c3;
  const dpsidy = -b * s1 * s2 + 0.6 * 0.023 * c3;
  out[0] = dpsidy;
  out[1] = -dpsidx;
}

/** Points inside the word, sampled from an offscreen drawing of it. */
async function wordPoints(heightPx: number): Promise<{ pts: Float32Array; step: number }> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-reem-kufi").trim() || "serif";
  const font = `700 ${Math.round(heightPx)}px ${family}`;
  await document.fonts.load(font, WORD).catch(() => undefined);
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(WORD).width) + 8;
  const h = Math.ceil(heightPx * 1.5);
  c.width = w;
  c.height = h;
  ctx.font = font;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(WORD, w / 2, h / 2);
  const data = ctx.getImageData(0, 0, w, h).data;
  const step = Math.max(2, Math.round(heightPx / 40));
  const list: number[] = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 140) list.push(x - w / 2, y - h / 2);
  return { pts: Float32Array.from(list), step };
}

/** One puff: a soft round sprite, drawn once and stamped for every particle. */
function puff() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(246,234,214,1)");
  grad.addColorStop(0.45, "rgba(246,234,214,0.45)");
  grad.addColorStop(1, "rgba(246,234,214,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function startSmoke(o: SmokeHost): () => void {
  const ctx = o.canvas.getContext("2d")!;
  const sprite = puff();
  let W = 0;
  let H = 0;
  let dpr = 1;
  // everything is tuned for a box 720 px tall and scales with it
  let s = 1;
  const resize = () => {
    const r = o.canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    s = Math.max(0.2, H / 720);
    o.canvas.width = Math.round(W * dpr);
    o.canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    void retarget();
  };

  const N = window.innerWidth < 640 ? 260 : 560;
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const vx = new Float32Array(N);
  const vy = new Float32Array(N);
  const life = new Float32Array(N);
  const span = new Float32Array(N);
  const tx = new Float32Array(N);
  const ty = new Float32Array(N);
  const f = new Float32Array(2);

  const spawn = (i: number, spread = 1) => {
    px[i] = W * o.emitter.x + (Math.random() - 0.5) * 22 * s * spread;
    py[i] = H * o.emitter.y - Math.random() * 6 * s;
    vx[i] = (Math.random() - 0.5) * 10 * s * spread;
    vy[i] = (-24 - Math.random() * 22) * s;
    span[i] = 3 + Math.random() * 3.5;
    life[i] = 0;
  };
  // staggered ages, so the column is already standing rather than starting from nothing
  for (let i = 0; i < N; i++) life[i] = span[i] = 1;

  let targetsReady = false;
  let retargetGen = 0;
  async function retarget() {
    const gen = ++retargetGen;
    const { pts, step } = await wordPoints(H * o.word.h);
    if (gen !== retargetGen || pts.length === 0) return;
    const n = pts.length / 2;
    // deal the word's points out in a shuffled order: a fixed stride through
    // them would pick whole rows and the word would come out striped
    const order = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    for (let i = 0; i < N; i++) {
      const k = order[i % n];
      // anywhere in the sample's cell, so the strokes fill in rather than line up in rows
      tx[i] = W * o.word.x + pts[2 * k] + Math.random() * step;
      ty[i] = H * o.word.y + pts[2 * k + 1] + Math.random() * step;
    }
    targetsReady = true;
  }

  let gatherAt = -Infinity;
  let billowAt = -Infinity;
  const gather = () => {
    const now = performance.now();
    if (targetsReady && now - gatherAt > GATHER_MS + 1200) gatherAt = now;
  };
  const gatherLevel = (now: number) => {
    const s = (now - gatherAt) / 1000;
    if (s < 0 || s > GATHER.in + GATHER.hold + GATHER.out) return 0;
    if (s < GATHER.in) return s / GATHER.in;
    if (s < GATHER.in + GATHER.hold) return 1;
    return 1 - (s - GATHER.in - GATHER.hold) / GATHER.out;
  };

  let last = performance.now();
  let raf = 0;
  let cleared = false;
  const frame = (now: number) => {
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
    if (!o.active() || document.hidden) {
      if (!cleared) ctx.clearRect(0, 0, W, H);
      cleared = true;
      last = now;
      return;
    }
    cleared = false;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const g = gatherLevel(now);
    const billow = Math.max(0, 1 - (now - billowAt) / 1600);

    // no fading trails: 8-bit alpha never fades quite to nothing and leaves a grey ghost
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < N; i++) {
      life[i] += dt;
      // while gathering nobody dies: the word needs every particle
      if (life[i] >= span[i] && g === 0) spawn(i, 1 + billow * 6);
      const age = life[i] / span[i];
      curl(px[i] / s, py[i] / s, t, f);
      const swirl = (900 + 1600 * age + 2600 * billow) * s;
      let ax = f[0] * swirl;
      let ay = f[1] * swirl - (26 * (1 - age) + 30 * billow) * s;
      if (g > 0) {
        // a spring toward the particle's place in the word, damped so it settles
        const k = 24 * g;
        ax = ax * (1 - g) + (tx[i] - px[i]) * k - vx[i] * 6 * g;
        ay = ay * (1 - g) + (ty[i] - py[i]) * k - vy[i] * 6 * g;
      }
      vx[i] += ax * dt;
      vy[i] += ay * dt;
      vx[i] *= 1 - 0.9 * dt;
      vy[i] *= 1 - 0.9 * dt;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;

      // a puff thickens in as it leaves the coal, spreads as it rises and thins away;
      // gathered, it shrinks to a grain so the word's strokes stay sharp
      const fade = Math.min(1, age * 3) * (1 - age);
      const a = Math.min(0.7, fade * (0.1 + 0.12 * billow) * (1 - g) + 0.65 * g);
      if (a < 0.004) continue;
      const d = Math.max(2, ((4 + 30 * age) * (1 - g) + 5 * g) * s);
      ctx.globalAlpha = a;
      ctx.drawImage(sprite, px[i] - d / 2, py[i] - d / 2, d, d);
    }
  };

  // the 3D stage coming up: billow once, so the rim appears through the smoke
  const stageWatch = new MutationObserver(() => {
    if (document.documentElement.dataset.stage === "ready") {
      billowAt = performance.now();
      stageWatch.disconnect();
    }
  });
  stageWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-stage"] });

  const ro = new ResizeObserver(resize);
  ro.observe(o.canvas);
  resize();
  o.host.addEventListener("pointerenter", gather);
  o.host.addEventListener("focusin", gather);
  // once on load, when the column has risen
  const first = window.setTimeout(gather, 1600);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(first);
    ro.disconnect();
    stageWatch.disconnect();
    o.host.removeEventListener("pointerenter", gather);
    o.host.removeEventListener("focusin", gather);
    ctx.clearRect(0, 0, W, H);
  };
}
