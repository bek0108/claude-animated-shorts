// Timeline of "Put Rocks on the Tracks" (why railroad ballast is sharp, crushed stone). Shots cut on the voice words
// (timing.ts, from voice/words.json) at the reference's pace and camera grammar: close on the cast, low angles along
// the rails, a macro on the stones, a cutaway under the track, every hold creeping. Everything is a pure function of
// (shot id, frame). The last line ("...Put rocks on the tracks.") is framed exactly like the opening, with the new
// kid where Tom stood and Tom where the old boss stood, and its camera ends where shot 1 begins, so the loop is seamless.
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
/** the main line runs along x at z = 0 (metres, y up): standard gauge, rail centres at z = +-RAIL_Z. The ballast bed's
 *  crown is at BED_Y (shoulders sloping to the ground at y 0, |z| < BED_HW), the ties sit in it (top TIE_Y), the rails
 *  on tie plates (head top RAIL_Y). Ties every TIE_DX. The rock pile and the crew stand on the +z side. */
export const CUT_DEEP = -0.26, RAIL_Z = 0.7175, BED_Y = 0.34, BED_TOP_HW = 1.75, BED_HW = 2.9, TIE_Y = 0.4, RAIL_Y = 0.6, TIE_DX = 0.6, TIE_HL = 1.3;
export const PILE: V3 = [-5.5, 0, 6.9], PILE_R = 3.6, PILE_H = 3.2;
export const TOM_P: V3 = [-1.5, 0, 4.9], BOSS_P: V3 = [0.45, 0, 4.1];
/** sets elsewhere: the cutaway (the track's near end cut open: tie, rails, ballast, subgrade), the three test beds */
export const CUT: V3 = [7000, 0, 0];
export const SPLIT: V3 = [7400, 0, 0];
/** the three beds of the payoff: round pebbles, a concrete slab, sharp ballast */
export const BEDS: V3[] = [[7400, 0, 0], [7412, 0, 0], [7424, 0, 0]];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  Tom, skinny in an orange vest, shovel in hand, staring at the rock pile; the boss points at the track
  wt(1, "put"),              // 2  he shovels rocks onto the track bed
  La(2),                     // 3  millions of rocks: the line runs to the horizon, piles and crews all along it
  wt(2, "every"),            // 4  every day: a time-lapse, the sun racing over, Tom shovelling on
  wt(2, "and"),              // 5  Tom stops and picks up a rock
  La(3),                     // 6  close: he turns it in his hand. Not one is round
  wt(3, "every"),            // 7  a slow low pan along the endless grey bed
  wt(3, "like"),             // 8  macro on the sharp edges; a crack on "smashed"
  La(4),                     // 9  he asks the boss: why not concrete?
  wt(4, "the", 1),           // 10 the boss laughs
  wt(4, "wait"),             // 11 "wait till summer": he walks off, the sky races (crossfade into summer)
  La(5),                     // 12 July, forty degrees: the blazing sun, the thermometer, heat shimmer
  wt(5, "the", 0),           // 13 low on the rails: they swell and push sideways, creaking
  La(6),                     // 14 a train is coming: its headlight far down the line
  wt(6, "but"),              // 15 the ties don't move: the rails push, the ties hold
  wt(6, "because"),          // 16 the cutaway: sharp stones locked like puzzle pieces, gripping the tie
  La(7),                     // 17 a storm hits the line
  wt(7, "water"),            // 18 the cutaway in the rain: water runs down through the gaps into the ground
  wt(7, "no", 0),            // 19 no puddles, no rot: the train thunders past in the rain; Tom exhales
  La(8),                     // 20 round rocks would roll
  wt(8, "concrete"),         // 21 concrete would crack
  wt(8, "sharp"),            // 22 sharp rocks grip, drain and spread the weight into the ground
  La(9),                     // 23 years later: Tom is the boss (moustache, white hard hat)
  wt(9, "a", 0),             // 24 a new kid shows up; Tom hands him a shovel
  La(10),                    // 25 "Your first job? Put rocks on the tracks." (framed exactly like shot 1)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 12: "summer", 13: "summer", 14: "summer", 15: "summer", 16: "summer", 17: "storm", 18: "storm", 19: "storm" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
/** crossfades: the shot fades into the next over its last n frames (spring turns to summer) */
export const XFADE: Record<number, number> = { 11: 18 };
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;
/** lightning flashes (white pops) in the storm; the "smash" crack in the macro */
export const FLASHES = [T0(17) + 0.35, T0(17) + 1.1, T0(19) + 0.7];
export const SMASH_T = wt(3, "smashed") + 0.05;
export const whiteAt = (f: number) => {
  const t = f / FPS; let a = 0;
  for (const x of FLASHES) { const d = t - x; if (d >= 0 && d < 0.25) a = Math.max(a, 0.55 * (1 - d / 0.25)); }
  { const d = t - SMASH_T; if (d >= 0 && d < 0.18) a = Math.max(a, 0.35 * (1 - d / 0.18)); }
  return a;
};
/** 4: the time-lapse nights (a dark dip per day) */
export const darkAt = (f: number) => {
  const t = f / FPS;
  if (t < T0(4) || t >= T1(4)) return 0;
  const u = (t - T0(4)) / (T1(4) - T0(4)), ph = (u * 3) % 1;
  return 0.55 * Math.max(0, 1 - Math.abs(ph - 0.5) / 0.12) ** 1.5;
};
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const n = XFADE[s.id];
  if (n && f >= s.b - n && s.id < SHOTS.length) return [{ id: s.id, alpha: 1 }, { id: s.id + 1, alpha: smooth((f - (s.b - n)) / n) }];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- story state ----------------
/** rail heat 0..1 (summer): the shimmer, the rails' hot glow */
export const heatAt = (id: number, t: number) => {
  if (id === 12) return 0.35 + 0.35 * smooth((t - T0(12)) / (T1(12) - T0(12)));
  if (id === 13) return 0.7 + 0.3 * smooth((t - T0(13)) / 2.5);
  if (id === 14 || id === 15 || id === 16) return 1;
  return 0;
};
/** the rails' sideways push (metres at the bulge): they try to kink but the bed holds them */
export const kinkAt = (id: number, t: number) => {
  if (id === 13) { const u = smooth((t - T0(13) - 0.6) / 3.2); return 0.12 * u + 0.015 * u * Math.sin(t * 9); }
  if (id === 14) return 0.12;
  if (id === 15) return 0.12 + 0.012 * Math.sin(t * 11);
  return 0;
};
/** the 40 degrees thermometer climbing (12) */
export const tempAt = (t: number) => Math.round(22 + 18 * smooth((t - T0(12) - 0.1) / 1.3));
/** the train: the nose of the locomotive (x, heading +x toward the camera end of the line) */
export const trainX = (id: number, t: number) => {
  if (id === 14) return -150 + 16 * (t - T0(14));
  if (id === 19) return -6 + 34 * (t - T0(19));
  return -5000;
};
/** 2, 4: the shovel stroke (0 = blade in the pile, 1 = thrown onto the bed); period in seconds */
export const shovelAt = (t: number, period: number) => { const u = (t / period) % 1; return u < 0.55 ? smooth(u / 0.55) : 1 - smooth((u - 0.55) / 0.45); };
/** 16: the grip wave spreading out from the tie through the stones (0..1) */
export const gripAt = (t: number) => smooth((t - T0(16) - 0.4) / 2.6);
/** 16: the sideways shove on the tie (the red arrow) */
export const shoveAt = (t: number) => smooth((t - T0(16) - 0.2) / 0.5);
/** 18: rain on the cutaway: time since the water started */
export const waterT = (t: number) => t - T0(18) - 0.2;
/** 20: the round pebbles: the tie slides sideways (m) as they roll out */
export const slideAt = (t: number) => 0.28 * smooth((t - T0(20) - 0.25) / 0.9);
/** 21: the concrete crack (0..1) */
export const crackAt = (t: number) => smooth((t - T0(21) - 0.3) / 0.6);
/** 22: the load spreading down (0..1) */
export const spreadAt = (t: number) => smooth((t - wt(8, "spread") + 0.2) / 1.2);
/** 24: the hand-over of the shovel */
export const HANDOFF_T = wt(9, "hands") + 0.15;
/** the new kid walking in (24) */
export const kidAt = (t: number): V3 => { const u = smooth((t - T0(24)) / 1.4); return [-4.0 + (TOM_P[0] + 4.0) * u, 0, 3.4 + (TOM_P[2] - 3.4) * u]; };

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
export const BOSS_WALK = (): Path => [[T0(11) + 0.15, BOSS_P[0], BOSS_P[2]], [T0(11) + 0.9, BOSS_P[0] - 1.2, 3.4], [T1(11) + 1.5, BOSS_P[0] - 6.0, 3.25]];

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
const C = CUT;
/** the opening frame (shot 1's start) and its slow push; shot 25 runs it backwards so the last frame is the first */
export const OPEN_P0: V3 = [4.5, 1.5, 4.65], OPEN_P1: V3 = [3.9, 1.47, 4.62], OPEN_L0: V3 = [-6, 1.3, 4.2], OPEN_L1: V3 = [-6, 1.28, 4.2];

const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => push(1, f, OPEN_P0, OPEN_P1, OPEN_L0, OPEN_L1, 44),
  // 2: closer on Tom at the pile as he throws a shovelful onto the bed
  2: (f) => push(2, f, [1.3, 1.3, 5.7], [1.0, 1.25, 5.55], [-2.4, 0.95, 4.5], [-2.5, 0.95, 4.5], 46, 0.02),
  // 3: high and wide: the line to the horizon, piles and crews all along it
  3: (f) => push(3, f, [4, 6.5, 11], [7, 6.0, 10.5], [40, 0.5, 2.0], [46, 0.5, 2.0], 48),
  // 4: the time-lapse: locked off on Tom shovelling
  4: () => ({ pos: [1.7, 1.5, 6.0], look: [-2.6, 1.0, 4.5], fov: 46 }),
  // 5: medium: he stops, bends for a rock, straightens up holding it
  5: (f) => push(5, f, [0.7, 1.45, 5.7], [0.4, 1.45, 5.5], [-1.5, 1.0, 4.9], [-1.5, 1.15, 4.9], 42),
  // 6: close on his face and the rock in his hand
  6: (f) => push(6, f, [-0.25, 1.62, 5.45], [-0.4, 1.6, 5.3], [-1.5, 1.42, 4.9], [-1.5, 1.42, 4.9], 40),
  // 7: a slow low pan along the bed, the stones close beside the lens
  7: (f) => push(7, f, [3.5, 0.62, 2.35], [-4.5, 0.58, 2.25], [-4, 0.25, 1.0], [-12, 0.25, 0.9], 50, -0.02),
  // 8: macro over the stones
  8: (f) => { const s2 = push(8, f, [-7.6, 0.72, 2.15], [-7.75, 0.66, 2.05], [-7.95, 0.3, 1.85], [-8.0, 0.3, 1.8], 40); return { ...s2, pos: add(s2.pos, T(f) > SMASH_T && T(f) < SMASH_T + 0.25 ? shake(T(f), 0.012) : [0, 0, 0]) }; },
  // 9: the two of them: Tom asks
  9: (f) => push(9, f, [-0.55, 1.5, 11.5], [-0.55, 1.48, 11.0], [-0.55, 1.12, 4.5], [-0.55, 1.12, 4.5], 42),
  // 10: close on the boss laughing
  10: (f) => push(10, f, [1.15, 1.6, 6.9], [1.05, 1.6, 6.5], [0.45, 1.45, 4.1], [0.45, 1.45, 4.1], 40, -0.02),
  // 11: he walks off along the line; the camera rises to the sky racing over
  11: (f) => push(11, f, [2.2, 1.6, 8.8], [2.0, 1.9, 9.0], [-1.6, 1.5, 3.2], [-3.0, 3.3, 2.6], 48),
  // 12: summer: low and wide down the line in the blazing sun
  12: (f) => push(12, f, [5.5, 0.95, 3.6], [4.6, 0.95, 3.4], [-30, 2.4, -1.5], [-30, 2.6, -1.5], 48),
  // 13: low on the rails in the heat: they swell and push sideways
  13: (f) => push(13, f, [1.2, 0.78, 1.55], [0.4, 0.74, 1.45], [-6, 0.5, 0.25], [-7, 0.5, 0.2], 46, 0.02),
  // 14: right between the rails: the train's light far down the line
  14: (f) => push(14, f, [2.0, 0.85, 0.2], [1.6, 0.85, 0.2], [-120, 2.2, 0], [-120, 2.2, 0], 30),
  // 15: from above: the rails push, the ties hold
  15: (f) => push(15, f, [-2.4, 2.6, 2.6], [-2.6, 2.4, 2.3], [-5.0, 0.4, 0.0], [-5.0, 0.4, 0.0], 44),
  // 16: the cutaway: the cross-section of the bed under one tie
  16: (f) => push(16, f, add(C, [3.7, 0.3, 1.25]), add(C, [3.3, 0.25, 1.2]), add(C, [0, 0.02, 1.25]), add(C, [0, 0.0, 1.2]), 50),
  // 17: the storm hits the line
  17: (f) => push(17, f, [6, 2.2, 6], [5.4, 2.0, 5.4], [-20, 2.5, -3], [-20, 2.6, -3], 48, -0.03),
  // 18: the cutaway again, rain on it
  18: (f) => push(18, f, add(C, [3.6, 0.2, 1.0]), add(C, [3.3, 0.05, 1.0]), add(C, [0, -0.1, 1.0]), add(C, [0, -0.25, 1.0]), 50),
  // 19: low beside the line as the train thunders past; Tom watching from the side
  19: (f) => { const s2 = push(19, f, [6.0, 1.1, 5.6], [5.6, 1.1, 5.4], [-2, 1.5, 0], [-1, 1.5, 0], 50); return { ...s2, pos: add(s2.pos, shake(T(f), 0.025)) }; },
  // 20-22: the three beds, the same framing on each
  20: (f) => push(20, f, add(BEDS[0], [2.6, 1.6, 2.6]), add(BEDS[0], [2.3, 1.5, 2.3]), add(BEDS[0], [0, 0.25, 0.3]), add(BEDS[0], [0, 0.25, 0.3]), 40),
  21: (f) => push(21, f, add(BEDS[1], [1.7, 2.5, 3.3]), add(BEDS[1], [1.5, 2.3, 3.0]), add(BEDS[1], [0.25, 0.15, 1.0]), add(BEDS[1], [0.25, 0.15, 1.0]), 42),
  22: (f) => push(22, f, add(BEDS[2], [3.0, 1.0, 3.0]), add(BEDS[2], [2.7, 0.8, 2.7]), add(BEDS[2], [0, -0.1, 0.2]), add(BEDS[2], [0, -0.2, 0.2]), 44),
  // 23: years later: Tom, the boss now, at the pile
  23: (f) => push(23, f, [2.7, 1.55, 7.2], [2.3, 1.5, 6.6], [0.9, 1.25, 4.0], [0.8, 1.3, 4.0], 42),
  // 24: the kid walks up; the hand-over
  24: (f) => push(24, f, [5.2, 1.5, 5.6], [4.8, 1.5, 5.4], [-2.2, 1.1, 4.3], [-2.0, 1.1, 4.3], 46),
  // 25: the opening frame, the push run backwards so the last frame is shot 1's first
  25: (f) => { const u = 1 - clamp01(st(25, f) / sd(25)); const g2 = glide(u) * 0.85 + 0.15 * u; return { pos: mix3(OPEN_P0, OPEN_P1, g2 * 0.5), look: mix3(OPEN_L0, OPEN_L1, g2 * 0.5), fov: 44 }; },
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 12: 0.3, 2: 4, 5: 4, 6: 7, 7: 6, 8: 12, 9: 4, 10: 7, 13: 6, 15: 3, 19: 3, 20: 4, 21: 4, 22: 3, 23: 4, 24: 4 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  const focus = s.id === 14 ? (g: number): V3 => [trainX(14, g / FPS), 2, 0] : undefined;
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus };
};
