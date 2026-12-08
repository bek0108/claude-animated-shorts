// Timeline of "The Man Who Survived Both Atomic Bombs" (Tsutomu Yamaguchi, 1945). Shots timed to the voice words (timing.ts,
// generated from voice/words.json), the story state (the window, the bandages, the flashes, the cloud, the train) and the camera grammar of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps
// in, flip-sign kicks on impacts. Everything is a pure function of (shot id, frame).
import { LINES, TOTAL } from "./timing";
import type { LightName } from "./lights";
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
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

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

// ---------------- places (world coordinates). Interiors sit at x >= 3000 (world.ts treats camera x > 2500 as indoors) ----------------
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** the Mitsubishi drawing office in Nagasaki, 9 August 1945: the boss's desk, a big window on the back wall */
export const OFFICE: V3 = [3000, 0, 0];
export const WIN_C: V3 = add(OFFICE, [0.8, 1.85, -3.5]);    // window centre (back wall), 2.8 x 1.9 m
export const WIN_W = 2.8, WIN_H = 1.9;
export const YAM_O: V3 = add(OFFICE, [0.85, 0, -2.0]);      // Yamaguchi stands in front of the window
export const BOSS_O: V3 = add(OFFICE, [-1.75, 0.42, -1.35]); // the boss, seated behind his desk
export const BDESK: V3 = add(OFFICE, [-1.75, 0, -0.75]);     // desk centre (in front of the boss)
export const CLOCK: V3 = add(OFFICE, [-2.0, 2.45, -3.47]);   // wall clock, back wall left of the window
export const DRAFT: V3 = add(OFFICE, [3.1, 0, -1.9]);        // a colleague at a drafting table
/** an air-raid shelter dug into a hillside, the night of 6 August */
export const SHELTER: V3 = [3100, 0, 0];
/** a Nagasaki hospital room, 8 August */
export const HOSP: V3 = [3200, 0, 0];
/** Hiroshima: a street of wooden houses near the shipyard (along x; the station toward +x, the city centre toward -x) */
export const HIRO: V3 = [0, 0, 0];
export const BLAST_H: V3 = [-185, 60, -25];                  // where the first bomb bursts (far down the street, above the roofs)
/** the countryside the train crosses, 7 August */
export const FIELDS: V3 = [-1500, 0, 0];
/** Nagasaki: the Mitsubishi office building, and the valley beyond it */
export const NAGA: V3 = [-3000, 0, 0];
export const BLAST_N: V3 = [-3000 - 60, 70, -330];           // the second bomb bursts over the far end of the valley
/** a park in Nagasaki, decades later */
export const PARK: V3 = [1500, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number };
const cut = (line: number) => F(La(line), 3);
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day" },      // hook: Nagasaki, 9 Aug: a bandaged man tells his boss one bomb destroyed a city
  { id: 2, a: B[1], b: B[2], light: "day" },      // the boss: "crazy"; the window behind him turns white
  { id: 3, a: B[2], b: B[3], light: "day" },      // three days earlier: Hiroshima, an engineer on a business trip
  { id: 4, a: B[3], b: B[4], light: "day" },      // his last day; the forgotten stamp; he turns back
  { id: 5, a: B[4], b: B[5], light: "day" },      // 8:15, a lone plane; the sky explodes
  { id: 6, a: B[5], b: B[6], light: "fire" },     // burned, deafened; the night in a shelter
  { id: 7, a: B[6], b: B[7], light: "day" },      // the train home to Nagasaki; doctors wrap him in bandages
  { id: 8, a: B[7], b: B[8], light: "day" },      // the next morning he goes back to work
  { id: 9, a: B[8], b: B[9], light: "day" },      // the boss doesn't believe him
  { id: 10, a: B[9], b: B[10], light: "day" },    // 11:02: the second bomb, about 3 km away
  { id: 11, a: B[10], b: B[11], light: "day" },   // the window shatters, the bandages tear off; he survives again
  { id: 12, a: B[11], b: B[12], light: "golden" },// the only person officially recognised; 93; never again
];
export const XFADE: Record<number, number> = { 7: 10, 8: 10, 12: 14 };
/** full-frame white (the flashes and the white transitions), 0..1 */
const ramp = (f: number, a: number, b: number) => clamp01((f - a) / Math.max(1, b - a));
export const W2a = F(wt(2, "turns")), W2b = F(wt(2, "white", 0, true)) + 2;
export const EXPLODE_H = wt(5, "exploded") - 0.05, EXPLODE_N = wt(10, "exploded") - 0.05;
export const whiteAt = (f: number) => {
  const fe = Math.round(EXPLODE_H * FPS), fn = Math.round(EXPLODE_N * FPS);
  let w = 0;
  // shot 2 -> 3: the window flares, the frame goes white, Hiroshima fades in out of it
  if (f >= W2a && f < B[2]) w = Math.max(w, ramp(f, W2a, W2b) ** 2);
  if (f >= B[2] && f < B[2] + 20) w = Math.max(w, 1 - smooth((f - B[2] - 4) / 16));
  // the Hiroshima flash (shot 5) and the Nagasaki flash (shot 10)
  for (const [f0, k] of [[fe, 1], [fn, 0.95]] as const) if (f >= f0 - 2 && f < f0 + 26) w = Math.max(w, k * (f < f0 + 4 ? ramp(f, f0 - 2, f0 + 1) : 1 - smooth((f - f0 - 4) / 22)));
  // shot 11 opens on the flash still filling the office window
  if (f >= B[10] && f < B[10] + 16) w = Math.max(w, 0.85 * (1 - smooth((f - B[10]) / 16)));
  return w;
};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;

// ---------------- story state ----------------
/** sub-cuts (frames) */
export const CUT1B = F(wt(1, "wrapped"), 4);
export const CUT2B = F(wt(2, "then"), 3);
export const CUT5B = F(wt(5, "and"), 3);
export const CUT6B = F(wt(6, "he"), 3);
export const CUT7B = F(wt(7, "where"), 3);
export const CUT9B = F(wt(9, "how"), 3);
export const CUT10B = F(wt(10, "a"), 3);
export const CUT11B = F(wt(11, "and", 1), 3);
export const CUT12B = F(wt(12, "asking"), 4);
/** the office window: glow multiplier (1 = daylight view; it flares to white at the end of shot 2 and opens shot 11) */
export const winGlow = (id: number, t: number) => {
  if (id === 2) { const f0 = F(wt(2, "window")); return 1 + 2.5 * smooth((t * FPS - f0) / (W2a - f0)) + 12 * smooth((t * FPS - W2a) / (W2b - W2a)); }
  if (id === 11) return 1 + 10 * (1 - smooth((t - T0(11)) / 0.6));
  return 1;
};
/** the window glass is blown in at "shattered" (shot 11) */
export const SHATTER_T = wt(11, "shattered") - 0.1;
export const glassOn = (id: number, t: number) => !(id === 11 && t >= SHATTER_T);
/** the bandages: on in shots 1, 2, 8, 9, 10, 11 (until "tore off"), and from "wrapped" in shot 7 */
export const TEAR_T = wt(11, "tore") - 0.05, WRAP_T = wt(7, "wrapped") - 0.2;
export const bandaged = (id: number, t: number) => id === 1 || id === 2 || id === 8 || id === 9 || id === 10 || (id === 11 && t < TEAR_T) || (id === 7 && t >= WRAP_T);
/** Hiroshima after the bomb (shot 6) */
export const ruined = (id: number) => id === 6;
/** the fireball: radius (m) and glow, from the burst time */
export const fireball = (id: number, t: number): { r: number; k: number } | null => {
  const t0 = id === 5 ? EXPLODE_H : id === 10 ? EXPLODE_N : -1;
  if (t0 < 0 || t < t0) return null;
  const u = t - t0;
  return { r: (id === 5 ? 20 : 34) * (1 - Math.exp(-u * 4.5)), k: Math.max(0, 1 - u / 1.6) };
};
/** the mushroom cloud: growth 0..1 (shot 6 Hiroshima, already tall; shot 10 Nagasaki, rising) */
export const cloudAt = (id: number, t: number): { c: V3; k: number; s: number } | null => {
  if (id === 6 && t * FPS < CUT6B) return { c: BLAST_H, k: 0.8 + 0.2 * smooth((t - T0(6)) / 3), s: 0.6 };
  if (id === 10 && t > EXPLODE_N + 0.25) return { c: BLAST_N, k: smooth((t - EXPLODE_N - 0.25) / 3.2), s: 1.15 };
  return null;
};
/** the lone plane over Hiroshima (shot 5a): position + contrail start */
export const PLANE_T0 = wt(5, "a") - 0.3;
export const planeAt = (t: number): V3 => [HIRO[0] - 62 + 30 * (t - PLANE_T0), 165, HIRO[2] - 210];
/** the wall clock (shot 10a): minutes past eleven */
export const CLOCK_TICK = wt(10, "eleven-oh-two") + 0.35;
/** the minute hand jumps from :01 to :02 with a small overshoot */
export const clockMin = (t: number) => (t < CLOCK_TICK ? 1 : 2 + 0.12 * Math.exp(-(t - CLOCK_TICK) * 9) * Math.sin((t - CLOCK_TICK) * 40));
/** the train (shot 7a): the locomotive's x along the track (track along x at FIELDS) */
export const trainX = (t: number) => FIELDS[0] - 24 + 11 * (t - T0(7));
/** Yamaguchi's walk in Hiroshima (shots 3-6): x along the street */
export const STAMP_T = wt(4, "forgotten") - 0.1, TURN_T = wt(4, "so") - 0.05, STOP_T = wt(4, "realized") - 0.15;
/** where a walker is at t along a timed path [t, x, z][]: position, heading, distance walked so far, moving? */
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
/** Yamaguchi's walks in Hiroshima (street along x, z = 0 is the middle of the street) */
export const P3: Path = [[T0(3) - 0.4, -6.2, 0.5], [T1(3) + 0.4, -0.4, 0.5]];
export const P4: Path = [[T0(4) - 0.3, 0, 0.5], [STOP_T, 2.5, 0.5], [TURN_T, 2.5, 0.5], [T1(4) + 0.3, 0.7, 0.9]];
export const P5: Path = [[T0(5) - 0.3, 0.6, 0.9], [EXPLODE_H - 0.35, -3.6, 0.9]];
export const YX6 = -4.4; // where he lands after the blast (shot 6)
/** Nagasaki, 9 Aug: up the street to the office door (shot 8) */
export const P8: Path = [[T0(8) - 0.3, -5.6, -2.0], [T1(8) - 0.5, -1.0, -5.0]];
/** decades later: the slow walk in the park with the cane (shot 12) */
export const OLD_T = wt(12, "he", 0) - 0.1;
export const P12: Path = [[OLD_T, -1.4, 0.6], [T1(12) + 0.5, 1.6, 0.6]];

// ---------------- camera ----------------

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const full = (s: Shot): Cam => ({ fov: 45, roll: 0, ...s });
const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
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
const truck = (a: V3, b: V3, u: number): V3 => a.map((v, i) => v + (b[i] - v) * glide(u)) as V3;

const shake = (f: number, f0: number, a: number, dur = 30) => { const x = Math.max(0, f - f0); return x < dur ? a * (1 - x / dur) * Math.sin(x * 2.9) : 0; };
const f1 = B[0], f2 = B[1], f3 = B[2], f4 = B[3], f5 = B[4], f6 = B[5], f7 = B[6], f8 = B[7], f9 = B[8], f10 = B[9], f11 = B[10], f12 = B[11];
const kBomb1 = F(wt(1, "one"), 2), kCrazy = F(wt(2, "crazy"), 3), kBoom9 = F(wt(9, "one"), 2), kShat = F(SHATTER_T, 0);

// shot 1: the hook. The office: the boss at his desk, the bandaged man at the window, explaining; then in on him
const S1a = (f: number) => dolly(add(OFFICE, [-0.45, 1.45, 4.3]), add(OFFICE, [-0.45, 1.15, -1.6]), pushK(f, f1, 0.0025), { fov: 62, roll: 0.02 });
const S1b = (f: number) => dolly(add(YAM_O, [-1.1, 1.3, 3.9]), add(YAM_O, [-0.15, 1.2, 0]), pushK(f, CUT1B, 0.002, 0.008, 22), { fov: 48, roll: -0.025 });
const S1c = (f: number) => dolly(add(YAM_O, [-1.1, 1.3, 3.9]), add(YAM_O, [-0.15, 1.2, 0]), pushK(f, CUT1B, 0.002, 0.008, 22) * pushK(f, kBomb1, 0, 0.014, 14), { fov: 48, roll: -0.025 });
// shot 2: the boss, smirking; then the man and the window going white
const S2a = (f: number) => dolly(add(BOSS_O, [1.05, 0.95, 2.5]), add(BOSS_O, [0.35, 0.78, 0]), pushK(f, f2, 0.003) * pushK(f, kCrazy, 0, 0.012, 16), { fov: 42, roll: 0.03 });
const S2b = (f: number) => dolly(add(YAM_O, [-0.35, 1.35, 3.8]), add(YAM_O, [0.02, 1.3, -0.6]), pushK(f, CUT2B, 0.0045), { fov: 48, roll: -0.02 });
// shot 3: Hiroshima, tracking alongside the three engineers
const yx3 = (t: number) => along(P3, t).x;
const S3a = (f: number): Shot => { const x = yx3(T(f)); return { pos: [x + 0.9, 1.5, 4.1], look: [x + 0.6, 1.2, 0], fov: 52, roll: 0.02 }; };
// shot 4: following them toward the station; holding when he stops; he turns back
const cx4 = (t: number) => { const a = along(P4, t).x; return 0.6 + a * 0.75; };
const S4a = (f: number): Shot => { const x = cx4(T(f)); return dolly([x + 0.3, 1.5, 4.1], [x + 0.5, 1.25, 0], pushK(f, F(STOP_T), 0.0015), { fov: 54, roll: -0.02 }); };
// shot 5: low, looking up past him at the plane; then down the street toward the city centre as the sky explodes
const yx5 = (t: number) => along(P5, t).x;
const S5a = (f: number): Shot => { const x = yx5(T(f)); return { pos: [x + 0.5, 0.5, 3.2], look: [x - 1.4, 8.6, -6.5], fov: 54, roll: 0.03 }; };
const S5b = (f: number): Shot => { const x = P5[1][1], s = dolly([x + 4.4, 1.35, 1.7], [x - 30, 8.0, -2.4], pushK(f, CUT5B, 0.0006), { fov: 50 }), k = shake(f, F(EXPLODE_H + 0.75), 0.07, 26); return { ...s, pos: add(s.pos, [0.3 * k, k, 0]), roll: 0.02 + 0.5 * k }; };
// shot 6: the ruined street, the cloud; then the shelter
const S6a = (f: number) => dolly([YX6 + 5.4, 1.05, 1.5], [YX6 - 8, 3.4, -0.2], pushK(f, f6, 0.0008), { fov: 52, roll: -0.03 });
const S6b = (f: number) => dolly(add(SHELTER, [-0.25, 1.15, 4.4]), add(SHELTER, [-0.25, 0.75, -1.2]), pushK(f, CUT6B, 0.0025), { fov: 52, roll: 0.02 });
// shot 7: tracking the train; then the hospital
export const CAR_X = (t: number) => trainX(t) - 10 - 6.5 - 12;   // centre of the second carriage (his)
const S7a = (f: number): Shot => { const x = CAR_X(T(f)) + 0.8 - 0.35 * (T(f) - T0(7)); return { pos: [x + 1.5, 3.4, 15], look: [x - 0.5, 2.3, 0], fov: 50, roll: 0.02 }; };
const S7b = (f: number) => dolly(add(HOSP, [0.35, 1.45, 3.4]), add(HOSP, [0, 1.15, -0.5]), pushK(f, CUT7B, 0.003), { fov: 46, roll: -0.02 });
// shot 8: Nagasaki, the office building; he walks in, bandaged
const S8a = (f: number): Shot => { const x = along(P8, T(f)).x; return { pos: add(NAGA, [x + 0.8, 1.45, 1.4]), look: add(NAGA, [x + 1.0, 1.3, -6]), fov: 54, roll: 0.02 }; };
// shot 9: the office again: two-shot; then the boss laughing it off
const S9a = (f: number) => dolly(add(OFFICE, [-0.4, 1.45, 4.6]), add(OFFICE, [-0.3, 1.12, -1.6]), pushK(f, f9, 0.0025), { fov: 56, roll: -0.02 });
const S9b = (f: number) => dolly(add(BOSS_O, [0.7, 0.95, 2.1]), add(BOSS_O, [0.15, 0.8, 0]), pushK(f, CUT9B, 0.003) * pushK(f, kBoom9, 0, 0.01, 14), { fov: 40, roll: 0.03 });
// shot 10: the wall clock ticks to 11:02; then the valley from the hillside, the second flash
const S10a = (f: number) => dolly(add(CLOCK, [0.12, -0.08, 1.35]), add(CLOCK, [0, 0, 0]), pushK(f, f10, 0.004), { fov: 36, roll: 0.02 });
const S10b = (f: number) => dolly(add(NAGA, [30, 34, 70]), add(BLAST_N, [10, -24, 0]), pushK(f, CUT10B, 0.0004), { fov: 50, roll: 0.01 });
// shot 11: the blast in the office (shake); then the dust settling round him
const S11a = (f: number): Shot => { const s = dolly(add(OFFICE, [-0.6, 1.5, 3.9]), add(OFFICE, [-0.1, 1.35, -1.7]), pushK(f, f11, 0.002), { fov: 50 }); const k = shake(f, kShat, 0.06, 34); return { ...s, pos: add(s.pos, [k, 0.6 * k, 0]), roll: 0.6 * k }; };
const S11b = (f: number) => dolly(add(YAM_O, [-1.0, 1.15, 3.9]), add(YAM_O, [-0.25, 0.55, 0.9]), pushK(f, CUT11B, 0.0025), { fov: 46, roll: 0.02 });
// shot 12: the park, decades later; then up into the sky with the paper cranes
const S12a = (f: number): Shot => { const x = Math.max(-0.6, along(P12, T(f)).x * 0.6); return dolly(add(PARK, [x + 0.2, 1.45, 6.8]), add(PARK, [x, 1.15, 0]), pushK(f, f12, 0.0012), { fov: 54, roll: 0.02 }); };
const S12b = (f: number): Shot => {
  // continues exactly from S12a (same push), then rises and tilts up after the cranes
  const u = (f - CUT12B) / (TOTAL - CUT12B), g = glide(Math.min(1, u * 1.2)), b = S12a(f);
  return { pos: add(b.pos, [0, 0.5 * g, 0.6 * g]), look: add(b.look, [0.3 * g, 1.5 * g, -0.6 * g]), fov: b.fov ?? 54, roll: 0.02 * (1 - u) };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: f1, s: S1a }, { f: CUT1B, cut: true, s: S1b }, { f: kBomb1, dur: 1, s: S1c }],
  2: [{ f: f2, s: S2a }, { f: CUT2B, cut: true, s: S2b }],
  3: [{ f: f3, s: S3a }],
  4: [{ f: f4, s: S4a }],
  5: [{ f: f5, s: S5a }, { f: CUT5B, cut: true, s: S5b }],
  6: [{ f: f6, s: S6a }, { f: CUT6B, cut: true, s: S6b }],
  7: [{ f: f7, s: S7a }, { f: CUT7B, cut: true, s: S7b }],
  8: [{ f: f8, s: S8a }],
  9: [{ f: f9, s: S9a }, { f: CUT9B, cut: true, s: S9b }],
  10: [{ f: f10, s: S10a }, { f: CUT10B, cut: true, s: S10b }],
  11: [{ f: f11, s: S11a }, { f: CUT11B, cut: true, s: S11b }],
  12: [{ f: f12, s: S12a }, { f: CUT12B, dur: 1, s: S12b }],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const segAt = (id: number, f: number): [number, number] => {
  const s = SHOTS[id - 1];
  let a = s.a, b = s.b;
  for (const k of CAMS[id]) if (k.cut) { if (k.f <= f) a = k.f; else { b = Math.min(b, k.f); break; } }
  return [a, b];
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => add(YAM_O, [0, 1.3, 0]) },
  { f: CUT1B, cInf: 14, focus: () => add(YAM_O, [0, 1.3, 0]) },
  { f: f2, cInf: 12, focus: () => add(BOSS_O, [0, 0.9, 0]) },
  { f: CUT2B, cInf: 12, focus: () => add(YAM_O, [0, 1.3, 0]) },
  { f: f3, cInf: 6 },
  { f: f5, cInf: 0 },
  { f: f6, cInf: 6, focus: () => [YX6 + 0.8, 1.0, 1.1] },
  { f: CUT6B, cInf: 10 },
  { f: f7, cInf: 3 },
  { f: CUT7B, cInf: 10 },
  { f: f8, cInf: 5 },
  { f: f9, cInf: 10, focus: () => add(OFFICE, [-0.5, 1.2, -1.6]) },
  { f: CUT9B, cInf: 12, focus: () => add(BOSS_O, [0, 0.9, 0]) },
  { f: f10, cInf: 12, focus: () => CLOCK },
  { f: CUT10B, cInf: 0 },
  { f: f11, cInf: 8 },
  { f: CUT11B, cInf: 12, focus: () => add(YAM_O, [0, 0.6, 0]) },
  { f: f12, cInf: 6 },
  { f: CUT12B, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
