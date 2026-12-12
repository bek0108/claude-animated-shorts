// Timeline of "The Tower That Should Have Fallen" (the Leaning Tower of Pisa). Shots cut on the voice words (timing.ts,
// from voice/words.json) with the reference's camera grammar: a low heroic angle tilting with the lean, 3/4 views from
// above, cutaways under the ground, a night push-in. Everything is a pure function of (shot id, frame). The last shot
// ("...Because this tower") is framed like the opening (the tourists pushing it up) and its camera ends where shot 1
// begins, so the loop runs straight into "...should have fallen 800 years ago."
import { LINES, TOTAL } from "./timing";
import type { LightName } from "./lights";
export { TOTAL };
export const FPS = 30;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return pts[pts.length - 1][1];
};
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------------- words ----------------
export const wt = (line: number, word: string, nth = 0, end = false) => {
  const L = LINES[line - 1], w = word.toLowerCase();
  let k = -1;
  for (let i = 0, n = 0; i < L.length; i++) if (L[i][0].toLowerCase().replace(/[^a-z0-9]/g, "") === w.replace(/[^a-z0-9]/g, "") && n++ === nth) { k = i; break; }
  if (k < 0) throw new Error(`timing: no "${word}" in line ${line}`);
  return L[k][end ? 2 : 1];
};
export const La = (line: number) => LINES[line - 1][0][1];
export const Lb = (line: number) => LINES[line - 1][LINES[line - 1].length - 1][2];
export const F = (t: number, lead = 0) => Math.round(t * FPS) - lead;
export { LINES };

// ---------------- places ----------------
/** the tower stands at the origin (metres, y up), base radius TOWER_R; it leans toward +x about its base centre.
 *  Storeys: the base to STOREY0, six arcaded galleries of GALLERY_H, the bell chamber on top. */
export const TOWER_R = 7.7, STOREY0 = 11.3, GALLERY_H = 6.9, BELL_R = 4.9, BELL_H = 5.6;
export const TOWER_TOP = STOREY0 + 6 * GALLERY_H + BELL_H; // ~58.3 m
/** sets elsewhere: the soil cutaway (the tower's foundation cut open), the night control tent */
export const CUT: V3 = [7000, 0, 0];
export const TENT: V3 = [7400, 0, 0];
/** the tourists' spot for the push-it-up photo (the low side, in front) */
export const TOURISTS: V3[] = [[48.9, 0, 48.3], [49.9, 0, 46.7], [47.6, 0, 49.9]];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  the leaning tower in the sun, low angle; tourists pretend to push it up
  wt(1, "even"),             // 2  one tourist looks up at the overhang, nervous
  La(2),                     // 3  1173: the same square, the tower three storeys tall in scaffolding, builders hauling stone
  wt(2, "five"),             // 4  the ground squishes under one side, the stub dips, the builders freeze
  La(3),                     // 5  the cutaway: soft mud, clay and sand under the foundation
  wt(3, "then"),             // 6  soldiers march into the square, the builders drop their tools and run
  wt(3, "a", 0),             // 7  "A war": shields and spears close past the lens
  La(4),                     // 8  the time-lapse: grass grows on the abandoned stub, sun and moon fly, the seasons turn
  wt(4, "and", 0),           // 9  the cutaway: the soil slowly packs down and grows stronger
  wt(4, "if"),               // 10 what if they'd kept building: the full tower tips and falls
  La(5),                     // 11 finished; it keeps leaning, a little more every year
  wt(5, "by"),               // 12 1990: a plumb line from the top: 4.5 m out over the ground
  wt(5, "italy"),            // 13 barriers slam shut, police wave the tourists away
  La(6),                     // 14 a rainy night in 1995, the tower in spotlights
  wt(6, "it", 0),            // 15 the control tent: the alarm, the line jumps, an engineer grabs his helmet
  La(7),                     // 16 the fix sounded crazy: the engineers at the base
  wt(7, "don't"),            // 17 props under the low side: a red cross
  wt(7, "dig"),              // 18 the cutaway: angled tubes under the high side, little buckets of soil out
  wt(7, "and", 0),           // 19 and it worked: the tower eases back
  wt(7, "the", 3),           // 20 straightened by 44 cm: the engineers throw their hard hats in the air
  La(8),                     // 21 but not all the way: still leaning
  wt(8, "pisa"),             // 22 the tourists back, pushing it up (framed like shot 1)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 14: "storm", 15: "inside" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;
/** lightning in the 1995 storm */
export const FLASHES = [T0(14) + 0.4, T0(14) + 1.5];
export const whiteAt = (f: number) => {
  const t = f / FPS; let a = 0;
  for (const x of FLASHES) { const d = t - x; if (d >= 0 && d < 0.25) a = Math.max(a, 0.5 * (1 - d / 0.25)); }
  return a;
};
/** 8: the time-lapse nights; 11: the years flicking by */
export const darkAt = (f: number) => {
  const t = f / FPS;
  const lapse = (id: number, n: number, depth: number) => {
    if (t < T0(id) || t >= T1(id)) return 0;
    const u = (t - T0(id)) / (T1(id) - T0(id)), ph = (u * n) % 1;
    return depth * Math.max(0, 1 - Math.abs(ph - 0.5) / 0.18) ** 1.4;
  };
  return Math.max(lapse(8, 6, 0.6), t > T0(11) + 1.1 ? lapse(11, 5, 0.35) : 0);
};
/** 15: the red alarm light sweeping the tent */
export const redAt = (f: number) => { const t = f / FPS; if (t < T0(15) + 0.25 || t >= T1(15)) return 0; return 0.2 * Math.max(0, Math.sin((t - T0(15)) * 9)) ** 2; };
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- story state ----------------
const LEAN_1990 = 4.55, LEAN_NOW = 4.1; // degrees (top 4.5 m out in 1990; 44 cm back now)
/** the tower's lean (deg, toward +x) */
export const leanAt = (id: number, t: number) => {
  if (id === 3) return 0.15;
  if (id === 4) return 0.15 + 0.9 * smooth((t - T0(4) - 0.5) / 0.9);
  if (id === 5) return 0.4 + 0.7 * smooth((t - T0(5) - 0.3) / 2.5);
  if (id >= 6 && id <= 9) return 1.05;
  if (id === 10) return 1.05;
  if (id === 11) return 1.6 + (LEAN_1990 - 1.6) * smooth((t - T0(11) - 1.0) / (T1(11) - T0(11) - 1.0));
  if (id >= 12 && id <= 18) return LEAN_1990;
  if (id === 19) return LEAN_1990 - (LEAN_1990 - LEAN_NOW) * smooth((t - T0(19) - 0.1) / 0.8);
  return LEAN_NOW;
};
/** how many storeys stand (3 = the medieval stub, 8 = finished with the bell chamber) */
export const storeysAt = (id: number, t: number) => {
  if (id >= 3 && id <= 9) return 3;
  if (id === 11) return Math.min(8, 3 + Math.floor(5 * clamp01((t - T0(11)) / 1.0) + 0.001));
  return 8;
};
export const medievalAt = (id: number) => id >= 3 && id <= 10;
/** 4: the mud squishing under the low side (0..1) */
export const squishAt = (t: number) => smooth((t - T0(4) - 0.4) / 0.9);
/** 6: the soldiers marching through (their x offset), the builders fleeing (0..1) */
export const marchAt = (t: number) => (t - T0(6)) * 2.2;
export const fleeAt = (t: number) => smooth((t - T0(6) - 0.5) / 0.6);
/** 8: the time-lapse phase 0..1 (seasons, grass) */
export const lapseAt = (t: number) => clamp01((t - T0(8)) / (T1(8) - T0(8)));
/** 9: the soil packing down (0..1) */
export const packAt = (t: number) => smooth((t - T0(9) - 0.3) / 3.0);
/** 10: the imagined finished tower falling (deg from upright) */
export const fallAt = (t: number) => { const u = clamp01((t - T0(10) - 0.35) / 1.4); return 1 + 89 * u * u * u; };
/** 13: the barriers closing (0 open .. 1 shut) */
export const barrierAt = (t: number) => smooth((t - T0(13) - 0.1) / 0.35);
/** 15: the reading on the screen: flat, then the jump */
export const jumpAt = (t: number) => smooth((t - T0(15) - 0.6) / 0.5);
/** 18: soil extraction progress; 19: the tilt coming back */
export const digAt = (t: number) => clamp01((t - T0(18)) / (T1(18) - T0(18)));
export const CHEER_T = wt(7, "straightened") - 0.1;
// ---------------- walkers ----------------
export type Path = [number, number, number][];
export const along = (path: Path, t: number) => {
  let dist = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [t0, x0, z0] = path[i], [t1, x1, z1] = path[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
    if (t < t1 || i + 2 === path.length) {
      const u = clamp01((t - t0) / Math.max(1e-6, t1 - t0)), moving = L > 0.02 && t >= t0 && t < t1;
      return { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, dx: L > 0.02 ? (x1 - x0) / L : 0, dz: L > 0.02 ? (z1 - z0) / L : 0, dist: dist + L * u, moving };
    }
    dist += L;
  }
  const e = path[path.length - 1];
  return { x: e[1], z: e[2], dx: 0, dz: 0, dist, moving: false };
};
// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
const full = (s: Shot): Cam => ({ fov: 40, roll: 0, ...s });
const T = (f: number) => f / FPS;
const st = (id: number, f: number) => T(f) - T0(id);
const sd = (id: number) => T1(id) - T0(id);
const push = (id: number, f: number, p0: V3, p1: V3, l0: V3, l1: V3, fov = 40, roll = 0): Shot => {
  const u = glide(st(id, f) / sd(id)) * 0.85 + 0.15 * clamp01(st(id, f) / sd(id));
  return { pos: mix3(p0, p1, u), look: mix3(l0, l1, u), fov, roll };
};
const shake = (t: number, a: number): V3 => [a * Math.sin(t * 41), a * Math.sin(t * 53 + 1), a * 0.5 * Math.sin(t * 47 + 2)];
const C = CUT, TN = TENT;
/** the opening frame (shot 1's start): low on the lawn among the tourists, looking up the lean; shot 22 runs it backwards */
export const OPEN_P0: V3 = [55.5, 1.0, 55.5], OPEN_P1: V3 = [54.6, 1.05, 54.6], OPEN_L0: V3 = [4, 16.5, 0], OPEN_L1: V3 = [4, 18, 0];
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => { const s2 = push(1, f, OPEN_P0, OPEN_P1, OPEN_L0, OPEN_L1, 56); return { ...s2, roll: -0.06 - 0.03 * clamp01(st(1, f) / sd(1)) }; },
  // 2: close on the nervous tourist, the overhang looming over him
  2: (f) => push(2, f, [52.4, 1.6, 51.4], [52.1, 1.6, 51.1], [45.6, 3.0, 43.4], [45.1, 3.6, 42.8], 50, -0.05),
  // 3: 1173: 3/4 from above, slow push in on the stub in its scaffolding
  3: (f) => push(3, f, [50, 20, 56], [45, 17.5, 50], [6, 6.5, 8], [7, 6.5, 9], 44),
  // 4: closer on the low side as it sinks; the builders freeze
  4: (f) => push(4, f, [36, 6, 38], [34, 5.6, 36], [10, 3.5, 8], [10, 3.2, 8], 46),
  // 5: the cutaway: the foundation in the soft ground
  5: (f) => push(5, f, add(C, [0, -1, 42]), add(C, [0, -1.5, 38]), add(C, [0, -3, 0]), add(C, [0, -3.5, 0]), 44),
  // 6: wide: the soldiers march past, the half-built tower behind
  6: (f) => push(6, f, [46, 6, 50], [43, 5.6, 47], [4, 7, 10], [4, 7, 10], 46),
  // 7: low among the marching legs, shields and spears past the lens
  7: (f) => push(7, f, [28, 1.2, 16], [27, 1.3, 15.5], [10, 2.5, 8], [9, 2.6, 7.5], 50, 0.04),
  // 8: the time-lapse, locked off wide
  8: () => ({ pos: [56, 34, 50], look: [0, 12, 0], fov: 44 }),
  // 9: the cutaway: the soil packing down
  9: (f) => push(9, f, add(C, [0, 2, 40]), add(C, [0, -2, 34]), add(C, [0, -2, 0]), add(C, [0, -6, 0]), 44),
  // 10: what if: the full tower tips and falls (wide, low)
  10: (f) => push(10, f, [70, 8, 70], [66, 8, 66], [10, 22, 0], [16, 16, 0], 50),
  // 11: finished: it keeps leaning, year after year
  11: (f) => push(11, f, [60, 14, 60], [56, 15, 56], [3, 26, 0], [4, 27, 0], 44),
  // 12: 1990: pull back from the top to show how far it hangs over
  12: (f) => push(12, f, [3, 50, 60], [3, 34, 112], [3, 52, 0], [3, 32, 0], 44),
  // 13: barriers slam, police wave the tourists off
  13: (f) => push(13, f, [23, 2.4, 23], [22, 2.5, 22], [12, 1.8, 12], [12, 2.0, 12], 48),
  // 14: the rainy night, the tower in spotlights
  14: (f) => push(14, f, [54, 6, 50], [50, 7, 47], [3, 26, 0], [3, 27, 0], 46, -0.04),
  // 15: the control tent: a slow push in on the engineer's face
  15: (f) => push(15, f, add(TN, [0.6, 1.7, 5.6]), add(TN, [0.3, 1.65, 3.4]), add(TN, [0.2, 1.4, 0]), add(TN, [0.15, 1.5, 0]), 42),
  // 16: daylight: the engineers at the base
  16: (f) => push(16, f, [17.5, 2.2, 18.5], [17.0, 2.2, 17.8], [10.5, 1.9, 8.8], [10.5, 2.0, 8.8], 44),
  // 17: the low side with props under it
  17: (f) => push(17, f, [34, 6, 16], [32, 6, 15], [9, 8, 0], [9, 8.5, 0], 44),
  // 18: the cutaway: the tubes under the high side
  18: (f) => push(18, f, add(C, [-10, 0, 38]), add(C, [-10.5, -0.5, 34]), add(C, [-10, -1.5, 0]), add(C, [-10.5, -2, 0]), 44),
  // 19: the cutaway: it eases back
  19: (f) => push(19, f, add(C, [0, 6, 46]), add(C, [0, 7, 48]), add(C, [0, 4, 0]), add(C, [0, 5, 0]), 44),
  // 20: wide: the hard hats fly
  20: (f) => push(20, f, [26, 2.6, 24], [25, 3.0, 23], [13, 4.5, 9], [13, 5.5, 9], 50),
  // 21: still leaning
  21: (f) => push(21, f, [58, 10, 30], [56, 10, 32], [3, 28, 0], [3, 28, 0], 44, -0.03),
  // 22: the opening frame again; the push runs backwards so the last frame is shot 1's first
  22: (f) => { const u = 1 - clamp01(st(22, f) / sd(22)); const g2 = glide(u) * 0.85 + 0.15 * u; return { pos: mix3(OPEN_P0, OPEN_P1, g2 * 0.5), look: mix3(OPEN_L0, OPEN_L1, g2 * 0.5), fov: 56, roll: -0.06 - 0.015 * g2 }; },
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 2: 5, 4: 2, 7: 5, 13: 3, 15: 7, 16: 3, 20: 2 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 0.6, focus: undefined as ((f: number) => V3) | undefined };
};
