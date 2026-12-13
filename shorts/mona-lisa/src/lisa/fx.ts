// Effect drawings for the molasses short (2D, Canvas2D through Pen, same ink as the cast). No text anywhere.
import { Pen, INK } from "./toon";

type P2 = [number, number];
const MOL = "#5a2a10", MOL_HI = "#a8642c";

/** molasses drip on a 120 x 300 canvas: a thin streak from the top and a fat teardrop at the bottom; t 0..1 grows */
export const fxDrip = (p: Pen, t: number) => {
  const y = 70 + 150 * t, r = 34 + 12 * t;
  p.line([[60, 0], [60, y - r]], MOL, 30, true);
  const pts: P2[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    pts.push([60 + r * s * (c > 0 ? 1 : 1 - 0.75 * -c) * 1.0, y + r * c * (c < 0 ? 1.7 : 1)]);
  }
  p.poly(pts, MOL, 7);
  p.ell(52, y - 4, 6, 10, MOL_HI, 0);
};

/** wall thermometer on a 300 x 900 canvas: wooden board, glass tube, red column at level k 0..1, tick marks only */
export const fxThermo = (p: Pen, k: number) => {
  const g = p.g;
  p.poly([[40, 30], [260, 30], [260, 870], [40, 870]], "#d9b27a", 10);
  for (let i = 0; i < 13; i++) {
    const y = 700 - i * 48, w = i % 4 === 0 ? 70 : 40;
    p.stroke([[150 + 34, y], [150 + 34 + w, y]], i % 4 === 0 ? 9 : 6);
    p.stroke([[150 - 34, y], [150 - 34 - w, y]], i % 4 === 0 ? 9 : 6);
  }
  p.poly([[128, 90], [172, 90], [172, 730], [128, 730]], "#f4f7fb", 8);
  const top = 700 - k * 576;
  g.fillStyle = "#d8322f"; g.fillRect(136, top, 28, 742 - top);
  p.ell(150, 770, 52, 52, "#d8322f", 9);
  p.ell(138, 756, 12, 16, "#f78c7a", 0);
  // a blue band at the cold end, a red band at the warm end (no numbers)
  g.fillStyle = "#4b7fd0"; g.fillRect(205, 676, 40, 48);
  g.fillStyle = "#e0573c"; g.fillRect(205, 196, 40, 48);
  p.poly([[205, 676], [245, 676], [245, 724], [205, 724]], null, 5);
  p.poly([[205, 196], [245, 196], [245, 244], [205, 244]], null, 5);
};

/** rivet head flying out (small ink-rimmed grey dome) on a 100 x 100 canvas */
export const fxRivet = (p: Pen) => {
  p.ell(50, 54, 30, 24, "#8d8f96", 7);
  p.ell(42, 46, 10, 7, "#d0d2d8", 0);
};

/** blueprint on a 700 x 500 canvas: blue sheet, white tank drawing, squiggle "calculations"; stamped = red check */
export const fxBlueprint = (p: Pen, stamped: boolean) => {
  const g = p.g;
  p.poly([[20, 20], [680, 20], [680, 480], [20, 480]], "#2f5fa8", 10);
  g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 2;
  for (let x = 40; x < 680; x += 40) { g.beginPath(); g.moveTo(x, 24); g.lineTo(x, 476); g.stroke(); }
  for (let y = 40; y < 480; y += 40) { g.beginPath(); g.moveTo(24, y); g.lineTo(676, y); g.stroke(); }
  const W = "#f4f8ff";
  // tank elevation: walls, dome, rivet rows, a dimension line
  p.stroke([[90, 400], [90, 170], [310, 170], [310, 400], [90, 400]], 7, W);
  p.arc(200, 170, 110, 34, 180, 360, 7, W);
  for (let y = 210; y < 400; y += 45) for (let x = 104; x < 300; x += 16) p.dot(x, y, 3, W);
  p.stroke([[70, 170], [70, 400]], 4, W); p.stroke([[60, 170], [80, 170]], 4, W); p.stroke([[60, 400], [80, 400]], 4, W);
  // squiggle lines = sums, a boxed result
  for (let i = 0; i < 6; i++) {
    const y = 110 + i * 46, pts: P2[] = [];
    for (let x = 380; x < 620 - (i % 3) * 40; x += 8) pts.push([x, y + 6 * Math.sin(x * 0.21 + i)]);
    p.stroke(pts, 4, W);
  }
  p.stroke([[380, 392], [640, 392]], 5, W);
  p.stroke([[560, 410], [640, 410], [640, 450], [560, 450], [560, 410]], 5, W);
  if (stamped) {
    p.stroke([[470, 300], [540, 380], [660, 210]], 34, "#ffffff");
    p.stroke([[470, 300], [540, 380], [660, 210]], 22, "#d22f2f");
  }
};

/** a stack of pancakes on a plate, side-on, on a 400 x 260 canvas; syrup k 0..1 = how much syrup has reached it */
export const fxPancakes = (p: Pen, k: number) => {
  p.ell(200, 220, 180, 28, "#f4f1ea", 8);
  for (let i = 0; i < 4; i++) {
    const y = 196 - i * 34;
    p.ell(200, y, 130, 26, "#e2a75a", 8);
    p.ell(200, y - 6, 126, 18, "#f0c47c", 0);
  }
  if (k > 0) p.ell(200, 86, 46 * k + 6, 12 * k + 3, "#6b3416", 5);
  p.ell(200, 86 - 10, 30, 7, "#fff1c9", 5); // butter pat
};

/** the slowest syrup stream ever: a thread from the spout (top) with a fat drop at fraction t of the way down,
 *  on a 120 x 400 canvas */
export const fxSyrup = (p: Pen, t: number) => {
  const y = 40 + 300 * t;
  p.line([[60, 0], [60, Math.max(1, y - 16)]], "#7a3a14", 9, true);
  p.ell(60, y, 18, 24, "#7a3a14", 6);
  p.ell(54, y - 6, 5, 8, "#c47a3c", 0);
};

/** cold breath puff on a 300 x 200 canvas; t 0..1 */
export const fxBreath = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const r = (22 + 10 * i) * (0.5 + 0.8 * t), x = 70 + i * 40 + 60 * t, y = 110 - i * 8 - 20 * t;
    p.ell(x, y, r, r * 0.8, `rgba(240,246,255,${(0.9 * (1 - t)).toFixed(3)})`, 0);
  }
};

/** ladder seen front-on is 3D (world.ts); this is a paint splat on the wall, 200 x 200 */
export const fxSplat = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 60 : 88; pts.push([100 + r * Math.cos(a), 100 + r * Math.sin(a)]); }
  p.poly(pts, "#6b3416", 0);
};
/** molasses splash crown (thick brown goo, ink rim, glossy dabs) on an 800 x 800 canvas; t 0..1 cycles */
export const fxGoo = (p: Pen, t: number, seed = 0) => {
  const c = 400, base = 700, rise = 0.55 + 0.45 * Math.sin(t * Math.PI * 2 + seed);
  const pts: P2[] = [];
  for (let i = 0; i < 15; i++) {
    const h = (i % 2 ? 300 : 150) * rise * (0.7 + 0.3 * Math.sin(i * 1.9 + seed * 3));
    pts.push([c - 340 + (680 * i) / 14, base - h]);
  }
  p.poly([...pts, [c + 340, base + 60], [c - 340, base + 60]], MOL, 12);
  for (let i = 1; i < 14; i += 2) { const [x, y] = pts[i]; p.ell(x - 6, y + 34, 9, 18, MOL_HI, 0); }
  for (let i = 0; i < 2; i++) {
    const a = ((235 + i * 70) * Math.PI) / 180, d = 180 + 260 * ((t + i * 0.17 + seed) % 1), y = base - 320 + d * Math.sin(a) + 200 * ((t + i * 0.17) % 1) ** 2;
    const r = 24 - 10 * ((t + i * 0.17 + seed) % 1);
    if (y < base) p.ell(c + d * Math.cos(a), y, r, r * 1.25, MOL, 7);
  }
};
export { INK };

// ---------------- decoy-town effects ----------------
/** cartoon flame on a 400 x 600 canvas (base at the bottom centre); ph = animation phase 0..1, seed varies the shape */
export const fxFlame = (p: Pen, ph: number, seed = 0) => {
  const tongues = (cx: number, base: number, w: number, h: number, col: string, ol: number, k: number) => {
    const pts: P2[] = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = cx - w + 2 * w * u, tall = h * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + seed * 2.3 + ph * 6.283 * (i % 2 ? 1 : -1))));
      pts.push([x, base - (i % 2 ? tall * 0.55 : tall) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02)) ** 0.5]);
    }
    pts.push([cx + w, base], [cx - w, base]);
    void k;
    p.poly(pts, col, ol);
  };
  tongues(200, 590, 170, 520, "#ff6a1a", 9, 0);
  tongues(200, 590, 120, 380, "#ffae2a", 0, 1);
  tongues(200, 590, 70, 230, "#fff1a0", 0, 2);
};
/** soft additive glow (white, tinted by the material) on a 256 x 256 canvas */
export const fxGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
/** dark billowing smoke on a 400 x 400 canvas; k = density 0..1 */
export const fxSmoke = (p: Pen, seed: number, k = 1) => {
  for (let i = 0; i < 6; i++) {
    const a = seed * 1.7 + i * 1.05, r = 70 + 40 * Math.sin(seed + i * 2.1);
    p.ell(200 + 90 * Math.cos(a), 220 + 70 * Math.sin(a * 1.3), r, r * 0.85, `rgba(${46 + i * 6},${40 + i * 5},${52 + i * 6},${(0.85 * k).toFixed(3)})`, 0);
  }
};
/** blue-white tram-wire spark on a 300 x 300 canvas; t 0..1 */
export const fxSpark = (p: Pen, t: number) => {
  const c = 150, e = Math.sin(t * Math.PI);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 3, r = 40 + 100 * e * (0.6 + 0.4 * (i % 2));
    p.stroke([[c, c], [c + r * Math.cos(a), c + r * Math.sin(a)]], 8, "#bfe6ff");
  }
  p.ell(c, c, 30 * e + 8, 30 * e + 8, "#ffffff", 0);
};
/** falling water drop (side-on) on a 100 x 160 canvas */
export const fxDrop = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pts.push([50 + 30 * s, 100 + 34 * c * (c < 0 ? 1.8 : 1)]); }
  p.poly(pts, "#8fd0ff", 6);
  p.ell(42, 96, 7, 12, "#e6f6ff", 0);
};
/** dust and grit trickling from the bunker roof on a 300 x 300 canvas; t 0..1 */
export const fxDust = (p: Pen, t: number) => {
  for (let i = 0; i < 18; i++) {
    const x = 20 + ((i * 53) % 260), y = (((i * 37) % 100) + t * 300) % 300, r = 3 + (i % 3) * 2;
    p.ell(x, y, r, r, `rgba(196,180,150,${(0.9 * (1 - y / 300)).toFixed(3)})`, 0);
  }
  p.ell(150, 30, 120, 26, `rgba(200,186,160,${(0.6 * (1 - t)).toFixed(3)})`, 0);
};
/** a bomb falling, nose down, on a 120 x 300 canvas */
export const fxBomb = (p: Pen) => {
  p.poly([[40, 40], [80, 40], [70, 90], [50, 90]], "#3a3d44", 6);
  p.ell(60, 180, 32, 90, "#4a4d55", 7);
  p.ell(50, 160, 8, 40, "#7a7e88", 0);
};
/** crater scorch (top-down) on a 256 x 256 canvas */
export const fxCrater = (p: Pen) => {
  p.ell(128, 128, 120, 110, "rgba(40,30,30,0.55)", 0);
  p.ell(128, 128, 80, 72, "rgba(28,20,22,0.85)", 0);
  p.ell(128, 128, 120, 110, null, 10);
};
