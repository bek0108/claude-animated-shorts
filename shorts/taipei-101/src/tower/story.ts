// Timeline of "The Giant Ball Inside Taipei 101". Shots cut on the voice words (timing.ts, from voice/words.json) at the
// reference's pace, with its camera grammar: a big fly-in, low heroic angles, dutch tilts in the storm, close shots of
// the cast, every hold creeping. Everything is a pure function of (shot id, frame). The last line ("...because this
// skyscraper...") cuts back to the opening shot (shot 23 = shot 1 replayed at negative time) so the end flows into frame 0.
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
/** the tower stands at the origin (metres, y up): base 0-100 m (tapering in), 8 flared segments of 33 m from 100 to
 *  364 m, the top 364-448 m, the spire to 508 m. The damper atrium sits inside at 344-372 m: the ball's centre at
 *  BALL_Y, the visitors' walkway ring at WALK_Y. The fly-in window is on the +z face at the ball's height. */
export const BALL_Y = 356, BALL_R = 2.75, WALK_Y = 349, ATRIUM_HW = 23;
export const segHW = (y: number) => {
  if (y < 100) return 33 - 7 * (y / 100);
  if (y < 364) { const k = Math.floor((y - 100) / 33), u = (y - 100 - k * 33) / 33; return 22.5 + 4 * u; }
  if (y < 420) return 18 - 3 * ((y - 364) / 56);
  if (y < 448) return 12 - 3 * ((y - 420) / 28);
  return 3;
};
/** sets elsewhere: an office floor in the storm, the blueprint diagram studio */
export const OFFICE: V3 = [7000, 0, 0];
export const DIAG: V3 = [7400, 40, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  the tower in the sun; the camera flies in through a window near the top: the golden ball
  wt(1, "it's"),             // 2  the ball close: "660-ton", visitors tiny beside it
  La(2),                     // 3  low and heroic: Taipei 101 against the sky
  wt(2, "508"),              // 4  the full height, a ruler climbs: 508 m
  wt(2, "and"),              // 5  typhoon clouds and lightning roll in
  wt(2, "earthquakes"),      // 6  the city shakes
  La(3),                     // 7  the tower bends in the wind
  wt(3, "sometimes"),        // 8  the office: green-faced workers grab their desks
  La(4),                     // 9  engineers lower the ball into place
  wt(4, "between"),          // 10 floors 87 to 92, bracketed on the tower
  La(5),                     // 11 the cutaway: the building leans right
  wt(5, "the", 1),           // 12 ...the ball lags and swings left
  wt(5, "pulling"),          // 13 pulling against the motion
  La(6),                     // 14 a counterweight: in slow motion they cancel, the building steadies
  wt(6, "and"),              // 15 the sway meter drops: up to 40% less
  La(7),                     // 16 2015: Typhoon Soudelor hits
  wt(7, "winds"),            // 17 winds over 100 mph, rain sideways
  La(8),                     // 18 inside: the ball swings hard, a full metre
  wt(8, "its"),              // 19 the engineers hold their breath
  wt(8, "and"),              // 20 the storm passes, the tower stands; they cheer
  La(9),                     // 21 not the steel...
  wt(9, "or"),               // 22 ...or the glass
  La(10),                    // 23 back to the opening shot (loop)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 5: "storm", 7: "storm", 8: "inside", 16: "storm", 17: "storm", 18: "inside", 19: "inside", 20: "day" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => (id === 23 ? { id: 1, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;
/** lightning flashes (white pops) in the storm shots */
export const FLASHES = [T0(5) + 0.5, T0(5) + 1.3, T0(7) + 0.9, T0(16) + 0.4, T0(17) + 1.1, T0(18) + 0.8];
export const whiteAt = (f: number) => { const t = f / FPS; let a = 0; for (const x of FLASHES) { const d = t - x; if (d >= 0 && d < 0.25) a = Math.max(a, 0.55 * (1 - d / 0.25)); } return a; };
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- story state ----------------
/** 1: the fly-in reaches the window on "inside" */
export const FLY_T1 = wt(1, "inside") + 0.1;
/** the tower's sway (metres at the top, + = toward +x) per shot and time */
export const swayAt = (id: number, t: number) => {
  if (id === 7) return 9 * Math.sin((t - T0(7)) * 1.6);
  if (id === 16 || id === 17) return 7 * Math.sin(t * 1.4);
  if (id === 20) return 1.5 * Math.sin(t * 1.0) * Math.max(0, 1 - (t - T0(20)) / 1.5);
  if (id === 6) return 0.6 * Math.sin(t * 17);
  return 0.25 * Math.sin(t * 0.7);
};
/** the ball's swing (metres, + = toward +x) */
export const ballAt = (id: number, t: number) => {
  if (id === 18 || id === 19) return 1.0 * Math.sin((t - T0(18)) * 2.2);
  if (id === 20) return 0.9 * Math.sin(t * 2.2) * Math.max(0, 1 - (t - T0(20)) / 1.4);
  if (id === 9) return 0;
  return 0.12 * Math.sin(t * 1.1);
};
/** 9: the ball lowered into place (its centre's height above BALL_Y) */
export const hangAt = (t: number) => 9 * (1 - smooth((t - T0(9) - 0.2) / (T1(9) - T0(9) - 0.5)));
/** 4: the ruler climbs to 508 m */
export const rulerAt = (t: number) => clamp01((t - T0(4) - 0.1) / 1.6);
/** 11-14: the cutaway diagram: building lean (deg, + = right) and the ball's swing (deg, + = right) */
export const diagLean = (t: number) => {
  if (t < T0(12)) return 6 * smooth((t - T0(11)) / 1.2);
  if (t < T0(14)) return 6 + 0.6 * Math.sin(t * 2);
  return 6 * (1 - smooth((t - T0(14)) / 1.8));
};
export const diagSwing = (t: number) => {
  if (t < T0(12)) return 0;
  if (t < T0(14)) return -16 * smooth((t - T0(12)) / 0.9);
  return -16 * (1 - smooth((t - T0(14)) / 1.8));
};
/** 15: the sway meter falls by 40% on "40" */
export const meterAt = (t: number) => 1 - 0.4 * smooth((t - wt(6, "40") + 0.4) / 0.9);
/** 17: the wind speed climbs past 100 mph */
export const windAt = (t: number) => Math.round(40 + 65 * clamp01((t - T0(17)) / Math.max(0.5, wt(7, "100") + 0.15 - T0(17))));
/** 19/20: breath held, then the cheer on "standing" */
export const CHEER_T = wt(8, "standing") - 0.2;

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
const O = OFFICE, D = DIAG;
const ballC = (id: number, t: number): V3 => [ballAt(id, t), BALL_Y, 0];

const CAMS: Record<number, (f: number) => Shot> = {
  // 1: wide on the tower, then the fly-in up to the window at the ball's height and in: the ball revealed
  1: (f) => {
    // phase 1: a long glide in from across the city to just outside the facade at the ball's height (angle 0.41 misses
    // the corner fins and the ruyi rings); phase 2: straight in through the glass (hidden once inside) to the walkway
    const t = Math.max(0, T(f)), A1 = 0.41, TT = FLY_T1 + 0.9, w = clamp01(t / TT);
    const g = 1 - Math.cos((Math.PI / 2) * w), r = 13.7 + 506.3 * Math.pow(1 - g, 2.2), k = smooth(w / 0.8);
    const a = 0.9 + (A1 - 0.9) * k, y = 220 + (BALL_Y + 2.6 - 220) * smooth(w / 0.85);
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: mix3([0, 300, 0], [0, BALL_Y + 0.4, 0], k), fov: 42 + 4 * k, roll: 0.03 * (1 - k) };
  },
  // 2: low beside the ball, visitors at the rail for scale
  2: (f) => push(2, f, [8.9, WALK_Y + 1.5, 8.9], [8.3, WALK_Y + 1.55, 8.1], [0, BALL_Y - 2.4, 0], [0, BALL_Y - 2.0, 0], 56, -0.03),
  // 3: low and heroic from the street
  3: (f) => push(3, f, [40, 32, 104], [37, 31, 98], [0, 250, 0], [0, 270, 0], 54, 0.04),
  // 4: the full height, from across the city
  4: (f) => push(4, f, [420, 160, 820], [400, 170, 780], [0, 250, 0], [0, 250, 0], 38),
  // 5: storm clouds over the city, the tower dark against them
  5: (f) => push(5, f, [-300, 260, 700], [-280, 270, 650], [0, 330, 0], [0, 340, 0], 44, -0.04),
  // 6: the street shakes
  6: (f) => { const s2 = push(6, f, [30, 1.7, 160], [28, 1.7, 152], [0, 140, 0], [0, 150, 0], 50); return { ...s2, pos: add(s2.pos, shake(T(f), 0.18)), roll: 0.03 * Math.sin(T(f) * 23) }; },
  // 7: the tower bending in the wind, dutch angle
  7: (f) => push(7, f, [260, 150, 560], [240, 160, 520], [0, 280, 0], [0, 290, 0], 44, 0.08),
  // 8: the office, rolling with the sway
  8: (f) => { const s2 = push(8, f, add(O, [0.5, 1.75, 7.4]), add(O, [0.3, 1.7, 6.6]), add(O, [0, 1.35, -2]), add(O, [0, 1.38, -2]), 50); return { ...s2, roll: 0.07 * Math.sin(T(f) * 1.6) }; },
  // 9: in the atrium, the ball coming down on its cables
  9: (f) => { const h = hangAt(T(f)); return push(9, f, [10, WALK_Y + 2.0, 10], [9, WALK_Y + 1.8, 9], [0, BALL_Y + h * 0.6, 0], [0, BALL_Y + h * 0.4, 0], 48); },
  // 10: close on the top of the tower: floors 87-92 bracketed
  10: (f) => push(10, f, [150, 352, 230], [140, 353, 215], [0, 350, 0], [0, 352, 0], 36),
  // 11-14: the cutaway diagram, front on (slow push)
  11: (f) => push(11, f, add(D, [0, 0, 26]), add(D, [0, 0, 24.5]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  12: (f) => push(12, f, add(D, [0.3, 0.5, 24]), add(D, [0.2, 0.6, 22.5]), add(D, [0, 0.8, 0]), add(D, [0, 0.9, 0]), 40),
  13: (f) => push(13, f, add(D, [0, 0, 24.5]), add(D, [0, 0, 23]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  14: (f) => push(14, f, add(D, [0, 0, 26]), add(D, [0, 0, 24]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  15: (f) => push(15, f, add(D, [0, 0, 26]), add(D, [0, 0, 25]), add(D, [0, 0, 0]), add(D, [0, 0, 0]), 40),
  // 16: Soudelor arrives: the tower in the storm, low and tilted
  16: (f) => push(16, f, [-180, 120, 420], [-170, 125, 400], [0, 300, 0], [0, 310, 0], 46, -0.07),
  // 17: hard rain sideways past the upper floors
  17: (f) => { const s2 = push(17, f, [70, 340, 120], [64, 345, 112], [0, 360, 0], [0, 362, 0], 44, 0.06); return { ...s2, pos: add(s2.pos, shake(T(f), 0.4)) }; },
  // 18: the ball swinging hard (low, close, the cables rushing past)
  18: (f) => { const b = ballC(18, T(f)); return { pos: [11, WALK_Y + 1.4, 11], look: [b[0] * 0.3, BALL_Y - 0.8, 0], fov: 54, roll: -0.04 }; },
  // 19: the engineers on the walkway, holding their breath
  19: (f) => push(19, f, [0.6, WALK_Y + 1.0, 15.6], [0.5, WALK_Y + 1.0, 14.8], [0, WALK_Y + 2.4, 8], [0, WALK_Y + 2.4, 8], 46),
  // 20: dawn: the tower standing, the camera rising with it
  20: (f) => {
    // dawn: the tower standing (1.2 s), then inside: the engineers cheer by the still ball
    if (st(20, f) < 1.2) return { pos: [-220, 190 + 20 * st(20, f), 520], look: [0, 310, 0], fov: 42 };
    return { pos: [0.4, WALK_Y + 1.0, 15.8], look: [0, WALK_Y + 2.3, 8], fov: 46 };
  },
  // 21: the steel (close on the atrium's beams)
  21: (f) => push(21, f, [6, BALL_Y + 12, 6], [5, BALL_Y + 12.5, 5], [0, BALL_Y + 15, -2], [0, BALL_Y + 15.5, -2], 46, 0.05),
  // 22: the glass (close on the curtain wall outside)
  22: (f) => push(22, f, [44, 288, 48], [40, 291, 44], [0, 322, 22], [0, 324, 22], 40, -0.04),
};
export const camAt = (id0: number, f0: number): Cam => { const a = alias(id0); return full(CAMS[a.id](f0 + a.df)); };
export const segAt = (id: number, f: number): [number, number] => {
  const al = alias(id), s = SHOTS[al.id - 1];
  void f;
  return al.df ? [-1e6, 1e6] : [s.a, s.b];
};

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 2: 6, 8: 7, 9: 4, 18: 5, 19: 8, 21: 5, 22: 5 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1], id = alias(s.id).id;
  let c = DOF_SHOT[id] ?? 0.8;
  if (id === 1) { const t = f / FPS + alias(s.id).df / FPS; c = t > FLY_T1 ? 5 : 0.6; }
  return { cInf: c, focus: undefined as ((f: number) => V3) | undefined };
};
