// Timeline of "Why sidewalks have lines cut into them". Shots cut on the voice words (timing.ts, from voice/words.json).
// One suburban street: an old sidewalk of 1.5 m panels with grooves, site A (Tom's first slab, x 0..9) and, far down
// the street, site B (next week's slab, x -40.5..-33). A studio set far away holds the cutaway diagrams of the slab.
// Everything is a pure function of (shot id, frame). The last shot swings from Tom's smile down onto the old sidewalk:
// its last frame is shot 1's first, so the loop is seamless.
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

// ---------------- the street ----------------
/** the sidewalk runs along x: z 0..1.5, top at Y_S; grass strip to the curb, the road beyond (+z), lawns and houses (-z) */
export const Y_S = 0.1, SW = 1.5, PANEL = 1.5;
export const A_X0 = 0, A_L = 9, B_X0 = -40.5, B_L = 7.5;
/** the studio set for the cutaways */
export const LAB: V3 = [3000, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutF = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                        // 1  close and low over the old sidewalk: groove after groove
  wt(1, "tom"),             // 2  Tom walks along it, stepping over every line, frowning
  La(2),                    // 3  site A: Tom tips a wheelbarrow of concrete into the forms; the pour grows
  wt(2, "tom"),             // 4  Tom floats the wet slab smooth with a bull float
  wt(2, "one"),             // 5  the long flawless slab; Tom proud, thumbs up
  La(3),                    // 6  the boss walks over from his truck and looks down at it
  wt(3, "cut"),             // 7  the boss, close: "Cut the lines."
  La(4),                    // 8  Tom laughs, shaking his head
  wt(4, "why"),             // 9  Tom leans on his float, smug
  La(5),                    // 10 golden hour, low over the slab: concrete has a secret
  wt(5, "as"),              // 11 cutaway: the slab drying, steam rising, shrinking
  wt(5, "and", 0),          // 12 a hot day: the sun blazing, the slab swelling
  wt(5, "cold"),            // 13 a cold night: the moon, the slab shrinking
  wt(5, "grows"),           // 14 cutaway: hot, cold, hot: the slab pulses bigger and smaller
  La(6),                    // 15 down the slab: big red arrows pulling in from both ends; creaking
  wt(6, "the", 0),          // 16 Tom stops smiling
  wt(6, "and", 0),          // 17 low along the slab to its middle: the strain builds
  La(7),                    // 18 CRACK: a jagged crack across the middle; Tom jumps back
  La(8),                    // 19 the boss beside the cracked slab: it cracks no matter what
  wt(8, "the", 0),          // 20 at the old sidewalk: the boss points at a groove like a teacher, Tom nods
  wt(8, "they"),            // 21 cutaway: the groove makes the slab thinner there
  wt(8, "so"),              // 22 cutaway: the crack runs straight down from the groove
  wt(8, "where"),           // 23 the groove from above: the crack hidden inside it; Tom nods slowly
  La(9),                    // 24 next week, site B: a fresh slab, Tom cutting the lines, a new kid staring
  wt(9, "why"),             // 25 the kid points at the lines, confused
  La(10),                   // 26 Tom where the boss stood: a slow smile
  wt(10, "cut"),            // 27 "Cut the lines." then down onto the old sidewalk: shot 1's first frame
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutF(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 12: "summer", 13: "night" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const TEND = TOTAL / FPS;
export const CUTS = B;
/** the crack: on the word */
export const CRACK_T = () => wt(7, "crack") + 0.02;
export const whiteAt = (f: number) => { const d = f / FPS - CRACK_T(); return d >= 0 && d < 0.12 ? 0.22 * (1 - d / 0.12) : 0; };
export const darkAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};
export const isLab = (id: number) => id === 11 || id === 14 || id === 21 || id === 22;

// ---------------- the sites' state ----------------
export type SiteState = {
  /** site A: empty forms on gravel, the pour (fill 0..1), wet, cured */
  a: "forms" | "pour" | "wet" | "cured"; fill: number; crack: number;
  /** site B: old panels, or a fresh slab with `grooves` of its joints cut (fractional = the one being cut) */
  b: "old" | "fresh"; grooves: number;
  /** strain arrows on slab A: -1 pulling in .. +1 pushing out, and their size */
  strain: number;
};
export const B_JOINTS = [B_X0 + 1.5, B_X0 + 3.0, B_X0 + 4.5, B_X0 + 6.0];
/** Tom cuts the joints of site B in shot 24, one after another: each joint takes a share of the shot, 70 % cutting
 *  (the groove runs from the grass-strip edge across to the lawn edge), 30 % stepping along to the next joint */
export const jointCut = (t: number) => {
  const n = B_JOINTS.length, U = 1.6 + (n - 1.6) * clamp01((t - T0(24) - 0.1) / (T1(24) - T0(24) - 0.3)), i = Math.min(n - 1, Math.floor(U)), s = U - i;
  const k = clamp01(s / 0.7), walk = smooth(clamp01((s - 0.72) / 0.28));
  return { i, k: U >= n ? 1 : k, done: U >= n ? n : i + k, x: B_JOINTS[i] + 0.42 + (i < n - 1 ? 1.5 * walk : 0), walking: s > 0.72 && i < n - 1 };
};
export const grooveAt = (t: number) => jointCut(t).done;
export const siteAt = (id: number, t: number): SiteState => {
  const S: SiteState = { a: "forms", fill: 0, crack: 0, b: "old", grooves: 0, strain: 0 };
  if (id === 3) return { ...S, a: "pour", fill: 0.18 + 0.7 * clamp01((t - T0(3)) / (T1(3) - T0(3))) };
  if (id >= 4 && id <= 10) return { ...S, a: "wet" };
  if (id === 12) return { ...S, a: "cured", strain: 1 };
  if (id === 13) return { ...S, a: "cured", strain: -1 };
  if (id >= 15 && id <= 17) return { ...S, a: "cured", strain: -1 };
  if (id === 18) return { ...S, a: "cured", crack: clamp01((t - CRACK_T()) / 0.22), strain: t < CRACK_T() ? -1 : 0 };
  if (id >= 19 && id <= 23) return { ...S, a: "cured", crack: 1 };
  if (id === 24) return { ...S, b: "fresh", grooves: grooveAt(t) };
  if (id >= 25) return { ...S, b: "fresh", grooves: B_JOINTS.length };
  return S;
};
/** the cutaway block: grooved or plain, length scale, heat tint (-1 cold blue .. 1 hot orange), wet sheen, crack 0..1 */
export type LabState = { groove: boolean; sx: number; heat: number; wet: number; crack: number; base: boolean };
export const labAt = (id: number, t: number): LabState => {
  if (id === 11) { const u = clamp01((t - T0(11) - 0.15) / (T1(11) - T0(11) - 0.3)); return { groove: false, sx: 1 - 0.07 * smooth(u), heat: 0, wet: 1 - u, crack: 0, base: false }; }
  if (id === 14) { const ph = Math.sin(((t - T0(14)) / 0.9) * Math.PI * 2); return { groove: false, sx: 1 + 0.045 * ph, heat: ph, wet: 0, crack: 0, base: false }; }
  if (id === 21) return { groove: true, sx: 1, heat: 0, wet: 0, crack: 0, base: true };
  if (id === 22) return { groove: true, sx: 1, heat: 0, wet: 0, crack: clamp01((t - T0(22) - 0.3) / 1.0), base: true };
  return { groove: false, sx: 1, heat: 0, wet: 0, crack: 0, base: false };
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
/** where people stand */
export const BOSS_SPOT: V3 = [A_X0 + 6.5, 0, 1.95], TOM_SPOT: V3 = [A_X0 + 8.1, 0, 2.0], TOM_B: V3 = [B_X0 + 6.5, 0, 1.95];
/** the boss's pickup, parked at the kerb past site A */
export const TRUCK: V3 = [14.5, 0, 3.6];
/** Tom's walk in shot 2: along the old sidewalk */
export const walkPath = (): Path => [[T0(2) - 0.6, -27.2, 0.72], [T1(2) + 0.4, -22.6, 0.72]];
/** the pour front and the wheelbarrow (shot 3): the barrow stands on the gravel ahead of the front, facing -x */
export const pourFront = (u: number) => A_X0 + A_L * u;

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
const shake = (f: number, t0: number, amp: number, dur = 0.35): V3 => { const d = f / FPS - t0; if (d < 0 || d > dur) return [0, 0, 0]; const k = amp * (1 - d / dur); return [k * Math.sin(d * 71), k * Math.sin(d * 53 + 1), k * Math.sin(d * 61 + 2)]; };
/** the opening frame: low over the old sidewalk past site B, looking down the street (+x) */
export const OPEN_P: V3 = [-31.7, 1.0, 1.25], OPEN_L: V3 = [-29.9, 0.0, 0.62];
const L0 = LAB;
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => push(1, f, OPEN_P, add(OPEN_P, [1.6, 0.03, 0]), OPEN_L, add(OPEN_L, [1.6, 0, 0]), 44),
  2: (f) => { const x = along(walkPath(), T(f)).x; return { pos: [x + 0.6, 1.25, 5.9], look: [x + 0.2, 0.7, 0.72], fov: 42 }; },
  3: (f) => { const ax = pourFront(siteAt(3, T(f)).fill) + 0.42; return { pos: [ax + 1.6, 2.6, 6.4], look: [ax + 0.5, 0.45, 0.75], fov: 50 }; },
  4: (f) => push(4, f, [8.6, 2.0, 6.7], [8.8, 1.9, 6.3], [8.45, 0.55, 0.75], [8.55, 0.55, 0.75], 50),
  5: (f) => push(5, f, [13.9, 3.3, 3.5], [13.5, 3.0, 3.2], [3.4, 0.0, 0.6], [3.8, 0.1, 0.6], 46),
  6: (f) => push(6, f, [4.2, 1.7, 7.0], [4.5, 1.65, 6.6], [8.6, 0.85, 1.6], [7.8, 0.8, 1.6], 46),
  7: (f) => push(7, f, [BOSS_SPOT[0] - 0.25, 1.4, -1.2], [BOSS_SPOT[0] - 0.2, 1.42, -0.85], [BOSS_SPOT[0], 1.5, 1.95], [BOSS_SPOT[0], 1.52, 1.95], 36),
  8: (f) => push(8, f, [TOM_SPOT[0] - 0.4, 1.4, -1.0], [TOM_SPOT[0] - 0.35, 1.42, -0.7], [TOM_SPOT[0] - 0.12, 1.45, 2.0], [TOM_SPOT[0] - 0.12, 1.48, 2.0], 38),
  9: (f) => push(9, f, [TOM_SPOT[0] + 0.5, 1.3, -1.7], [TOM_SPOT[0] + 0.4, 1.3, -1.45], [TOM_SPOT[0], 1.05, 2.0], [TOM_SPOT[0], 1.08, 2.0], 40),
  10: (f) => push(10, f, [9.8, 0.52, 0.95], [8.6, 0.4, 0.88], [4.0, 0.06, 0.7], [3.6, 0.04, 0.7], 42),
  11: (f) => push(11, f, [L0[0] + 0.12, 1.5, 4.1], [L0[0] + 0.08, 1.45, 3.8], [L0[0], 1.25, 0], [L0[0], 1.25, 0], 48),
  12: (f) => push(12, f, [4.3, 3.0, 7.4], [4.5, 2.9, 7.1], [4.5, 0.95, -4], [4.5, 0.9, -4], 52),
  13: (f) => push(13, f, [4.5, 2.9, 7.1], [4.7, 2.85, 6.9], [4.5, 0.9, -4], [4.5, 0.85, -4], 52),
  14: (f) => push(14, f, [L0[0] - 0.12, 1.5, 4.1], [L0[0] - 0.08, 1.45, 3.8], [L0[0], 1.3, 0], [L0[0], 1.3, 0], 48),
  15: (f) => push(15, f, [12.8, 3.6, 2.6], [12.2, 3.3, 2.4], [3.4, 0.0, 0.75], [3.8, 0.0, 0.75], 44),
  16: (f) => push(16, f, [TOM_SPOT[0] - 0.4, 1.35, -1.3], [TOM_SPOT[0] - 0.3, 1.4, -0.95], [TOM_SPOT[0], 1.4, 2.0], [TOM_SPOT[0], 1.45, 2.0], 38),
  17: (f) => { const s = push(17, f, [11.4, 0.5, 0.95], [9.6, 0.42, 0.9], [4.5, 0.06, 0.75], [4.5, 0.05, 0.75], 44), k = shake(f, T0(17) + 0.2, 0.006, 9); return { ...s, pos: add(s.pos, k) }; },
  18: (f) => { const s = push(18, f, [5.4, 3.1, 4.6], [5.3, 3.0, 4.4], [4.85, 0.2, 0.95], [4.85, 0.25, 0.95], 50), k = shake(f, CRACK_T(), 0.08, 0.45); return { ...s, pos: add(s.pos, k) }; },
  19: (f) => push(19, f, [4.6, 2.2, 7.6], [4.55, 2.1, 7.2], [4.55, 0.7, 1.2], [4.55, 0.75, 1.2], 50),
  20: (f) => push(20, f, [-1.45, 1.6, 6.0], [-1.5, 1.55, 5.6], [-1.5, 0.7, 1.0], [-1.5, 0.7, 1.0], 48),
  21: (f) => push(21, f, [L0[0] + 0.1, 1.3, 3.6], [L0[0] + 0.05, 1.25, 3.2], [L0[0], 1.05, 0], [L0[0], 1.05, 0], 44),
  22: (f) => push(22, f, [L0[0] + 0.05, 1.3, 4.4], [L0[0], 1.25, 4.1], [L0[0], 1.02, 0], [L0[0], 1.0, 0], 46),
  23: (f) => push(23, f, [-1.4, 1.7, 4.6], [-1.45, 1.55, 4.2], [-1.5, 0.45, 0.2], [-1.5, 0.4, 0.2], 48),
  24: (f) => { const x = jointCut(T(f)).x; return { pos: [x - 0.6, 2.5, 6.8], look: [x - 0.9, 0.5, 0.6], fov: 52 }; },
  25: (f) => push(25, f, [-38.1, 1.05, 3.8], [-38.2, 1.0, 3.5], [-38.6, 0.85, -0.7], [-38.6, 0.85, -0.7], 40),
  26: (f) => push(26, f, [TOM_B[0] - 0.25, 1.4, -1.2], [TOM_B[0] - 0.2, 1.42, -0.85], [TOM_B[0], 1.5, 1.95], [TOM_B[0], 1.52, 1.95], 36),
  // 27: hold on Tom's smile, then swing down onto the old sidewalk: its last frame is shot 1's first
  27: (f) => {
    const u = clamp01(st(27, f) / sd(27)), g = glide(clamp01((u - 0.3) / 0.7));
    const p0: V3 = [TOM_B[0] - 0.2, 1.42, -0.85], l0: V3 = [TOM_B[0], 1.52, 1.95];
    return { pos: mix3(p0, OPEN_P, g), look: mix3(l0, OPEN_L, g), fov: 36 + 8 * g };
  },
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 1: 3, 27: 3, 7: 5, 8: 5, 9: 4, 10: 3, 16: 5, 17: 3, 23: 4, 25: 4, 26: 5 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus: undefined as ((f: number) => V3) | undefined };
};
