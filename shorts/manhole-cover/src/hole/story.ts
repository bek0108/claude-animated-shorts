// Timeline of "Try Turning It" (why manhole covers are round). Shots cut on the voice words (timing.ts, from
// voice/words.json): a 3/4 view from above on the street, a close-up on the boss, a tilt down the open shaft, a slow
// fall, a low angle in the tunnel, blueprint diagrams, the boss rolling a round cover. Everything is a pure function of
// (shot id, frame). The last shot ("...Try turning it.") is framed exactly like the opening, with the new kid where Tom
// stood and Tom where the old boss stood, and its camera ends where shot 1 begins, so the loop is seamless.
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
/** the street runs along x; the open square manhole at the origin (opening HOLE_W square, the shaft down to SHAFT_Y,
 *  the sewer tunnel below along z, its floor at TUN_FLOOR); the round manhole a little down the road at RHOLE. */
export const HOLE_W = 0.7, COVER_W = 0.76, SHAFT_Y = -3.4, TUN_Y = -4.9, TUN_R = 1.5, TUN_FLOOR = -6.2;
export const RHOLE: V3 = [3.6, 0, -1.4];
export const TOM_P: V3 = [1.05, 0, 0.55], BOSS_P: V3 = [-1.05, 0, 0.7], TOM_B: V3 = [-0.42, 0, -0.62];
export const SEWER_P: V3 = [0.75, TUN_FLOOR, 0.55];
/** sets elsewhere: the workshop with the stacked square covers, the blueprint studio for the diagrams */
export const SHOP: V3 = [7000, 0, 0];
export const DIAG: V3 = [7400, 20, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  Tom proudly holding a shiny square cover by the open manhole; the boss unimpressed
  wt(1, "tom"),              // 2  closer: Tom beaming
  La(2),                     // 3  the job: the broken old cover, cracked in pieces
  wt(2, "tom", 0),           // 4  a smart idea: the light bulb
  wt(2, "square"),           // 5  the workshop: square covers stacked neatly
  wt(2, "the", 0),           // 6  the boss crosses his arms, one eyebrow up
  wt(2, "try"),              // 7  close on the boss: "Try turning it."
  La(3),                     // 8  Tom laughs and lifts the cover over the square hole
  wt(3, "he"),               // 9  the tilt down the shaft: the ladder, a flashlight glow far below
  La(4),                     // 10 he turns it, just a little
  wt(4, "and", 0),           // 11 the corner dips
  wt(4, "a", 1),             // 12 the diagram: corner to corner is longer than side to side
  wt(4, "turned", 1),        // 13 slow motion: it slips down the shaft past the ladder
  La(5),                     // 14 the tunnel, low angle up at the hole: the worker flat against the wall, the cover lands
  wt(5, "hey"),              // 15 "HEY!"
  La(6),                     // 16 the diagram: a circle is the same width every way
  wt(6, "turn"),             // 17 the round cover spun over its hole: it never falls in
  wt(6, "and", 1),           // 18 it rolls: the boss rolls it down the street like a wheel
  wt(6, "so"),               // 19 ...and drops it into its frame
  La(7),                     // 20 years later: the nervous kid with a square cover, Tom the boss now
  wt(7, "tom"),              // 21 "Try turning it." (framed exactly like shot 1)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 14: "storm", 15: "storm", 5: "inside" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;
/** the clang when the cover lands in the tunnel (a white pop) */
export const LAND_T = T0(14) + 0.55;
export const whiteAt = (f: number) => { const t = f / FPS, d = t - LAND_T; return d >= 0 && d < 0.15 ? 0.3 * (1 - d / 0.15) : 0; };
export const darkAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- story state ----------------
export type Pose = { pos: V3; yaw: number; tilt: number; roll: number; on: boolean };
/** the square cover: held in Tom's hands, lifted over the hole, turned, tipped, falling, lying in the tunnel */
export const coverAt = (id: number, t: number): Pose => {
  const held: Pose = { pos: [TOM_P[0] - 0.42, 0.98, TOM_P[2] + 0.12], yaw: 0, tilt: 1.2, roll: 0, on: true };
  if (id <= 2 || id === 4 || id === 6 || id === 7) return held;
  if (id === 8) { const u = smooth((t - T0(8) - 1.2) / 1.2); return { pos: [held.pos[0], 0.98 + 0.25 * u, held.pos[2]], yaw: 0, tilt: 1.2 - 0.5 * u, roll: 0, on: true }; }
  if (id === 9) return { pos: [TOM_B[0] - 0.1, 0.9, TOM_B[2] - 0.2], yaw: 0, tilt: 0.9, roll: 0, on: true };
  if (id === 10) { const u = smooth((t - T0(10) - 0.2) / 1.4); return { pos: [-0.12 + 0.12 * u, 0.78 - 0.1 * u, -0.2 + 0.2 * u], yaw: (Math.PI / 4) * u, tilt: 0.35 * u, roll: 0, on: true }; }
  if (id === 11) { const u = smooth((t - T0(11) - 0.1) / 1.2); return { pos: [0, 0.58 - 0.45 * u, 0], yaw: Math.PI / 4, tilt: 0.35 + 1.0 * u, roll: 0, on: true }; }
  if (id === 13) { const u = clamp01((t - T0(13)) / (T1(13) - T0(13))), y = -0.2 + (SHAFT_Y - 0.6 + 0.2) * Math.pow(u, 1.5); return { pos: [0.02, y, 0.02], yaw: Math.PI / 4 + 0.6 * u, tilt: 1.35 + 0.15 * u, roll: 0.2 * u, on: true }; }
  if (id === 14 || id === 15) {
    const d = t - LAND_T;
    if (d < 0) { const u = clamp01((t - T0(14)) / 0.55), a = SHAFT_Y - 0.6, b = TUN_FLOOR + 0.05; return { pos: [0.1 * u, a + (b - a) * u * u, 0.3 * u], yaw: 1.4, tilt: 1.45 * (1 - u * u), roll: 0.25 * (1 - u), on: true }; }
    return { pos: [0.1, TUN_FLOOR + 0.02 + 0.03 * Math.max(0, 1 - d * 5) * Math.abs(Math.sin(d * 30)), 0.3], yaw: 1.4, tilt: 0.04 * Math.max(0, 1 - d * 4) * Math.sin(d * 40), roll: 0, on: true };
  }
  if (id === 20 || id === 21) return { pos: [TOM_P[0] - 0.42, 0.98, TOM_P[2] + 0.12], yaw: 0, tilt: 1.2, roll: 0, on: true };
  return { ...held, on: false };
};
/** the round cover: lying by its hole, spun over it (17), rolled down the road (18), dropped in (19) */
export const roundAt = (id: number, t: number): Pose => {
  const seat: Pose = { pos: [RHOLE[0], 0.02, RHOLE[2]], yaw: 0, tilt: 0, roll: 0, on: true };
  if (id === 17) { const u = t - T0(17), tl = 0.9 * Math.abs(Math.sin(u * 1.6)); return { pos: [RHOLE[0], 0.55 + 0.25 * tl, RHOLE[2]], yaw: u * 2.4, tilt: tl, roll: 0, on: true }; }
  if (id === 18) { const u = t - T0(18), x = RHOLE[0] + 7 - 3.2 * u; return { pos: [x, 0.42, RHOLE[2] + 0.3], yaw: 0, tilt: Math.PI / 2, roll: (7 - 3.2 * u) / 0.4, on: true }; }
  if (id === 19) { const u = t - T0(19), k = smooth((u - 0.9) / 0.6), x = RHOLE[0] + 3.6 - 3.6 * smooth(u / 1.0); return { pos: [x, 0.42 * (1 - k) + 0.02 * k, RHOLE[2] + 0.3 * (1 - k)], yaw: 0, tilt: (Math.PI / 2) * (1 - k), roll: (3.6 - 3.6 * smooth(u / 1.0)) / 0.4, on: true }; }
  if (id === 16) return { ...seat, on: false };
  return seat;
};
/** 9: the flashlight glow far below; 14-15: the worker's torch */
export const torchAt = (id: number) => id === 9 || id === 13 || id === 14 || id === 15;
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
/** 11: the boss strolls off along the line */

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
const SH = SHOP, D = DIAG;
/** the opening frame (shot 1's start): 3/4 from above, a slow push in on the square cover; shot 21 runs it backwards */
export const OPEN_P0: V3 = [1.2, 3.3, 6.6], OPEN_P1: V3 = [1.0, 2.8, 5.5], OPEN_L0: V3 = [0.0, 0.75, 0.45], OPEN_L1: V3 = [0.1, 0.8, 0.45];
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => push(1, f, OPEN_P0, OPEN_P1, OPEN_L0, OPEN_L1, 44),
  2: (f) => push(2, f, [2.6, 1.7, 3.2], [2.3, 1.65, 2.8], [0.9, 1.2, 0.5], [0.9, 1.25, 0.5], 42),
  // 3: the broken old cover in pieces on the road
  3: (f) => push(3, f, [1.2, 1.9, 2.6], [1.0, 1.6, 2.1], [-0.3, 0.05, 1.4], [-0.3, 0.05, 1.3], 42),
  // 4: Tom's idea: the light bulb
  4: (f) => push(4, f, [2.4, 1.6, 2.8], [2.2, 1.6, 2.5], [1.0, 1.55, 0.55], [1.0, 1.6, 0.55], 42),
  // 5: the workshop: stacks of square covers
  5: (f) => push(5, f, add(SH, [2.8, 2.0, 4.0]), add(SH, [2.2, 1.7, 3.2]), add(SH, [0, 0.7, 0]), add(SH, [0, 0.7, 0]), 44),
  // 6: the boss crosses his arms
  6: (f) => push(6, f, [0.4, 1.6, 3.6], [0.2, 1.6, 3.2], [-0.9, 1.3, 0.7], [-0.95, 1.35, 0.7], 42),
  // 7: close on the boss's face
  7: (f) => push(7, f, [-0.5, 1.72, 2.1], [-0.6, 1.72, 1.85], [-1.05, 1.62, 0.7], [-1.05, 1.62, 0.7], 40),
  // 8: Tom laughs and carries the cover over the hole
  8: (f) => push(8, f, [2.4, 2.4, 3.4], [2.1, 2.2, 3.0], [0.4, 0.8, 0.3], [0.3, 0.7, 0.2], 44),
  // 9: the tilt down into the opening: the ladder, the glow below
  9: (f) => { const u = glide(clamp01(st(9, f) / sd(9))); return { pos: [0.35 - 0.3 * u, 1.6 - 1.9 * u, 0.6 - 0.55 * u], look: [0.02, 0.0 - 4.5 * u, 0.0], fov: 46 + 6 * u }; },
  // 10-11: the cover turning over the hole, the corner dipping
  10: (f) => push(10, f, [1.4, 1.5, 1.7], [1.25, 1.4, 1.5], [0.05, 0.55, 0.0], [0.0, 0.5, 0.0], 44),
  11: (f) => push(11, f, [1.0, 0.9, 1.3], [0.9, 0.75, 1.15], [0.0, 0.25, 0.0], [0.0, 0.1, 0.0], 46),
  // 12: the diagram (top-down square)
  12: (f) => push(12, f, add(D, [0, 0, 14]), add(D, [0, 0, 12.5]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  // 13: slow motion down the shaft: the camera low in the shaft looking up as it falls past the ladder
  13: (f) => { const u = clamp01(st(13, f) / sd(13)); return { pos: [0.22, SHAFT_Y + 0.15, 0.24], look: [-0.05, 1.2 - 0.6 * u, -0.05], fov: 62, roll: 0.04 + 0.04 * u }; },
  // 14: the tunnel, low angle up toward the hole; the worker flat against the wall
  14: (f) => push(14, f, [-0.45, TUN_FLOOR + 0.5, 2.5], [-0.4, TUN_FLOOR + 0.5, 2.25], [0.5, -5.0, 0.2], [0.5, -4.9, 0.2], 62),
  // 15: "HEY!": close on the worker
  15: (f) => push(15, f, [-0.1, TUN_FLOOR + 1.5, 2.5], [0.0, TUN_FLOOR + 1.5, 2.1], [0.75, TUN_FLOOR + 1.3, 0.55], [0.75, TUN_FLOOR + 1.35, 0.55], 44, 0.04),
  // 16: the diagram (circle)
  16: (f) => push(16, f, add(D, [0, 0, 14]), add(D, [0, 0, 12.5]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  // 17: the round cover spun over its hole
  17: (f) => push(17, f, add(RHOLE, [1.2, 1.9, 3.4]), add(RHOLE, [1.0, 1.7, 3.0]), add(RHOLE, [0.25, 0.6, 0.2]), add(RHOLE, [0.25, 0.6, 0.2]), 44),
  // 18: rolling down the street: a low side view tracking it
  18: (f) => { const p = roundAt(18, T(f)).pos; return { pos: [p[0] + 1.2, 1.0, p[2] + 4.2], look: [p[0] - 0.2, 0.55, p[2]], fov: 44 }; },
  // 19: into its frame
  19: (f) => push(19, f, add(RHOLE, [2.4, 1.6, 3.2]), add(RHOLE, [2.0, 1.4, 2.8]), add(RHOLE, [0.8, 0.3, 0.1]), add(RHOLE, [0.2, 0.2, 0.0]), 44),
  // 20: years later: the kid with his square cover; Tom the boss, arms crossed
  20: (f) => push(20, f, [0.4, 2.4, 6.4], [0.3, 2.2, 5.8], [0.0, 0.95, 0.55], [0.0, 1.0, 0.55], 44),
  // 21: the opening frame again, the push run backwards so the last frame is shot 1's first
  21: (f) => { const u = 1 - clamp01(st(21, f) / sd(21)); const g2 = glide(u) * 0.85 + 0.15 * u; return { pos: mix3(OPEN_P0, OPEN_P1, g2 * 0.5), look: mix3(OPEN_L0, OPEN_L1, g2 * 0.5), fov: 44 }; },
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 2: 5, 3: 5, 4: 5, 6: 5, 7: 8, 8: 4, 10: 5, 11: 6, 15: 6, 17: 4, 20: 4 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus: undefined as ((f: number) => V3) | undefined };
};
