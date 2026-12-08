// Timeline of "The Sweetest Disaster" (Boston, 15 January 1919): shots timed to the voice words (timing.ts, generated
// from voice/words.json), the story physics of the tank and the molasses wave, and the camera grammar of the bridge
// template: smootherstep glides of 18-40 f, cuts on big reframes, every hold creeps in, flip-sign kicks on impacts.
// Everything is a pure function of (shot id, frame).
import { LINES, TOTAL } from "./timing";
export { TOTAL };
export const FPS = 30;
export const D0 = 0; // ground level (build.ts reads it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- words ----------------
/** start time (s) of a word in script line `line` (1-based); nth = which occurrence; `end` = its end time */
export const wt = (line: number, word: string, nth = 0, end = false) => {
  const L = LINES[line - 1], w = word.toLowerCase();
  let k = -1;
  for (let i = 0, n = 0; i < L.length; i++) if (L[i][0].toLowerCase().replace(/[^a-z0-9]/g, "") === w.replace(/[^a-z0-9]/g, "") && n++ === nth) { k = i; break; }
  if (k < 0) throw new Error(`timing: no "${word}" in line ${line}`);
  return L[k][end ? 2 : 1];
};
export const La = (line: number) => LINES[line - 1][0][1];
export const Lb = (line: number) => LINES[line - 1][LINES[line - 1].length - 1][2];
/** frame of a time, `lead` frames early (reactions land 0-3 f before the word) */
export const F = (t: number, lead = 0) => Math.round(t * FPS) - lead;

// ---------------- world layout ----------------
export const TC: V3 = [0, 0, -24]; // tank centre on the wharf, harbour side of Commercial Street
export const TR = 13.5, TH = 15;   // 27 m across, 15 m tall (90 ft x 50 ft)
export const STREET: [number, number] = [-6, 12]; // street z range; the elevated railway runs above it
export const EL_Z: [number, number] = [0.8, 5.2], EL_Y = 7.2, EL_TOP = 8.4; // girder lines and heights
export const FRONT_S = 14; // south facades (z)
export const HARBOUR_Z = -42;

// ---------------- story physics ----------------
/** the moment the tank splits (s = tau - TB); story time tau = video time for most shots */
export const TB = wt(7, "splits") - 0.05;
/** dam-break molasses: front radius, crest height and the level behind it, s seconds after the split */
export const Rf = (s: number) => TR + 55 * (1 - Math.exp(-Math.max(0, s - 0.12) / 3.5));
export const crest = (s: number) => (s <= 0 ? 0 : 9.5 * Math.exp(-s / 4) * (1 - Math.exp(-s / 0.3)));
export const inner = (s: number) => (s <= 0 ? TH - 1 : 0.8 + (TH - 1.8) * Math.exp(-s / 0.9));
/** molasses surface height at distance r from the tank centre */
export const molassesH = (r: number, s: number) => {
  if (s <= 0) return r < TR ? TH - 1 : 0;
  // dam break: a mound slumping from the old tank level at the centre down to the front, a crest riding the front
  const R = Rf(s), c = crest(s), w = 2.6 + 1.2 * Math.min(s, 2), x = Math.min(1, r / R);
  let h = 0.8 + (inner(s) - 0.8) * (1 - x * x) + c * Math.exp(-(((r - (R - w)) / w) ** 2));
  if (r > R - 0.6) h *= 1 - smooth((r - (R - 0.6)) / 1.6); // rounded leading lip
  return h;
};
export const rOf = (x: number, z: number) => Math.hypot(x - TC[0], z - TC[2]);
/** s at which the crest top (R - w) reaches radius r (for people and props the wave hits) */
export const hitS = (r: number) => { let s = 0; while (s < 60 && Rf(s) - (2.6 + 1.2 * Math.min(s, 2)) < r) s += 0.01; return s; };

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number; sunAz?: number; sunEl?: number };
const cut = (line: number) => F(La(line), 3);
const B = [0, cut(2), cut(3), cut(4), cut(5), cut(6), cut(7), cut(8), cut(10), cut(11), cut(12), cut(13), cut(14), TOTAL];
/** s mapping for the newspaper man: the wave reaches him on the last word of line 9 */
const MAN: V3 = [14, 0, 8.2];
const M8a = F(La(8)), M8b = Math.round(Lb(9) * FPS);
const sMan = (() => { const r = rOf(MAN[0], MAN[2]) + 0.3; let x = 0; while (Rf(x) < r) x += 0.01; return x; })();
const S9hit = wt(10, "freight");
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day", tau: (t) => TB + 1.25 + 0.36 * t },                       // hook: flash-forward
  { id: 2, a: B[1], b: B[2], light: "day", tau: (t) => t - 1000 },                                  // aerial, before
  { id: 3, a: B[2], b: B[3], light: "day", tau: (t) => t - 1000 },                                  // kids at the drips
  { id: 4, a: B[3], b: B[4], light: "day", tau: (t) => t - 1000 },                                  // the brown paint
  { id: 5, a: B[4], b: B[5], light: "day", tau: (t) => t - 1000 },                                  // thermometer, swell
  { id: 6, a: B[5], b: B[6], light: "day", tau: (t) => t - 1000 },                                  // lunch + rivets
  { id: 7, a: B[6], b: B[7], light: "day", tau: (t) => t },                                         // the split
  { id: 8, a: B[7], b: B[8], light: "day", tau: (t) => TB + lin([[M8a / FPS, 0.25], [M8b / FPS, sMan]], t) + 0.12 * Math.max(0, t - M8b / FPS) },
  { id: 9, a: B[8], b: B[9], light: "day", tau: (t) => TB + lin([[La(10) - 0.2, 0.1], [S9hit - 0.05, hitS(rOf(0, EL_Z[0]))]], t) + Math.max(0, t - S9hit) },
  { id: 10, a: B[9], b: B[10], light: "day", tau: () => TB + 40 },                                  // thick, cold, stuck
  { id: 11, a: B[10], b: B[11], light: "golden", tau: () => TB + 60 },                              // dusk, hats off
  { id: 12, a: B[11], b: B[12], light: "day", tau: (t) => t - 1000 },                               // years later: engineer
  { id: 13, a: B[12], b: B[13], light: "day", tau: (t) => t - 1000 },                               // vendor, callback
];
export const XFADE: Record<number, number> = { 10: 8, 11: 10, 12: 10 };
export const FLASH_AT = B[1];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- per-shot story state ----------------
export const MAN_AT = MAN;
export type TankState = { mode: "intact" | "burst" | "gone"; s: number; swell: number; shake: number; paintX: number };
const PAINT0 = wt(4, "paint"), PAINT1 = wt(4, "so") - 0.1;
/** the painter -> licking-kid cut (shot 4's second key): painter, ladder and unfinished paint end exactly here */
export const CUT4 = (Math.round(wt(4, "so") * 30) - 2) / 30;
export const paintEdge = (t: number) => lin([[La(4), -2.2], [PAINT1, 2.4]], t);
export const POPS = (() => { const a = wt(6, "rivets"), b = Lb(6) - 0.05, n = 7, out: number[] = []; for (let i = 0; i < n; i++) out.push(a + ((b - a) * (i + (i % 2) * 0.35)) / n); return out; })();
export const SWELL0 = wt(5, "and"), SWELL1 = Lb(5);
export const tankState = (id: number, t: number): TankState => {
  const s = SHOTS[id - 1].tau(t) - TB;
  const paintX = id < 4 ? -99 : id === 4 && t < CUT4 ? paintEdge(t) : 99;
  if (id >= 12) return { mode: "gone", s: 0, swell: 0, shake: 0, paintX };
  if (id === 1 || id >= 8 || (id === 7 && s >= 0)) return { mode: "burst", s, swell: 1, shake: 0, paintX };
  const swell = id < 5 ? 0 : id === 5 ? smooth((t - SWELL0) / (SWELL1 - SWELL0)) : 1;
  const pop = POPS.reduce((a, tp) => a + (t >= tp && t < tp + 0.2 ? 1 - (t - tp) / 0.2 : 0), 0);
  const shake = id === 6 ? 0.25 + pop : id === 7 ? 0.6 + 1.4 * smooth((t - La(7)) / (TB - La(7))) : id === 5 ? 0.25 * swell : 0;
  return { mode: "intact", s: -1, swell, shake, paintX };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// ---- set pieces the cast and the world share ----
export const KIDS: V3[] = [[-0.85, 0, -9.0], [0.12, 0, -8.8], [1.05, 0, -9.1]];
export const LADDER_Z = -9.35;
export const THERMO: V3 = [-6.2, 3.1, FRONT_S - 0.05];
export const BENCH: V3 = [0, 0, -8.3];
export const ENGINEER: V3 = [6, 0, -6.2];
export const TABLE: V3 = [6.0, 0, -5.35];
export const STALL: V3 = [-10.3, 0, 11.4];
export const CUSTOMER: V3 = [-9.12, 0, 10.2];
export const STAMP_T = wt(13, "signing");
export const STEP_T = wt(15, "knows");

// ---- framings ----
const f2 = B[1], f3 = B[2], f4 = B[3], f5 = B[4], f6 = B[5], f7 = B[6], f8 = B[7], f9 = B[8], f10 = B[9], f11 = B[10], f12 = B[11], f13 = B[12];
const k1 = F(wt(1, "tore"), 4), k2 = F(wt(2, "giant"), 10), k3 = F(wt(3, "scoop"), 8), k4 = F(wt(4, "so"), 2), k5 = F(wt(5, "and"), 2);
const k8 = F(wt(9, "unluckily"), 2), k9 = F(S9hit, 12), k10 = F(wt(11, "held"), 10), k13a = F(wt(15, "boston"), 2), k13b = F(Lb(15) + 0.25);
const S1a = (f: number) => dolly([45, 1.5, 10.6], [18, 4.6, 1.5], pushK(f, 0, 0.0025), { fov: 48 });
const S1b = (f: number) => dolly([44, 1.0, 9.6], [22, 5.2, 2.5], pushK(f, k1, 0.003), { fov: 46, roll: 0.045 });
const S2a = (f: number) => zoom([62, 34, 58], [0, 4, -20], 40, pushK(f, f2 - 4, 0.0018));
const S2b = (f: number) => zoom([30, 15, 24], [0, 8, -22], 44, pushK(f, k2, 0.002, 0.005, 30));
const S3a = (f: number) => dolly([1.0, 1.2, -3.6], [0.05, 1.45, -9.6], pushK(f, f3 - 4, 0.0025), { fov: 42 });
const S3b = (f: number) => dolly([0.6, 1.2, -5.0], [0.1, 1.4, -9.6], pushK(f, k3, 0.002), { fov: 38, roll: -0.035 });
const S4a = (f: number) => { const px = paintEdge(f / FPS) - 0.55; return dolly([px + 1.5, 2.2, -3.4], [px + 0.3, 2.5, -10.5], pushK(f, f4 - 4, 0.002), { fov: 44 }); };
const S4b = (f: number) => dolly([4.4, 1.35, -4.6], [2.3, 1.45, -9.6], pushK(f, k4, 0.0025, 0.005, 30), { fov: 38, roll: 0.04 });
const S5a = (f: number) => dolly([-5.6, 2.0, 7.0], [-6.1, 2.35, FRONT_S], pushK(f, f5 - 4, 0.0025), { fov: 44 });
const S5b = (f: number) => zoom([15, 1.2, -3.2], [0, 8.2, -24], 62, pushK(f, k5, 0.0025), { roll: -0.03 });
const S6a = (f: number) => dolly([0.6, 1.15, -3.6], [0, 2.0, -10.2], pushK(f, f6 - 4, 0.0022), { fov: 46 });
const S6b = (f: number) => dolly([0.4, 1.1, -4.4], [0, 2.6, -10.4], pushK(f, F(POPS[0], 8), 0.003), { fov: 46, roll: 0.035 });
const S7a = (f: number) => dolly([30, 19, 18], [0, 6, -24], pushK(f, f7 - 4, 0.0025), { fov: 44 });
const S7b = (f: number) => dolly([34, 21, 22], [0, 5, -22], pushK(f, F(TB), -0.0015), { fov: 48, roll: 0.04 });
const S8a = (f: number) => dolly([14.7, 1.7, 13.2], [13.5, 2.9, 4], pushK(f, f8 - 4, 0.002), { fov: 44 });
const S8b = (f: number) => dolly([14.4, 1.65, 11.9], [13.6, 2.6, 4], pushK(f, k8, 0.003), { fov: 42, roll: -0.04 });
const S9a = (f: number) => dolly([-36, 5.2, 24], [-2, 6, -2], pushK(f, f9 - 4, 0.002), { fov: 46 });
const S9b = (f: number) => dolly([-22, 4.2, 17], [0, 7, 1.5], pushK(f, k9, 0.0025), { fov: 44, roll: 0.045 });
const S10a = (f: number) => { const u = clamp01((f - f10) / (f11 - f10)); return dolly([29 - 6 * u, 1.45, 9.5], [11 - 3 * u, 1.0, 2.5], 1, { fov: 42 }); };
const S10b = (f: number) => dolly([18.6, 1.5, 8.6], [15.6, 1.35, 4.6], pushK(f, k10, 0.003), { fov: 38, roll: 0.035 });
const S11a = (f: number) => dolly([83, 2.0, 16.5], [56, 4.0, -6], pushK(f, f11 - 6, 0.0015), { fov: 42 });
const S12a = (f: number) => dolly([8.7, 1.85, -1.4], [6.0, 1.45, -6.6], pushK(f, f12 - 6, 0.0022), { fov: 40 });
const S12b = (f: number) => dolly([7.4, 2.0, -3.6], [6.0, 1.15, -5.6], pushK(f, F(STAMP_T, 14), 0.002, 0.006, 30), { fov: 38, roll: -0.04 });
const S13a = (f: number) => dolly([-9.7, 1.6, 4.9], [-9.72, 1.45, 11], pushK(f, f13 - 4, 0.0022), { fov: 44 });
const S13b = (f: number) => dolly([-9.0, 1.6, 7.0], [-9.1, 1.6, 10.4], pushK(f, k13a, 0.002), { fov: 38 });
const CRANE: V3[] = [[-10, 24, 9], [-22, 30, 42], [0, 6, -30]];
const S13c = (f: number): Shot => {
  const a = S13b(k13b), s = glide((f - k13b) / Math.max(20, TOTAL - k13b)), r = 1 - s, [C, Bz, L] = CRANE;
  return { pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * Bz[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * Math.min(1, 1.35 * s)) as V3, fov: (a.fov ?? 40) + (46 - (a.fov ?? 40)) * s, roll: 0 };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: k1, dur: 30, s: S1b }],
  2: [{ f: f2 - 4, s: S2a }, { f: k2, dur: 36, s: S2b }],
  3: [{ f: f3 - 4, s: S3a }, { f: k3, dur: 30, s: S3b }],
  4: [{ f: f4 - 4, s: S4a }, { f: k4, cut: true, s: S4b }],
  5: [{ f: f5 - 4, s: S5a }, { f: k5, cut: true, s: S5b }],
  6: [{ f: f6 - 4, s: S6a }, { f: F(POPS[0], 8), dur: 22, s: S6b }],
  7: [{ f: f7 - 4, s: S7a }, { f: F(TB), dur: 26, s: S7b }],
  8: [{ f: f8 - 4, s: S8a }, { f: k8, dur: 24, s: S8b }],
  9: [{ f: f9 - 4, s: S9a }, { f: k9, dur: 28, s: S9b }],
  10: [{ f: f10 - 6, s: S10a }, { f: k10, dur: 30, s: S10b }],
  11: [{ f: f11 - 6, s: S11a }],
  12: [{ f: f12 - 6, s: S12a }, { f: F(STAMP_T, 14), dur: 26, s: S12b }],
  13: [{ f: f13 - 4, s: S13a }, { f: k13a, dur: 22, s: S13b }, { f: k13b, cut: true, s: S13c }],
};

/** impact kicks: image offset flips sign every frame, decays to 0 in 7 f */
const KICKS: [number, number][] = [...POPS.map((t) => [t, 0.45] as [number, number]), [TB, 1.7], [S9hit, 1.3], [STAMP_T, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: () => [36, 1.6, 7] },
  { f: f2, cInf: 0 },
  { f: f3, cInf: 13, focus: () => [0.15, 1.2, -8.9] },
  { f: k3, dur: 30, cInf: 14, focus: () => [0.15, 1.3, -9.4] },
  { f: f4, cInf: 9 },
  { f: k4, cInf: 12, focus: () => [KIDS[2][0] + 0.9, 1.3, -9.0] },
  { f: f5, cInf: 12 },
  { f: k5, cInf: 0 },
  { f: f6, cInf: 10, focus: () => [0, 1.1, BENCH[2]] },
  { f: f7, cInf: 0 },
  { f: f8, cInf: 9, focus: () => [MAN[0], 1.7, MAN[2]] },
  { f: f9, cInf: 0 },
  { f: f10, cInf: 4, focus: () => [13.5, 1.5, 3.2] },
  { f: k10, cInf: 8, focus: () => [15.6, 1.4, 4.6] },
  { f: f11, cInf: 6, focus: () => [72, 1.5, 9] },
  { f: f12, cInf: 12, focus: () => [ENGINEER[0], 1.6, ENGINEER[2]] },
  { f: f13, cInf: 12, focus: () => [CUSTOMER[0], 1.6, CUSTOMER[2]] },
  { f: k13b, dur: 30, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** the camera set-up frame f belongs to: [start, end) between cut keys (the sun is frozen per set-up) */
export const segAt = (id: number, f: number): [number, number] => {
  const s = SHOTS[id - 1];
  let a = s.a, b = s.b;
  for (const k of CAMS[id]) if (k.cut) { if (k.f <= f) a = k.f; else { b = Math.min(b, k.f); break; } }
  return [a, b];
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export { T as secOf };
