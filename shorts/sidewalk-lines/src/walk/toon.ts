// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; beard?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** fresh white bandages: wrapped round the head and the left forearm (burns) */
  bandage?: boolean;
  /** hi-vis work vest: silver reflective bands round the chest and over the shoulders (the jacket is the vest colour) */
  hivis?: boolean;
  /** round wire spectacles */
  glasses?: boolean;
  /** dark sunglasses (the inspector) */
  shades?: boolean;
  /** a medic's helmet: white roundel with a red cross on the front */
  medic?: boolean;
  /** the Medal of Honor on its light-blue ribbon round the neck */
  medal?: boolean;
  /** a neckerchief knotted at the throat (colour) */
  scarf?: string;
  /** dust and soot smudges (after the blast) */
  soot?: boolean;
  /** a long work smock to below the knee (colour = dress ?? jacket), buttoned, two patch pockets; legs walk below it */
  smock?: boolean;
  /** the painting hidden under the smock: a flat rectangular bulge over the belly (0 = none .. 1 = full) */
  lump?: number;
  /** a Breton striped shirt: horizontal bands of this colour */
  stripes?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad" | "talk";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["dash", "dash"], brow: [-4, 3], mouth: "frown" },
  talk: { eye: ["lid", "lid"], brow: [1, -1], mouth: "o" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "kepi") {
    // a French police kepi: a low straight-sided crown leaning slightly forward, a black peak, a silver badge
    const yb = crown + 0.25 * HH, ht = 0.3 * HH, wb = 40 * u, wt = 36 * u, col = o.cap ?? "#1e2640";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - 0.08 * HH], [cx + wt + 5 * u, yb - 0.08 * HH]]), "#141826", 0.08 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) p.poly(R([[cx + 34 * u, yb - 1 * u], [cx + 58 * u, yb + 7 * u], [cx + 32 * u, yb + 5 * u]]), "#101114", 2.5 * u);
    else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 32 * u, 0.045 * HH, "#101114", 2.5 * u, 0, 180, deg);
      const [bx, by] = R([[cx, yb - 0.55 * ht]])[0];
      p.ell(bx, by, 6 * u, 6 * u, "#d8dce4", 1.8 * u, 0, 360, deg);
    }
  } else if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "helmet") {
    // WWII "Brodie" tin helmet: shallow dome, wide flat brim, painted khaki-green
    const yb = crown + 0.2 * HH, col = o.cap ?? "#5c6340";
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.6 * W, 0.075 * HH, shade(col, 0.85), ow, 0, 360, (a * 180) / Math.PI);
    const dome = R(ellPts(cx, yb, 0.4 * W, 0.3 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.4 * W, 0.4);
    p.poly(dome, null, ow);
    if (o.medic && !side) { const [mx, my] = R([[cx + 2 * u * facing, yb - 0.15 * HH]])[0]; p.ell(mx, my, 13 * u, 11 * u, "#f6f4ee", 2 * u); p.poly([[mx - 3 * u, my - 8 * u], [mx + 3 * u, my - 8 * u], [mx + 3 * u, my - 3 * u], [mx + 8 * u, my - 3 * u], [mx + 8 * u, my + 3 * u], [mx + 3 * u, my + 3 * u], [mx + 3 * u, my + 8 * u], [mx - 3 * u, my + 8 * u], [mx - 3 * u, my + 3 * u], [mx - 8 * u, my + 3 * u], [mx - 8 * u, my - 3 * u], [mx - 3 * u, my - 3 * u]], "#c8202a", 0); }
  } else if (o.hat === "toque") {
    // a chef's toque: a starched white band and a tall puffed, pleated crown
    const yb = crown + 0.26 * HH, wb = 0.36 * W, col = "#fbfbf8";
    const band = R([[cx - wb, yb], [cx + wb, yb], [cx + wb * 1.02, yb - 0.2 * HH], [cx - wb * 1.02, yb - 0.2 * HH]]);
    p.shadedFill(band, col, "#d9dbe0", light, wb, 0.4); p.poly(band, null, ow);
    const puff: P2[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, ang = Math.PI * (1 - t), r = 1 + 0.06 * Math.sin(t * Math.PI * 5);
      puff.push([cx + Math.cos(ang) * wb * 1.35 * r, yb - 0.2 * HH - 0.1 * HH - Math.sin(ang) * 0.62 * HH * r]); }
    const crownP = R([[cx - wb * 1.02, yb - 0.2 * HH], ...puff, [cx + wb * 1.02, yb - 0.2 * HH]]);
    p.shadedFill(crownP, col, "#d3d6dc", light, wb * 1.35, 0.4); p.poly(crownP, null, ow);
    for (const k of [-0.6, -0.2, 0.2, 0.6]) p.stroke(R([[cx + k * wb * 1.1, yb - 0.22 * HH], [cx + k * wb * 1.25, yb - 0.62 * HH]]), 1.6 * u, "#b9bdc6");
  } else if (o.hat === "fedora") {
    // a felt fedora: wide brim, pinched crown, a dark band
    const yb = crown + 0.24 * HH, col = o.cap ?? "#5a4a3c";
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.56 * W, 0.06 * HH, shade(col, 0.8), ow, 0, 360, (a * 180) / Math.PI);
    const body = R([[cx - 0.33 * W, yb], [cx - 0.3 * W, yb - 0.3 * HH], [cx - 0.12 * W, yb - 0.38 * HH], [cx, yb - 0.32 * HH], [cx + 0.12 * W, yb - 0.38 * HH], [cx + 0.3 * W, yb - 0.3 * HH], [cx + 0.33 * W, yb]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.33 * W, 0.4);
    p.clip(body, () => p.band(R([[cx - 0.4 * W, yb - 0.06 * HH], [cx + 0.4 * W, yb - 0.06 * HH]]), "#221c18", 0.07 * HH, 0.8 * u));
    p.poly(body, null, ow);
  } else if (o.hat === "bowler") {
    const yb = crown + 0.24 * HH, col = "#2b2830";
    const dome = R(ellPts(cx, yb, 0.36 * W, 0.42 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.36 * W, 0.4);
    p.clip(dome, () => p.band(R([[cx - 0.4 * W, yb - 0.07 * HH], [cx + 0.4 * W, yb - 0.07 * HH]]), "#4a2f2a", 0.08 * HH, 0.8 * u));
    p.poly(dome, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.48 * W, 0.055 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bald") {
    const col = o.hair ?? "#5a5a5e";
    void col; // plain bald crown with a shine (side fringes read as ear muffs at this size)
    const [gx, gy] = R([[cx - 0.12 * W, crown + 0.12 * HH]])[0];
    p.ell(gx, gy, 0.09 * W, 0.04 * HH, "rgba(255,255,255,0.45)", 0, 0, 360, -20);
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "flatcap") {
    const flat = o.hat === "flatcap";
    const cut = crown + (o.hat === "cap" ? 0.3 : flat ? 0.27 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "hair" ? o.hair! : o.cap!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap" || flat) {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, flat ? 36 * u : 32 * u, flat ? 0.045 * HH : 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | "hotdog" | "combo" | "member" | "chart" | "pricecard" | ["hammer", number] | ["stamp", number] | ["stick", number] | ["brush", number] | ["shovel", number] | ["rock", number] | "spear" | "block" | "hold"
  | "sandwich" | "paper" | "jug" | "hat" | "lantern" | "pipe" | "cane" | "briefcase" | "bottle" | "drink" | "star" | "book" | "tire" | "spoon" | "books" | "bible" | "medbag"
  | ["screwdriver", number] | "phone" | "receiver" | "loupe" | "crate" | "tins" | ["torch", number] | ["torchdown", number] | "pole";

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "run"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** arm gestures: point (right arm out to screen right), up (both arms raised, gk wiggles), row (both fists pull, gk 0..1),
   *  write (right hand scribbling at desk height, gk -1..1), climb (hands reaching up alternately, gk 0..1), shrug */
  gesture?: "point" | "up" | "row" | "write" | "climb" | "shrug" | "boom" | "temple" | "cover" | "ear" | "pocket" | "cross" | "thumb" | "salute"; gk?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

const BANDAGE = "#f6f2e8", BANDAGE_SH = "#d8d2c6";
/** bandage wrapped over the crown and round the forehead, a pad on the far cheek; clipped to the head */
const wrapHead = (p: Pen, hp: P2[], cx: number, hc: number, H: Blob, u: number, facing: number, side: boolean, ow: number, thick: number) => {
  const top = hc - H.b;
  p.clip(hp, () => {
    // the crown cap of gauze
    p.poly([[cx - 80 * u, top - 10 * u], [cx + 80 * u, top - 10 * u], [cx + 80 * u, hc - 0.5 * H.b], [cx - 80 * u, hc - 0.58 * H.b]], BANDAGE, 0);
    // wraps: three slanted turns with ink edges, the lowest just above the brows
    for (let k = 0; k < 3; k++) {
      const y = hc - 0.9 * H.b + k * 0.17 * H.b, sl = (k % 2 ? -1 : 1) * 4 * u;
      p.band([[cx - 80 * u, y + sl], [cx + 80 * u, y - sl]], k === 2 ? BANDAGE : BANDAGE_SH, 0.1 * H.b * 2, 1.4 * u);
    }
    if (!side) {
      const px = cx - (facing || 1) * 30 * u, py = hc + 0.36 * H.b;
      p.poly([[px - 9 * u, py - 8 * u], [px + 9 * u, py - 9 * u], [px + 10 * u, py + 8 * u], [px - 8 * u, py + 9 * u]], BANDAGE, 1.6 * u);
      p.stroke([[px - 6 * u, py], [px + 6 * u, py]], 1.2 * u, BANDAGE_SH);
    } else {
      const px = cx - 6 * u, py = hc + 0.3 * H.b;
      p.poly([[px - 12 * u, py - 9 * u], [px + 10 * u, py - 10 * u], [px + 11 * u, py + 9 * u], [px - 10 * u, py + 10 * u]], BANDAGE, 1.6 * u);
    }
  });
  p.inkRing(hp, ow, thick);
};
/** gauze wound round the forearm (elbow to hand) of one arm */
const wrapArm = (p: Pen, pts: [P2, P2, P2], u: number) => {
  const c = curve(pts[0], pts[1], pts[2], 10).slice(4);
  p.stroke(c, 8.4 * u, INK); p.stroke(c, 6 * u, BANDAGE);
  for (let i = 1; i < c.length - 1; i += 2) {
    const [x0, y0] = c[i - 1], [x1, y1] = c[i + 1], dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1;
    const nx = -dy / n, ny = dx / n, [mx, my] = c[i];
    p.stroke([[mx - nx * 3 * u - dx * 0.15, my - ny * 3 * u - dy * 0.15], [mx + nx * 3 * u + dx * 0.15, my + ny * 3 * u + dy * 0.15]], 1.1 * u, BANDAGE_SH);
  }
  p.dot(pts[2][0], pts[2][1], 6 * u, INK); p.dot(pts[2][0], pts[2][1], 4.4 * u, BANDAGE);
};
/** grey dust smudges on the face (clipped to the head) */
const sootOn = (p: Pen, hp: P2[], cx: number, hc: number, u: number, seed: number) => {
  p.clip(hp, () => {
    for (let k = 0; k < 6; k++) {
      const x = cx + (rnd(seed, 40 + k) - 0.5) * 70 * u, y = hc + (rnd(seed, 50 + k) - 0.3) * 50 * u;
      p.ell(x, y, (6 + 8 * rnd(seed, 60 + k)) * u, (4 + 5 * rnd(seed, 70 + k)) * u, "rgba(90,80,80,0.35)", 0);
    }
  });
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, gesture, gk = 0 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "run" ? 0.035 * tall * Math.cos(2 * two * phase) : mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress && !o.smock) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "run" ? lift * 1.9 : mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" || mode === "run" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = (!!o.dress || !!o.smock) && mode !== "sit" && mode !== "fall";
  const dcol = o.dress ?? o.jacket;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" || mode === "run" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  const chestHand = (S: P2): P2 => [tcx + 0.42 * T.a, S[1] + 0.36 * HH];
  if (gesture) {
    for (const side of [-1, 1]) {
      const S = sh(side);
      let E: P2, Hd: P2;
      if (gesture === "up") {
        const w = side * 8 * u * Math.sin(two * gk + (side > 0 ? 0 : 1.7));
        E = [tcx + side * (1.15 * T.a + 12 * u), S[1] - 0.28 * HH]; Hd = [tcx + side * (1.25 * T.a + 18 * u) + w, S[1] - 0.72 * HH];
      } else if (gesture === "climb") {
        const k = side > 0 ? gk : 1 - gk;
        E = [tcx + side * (0.95 * T.a + 6 * u), S[1] - (0.1 + 0.2 * k) * HH]; Hd = [tcx + side * (0.55 * T.a), S[1] - (0.35 + 0.4 * k) * HH];
      } else if (gesture === "row") {
        const k = clamp(gk, 0, 1);
        E = [tcx + side * (1.12 * T.a + 8 * u), S[1] + (0.36 - 0.12 * k) * HH]; Hd = [tcx + side * (0.28 * T.a + 10 * u * (1 - k)), S[1] + (0.5 - 0.3 * k) * HH];
      } else if (gesture === "shrug") {
        E = [tcx + side * (1.18 * T.a + 8 * u), S[1] + 0.3 * HH]; Hd = [tcx + side * (1.45 * T.a + 20 * u), S[1] + 0.05 * HH];
      } else if (gesture === "boom") {
        // explaining an explosion: hands together at the chest (gk 0) flung wide and up (gk 1)
        const k = clamp(gk, 0, 1);
        E = lerp2([tcx + side * (1.0 * T.a + 6 * u), S[1] + 0.3 * HH], [tcx + side * (1.3 * T.a + 22 * u), S[1] - 0.18 * HH], k);
        Hd = lerp2([tcx + side * 0.12 * T.a, S[1] + 0.18 * HH], [tcx + side * (1.55 * T.a + 40 * u), S[1] - 0.62 * HH], k);
      } else if (gesture === "temple") {
        // "you're crazy": right forefinger circling at the temple, left fist on the hip
        if (side < 0) { E = [tcx - (1.25 * T.a + 14 * u), S[1] + 0.3 * HH]; Hd = [tcx - 0.85 * T.a, S[1] + 0.62 * HH]; }
        else { E = [tcx + 1.2 * T.a + 16 * u, S[1] + 0.05 * HH]; Hd = [300 + H.a * 1.02 + 3 * u * Math.cos(two * gk), hc - 0.1 * HH + 3 * u * Math.sin(two * gk)]; }
      } else if (gesture === "cover") {
        // forearms crossed up in front of the face (the flash)
        E = [tcx + side * (1.05 * T.a + 8 * u), S[1] + 0.05 * HH]; Hd = [300 - side * 0.42 * H.a, hc - 0.06 * HH];
      } else if (gesture === "ear") {
        // right hand cupped over the ear (broken eardrums), left arm hanging
        if (side < 0) { const h = hang(-1, 0); E = h[1]; Hd = h[2]; }
        else { E = [tcx + 1.2 * T.a + 12 * u, S[1] + 0.12 * HH]; Hd = [300 + H.a * 0.95, hc + 0.04 * HH]; }
      } else if (gesture === "pocket") {
        // patting the jacket pockets, looking for something (gk wiggles)
        const w = 5 * u * Math.sin(two * gk + (side > 0 ? 0 : 2.1));
        E = [tcx + side * (1.15 * T.a + 8 * u), S[1] + 0.42 * HH]; Hd = [tcx + side * 0.72 * T.a, torsoBot - 0.1 * HH + w];
      } else if (gesture === "cross") {
        // arms folded across the chest (the skeptical boss)
        E = [tcx + side * (1.12 * T.a + 6 * u), S[1] + 0.36 * HH]; Hd = [tcx - side * 0.5 * T.a, S[1] + 0.3 * HH + (side > 0 ? 3 * u : 0)];
      } else if (gesture === "thumb") {
        // thumbs-up: right fist raised in front of the chest, thumb up (gk bobs it), left arm hanging
        if (side < 0) { const h = hang(-1, 0); E = h[1]; Hd = h[2]; }
        else { E = [tcx + 1.3 * T.a + 22 * u, S[1] + 0.1 * HH]; Hd = [tcx + 1.55 * T.a + 30 * u, S[1] - 0.3 * HH - 4 * u * gk]; }
      } else if (gesture === "salute") {
        // right hand flat at the brow (gk 0 = arm down .. 1 = full salute); left arm straight at the side
        if (side < 0) { const h = hang(-1, 0); E = h[1]; Hd = h[2]; }
        else { const k = clamp(gk, 0, 1), h = hang(1, 0); E = lerp2(h[1], [tcx + 1.35 * T.a + 18 * u, S[1] - 0.12 * HH], k); Hd = lerp2(h[2], [300 + H.a * 0.55, hc - 0.32 * H.b], k); }
      } else if (gesture === "point") {
        if (side < 0) { const h = hang(-1, 0); E = h[1]; Hd = h[2]; }
        else { E = [tcx + 1.2 * T.a + 22 * u, S[1] - 0.02 * HH]; Hd = [tcx + 1.3 * T.a + 50 * u, S[1] - 0.08 * HH - 4 * u * gk]; }
      } else { // write: left hand flat on the desk, right hand scribbling
        if (side < 0) { E = [tcx - (1.1 * T.a + 6 * u), S[1] + 0.4 * HH]; Hd = [tcx - 0.55 * T.a, torsoBot - 0.12 * HH]; }
        else { E = [tcx + 1.1 * T.a + 8 * u, S[1] + 0.38 * HH]; Hd = [tcx + 0.35 * T.a + 8 * u * gk, torsoBot - 0.16 * HH + 3 * u * Math.abs(gk)]; }
      }
      // a briefcase stays in the right hand through one-handed gestures (pocket patting, pointing with the left...)
      if (prop === "briefcase" && side > 0 && gesture === "pocket") { const h = hang(1, 0); arms.push({ pts: [S, h[1], h[2]], front: true }); continue; }
      arms.push({ pts: [S, E, Hd], front: gesture === "row" || gesture === "write" || gesture === "cover" || gesture === "cross" || (gesture === "boom" && gk < 0.5) || ((gesture === "point" || gesture === "thumb") && side > 0) || ((gesture === "temple" || gesture === "ear" || gesture === "salute") && side > 0) });
    }
  } else if (mode === "sit" && prop === "drink") {
    // seated with a cup: the left arm rests, the right holds the cup at the chest; gk 0..1 lifts it to the lips
    arms.push({ pts: [sh(-1), [tcx - (1.1 * T.a + 6 * u), sh(-1)[1] + 0.4 * HH], [tcx - (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
    const S = sh(1), lift = Math.max(0, Math.min(1, gk));
    arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.36 * HH], [tcx + (0.42 - 0.12 * lift) * T.a, S[1] + (0.36 - 0.36 * lift) * HH + lift * (chin - S[1]) * 0.7]], front: true });
  } else if (mode === "sit" && prop === "sandwich") {
    arms.push({ pts: [sh(-1), [tcx - (1.1 * T.a + 6 * u), sh(-1)[1] + 0.4 * HH], [tcx - (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
    const S = sh(1); arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.32 * HH], [tcx + 0.32 * T.a, chin + 0.02 * HH]], front: true });
  } else if (mode === "run") for (const side of [-1, 1]) {
    const S = sh(side), k = side * sw;
    arms.push({ pts: [S, [tcx + side * (1.18 * T.a + 7 * u), S[1] + (0.36 - 0.1 * k) * HH], [tcx + side * (0.95 * T.a + 6 * u * k), S[1] + (0.22 - 0.2 * k) * HH]], front: false });
  } else if (prop === "paper") for (const side of [-1, 1]) {
    const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.12 * T.a + 6 * u), S[1] + 0.42 * HH], [tcx + side * 0.62 * T.a, S[1] + 0.34 * HH]], front: true });
  } else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    if (prop === "combo") { const S = sh(-1); arms.push({ pts: [S, [tcx - 1.1 * T.a - 6 * u, S[1] + 0.42 * HH], [tcx - 0.7 * T.a, S[1] + 0.3 * HH]], front: true }); }
    else if (prop === "spear") { const S = sh(-1); arms.push({ pts: [S, [tcx - 1.15 * T.a - 8 * u, S[1] + 0.32 * HH], [tcx - 0.55 * T.a, S[1] + 0.42 * HH]], front: true }); }
    else if (prop === "block" || prop === "hold" || prop === "crate") { const S = sh(-1); arms.push({ pts: [S, [tcx - 1.1 * T.a - 8 * u, S[1] + 0.38 * HH], [tcx - 0.45 * T.a, S[1] + 0.32 * HH]], front: true }); }
    else arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "cane") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.18 * T.a + 6 * u, S[1] + 0.4 * HH], [tcx + 1.25 * T.a + 16 * u, torsoBot - 0.02 * HH]], front: true });
    } else if (prop === "briefcase") {
      arms.push({ pts: hang(1, sw * 0.4), front: true });
    } else if (prop === "lantern") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 6 * u, S[1] + 0.3 * HH], [tcx + 1.05 * T.a + 16 * u, S[1] + 0.2 * HH]], front: true });
    } else if (prop === "combo") {
      // the hot dog held up beside the face, showing it off
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.25 * T.a + 16 * u, S[1] + 0.12 * HH], [tcx + 0.95 * T.a + 10 * u, S[1] - 0.3 * HH]], front: true });
    } else if (prop === "hotdog" || prop === "chart") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.4 * HH], [tcx + 0.55 * T.a, S[1] + 0.26 * HH]], front: true });
    } else if (prop === "pricecard") {
      // the new price card held out and up toward the board
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.4 * T.a + 22 * u, S[1] - 0.02 * HH], [tcx + 1.75 * T.a + 40 * u, S[1] - 0.36 * HH]], front: true });
    } else if (prop === "member") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.25 * T.a + 16 * u, S[1] + 0.05 * HH], [tcx + 1.2 * T.a + 18 * u, S[1] - 0.42 * HH]], front: true });
    } else if (prop === "star") {
      // the star held up high over the head, showing it off
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.35 * T.a + 20 * u, S[1] + 0.12 * HH], [tcx + 1.2 * T.a + 16 * u, S[1] - 0.22 * HH]], front: true });
    } else if (prop === "book" || prop === "books" || prop === "spoon" || prop === "bible") {
      const S = sh(1);
      const hand: P2 = prop === "spoon" ? [tcx + 0.3 * T.a, chin + 0.03 * HH] : prop === "books" ? [tcx + 0.25 * T.a, S[1] + 0.42 * HH] : [tcx + 0.5 * T.a + 6 * u, S[1] + 0.28 * HH];
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.38 * HH], hand], front: true });
      if (prop === "books") { const L = sh(-1); arms.push({ pts: [L, [tcx - 1.1 * T.a - 8 * u, L[1] + 0.38 * HH], [tcx - 0.25 * T.a, L[1] + 0.42 * HH]], front: true }); }
    } else if (prop === "tire" || prop === "medbag") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], [tcx + 1.25 * T.a + 16 * u, S[1] + 0.55 * HH]], front: true });
    } else if (prop === "icecream" || prop === "hat" || prop === "sandwich" || prop === "pipe" || prop === "bottle" || prop === "drink" || (Array.isArray(prop) && prop[0] === "stick")) {
      const S = sh(1);
      const hand: P2 = prop === "sandwich" ? [tcx + 0.32 * T.a, chin + 0.02 * HH] : prop === "hat" ? [tcx + 0.15 * T.a, S[1] + 0.3 * HH] : chestHand(S);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], hand], front: true });
    } else if (prop === "spear" || prop === "pole") {
      // the spear held upright at the side (pole: the same grip on a long tool drawn in 3D by world.ts)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], [tcx + 1.3 * T.a + 16 * u, S[1] + 0.32 * HH]], front: true });
    } else if (prop === "tins") {
      // a stack of tins held out on the right hand
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 12 * u, S[1] + 0.28 * HH], [tcx + 1.4 * T.a + 30 * u, S[1] + 0.16 * HH]], front: true });
    } else if (prop === "block" || prop === "hold" || prop === "crate") {
      // a stone block carried in both hands at the chest (hold: the same grip, the object drawn in 3D)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.38 * HH], [tcx + 0.45 * T.a, S[1] + 0.32 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "torch") {
      // a burning torch held up high in the right hand
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 14 * u, S[1] - 0.06 * HH], [tcx + 1.32 * T.a + 24 * u, S[1] - 0.4 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "torchdown") {
      // the torch lowered, held down and away at the side
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 8 * u, S[1] + 0.4 * HH], [tcx + 1.3 * T.a + 18 * u, S[1] + 0.72 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "screwdriver") {
      // working at something on screen right at chest height: the forearm out, the hand twisting (prop[1] -1..1)
      const S = sh(1), k = prop[1];
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 12 * u, S[1] + 0.26 * HH], [tcx + 1.42 * T.a + 34 * u, S[1] + 0.14 * HH + 2 * u * k]], front: true });
    } else if (prop === "loupe") {
      // a magnifying glass raised to the right eye
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 10 * u, S[1] + 0.3 * HH], [tcx + 0.85 * T.a + 6 * u, chin + 0.04 * HH]], front: true });
    } else if (prop === "phone") {
      // a phone held up in front of the chest, filming
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 10 * u, S[1] + 0.3 * HH], [tcx + 0.62 * T.a, S[1] - 0.04 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "shovel") {
      // a long shovel held at the side, its blade on the ground; prop[1] tilts it (deg, + = away from the body)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], [tcx + 1.3 * T.a + 16 * u, S[1] + 0.5 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "rock") {
      // a rock held up at the chest, turned in the hand; prop[1] = its rotation (deg)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 8 * u, S[1] + 0.4 * HH], [tcx + 0.55 * T.a + 6 * u, S[1] + 0.12 * HH]], front: true });
    } else if (prop === "jug" || (Array.isArray(prop) && prop[0] === "brush")) {
      const S = sh(1), k = Array.isArray(prop) ? prop[1] : 0;
      const hand: P2 = prop === "jug" ? [tcx + 1.05 * T.a + 12 * u, S[1] + 0.02 * HH] : [tcx + 1.2 * T.a + 18 * u + 6 * u * k, S[1] - 0.55 * HH - 6 * u * k];
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 12 * u, S[1] + (prop === "jug" ? 0.3 : -0.08) * HH], hand], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    if (o.bandage && a.pts[0][0] < tcx) wrapArm(p, a.pts, u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const hem = sole - (o.smock ? 0.6 : 0.35) * HH;
    const D: Blob = o.smock
      ? { a: 0.5 * W * 0.86, b: 0.5 * (hem - (chin - 0.2 * HH)), nTop: 2.2, nBot: 3.4, egg: 0.16, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 }
      : { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dcy = hem - D.b, dp = blobPts(300, dcy, D);
    p.gradFill(dp, dcol, mul(dcol, SH_CLOTH), light);
    if (o.smock) p.clip(dp, () => {
      // front opening, buttons, two patch pockets
      p.stroke([[300 + 4 * u * facing, chin], [300 + 4 * u * facing, hem]], 1.6 * u, shade(dcol, 0.72));
      for (let i = 0; i < 4; i++) { const y = chin + 0.2 * HH + i * 0.26 * HH; p.dot(300 + 9 * u * facing + 6 * u, y, 3 * u, INK); p.dot(300 + 9 * u * facing + 6 * u, y, 2.1 * u, shade(dcol, 0.8)); }
      for (const sd of [-1, 1]) p.poly(rrect(300 + sd * 0.56 * D.a - 15 * u, hem - 0.62 * HH, 300 + sd * 0.56 * D.a + 15 * u, hem - 0.34 * HH, 3 * u), shade(dcol, 0.94), 1.6 * u);
      const k = Math.max(0, Math.min(1, o.lump ?? 0));
      if (k > 0.01) {
        // the hidden panel: a flat slab pressing the cloth out over the belly; a lit top edge, a shadow under it
        const x0 = 300 - 0.62 * D.a, x1 = 300 + 0.62 * D.a, y0 = chin + 0.3 * HH, y1 = hem - 0.25 * HH;
        p.g.globalAlpha = k;
        p.poly(rrect(x0 + 2 * u, y1 - 2 * u, x1 + 2 * u, y1 + 5 * u, 3 * u), "rgba(60,50,40,0.28)", 0);
        p.poly(rrect(x0, y0, x1, y1, 5 * u), shade(dcol, 0.97), 2.2 * u);
        p.stroke([[x0 + 5 * u, y0 + 3 * u], [x1 - 5 * u, y0 + 3 * u]], 2.4 * u, "#ffffff");
        p.stroke([[x1 - 3 * u, y0 + 6 * u], [x1 - 3 * u, y1 - 6 * u]], 2.4 * u, shade(dcol, 0.8));
        for (const fy of [0.3, 0.55, 0.8]) p.stroke([[x0 + 10 * u, y0 + (y1 - y0) * fy], [x0 + 26 * u, y0 + (y1 - y0) * fy + 6 * u]], 1.2 * u, shade(dcol, 0.82));
        p.g.globalAlpha = 1;
      }
    });
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    if (!o.smock) { p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light); p.inkRing(sp, ow * 0.9, thick); }
    else { // a shirt collar at the neck
      p.poly([[300 - 14 * u, chin - 2 * u], [300, chin + 10 * u], [300 + 14 * u, chin - 2 * u], [300 + 6 * u, chin + 16 * u], [300 - 6 * u, chin + 16 * u]], "#f8f6f0", 1.6 * u);
    }
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.stripes) for (let y = chin + 0.06 * HH; y < torsoBot; y += 0.13 * HH) p.band([[tcx - 1.4 * T.a, y], [tcx + 1.4 * T.a, y]], o.stripes, 0.055 * HH, 0);
      if (o.hivis) {
        for (const y of [torsoBot - 0.42 * HH, torsoBot - 0.2 * HH]) p.band([[tcx - 1.4 * T.a, y], [tcx + 1.4 * T.a, y]], "#d8dee4", 0.065 * HH, 1.2 * u);
        for (const s of [-1, 1]) p.band([[tcx + s * 0.45 * T.a, chin - 0.1 * HH], [tcx + s * 0.5 * T.a, torsoBot - 0.42 * HH]], "#d8dee4", 0.06 * HH, 1.2 * u);
      }
      if (!o.hivis && !o.stripes) for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (gesture === "thumb" && hx > tcx) { p.band([[hx - 4 * u, hy - 5 * u], [hx - 6 * u, hy - 21 * u]], skin, 6 * u, 2.2 * u, "round"); p.ell(hx, hy, 10.5 * u, 9 * u, skin, 2.4 * u); for (let k = 0; k < 3; k++) p.stroke([[hx + 1 * u, hy - 3.5 * u + k * 4 * u], [hx + 9 * u, hy - 3.5 * u + k * 4 * u]], 1.5 * u); }
    if (Array.isArray(prop) && (prop[0] === "torch" || prop[0] === "torchdown") && hx > tcx) {
      const down = prop[0] === "torchdown", k = prop[1], d = down ? 1 : -1;
      const tip: P2 = [hx + (down ? 30 : 6) * u, hy + d * 0.5 * HH], butt: P2 = [hx - (down ? 6 : 2) * u, hy - d * 0.14 * HH];
      p.band([butt, tip], "#7a5232", 4.6 * u, 1.4 * u, "round");
      p.band([lerp2(butt, tip, 0.82), tip], "#3a2a1e", 6.4 * u, 1.4 * u, "round");
      // the flame: an orange teardrop with a yellow core, flickering with k (always burning upward)
      const fx = tip[0], fy = tip[1] - 4 * u, fh = (26 + 6 * Math.sin(k * 6.283)) * u, fw = (11 + 2 * Math.cos(k * 6.283 * 2)) * u, lean = 4 * u * Math.sin(k * 6.283 * 3);
      p.poly([[fx - fw, fy], [fx - fw * 0.6, fy - fh * 0.55], [fx + lean, fy - fh], [fx + fw * 0.6, fy - fh * 0.5], [fx + fw, fy], [fx, fy + fw * 0.6]], "#f08a24", 2 * u);
      p.poly([[fx - fw * 0.45, fy], [fx + lean * 0.6, fy - fh * 0.62], [fx + fw * 0.45, fy], [fx, fy + fw * 0.35]], "#ffe066", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "screwdriver" && hx > tcx) {
      const k = prop[1], ang = rad(-8 + 6 * k), c = Math.cos(ang), sn = Math.sin(ang);
      const P = (d: number, n: number): P2 => [hx + c * d - sn * n, hy + sn * d + c * n];
      p.poly([P(-6 * u, -5 * u), P(16 * u, -5 * u), P(16 * u, 5 * u), P(-6 * u, 5 * u)], "#e8b021", 1.8 * u);
      p.stroke([P(-2 * u, -3 * u * k), P(14 * u, -3 * u * k)], 1.2 * u, "#a87810");
      p.band([P(16 * u, 0), P(44 * u, 0)], "#b8bec6", 2.6 * u, 1.2 * u, "round");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "loupe" && hx > tcx) {
      const lx = 300 + 0.42 * H.a, ly = hc + 0.02 * HH;
      p.band([[hx, hy], [lx + 8 * u, ly + 17 * u]], "#5a3a22", 4 * u, 1.4 * u, "round");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "phone" && hx > tcx) {
      p.poly(rrect(hx - 9 * u, hy - 34 * u, hx + 9 * u, hy + 2 * u, 3 * u), "#1c1e24", 2 * u);
      p.poly(rrect(hx - 6.5 * u, hy - 31 * u, hx + 6.5 * u, hy - 2 * u, 2 * u), "#8ec8ff", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "receiver" && gesture === "ear" && hx > tcx) {
      // a candlestick telephone's earpiece held to the ear, its cord hanging
      p.poly([[hx - 4 * u, hy - 12 * u], [hx + 9 * u, hy - 16 * u], [hx + 9 * u, hy + 10 * u], [hx - 4 * u, hy + 6 * u]], "#1c1a1e", 1.8 * u);
      p.stroke([[hx + 2 * u, hy + 8 * u], [hx + 10 * u, hy + 40 * u], [hx + 4 * u, hy + 70 * u]], 1.6 * u, "#1c1a1e");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "pole" && hx > tcx) {
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "spear" && hx > tcx) {
      p.band([[hx, hy + 1.3 * HH], [hx, hy - 1.75 * HH]], "#8a6440", 3.2 * u, 1.3 * u, "round");
      p.poly([[hx, hy - 2.15 * HH], [hx + 7 * u, hy - 1.78 * HH], [hx, hy - 1.7 * HH], [hx - 7 * u, hy - 1.78 * HH]], "#c9ced4", 1.6 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "spear") {
      // the round shield on the left arm, over the body: painted halves, an iron boss
      p.ell(hx + 6 * u, hy - 4 * u, 0.5 * HH, 0.55 * HH, "#b8322c", 2.4 * u);
      p.poly([[hx + 6 * u, hy - 4 * u - 0.55 * HH], [hx + 6 * u + 0.5 * HH, hy - 4 * u], [hx + 6 * u, hy - 4 * u + 0.55 * HH]], "#f2d24a", 0);
      p.ell(hx + 6 * u, hy - 4 * u, 0.5 * HH, 0.55 * HH, null, 2.4 * u);
      p.ell(hx + 6 * u, hy - 4 * u, 0.12 * HH, 0.12 * HH, "#8a9096", 1.6 * u);
    } else if (prop === "crate" && hx > tcx) {
      // an ammunition crate: rough planks, a lid, rope handles
      const x0 = arms[arms.length - 2]?.pts[2][0] ?? hx - 0.9 * T.a;
      p.poly([[x0 - 10 * u, hy - 0.36 * HH], [hx + 10 * u, hy - 0.36 * HH], [hx + 10 * u, hy + 0.1 * HH], [x0 - 10 * u, hy + 0.1 * HH]], "#8a6a3a", 2.4 * u);
      for (const k of [0.33, 0.66]) p.stroke([[x0 - 6 * u, hy - 0.36 * HH + k * 0.46 * HH], [hx + 6 * u, hy - 0.36 * HH + k * 0.46 * HH]], 1.2 * u, "#5a4222");
      p.poly([[x0 - 10 * u, hy - 0.36 * HH], [hx + 10 * u, hy - 0.36 * HH], [hx + 4 * u, hy - 0.44 * HH], [x0 - 4 * u, hy - 0.44 * HH]], "#a8844a", 2 * u);
      p.dot(hx, hy, 5.5 * u); p.dot(x0, hy, 5.5 * u);
    } else if (prop === "tins" && hx > tcx) {
      for (let k = 0; k < 3; k++) { const y = hy - 6 * u - k * 13 * u; p.poly([[hx - 11 * u, y], [hx + 11 * u, y], [hx + 11 * u, y - 12 * u], [hx - 11 * u, y - 12 * u]], ["#c8c8c0", "#b83a2a", "#c8c8c0"][k], 1.6 * u); p.stroke([[hx - 11 * u, y - 6 * u], [hx + 11 * u, y - 6 * u]], 2 * u, ["#2a6a3a", "#f0e0a0", "#2a4a8a"][k]); }
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "block" && hx > tcx) {
      const x0 = arms[arms.length - 2]?.pts[2][0] ?? hx - 0.9 * T.a;
      p.poly([[x0 - 8 * u, hy - 0.42 * HH], [hx + 8 * u, hy - 0.42 * HH], [hx + 8 * u, hy + 0.08 * HH], [x0 - 8 * u, hy + 0.08 * HH]], "#e2dccb", 2.4 * u);
      p.stroke([[x0 - 4 * u, hy - 0.3 * HH], [hx + 2 * u, hy - 0.32 * HH]], 1.2 * u, "#b8b0a0");
      p.dot(hx, hy, 5.5 * u); p.dot(x0, hy, 5.5 * u);
    }
    if (Array.isArray(prop) && prop[0] === "shovel") {
      const a = rad(prop[1]), dx = Math.sin(a), dy = Math.cos(a), top: P2 = [hx - dx * 0.55 * HH, hy - dy * 0.55 * HH], bot: P2 = [hx + dx * 2.3 * HH, hy + dy * 2.3 * HH];
      p.band([top, bot], "#b07a40", 3.4 * u, 1.4 * u, "round");
      p.ell(top[0], top[1] - 4 * u, 7 * u, 5 * u, "#b07a40", 1.6 * u);
      const nx = dy, ny = -dx, w = 19 * u, L = 0.42 * HH, b0: P2 = [bot[0] - dx * 0.05 * HH, bot[1] - dy * 0.05 * HH];
      p.poly([[b0[0] - nx * w * 0.7, b0[1] - ny * w * 0.7], [b0[0] + nx * w * 0.7, b0[1] + ny * w * 0.7], [b0[0] + nx * w + dx * L * 0.8, b0[1] + ny * w + dy * L * 0.8], [b0[0] + dx * L, b0[1] + dy * L], [b0[0] - nx * w + dx * L * 0.8, b0[1] - ny * w + dy * L * 0.8]], "#9aa2ac", 1.8 * u);
      p.stroke([[b0[0] - nx * w * 0.4 + dx * L * 0.2, b0[1] - ny * w * 0.4 + dy * L * 0.2], [b0[0] - nx * w * 0.5 + dx * L * 0.65, b0[1] - ny * w * 0.5 + dy * L * 0.65]], 2 * u, "#d8dde2");
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "rock") {
      const a0 = rad(prop[1]), R = 19 * u, pts: P2[] = [];
      for (let k = 0; k < 7; k++) { const a = a0 + (k / 7) * Math.PI * 2, rr = R * [1.0, 0.72, 1.12, 0.8, 1.05, 0.7, 0.95][k]; pts.push([hx + Math.cos(a) * rr, hy - 6 * u + Math.sin(a) * rr * 0.9]); }
      p.poly(pts, "#8d9096", 2 * u);
      p.poly([pts[0], pts[1], [hx, hy - 6 * u], pts[6]], "#b4b8be", 0);
      p.stroke([[hx, hy - 6 * u], pts[3]], 1.4 * u, "#5e6168");
      p.dot(hx, hy, 5.5 * u);
    }
    if (Array.isArray(prop) && prop[0] === "stick") {
      // a thin wooden stick from the fist, its tip dipped in molasses; prop[1] = angle in degrees from vertical (+ = right)
      const a = rad(prop[1]), L = 0.75 * HH, tip: P2 = [hx + Math.sin(a) * L, hy - Math.cos(a) * L];
      p.band([[hx - Math.sin(a) * 6 * u, hy + Math.cos(a) * 6 * u], tip], "#b88a55", 2.6 * u, 1.2 * u, "round");
      p.ell(tip[0], tip[1], 4.2 * u, 6 * u, "#5a2a10", 1.4 * u, 0, 360, prop[1]);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "bottle") {
      // a straight 1890s soda bottle: green glass, plain red label (no lettering)
      p.poly(rrect(hx - 8 * u, hy - 30 * u, hx + 8 * u, hy + 14 * u, 4 * u), "#5f9a7a", 2 * u);
      p.poly([[hx - 4 * u, hy - 30 * u], [hx + 4 * u, hy - 30 * u], [hx + 3 * u, hy - 44 * u], [hx - 3 * u, hy - 44 * u]], "#5f9a7a", 2 * u);
      p.poly(rrect(hx - 8 * u, hy - 18 * u, hx + 8 * u, hy - 4 * u, 1 * u), "#c0332e", 1.5 * u);
      p.ell(hx - 3 * u, hy - 8 * u, 1.5 * u, 10 * u, "rgba(255,255,255,0.5)", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "drink") {
      // a clear plastic cup of orange juice with ice, held at the chest
      p.poly([[hx - 11 * u, hy - 20 * u], [hx + 11 * u, hy - 20 * u], [hx + 8 * u, hy + 12 * u], [hx - 8 * u, hy + 12 * u]], "rgba(235,245,255,0.9)", 2 * u);
      p.poly([[hx - 10 * u, hy - 12 * u], [hx + 10 * u, hy - 12 * u], [hx + 8 * u, hy + 10 * u], [hx - 8 * u, hy + 10 * u]], "#f5a623", 0);
      p.poly(rrect(hx - 6 * u, hy - 11 * u, hx + 1 * u, hy - 4 * u, 1.5 * u), "rgba(255,255,255,0.75)", 0);
      p.poly(rrect(hx + 1 * u, hy - 8 * u, hx + 7 * u, hy - 2 * u, 1.5 * u), "rgba(255,255,255,0.65)", 0);
      p.stroke([[hx + 3 * u, hy - 14 * u], [hx + 8 * u, hy - 30 * u]], 2.4 * u, "#e8e8f0");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "star") {
      // a shiny gold five-point star with a highlight
      const pts: P2[] = []; for (let k = 0; k < 10; k++) { const r = (k % 2 ? 13 : 32) * u, an = -Math.PI / 2 + (k * Math.PI) / 5; pts.push([hx + Math.cos(an) * r, hy - 30 * u + Math.sin(an) * r]); }
      p.poly(pts, "#ffc93b", 3 * u);
      const inner: P2[] = pts.map(([x, y]) => [hx + (x - hx) * 0.62, hy - 30 * u + (y - hy + 30 * u) * 0.62]); p.poly(inner, "#ffe07a", 0);
      p.ell(hx - 8 * u, hy - 40 * u, 4 * u, 6 * u, "rgba(255,255,255,0.85)", 0, 0, 360, 30);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "bible") {
      // a small black Bible with a gold cross, held at the chest
      p.poly(rrect(hx - 46 * u, hy - 34 * u, hx - 6 * u, hy + 2 * u, 3 * u), "#1e1c22", 2.2 * u);
      p.stroke([[hx - 26 * u, hy - 28 * u], [hx - 26 * u, hy - 6 * u]], 3 * u, "#d8b44a"); p.stroke([[hx - 33 * u, hy - 21 * u], [hx - 19 * u, hy - 21 * u]], 3 * u, "#d8b44a");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "medbag") {
      // the medic's canvas satchel hanging from the hand: olive bag, a white patch with a red cross
      p.stroke([[hx - 5 * u, hy + 3 * u], [hx - 5 * u, hy - 4 * u], [hx + 5 * u, hy - 4 * u], [hx + 5 * u, hy + 3 * u]], 2 * u);
      p.poly(rrect(hx - 24 * u, hy + 3 * u, hx + 24 * u, hy + 38 * u, 6 * u), "#6a6a40", 2.2 * u);
      p.poly(rrect(hx - 24 * u, hy + 3 * u, hx + 24 * u, hy + 14 * u, 4 * u), "#5a5a34", 1.6 * u);
      p.ell(hx, hy + 25 * u, 8 * u, 8 * u, "#f6f4ee", 1.4 * u);
      p.poly([[hx - 2 * u, hy + 19 * u], [hx + 2 * u, hy + 19 * u], [hx + 2 * u, hy + 23 * u], [hx + 6 * u, hy + 23 * u], [hx + 6 * u, hy + 27 * u], [hx + 2 * u, hy + 27 * u], [hx + 2 * u, hy + 31 * u], [hx - 2 * u, hy + 31 * u], [hx - 2 * u, hy + 27 * u], [hx - 6 * u, hy + 27 * u], [hx - 6 * u, hy + 23 * u], [hx - 2 * u, hy + 23 * u]], "#c8202a", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "book" || prop === "books") {
      // the red guidebook (plain: a gold rule, no lettering); "books" carries a stack of them
      const n = prop === "books" ? 5 : 1;
      for (let k = 0; k < n; k++) { const y = hy - 8 * u - k * 9 * u, x = hx - 30 * u + (k % 2) * 3 * u;
        p.poly(rrect(x - 22 * u, y - (n > 1 ? 8 : 30) * u, x + 22 * u, y + (n > 1 ? 1 : 2) * u, 2 * u), "#c8282e", 2.2 * u);
        if (n === 1) { p.stroke([[x - 14 * u, y - 18 * u], [x + 14 * u, y - 18 * u]], 2.4 * u, "#e8c45a"); p.stroke([[x - 19 * u, y - 29 * u], [x - 19 * u, y + 1 * u]], 2 * u, "#8a1a1e"); }
        else p.stroke([[x + 21 * u, y - 7 * u], [x + 21 * u, y]], 2.4 * u, "#f4efe2"); }
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "tire") {
      // a tyre hanging from the hand at the side: black ring, tread notches, grey rim
      const tx = hx + 6 * u, ty = hy + 30 * u;
      p.ell(tx, ty, 34 * u, 34 * u, "#26262b", 3 * u); p.ell(tx, ty, 18 * u, 18 * u, "#9aa0a8", 2.4 * u); p.ell(tx, ty, 7 * u, 7 * u, "#5a5e66", 2 * u);
      for (let k = 0; k < 16; k++) { const an = (k / 16) * Math.PI * 2; p.stroke([[tx + Math.cos(an) * 28 * u, ty + Math.sin(an) * 28 * u], [tx + Math.cos(an) * 33 * u, ty + Math.sin(an) * 33 * u]], 2 * u, "#55555c"); }
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "spoon") {
      // a soup spoon at the lips
      p.band([[hx - 2 * u, hy + 2 * u], [hx - 22 * u, hy + 14 * u]], "#c8ccd2", 3 * u, 1.2 * u, "round");
      p.ell(hx + 6 * u, hy - 4 * u, 9 * u, 6 * u, "#d8dce2", 2 * u, 0, 360, -25); p.ell(hx + 6 * u, hy - 4 * u, 6 * u, 3.5 * u, "#e3a04a", 0, 0, 360, -25);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "cane") {
      // a walking stick from the fist to the floor, crook over the hand
      p.band([[hx + 2 * u, hy - 4 * u], [hx + 10 * u, sole - 2 * u]], "#6a4428", 3.6 * u, 1.3 * u, "round");
      p.arc(hx - 4 * u, hy - 4 * u, 8 * u, 7 * u, 180, 360, 3.6 * u, "#6a4428");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "briefcase") {
      // a leather briefcase hanging from the fist
      p.stroke([[hx - 6 * u, hy + 4 * u], [hx - 6 * u, hy - 3 * u], [hx + 6 * u, hy - 3 * u], [hx + 6 * u, hy + 4 * u]], 2 * u);
      p.poly(rrect(hx - 22 * u, hy + 4 * u, hx + 22 * u, hy + 34 * u, 4 * u), "#7a4a2a", 2.2 * u);
      p.stroke([[hx - 22 * u, hy + 13 * u], [hx + 22 * u, hy + 13 * u]], 1.4 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "lantern") {
      // ship's lantern hanging from the fist: wire bail, glowing glass, dark cap and base
      p.stroke([[hx, hy], [hx, hy + 8 * u]], 1.6 * u);
      p.poly(rrect(hx - 9 * u, hy + 8 * u, hx + 9 * u, hy + 13 * u, 2 * u), "#3a3438", 1.6 * u);
      p.poly(rrect(hx - 11 * u, hy + 13 * u, hx + 11 * u, hy + 38 * u, 4 * u), "#ffd76a", 2 * u);
      p.ell(hx, hy + 26 * u, 5 * u, 8 * u, "#fff6c8", 0);
      for (const sx of [-1, 1]) p.stroke([[hx + sx * 11 * u, hy + 13 * u], [hx + sx * 11 * u, hy + 38 * u]], 2 * u);
      p.poly(rrect(hx - 12 * u, hy + 38 * u, hx + 12 * u, hy + 43 * u, 2 * u), "#3a3438", 1.6 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "pipe") {
      // a clay tobacco pipe held up to look at: bowl up, stem toward the body
      p.band([[hx - 4 * u, hy - 2 * u], [hx - 24 * u, hy + 6 * u]], "#efe6d4", 3.2 * u, 1.2 * u, "round");
      p.poly(rrect(hx - 2 * u, hy - 14 * u, hx + 9 * u, hy + 2 * u, 3 * u), "#efe6d4", 1.8 * u);
      p.ell(hx + 3.5 * u, hy - 13 * u, 4.5 * u, 1.8 * u, "#4a3326", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "sandwich") {
      p.poly(rrect(hx - 16 * u, hy - 9 * u, hx + 16 * u, hy + 1 * u, 4 * u), "#e8c07a", 1.8 * u);
      p.poly(rrect(hx - 17 * u, hy - 2 * u, hx + 17 * u, hy + 2 * u, 1.5 * u), "#79b04a", 1.2 * u);
      p.poly(rrect(hx - 16 * u, hy + 1 * u, hx + 16 * u, hy + 9 * u, 4 * u), "#e8c07a", 1.8 * u);
      p.dot(hx + 12 * u, hy + 2 * u, 5.5 * u);
    } else if (prop === "hat") {
      // own hat held against the chest (bowler / cap), crown toward the lens
      p.ell(hx - 4 * u, hy + 6 * u, 26 * u, 6 * u, "#26232c", 2 * u);
      p.ell(hx - 4 * u, hy + 4 * u, 17 * u, 15 * u, "#33303a", 2 * u, 180, 360);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "jug") {
      // syrup jug tipped toward screen right, spout down
      const Rj = (pts: P2[]) => rotPts(pts, rad(55), hx, hy);
      p.poly(Rj(rrect(hx - 14 * u, hy - 22 * u, hx + 14 * u, hy + 16 * u, 7 * u)), "#c98a4a", 2 * u);
      p.poly(Rj([[hx - 6 * u, hy - 22 * u], [hx + 6 * u, hy - 22 * u], [hx + 4 * u, hy - 32 * u], [hx - 4 * u, hy - 32 * u]]), "#c98a4a", 2 * u);
      p.poly(Rj(rrect(hx - 14 * u, hy - 4 * u, hx + 14 * u, hy + 4 * u, 2 * u)), "#f1e3c6", 1.4 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "brush") {
      p.band([[hx - 2 * u, hy + 10 * u], [hx + 6 * u, hy - 30 * u]], "#9a6a3c", 3.5 * u, 1.3 * u, "round");
      p.poly([[hx - 4 * u, hy - 28 * u], [hx + 18 * u, hy - 24 * u], [hx + 14 * u, hy - 46 * u], [hx - 6 * u, hy - 48 * u]], "#6b3416", 2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if ((prop === "hotdog" || prop === "combo") && hx > tcx) {
      // a quarter-pound all-beef hot dog in a soft bun, a zigzag of yellow mustard, held level across the fist
      p.poly(rrect(hx - 30 * u, hy - 9 * u, hx + 26 * u, hy + 9 * u, 9 * u), "#e9b46a", 2 * u);
      p.poly(rrect(hx - 36 * u, hy - 6 * u, hx + 32 * u, hy + 2 * u, 4 * u), "#b5523a", 1.8 * u);
      p.stroke([[hx - 30 * u, hy - 3 * u], [hx + 26 * u, hy - 3 * u]], 1.2 * u, "#d8806a");
      const zz: P2[] = []; for (let k = 0; k <= 10; k++) zz.push([hx - 27 * u + k * 5.2 * u, hy - 4 * u + (k % 2 ? -2.6 : 2.6) * u]);
      p.stroke(zz, 2.6 * u, "#f2c21b");
      p.poly(rrect(hx - 31 * u, hy + 1 * u, hx + 27 * u, hy + 10 * u, 5 * u), "#d79a52", 2 * u);
      p.dot(hx, hy + 6 * u, 5.5 * u);
    } else if (prop === "chart" && hx > tcx) {
      // a printed cost chart held up: a red line going up
      p.poly([[hx - 34 * u, hy - 44 * u], [hx + 18 * u, hy - 48 * u], [hx + 20 * u, hy + 4 * u], [hx - 32 * u, hy + 8 * u]], "#f6f3ea", 2.2 * u);
      p.stroke([[hx - 26 * u, hy - 2 * u], [hx - 26 * u, hy - 38 * u]], 1.4 * u); p.stroke([[hx - 26 * u, hy - 2 * u], [hx + 12 * u, hy - 5 * u]], 1.4 * u);
      p.stroke([[hx - 24 * u, hy - 8 * u], [hx - 12 * u, hy - 14 * u], [hx - 2 * u, hy - 12 * u], [hx + 10 * u, hy - 36 * u]], 2.8 * u, "#d8302a");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "member" && hx > tcx) {
      // a membership card held up (generic: dark blue, gold chip, a white band; no logo)
      p.poly(rrect(hx - 22 * u, hy - 36 * u, hx + 22 * u, hy - 8 * u, 3 * u), "#1f4f9a", 2 * u);
      p.poly(rrect(hx - 22 * u, hy - 30 * u, hx + 22 * u, hy - 24 * u, 0.5 * u), "#f4f4f0", 0);
      p.poly(rrect(hx - 17 * u, hy - 21 * u, hx - 8 * u, hy - 13 * u, 1.5 * u), "#d8b24a", 1.2 * u);
      p.dot(hx, hy - 2 * u, 5.5 * u);
    } else if (prop === "pricecard" && hx > tcx) {
      // a new price card for the menu board: "$1.75"
      p.poly(rrect(hx - 36 * u, hy - 50 * u, hx + 36 * u, hy - 6 * u, 2 * u), "#ffffff", 2.4 * u);
      p.g.fillStyle = "#c8202a"; p.g.font = `bold ${(28 * u).toFixed(1)}px Anton, Impact, sans-serif`; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText("$1.75", hx, hy - 28 * u);
      p.dot(hx, hy - 4 * u, 5.5 * u);
    } else if (prop === "combo" && hx < tcx) {
      // the 20 oz soda cup in the left hand: white cup, red band, lid and straw (no logo)
      p.poly([[hx - 11 * u, hy - 30 * u], [hx + 11 * u, hy - 30 * u], [hx + 8 * u, hy + 8 * u], [hx - 8 * u, hy + 8 * u]], "#f7f5f0", 2 * u);
      p.poly([[hx - 10 * u, hy - 16 * u], [hx + 10 * u, hy - 16 * u], [hx + 9.4 * u, hy - 8 * u], [hx - 9.4 * u, hy - 8 * u]], "#d8262e", 0);
      p.poly(rrect(hx - 12.5 * u, hy - 34 * u, hx + 12.5 * u, hy - 29 * u, 2 * u), "#e8e6e0", 1.6 * u);
      p.band([[hx + 2 * u, hy - 33 * u], [hx + 6 * u, hy - 50 * u]], "#d8262e", 2.2 * u, 1 * u, "round");
      p.dot(hx, hy - 2 * u, 5.5 * u);
    } else if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "stamp") {
      // rubber stamp: knob handle in the fist, red block below it; 0 = raised, 1 = pressed down
      p.band([[hx, hy - 8 * u], [hx, hy + 22 * u]], "#8a5a34", 6 * u, 1.5 * u, "round");
      p.poly(rrect(hx - 18 * u, hy + 20 * u, hx + 18 * u, hy + 34 * u, 3 * u), "#c8323a", 2.2 * u);
      p.ell(hx, hy - 10 * u, 9 * u, 8 * u, "#8a5a34", 2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] !== "shovel" && prop[0] !== "rock" && prop[0] !== "screwdriver" && prop[0] !== "torch" && prop[0] !== "torchdown") {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
    if (prop === "paper" && a === arms[arms.length - 1]) {
      // newspaper held open in front of the belly: two pages, grey column lines, no readable text
      const y0 = arms[0].pts[2][1] - 30 * u, y1 = y0 + 62 * u, xl = arms[0].pts[2][0] - 10 * u, xr = a.pts[2][0] + 10 * u;
      p.poly([[xl, y0], [xr, y0 - 4 * u], [xr, y1 - 4 * u], [xl, y1]], "#efeadc", 2.4 * u);
      p.stroke([[(xl + xr) / 2, y0 - 2 * u], [(xl + xr) / 2, y1 - 2 * u]], 1.4 * u);
      for (let k = 0; k < 5; k++) for (const sx of [0, 1]) {
        const xa = xl + 6 * u + sx * (xr - xl) / 2, xb = xa + (xr - xl) / 2 - 12 * u, y = y0 + 10 * u + k * 9 * u - sx * 2 * u;
        p.stroke([[xa, y], [xb, y - 1 * u]], k === 0 ? 4 * u : 1.6 * u, k === 0 ? "#6d6a72" : "#a9a6ae");
      }
      for (const ar of arms) p.dot(ar.pts[2][0], ar.pts[2][1], 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (!o.bandage) hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  if (o.beard) p.clip(hp, () => {
    const bx = 300 + 7 * u * facing, top = hc + 8 * u;
    p.poly([[bx - 60 * u, hc - 4 * u], [bx - 40 * u, top], [bx - 12 * u, top + 9 * u], [bx + 12 * u, top + 9 * u], [bx + 40 * u, top], [bx + 60 * u, hc - 4 * u],
      [bx + 60 * u, hc + 80 * u], [bx - 60 * u, hc + 80 * u]], o.beard!, 0);
    p.ell(bx, top + 15 * u, 11 * u, 7 * u, skin, 0);
  });
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "flatcap" && o.hat !== "helmet" && o.hat !== "bald" && o.hat !== "toque" && o.hat !== "kepi";
  if (o.soot) sootOn(p, hp, 300, hc, u, seed);
  if (o.bandage) wrapHead(p, hp, 300, hc, H, u, facing, false, ow, thick);
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  if (prop === "loupe") {
    const lx = 300 + 0.42 * H.a, ly = hc + 0.02 * HH, hand = arms.find((x) => x.front && x.pts[2][0] > tcx);
    if (hand) p.band([[lx + 8 * u, ly + 17 * u], [lx + 14 * u, ly + 30 * u]], "#5a3a22", 4 * u, 1.4 * u, "round");
    p.ell(lx, ly, 19 * u, 19 * u, "rgba(220,240,255,0.3)", 3.4 * u);
    p.arc(lx - 4 * u, ly - 4 * u, 11 * u, 11 * u, 200, 260, 2.4 * u, "#ffffff");
  }
  if (o.glasses) for (const s2 of [-1, 1]) { const gx = 300 + 7 * u * facing + s2 * 13 * u; p.ell(gx, hc, 9.5 * u, 8.5 * u, null, 2 * u); if (s2 < 0) p.stroke([[gx + 9.5 * u, hc - 1 * u], [gx + 16.5 * u, hc - 1 * u]], 1.8 * u); }
  if (o.medal) { // the Medal of Honor: a light-blue neck ribbon, the gold star hanging at the chest
    const my = chin + 0.36 * HH;
    p.stroke([[300 - 24 * u, chin + 4 * u], [300, my - 16 * u], [300 + 24 * u, chin + 4 * u]], 7 * u, "#7ab4e8");
    const pts: P2[] = []; for (let k = 0; k < 10; k++) { const r = (k % 2 ? 6 : 15) * u, an = -Math.PI / 2 + (k * Math.PI) / 5; pts.push([300 + Math.cos(an) * r, my + Math.sin(an) * r]); }
    p.ell(300, my - 15 * u, 7 * u, 4 * u, "#7ab4e8", 1.4 * u); p.poly(pts, "#e8c24a", 2 * u); p.ell(300, my, 4 * u, 4 * u, "#3a6ab8", 0);
  }
  if (o.shades) { for (const s2 of [-1, 1]) { const gx = 300 + 7 * u * facing + s2 * 14 * u; p.poly(rrect(gx - 12 * u, hc - 9 * u, gx + 12 * u, hc + 8 * u, 6 * u), "#15171c", 2.2 * u); p.stroke([[gx - 7 * u, hc - 4 * u], [gx - 2 * u, hc - 6 * u]], 2 * u, "rgba(255,255,255,0.7)"); } p.stroke([[300 + 7 * u * facing - 2 * u, hc - 3 * u], [300 + 7 * u * facing + 2 * u, hc - 3 * u]], 2.4 * u); }
  // hands that reach the face (shielding it, at the temple, over the ear) go over the head
  if (gesture === "cover" || gesture === "temple" || gesture === "ear" || (gesture === "salute" && gk > 0.5)) { p.rot = A ? [rad(A), 300, hipY] : null; for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "receiver" && gesture === "ear" && hx > tcx) {
      p.poly([[hx - 4 * u, hy - 12 * u], [hx + 9 * u, hy - 16 * u], [hx + 9 * u, hy + 10 * u], [hx - 4 * u, hy + 6 * u]], "#1c1a1e", 1.8 * u);
      p.stroke([[hx + 2 * u, hy + 8 * u], [hx + 10 * u, hy + 40 * u], [hx + 4 * u, hy + 70 * u]], 1.6 * u, "#1c1a1e");
      p.dot(hx, hy, 5.5 * u);
    }
  } }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** carried in the near hand, held forward: a lit lantern */
  carry?: "lantern" | "briefcase" | "cane" | "phone";
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b;
  let tp = blobPts(tcx, tcy, T);
  const hemS = sole - 0.6 * HH;
  if (o.smock) tp = blobPts(tcx, (hemS + chin - 0.2 * HH) / 2, { ...T, a: T.a * 1.08, b: (hemS - (chin - 0.2 * HH)) / 2, nBot: 3.2, egg: 0.06 });
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (opts.carry === "lantern") near = [S, [S[0] + 0.2 * HH, S[1] + 0.32 * HH], [S[0] + 0.48 * HH, S[1] + 0.24 * HH]];
  if (opts.carry === "cane") near = [S, [S[0] + 0.12 * HH, S[1] + 0.4 * HH], [S[0] + 0.36 * HH, S[1] + 0.62 * HH]];
  if (opts.carry === "phone") { near = [S, [S[0] + 0.26 * HH, S[1] + 0.26 * HH], [S[0] + 0.52 * HH, S[1] - 0.12 * HH]]; far = [S, [S[0] + 0.2 * HH, S[1] + 0.3 * HH], [S[0] + 0.46 * HH, S[1] - 0.08 * HH]]; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  const jc = o.smock ? (o.dress ?? o.jacket) : o.jacket;
  const lk = o.smock ? Math.max(0, Math.min(1, o.lump ?? 0)) : 0;
  if (lk > 0.01) {
    // the hidden panel pushes the smock out in front of the belly: a flat slab, square corners
    const x0 = tcx + 0.7 * T.a, x1 = tcx + 1.08 * T.a + 22 * u * lk, y0 = chin + 0.26 * HH, y1 = hemS - 0.2 * HH;
    p.poly([[x0, y0 - 4 * u], [x1, y0], [x1 + 1 * u, y1], [x0, y1 + 4 * u]], jc, ow);
    p.stroke([[x1 - 5 * u, y0 + 6 * u], [x1 - 4 * u, y1 - 6 * u]], 2.4 * u, shade(jc, 0.8));
  }
  p.gradFill(tp, jc, mul(jc, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.stripes) for (let y = chin + 0.06 * HH; y < torsoBot; y += 0.13 * HH) p.band([[tcx - 1.4 * T.a, y], [tcx + 1.4 * T.a, y]], o.stripes, 0.055 * HH, 0);
    if (o.smock) for (let i = 0; i < 4; i++) { const y = chin + 0.2 * HH + i * 0.26 * HH; p.dot(tcx + 0.9 * T.a, y, 3 * u, INK); p.dot(tcx + 0.9 * T.a, y, 2.1 * u, shade(jc, 0.8)); }
    if (o.smock) p.poly(rrect(tcx + 0.1 * T.a, hemS - 0.62 * HH, tcx + 0.6 * T.a, hemS - 0.34 * HH, 3 * u), shade(jc, 0.94), 1.6 * u);
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress && !o.smock && !o.stripes) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
  if (opts.carry === "cane") {
    const [lx, ly] = near[2], tip: P2 = [lx + 0.18 * HH + 0.1 * HH * Math.sin(two * phase), sole - 2 * u];
    p.band([[lx, ly - 4 * u], tip], "#6a4428", 3.6 * u, 1.3 * u, "round");
    p.arc(lx - 6 * u, ly - 4 * u, 7 * u, 6 * u, 180, 360, 3.6 * u, "#6a4428");
  }
  if (opts.carry === "briefcase") {
    const [lx, ly] = near[2];
    p.poly(rrect(lx - 20 * u, ly + 4 * u, lx + 20 * u, ly + 32 * u, 4 * u), "#7a4a2a", 2.2 * u);
    p.stroke([[lx - 20 * u, ly + 12 * u], [lx + 20 * u, ly + 12 * u]], 1.4 * u);
    p.stroke([[lx - 5 * u, ly + 4 * u], [lx - 5 * u, ly - 2 * u], [lx + 5 * u, ly - 2 * u], [lx + 5 * u, ly + 4 * u]], 1.8 * u);
  }
  if (opts.carry === "lantern") {
    const [lx, ly] = near[2];
    p.stroke([[lx, ly], [lx, ly + 8 * u]], 1.6 * u);
    p.poly(rrect(lx - 9 * u, ly + 8 * u, lx + 9 * u, ly + 13 * u, 2 * u), "#3a3438", 1.6 * u);
    p.poly(rrect(lx - 11 * u, ly + 13 * u, lx + 11 * u, ly + 38 * u, 4 * u), "#ffd76a", 2 * u);
    p.ell(lx, ly + 26 * u, 5 * u, 8 * u, "#fff6c8", 0);
    p.poly(rrect(lx - 12 * u, ly + 38 * u, lx + 12 * u, ly + 43 * u, 2 * u), "#3a3438", 1.6 * u);
  }
  if (opts.carry === "phone") {
    const [lx, ly] = near[2];
    p.poly([[lx - 2 * u, ly - 30 * u], [lx + 5 * u, ly - 30 * u], [lx + 7 * u, ly + 4 * u], [lx, ly + 4 * u]], "#1c1e24", 2 * u);
  }
  p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (!o.bandage) hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  if (o.beard) p.clip(hp, () => {
    p.poly([[hx - 60 * u, hc - 2 * u], [hx + 4 * u, hc + 6 * u], [hx + 22 * u, hc + 14 * u], [hx + 50 * u, hc + 12 * u], [hx + 60 * u, hc + 80 * u], [hx - 60 * u, hc + 80 * u]], o.beard!, 0);
    p.ell(hx + 33 * u, hc + 22 * u, 8 * u, 5 * u, skin, 0);
  });
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "flatcap" && o.hat !== "helmet" && o.hat !== "bald" && o.hat !== "kepi";
  if (o.soot) sootOn(p, hp, hx, hc, u, seed);
  if (o.bandage) wrapHead(p, hp, hx, hc, H, u, 1, true, ow, thick);
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  if (o.glasses) { p.ell(hx + 27 * u, hc, 8 * u, 8 * u, null, 2 * u); p.stroke([[hx + 19 * u, hc - 1 * u], [hx - 8 * u, hc - 4 * u]], 1.8 * u); }
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
