// Timeline of "The Chapel Oak" (Allouville-Bellefosse). Shots cut on the voice words (timing.ts, from
// voice/words.json). One village square with the oak in the middle; the chapel inside the trunk is its own small set.
// The oak changes with the story (oakAt): intact (before the lightning), burnt hollow, being built into a chapel,
// the chapel in the 1790s, and today. Everything is a pure function of (shot id, frame). The opening is a slow tilt up
// from the stairs to the little roof with a tourist gaping; the last shot pushes back onto the opening frame, so the
// loop is seamless.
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

// ---------------- the oak ----------------
/** trunk radius at height y (m) and angle th (rad, x = r cos th, z = r sin th; the chapel door faces +z, th = pi/2):
 *  a wide flared base, a twisted, lobed, gnarled section */
const BASE: [number, number][] = [[0, 2.85], [0.35, 2.35], [0.9, 2.12], [2.0, 2.0], [3.2, 1.9], [4.4, 1.78], [5.4, 1.62], [6.0, 1.5]];
export const TRUNK_H = 6.0;
export const trunkR = (y: number, th: number) => {
  const t = th - 0.16 * y;
  return lin(BASE, y) * (1 + 0.085 * Math.sin(3 * t + 0.9 * y) + 0.05 * Math.sin(5 * t - 1.3 * y + 1) + 0.03 * Math.sin(11 * t + 2 * y));
};
export const DOOR_TH = Math.PI / 2;
/** the spiral stair: STEP_N steps from the front right, climbing clockwise (seen from above) round the right side */
export const STEP_N = 24, STEP_RISE = 0.17, STEP_TH0 = Math.PI / 2 - 0.72, STEP_DTH = 0.118, STEP_W = 0.85;
export const stepAt = (i: number) => {
  const th = STEP_TH0 - i * STEP_DTH, y = STEP_RISE * (i + 1), r0 = trunkR(Math.min(y, TRUNK_H), th) + 0.06;
  return { th, y, r0, r1: r0 + STEP_W, mid: r0 + STEP_W / 2 };
};
export const UPPER_TH = STEP_TH0 - STEP_N * STEP_DTH - 0.18;
/** where someone stands on step i (a fraction allowed) */
export const onStep = (s: number): V3 => {
  const i = Math.max(0, Math.min(STEP_N - 1, s)), th = STEP_TH0 - i * STEP_DTH, y = STEP_RISE * (i + 1), r = trunkR(y, th) + 0.06 + STEP_W * 0.55;
  return [Math.cos(th) * r, y, Math.sin(th) * r];
};
/** the ladder the man climbs to nail up the Revolution's sign (shot 17): leaning on the trunk right of the door */
export const LADDER_TH = DOOR_TH - 0.5, LADDER_H = 3.1;
export const ladderAt = (y: number, out = 0): V3 => {
  const k = y / LADDER_H, th = LADDER_TH, r = trunkR(Math.min(y, TRUNK_H), th) + 0.85 * (1 - k) + 0.12 * k + out;
  return [Math.cos(th) * r, y, Math.sin(th) * r];
};
export const CHAPEL: V3 = [3000, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                        // 1  today: a slow tilt up from the stairs to the little roof; the tourist gapes
  La(2),                    // 2  centuries back: the great oak whole, in full leaf
  wt(2, "then"),            // 3  a night storm: lightning strikes it
  wt(2, "a", 0),            // 4  a slow fire glows inside the trunk
  wt(2, "and", 0),          // 5  dawn: still standing, a dark hollow at its foot
  La(3),                    // 6  villagers: cut it down
  wt(3, "but"),             // 7  the priest peers into the hollow
  wt(3, "legend"),          // 8  children squeeze in one after another, the count ticking up
  wt(3, "forty"),           // 9  forty! faces packed inside; the priest laughs
  La(4),                    // 10 carpenters fit a door to the hollow
  wt(4, "turned"),          // 11 inside: the altar, the Madonna, candles
  wt(4, "then"),            // 12 the Hermit's Room: its little door and window high on the trunk
  wt(4, "and", 0),          // 13 the stair spirals up step by step, the pointed roof goes on
  La(5),                    // 14 night, the Revolution: a mob marches on the tree with torches
  wt(5, "it", 1),           // 15 "a symbol of the old rulers": they shout and point
  wt(5, "then"),            // 16 one man runs in front of it, arms out
  wt(5, "renamed"),         // 17 he nails up a sign: TEMPLE DE LA RAISON
  wt(5, "the", 4),          // 18 the mob looks at each other and lowers the torches
  La(6),                    // 19 today: still standing, propped on wooden posts
  wt(6, "people"),          // 20 visitors climbing the stair
  wt(6, "and", 0),          // 21 mass inside the chapel, by candlelight
  La(7),                    // 22 the tourist, still staring up
  wt(7, "because"),         // 23 the push back onto the opening frame
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 2: "golden", 3: "storm", 4: "night", 5: "golden", 11: "inside", 14: "night", 15: "night", 16: "night", 17: "night", 18: "night", 21: "inside" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const TEND = TOTAL / FPS;
export const CUTS = B;
/** the lightning: a white flash as it strikes */
export const STRIKE_T = () => T0(3) + 0.45;
export const whiteAt = (f: number) => { const d = f / FPS - STRIKE_T(); return d >= 0 && d < 0.25 ? 0.55 * (1 - d / 0.25) : d >= 0.35 && d < 0.45 ? 0.25 : 0; };
export const darkAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- the oak's state ----------------
export type OakState = { hollow: boolean; char: boolean; door: boolean; altar: boolean; window: boolean; steps: number; upper: boolean; roof: boolean; today: boolean; sign: boolean; ladder: boolean; inside: boolean };
const BARE: OakState = { hollow: false, char: false, door: false, altar: false, window: false, steps: 0, upper: false, roof: false, today: false, sign: false, ladder: false, inside: false };
const CHAPEL1790: OakState = { ...BARE, hollow: true, door: true, altar: true, window: true, steps: STEP_N, upper: true, roof: true };
const TODAY: OakState = { ...CHAPEL1790, today: true };
/** the nail goes in (shot 17) */
export const NAIL_T = () => T0(17) + 0.55;
export const oakAt = (id: number, t: number): OakState => {
  if (id === 2 || id === 3) return BARE;
  if (id === 4) return { ...BARE, hollow: true, char: true };
  if (id >= 5 && id <= 9) return { ...BARE, hollow: true };
  if (id === 10) return { ...BARE, hollow: true, door: t - T0(10) > 0.55 };
  if (id === 11 || id === 21) return { ...(id === 11 ? { ...BARE, hollow: true, door: true, altar: t - T0(11) > 0.35 } : TODAY), inside: true };
  if (id === 12) { const u = t - T0(12); return { ...BARE, hollow: true, door: true, window: u > 0.3, upper: u > 0.75 }; }
  if (id === 13) { const u = clamp01((t - T0(13) - 0.1) / (T1(13) - T0(13) - 0.7)); return { ...BARE, hollow: true, door: true, window: true, upper: true, steps: Math.floor(u * STEP_N + 0.001), roof: t > T1(13) - 0.5 }; }
  if (id >= 14 && id <= 18) return { ...CHAPEL1790, sign: id === 18 || (id === 17 && t > NAIL_T()), ladder: id === 17 };
  return TODAY;
};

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
/** the tourist (shots 1, 22, 23), out on the square looking up at the tree */
export const TOURIST: V3 = [2.6, 0, 6.4];
/** the mob's march (shot 14): from the lane to the east toward the tree */
export const MOB0: V3 = [9.0, 0, 7.5], MOB1: V3 = [3.4, 0, 5.4];
export const mobAt = (k: number, u: number): V3 => { const row = Math.floor(k / 3), col = k % 3; return add(mix3(MOB0, MOB1, u), [row * 0.9 + col * 0.25, 0, (col - 1) * 0.75 + row * 0.3]); };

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
/** the opening frame: low by the tourist, on the foot of the stair; shot 1 tilts up to the roof */
export const OPEN_P: V3 = [4.4, 1.45, 10.2], OPEN_L: V3 = [1.3, 1.2, 1.6];
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => { const u = glide(clamp01(st(1, f) / (sd(1) - 0.2))); return { pos: mix3(OPEN_P, [4.0, 2.4, 10.6], u), look: mix3(OPEN_L, [0.2, 6.6, 0.2], u), fov: 46 }; },
  2: (f) => push(2, f, [8.5, 2.2, 15.5], [7.6, 2.4, 14.2], [0, 4.8, 0], [0, 5.0, 0], 50),
  3: (f) => push(3, f, [5.0, 1.2, 14.0], [4.6, 1.2, 13.2], [0, 6.5, 0], [0, 6.0, 0], 54),
  4: (f) => push(4, f, [1.6, 1.4, 7.2], [1.3, 1.35, 6.6], [0, 1.3, 1.8], [0, 1.3, 1.9], 44),
  5: (f) => push(5, f, [3.0, 1.9, 10.0], [1.8, 1.6, 7.6], [0, 2.2, 0], [0, 1.3, 1.8], 46),
  6: (f) => push(6, f, [-1.4, 1.65, 9.6], [-1.2, 1.6, 9.0], [-0.5, 2.0, 0], [-0.5, 2.1, 0], 46),
  7: (f) => push(7, f, [1.9, 1.5, 6.0], [1.7, 1.45, 5.6], [0.2, 1.25, 2.2], [0.15, 1.25, 2.2], 42),
  8: (f) => push(8, f, [2.9, 1.6, 7.6], [2.7, 1.55, 7.2], [0.5, 1.15, 2.4], [0.4, 1.15, 2.4], 46),
  9: (f) => push(9, f, [0.4, 1.35, 5.7], [0.35, 1.3, 5.25], [0, 1.15, 2.3], [0, 1.15, 2.3], 40),
  10: (f) => push(10, f, [1.9, 1.5, 6.4], [1.7, 1.45, 6.0], [0, 1.25, 2.3], [0, 1.25, 2.3], 44),
  11: (f) => push(11, f, [CHAPEL[0], 1.45, CHAPEL[2] + 1.25], [CHAPEL[0], 1.42, CHAPEL[2] + 1.15], [CHAPEL[0], 1.0, CHAPEL[2] - 1.1], [CHAPEL[0], 1.05, CHAPEL[2] - 1.1], 66),
  12: (f) => { const th = UPPER_TH + 0.35; return push(12, f, [Math.cos(th) * 7.5, 3.4, Math.sin(th) * 7.5], [Math.cos(th) * 7.0, 3.6, Math.sin(th) * 7.0], [0, 3.6, 0], [0, 3.9, 0], 46); },
  13: (f) => { const u = clamp01(st(13, f) / sd(13)), th = Math.PI / 2 - 0.2 - 1.3 * u, r = 10.5; return { pos: [Math.cos(th) * r, 2.6 + 1.6 * u, Math.sin(th) * r], look: [0, 2.6 + 1.8 * u, 0], fov: 50 }; },
  14: (f) => push(14, f, [-2.2, 1.6, 3.6], [-2.0, 1.6, 3.7], [5.0, 1.4, 6.6], [4.4, 1.4, 6.2], 50),
  15: (f) => push(15, f, [1.2, 1.55, 9.2], [1.4, 1.55, 8.8], [4.4, 1.6, 5.6], [4.3, 1.65, 5.6], 44),
  16: (f) => push(16, f, [6.6, 1.6, 9.8], [6.4, 1.6, 9.4], [0.8, 1.5, 2.8], [0.8, 1.5, 2.8], 48),
  17: (f) => push(17, f, [1.7, 2.1, 7.0], [1.55, 2.1, 6.7], [0.5, 2.2, 2.2], [0.5, 2.25, 2.2], 48),
  18: (f) => push(18, f, [1.0, 1.6, 8.4], [1.2, 1.6, 8.0], [4.2, 1.4, 5.4], [4.1, 1.35, 5.4], 46),
  19: (f) => push(19, f, [9.5, 2.8, 15.0], [8.6, 2.6, 13.6], [0, 3.8, 0], [0, 3.6, 0], 50),
  20: (f) => push(20, f, [5.6, 2.4, 6.8], [5.2, 2.6, 6.4], [1.6, 2.3, -0.6], [1.4, 2.8, -0.8], 50),
  21: (f) => push(21, f, [CHAPEL[0], 1.5, CHAPEL[2] + 1.25], [CHAPEL[0], 1.48, CHAPEL[2] + 1.15], [CHAPEL[0], 1.05, CHAPEL[2] - 1.1], [CHAPEL[0], 1.05, CHAPEL[2] - 1.1], 70),
  22: (f) => push(22, f, [TOURIST[0] + 1.3, 1.35, TOURIST[2] + 2.6], [TOURIST[0] + 1.1, 1.3, TOURIST[2] + 2.2], [TOURIST[0] - 0.5, 1.6, TOURIST[2] - 1.0], [TOURIST[0] - 0.6, 1.75, TOURIST[2] - 1.0], 42),
  // 23: pushing in from a little further back onto the exact opening frame (its last frame is shot 1's first)
  23: (f) => { const u = clamp01(st(23, f) / sd(23)), g = 1 - (1 - u) ** 2; return { pos: mix3([5.4, 1.6, 12.4], OPEN_P, g), look: mix3([1.6, 1.5, 1.8], OPEN_L, g), fov: 46 }; },
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 1: 3, 23: 3, 4: 4, 7: 5, 8: 4, 9: 5, 10: 4, 11: 4, 15: 4, 17: 5, 20: 3, 21: 4, 22: 6 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus: undefined as ((f: number) => V3) | undefined };
};
