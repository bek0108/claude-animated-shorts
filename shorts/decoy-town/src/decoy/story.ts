// Timeline of "The Town Built to Burn" (Britain, 1940-45): Colonel Turner's decoy fire towns. Shots timed to the voice
// words (timing.ts, generated from voice/words.json), the story state (city windows, decoy lights, fires, bombers, bombs)
// and the camera grammar of the bridge template: smootherstep glides of 18-40 f, cuts on big reframes, every hold
// creeps in, flip-sign kicks on impacts. Everything is a pure function of (shot id, frame).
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

// ---------------- world layout ----------------
// decoy field around the origin; the real city 380 m away along -z; the film studio lot far off at x = 800 (day)
export const CITY_Z = -390;
export const STUDIO_X = 800;
export const BUNKER: V3 = [40, 0, 26];           // control bunker (door on its west side, facing the field)
export const DOOR: V3 = [36.4, 0, 26];
export const TANKS: V3 = [-28, 0, 24];           // oil tanks + the water-drip "boiler" fire
export const BOILER: V3 = [-27, 0, 15];
export const HILL: V3 = [-58, 0, 16];            // where Turner watches in the last shot
export const LONE_WINDOW: V3 = [0, 4.4, CITY_Z + 30 + 0.08]; // the one window still lit in shot 2
/** fire baskets of the decoy: a loose grid across the field */
export const FIRES: V3[] = (() => {
  const out: V3[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) out.push([-36 + c * 9 + (hh(r * 9 + c) - 0.5) * 4, 0, -26 + r * 11 + (hh(r * 9 + c, 2) - 0.5) * 4]);
  return out;
})();
/** QL light poles: a town-shaped pattern of lit windows, signals and a tram line */
export const POLES: { p: V3; kind: "window" | "signal" | "tram" }[] = (() => {
  const out: { p: V3; kind: "window" | "signal" | "tram" }[] = [];
  for (let i = 0; i < 34; i++) out.push({ p: [-42 + (i % 7) * 14 + (hh(i, 5) - 0.5) * 5, 0, -40 + Math.floor(i / 7) * 18 + (hh(i, 6) - 0.5) * 5], kind: "window" });
  out.push({ p: [-44, 0, 4], kind: "signal" }, { p: [-44, 0, -14], kind: "signal" }, { p: [44, 0, -30], kind: "signal" });
  for (let i = 0; i < 6; i++) out.push({ p: [-30 + i * 12, 0, 34], kind: "tram" });
  return out;
})();
export const FACADES: V3[] = [[-20, 0, -33], [-10, 0, -34], [0, 0, -33], [10, 0, -34], [20, 0, -33]];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number };
const cut = (line: number) => F(La(line), 3);
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "fire" },     // hook: a town being bombed every night
  { id: 2, a: B[1], b: B[2], light: "night" },    // the Blitz blackout over the real city
  { id: 3, a: B[2], b: B[3], light: "day" },      // the film studio: fake factories, plywood planes
  { id: 4, a: B[3], b: B[4], light: "night" },    // laying the lights of a town that forgot the blackout
  { id: 5, a: B[4], b: B[5], light: "night" },    // real city dark, fake one starts to burn
  { id: 6, a: B[5], b: B[6], light: "fire" },     // water on burning oil: bursts
  { id: 7, a: B[6], b: B[7], light: "fire" },     // bombers drop everything onto an empty field
  { id: 8, a: B[7], b: B[8], light: "fire" },     // nobody lived in the fake town
  { id: 9, a: B[8], b: B[9], light: "fire" },     // ...but the bunker was right next door
  { id: 10, a: B[9], b: B[10], light: "night" },  // a city is a pattern of light
  { id: 11, a: B[10], b: B[11], light: "golden" },// dawn after: craters in the field, the city untouched
  { id: 12, a: B[11], b: B[12], light: "fire" },  // destroyed every night (callback)
];
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 10: 8, 11: 10, 12: 10 };
export const FLASH_AT = B[1];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
const sh = (id: number) => SHOTS[id - 1];

// ---------------- story state ----------------
/** city windows lit (0..1) for house i in shot id at time t: the blackout sweeps over the city in shot 2 */
export const DARK_T = wt(2, "dark");
export const GLOW_T = wt(2, "glowed");
export const cityWindow = (id: number, t: number, i: number) => {
  if (id === 2) return t < La(2) + 0.3 + (DARK_T - La(2)) * hh(i, 11) ? 1 : 0;
  return 0;
};
export const loneWindow = (id: number, t: number) => (id === 2 && t < GLOW_T + 0.55 ? 1 : 0);
/** decoy lights (0..1) for pole i: switched on pole by pole in shot 4, on in 5 and in the fire shots, off at dawn */
export const POLES_ON0 = wt(4, "crews"), POLES_ON1 = wt(4, "blackout");
export const poleOn = (id: number, t: number, i: number) => {
  if (id === 4) return t >= POLES_ON0 + (POLES_ON1 - POLES_ON0) * ((i * 7) % POLES.length) / POLES.length ? 1 : 0;
  if (id === 5 || id === 10) return 1;
  if (id === 1 || id >= 6 && id <= 9 || id === 12) return 0.7;
  return 0;
};
/** fire size (0..1+) of basket i: lit one after another from "burn" in shot 5, roaring in the fire shots */
export const BURN_T = wt(5, "burn");
export const fireAmt = (id: number, t: number, i: number) => {
  if (id === 5) return smooth((t - (BURN_T - 0.15 + 0.9 * hh(i, 3))) / 0.5);
  if (id === 10) return 0.8;
  if (id === 1 || (id >= 6 && id <= 9) || id === 12) return 1;
  if (id === 11) return 0.25; // smouldering at dawn
  return 0;
};
/** water drips on the boiler fire: a flare burst every drip in shot 6 */
export const DRIP_TS = (() => { const a = wt(6, "pipes"), b = Lb(6), out: number[] = []; for (let t = a + 0.35; t < b; t += 0.62) out.push(t); return out; })();
export const flareAt = (t: number) => DRIP_TS.reduce((m, td) => Math.max(m, t >= td && t < td + 0.6 ? Math.sin(((t - td) / 0.6) * Math.PI) : 0), 0);
/** bombers: a formation of three crossing the sky; pos for plane k at time t in shot id */
export const bomberPos = (id: number, t: number, k: number): V3 | null => {
  const off: V3[] = [[0, 0, 0], [-16, 4, -14], [-16, -3, 14]];
  const run = (x0: number, z0: number, y: number, v: number, t0: number, dx = 1, dz = 0): V3 =>
    [x0 + dx * v * (t - t0) + off[k][0] * dx - off[k][2] * dz, y + off[k][1], z0 + dz * v * (t - t0) + off[k][0] * dz + off[k][2] * dx];
  switch (id) {
    case 1: return run(-120, -10, 85, 32, 0, 1, 0);
    case 2: return run(-160, CITY_Z - 20, 120, 34, La(2), 1, 0.15);
    case 7: return run(-45, -10, 55, 26, La(7) - 0.2, 1, 0);
    case 12: return run(-150, -12, 85, 34, La(12), 1, 0);
  }
  return null;
};
/** bomb bursts in the field: [time, x, z, size] per shot */
export const BLASTS: Record<number, [number, number, number, number][]> = (() => {
  const mk = (a: number, b: number, n: number, seed: number, zc = -6, size = 1): [number, number, number, number][] =>
    Array.from({ length: n }, (_, i) => [a + ((b - a) * (i + 0.5 * hh(i, seed))) / n, -32 + 64 * hh(i, seed + 1), zc - 18 + 36 * hh(i, seed + 2), size * (0.8 + 0.5 * hh(i, seed + 3))]);
  return {
    1: mk(0.7, La(2) - 0.4, 7, 21),
    7: mk(wt(7, "dropped"), Lb(7) + 0.1, 9, 31),
    8: [[wt(8, "town") - 0.12, 0.5, -38, 1.1], ...mk(La(8), Lb(8), 3, 41, -42, 1.0)],
    9: mk(wt(9, "bunker") - 0.4, Lb(9), 3, 51, 18, 1.0),
    12: mk(La(12) + 0.4, TOTAL / FPS, 6, 61),
  };
})();
export const FACADE_FALL_T = wt(8, "town") - 0.05; // the fake facade gets blown over on "town"
export const BUNKER_HITS = BLASTS[9].map((b) => b[0]);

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

// set pieces the cast and the world share
export const TURNER_STUDIO: V3 = [STUDIO_X + 1.5, 0, 8];
export const PLANE_STUDIO: V3 = [STUDIO_X + 9, 0, -2];
export const FLAT_STUDIO: V3 = [STUDIO_X - 7, 0, -6];
export const FLAT_UP0 = La(3) + 0.5, FLAT_UP1 = wt(3, "factories", 0, true);
export const CREW_DOOR: V3[] = [[DOOR[0] - 0.3, 0, DOOR[2] - 1.1], [DOOR[0] - 0.5, 0, DOOR[2] + 0.05], [DOOR[0] - 0.3, 0, DOOR[2] + 1.15]];
export const CUT6B = F(wt(6, "like"), 2);
export const CUT7B = F(wt(7, "empty"), 2);
export const CUT10B = F(wt(10, "copy"), 2);

const f2 = B[1], f3 = B[2], f4 = B[3], f5 = B[4], f6 = B[5], f7 = B[6], f8 = B[7], f9 = B[8], f10 = B[9], f11 = B[10], f12 = B[11];
const k1 = F(wt(1, "british"), 6), k2 = F(GLOW_T, 10), k3 = F(wt(3, "plywood"), 8), k4 = F(wt(4, "town"), 12), k5 = F(BURN_T, 8);
const k9 = F(wt(9, "next"), 2), k12 = F(wt(12, "destroyed"), 6);
const S1a = (f: number) => dolly([16, 1.5, 36], [-4, 6.5, -12], pushK(f, 0, 0.0028), { fov: 48 });
const S1b = (f: number) => dolly([9, 1.0, 27], [-6, 9.5, -22], pushK(f, k1, 0.003), { fov: 46, roll: 0.045 });
const S2a = (f: number) => zoom([60, 78, CITY_Z + 150], [0, 0, CITY_Z - 10], 44, pushK(f, f2 - 4, 0.0018));
const S2b = (f: number) => dolly([7, 6.6, LONE_WINDOW[2] + 15], [0, 5.4, LONE_WINDOW[2]], pushK(f, k2, 0.0025, 0.006, 30), { fov: 36, roll: -0.03 });
const S3a = (f: number) => dolly([STUDIO_X + 5.5, 1.7, 17], [STUDIO_X - 0.5, 2.4, 0], pushK(f, f3 - 4, 0.0022), { fov: 46 });
const S3b = (f: number) => dolly([STUDIO_X + 13.5, 2.4, 9], [PLANE_STUDIO[0] - 0.5, 1.4, PLANE_STUDIO[2]], pushK(f, k3, 0.0025), { fov: 42, roll: 0.035 });
const S4a = (f: number) => dolly([4, 5, 58], [0, 1.2, 4], pushK(f, f4 - 4, 0.0015), { fov: 46 });
const S4b = (f: number) => dolly([0, 52, 82], [0, 0, -4], pushK(f, k4, 0.0015), { fov: 46 });
const S5a = (f: number) => dolly([16, 9, 62], [0, 3, -150], pushK(f, f5 - 4, 0.0012), { fov: 46 });
const S5b = (f: number) => dolly([12, 6, 46], [0, 2, -40], pushK(f, k5, 0.0025, 0.004, 40), { fov: 44, roll: 0.03 });
const S6a = (f: number) => dolly([BOILER[0] + 9, 2.4, BOILER[2] + 12], [BOILER[0], 2.4, BOILER[2]], pushK(f, f6 - 4, 0.0028), { fov: 42 });
const S6b = (f: number) => dolly([34, 14, 62], [0, 3, 0], pushK(f, CUT6B, 0.0025), { fov: 48, roll: 0.03 });
const S7a = (f: number) => dolly([10, 1.4, 36], [-2, 60, -24], pushK(f, f7 - 4, 0.002), { fov: 52 });
const S7b = (f: number) => dolly([52, 18, 72], [0, 2, -6], pushK(f, CUT7B, 0.003), { fov: 48, roll: -0.04 });
const S8a = (f: number) => dolly([9, 2.0, -18], [0, 3.4, -33.5], pushK(f, f8 - 4, 0.0025), { fov: 46 });
const S9a = (f: number) => dolly([31.5, 1.55, 22.5], [DOOR[0] - 0.3, 1.45, DOOR[2]], pushK(f, f9 - 4, 0.0022), { fov: 42 });
const S9b = (f: number) => dolly([33.4, 1.5, 24.6], [DOOR[0] - 0.4, 1.5, DOOR[2]], pushK(f, k9, 0.003), { fov: 38, roll: 0.045 });
const S10a = (f: number) => zoom([0, 420, 2], [0, 0, 0], 26, pushK(f, f10 - 6, 0.0015));
const S10b = (f: number) => zoom([0, 760, CITY_Z / 2 + 60], [0, 0, CITY_Z / 2], 38, pushK(f, CUT10B, 0.0015));
const S11a = (f: number) => dolly([58, 4.5, 58], [10, 2.2, 6], pushK(f, f11 - 6, 0.0018), { fov: 44 });
const S12a = (f: number) => dolly([HILL[0] - 6.5, 1.6, HILL[2] + 2.2], [HILL[0] + 2, 2.4, HILL[2] - 0.8], pushK(f, f12 - 6, 0.002), { fov: 42 });
const CRANE: V3[] = [[HILL[0] - 14, 16, HILL[2] + 6], [HILL[0] - 34, 36, HILL[2] + 22], [0, 4, -6]];
const S12c = (f: number): Shot => {
  const a = S12a(k12), s = glide((f - k12) / Math.max(20, TOTAL - k12)), r = 1 - s, [C, Bz, L] = CRANE;
  return { pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * Bz[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * Math.min(1, 1.3 * s)) as V3, fov: 40 + 6 * s, roll: 0 };
};
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: k1, dur: 30, s: S1b }],
  2: [{ f: f2 - 4, s: S2a }, { f: k2, cut: true, s: S2b }],
  3: [{ f: f3 - 6, s: S3a }, { f: k3, dur: 30, s: S3b }],
  4: [{ f: f4 - 6, s: S4a }, { f: k4, dur: 40, s: S4b }],
  5: [{ f: f5 - 4, s: S5a }, { f: k5, dur: 36, s: S5b }],
  6: [{ f: f6 - 4, s: S6a }, { f: CUT6B, cut: true, s: S6b }],
  7: [{ f: f7 - 4, s: S7a }, { f: CUT7B, cut: true, s: S7b }],
  8: [{ f: f8 - 4, s: S8a }],
  9: [{ f: f9 - 4, s: S9a }, { f: k9, dur: 18, s: S9b }],
  10: [{ f: f10 - 6, s: S10a }, { f: CUT10B, dur: 34, s: S10b }],
  11: [{ f: f11 - 6, s: S11a }],
  12: [{ f: f12 - 6, s: S12a }, { f: k12, cut: true, s: S12c }],
};
const KICKS: [number, number][] = [...Object.entries(BLASTS).flatMap(([id, l]) => l.map((b) => [b[0], Number(id) === 9 ? 1.4 : 0.7] as [number, number]))];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const sd = sh(id), t = T(f);
  const a = t >= sd.a / FPS && t < sd.b / FPS && (id === 1 || (id >= 7 && id <= 9) || id === 12) ? kickAt(t) : 0;
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const segAt = (id: number, f: number): [number, number] => {
  const s = SHOTS[id - 1];
  let a = s.a, b = s.b;
  for (const k of CAMS[id]) if (k.cut) { if (k.f <= f) a = k.f; else { b = Math.min(b, k.f); break; } }
  return [a, b];
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 5 },
  { f: f2, cInf: 0 },
  { f: k2, cInf: 10 },
  { f: f3, cInf: 10, focus: () => TURNER_STUDIO },
  { f: k3, dur: 30, cInf: 8 },
  { f: f4, cInf: 0 },
  { f: f6, cInf: 12 },
  { f: CUT6B, cInf: 0 },
  { f: f8, cInf: 8 },
  { f: f9, cInf: 12, focus: () => [CREW_DOOR[1][0], 1.5, CREW_DOOR[1][2]] },
  { f: f10, cInf: 0 },
  { f: f11, cInf: 5 },
  { f: f12, cInf: 12, focus: () => [HILL[0], 1.6, HILL[2]] },
  { f: k12, dur: 30, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
