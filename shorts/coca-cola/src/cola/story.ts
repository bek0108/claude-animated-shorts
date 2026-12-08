// Timeline of "Coca-Cola for $2,300" (1886-1899). Shots timed to the voice words (timing.ts,
// generated from voice/words.json), the story state (the fizz, the pieces of the business, the price counter, the dollar, the bottles, the globe) and the camera grammar of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps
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
/** Jacobs' Pharmacy, Atlanta 1886: the marble soda-fountain counter, the back bar of jars, the chalkboard */
export const PHARM: V3 = [3000, 0, 0];
export const COUNTER_Z = -1.2;                               // counter front face; Pemberton stands behind it at z -2.0
export const FOUNTAIN: V3 = add(PHARM, [0.7, 1.05, -1.55]);  // the soda tap on the counter
export const GLASS: V3 = add(PHARM, [0.35, 1.05, -1.45]);    // the first glass
export const BOARD: V3 = add(PHARM, [-2.7, 0, -0.6]);        // the chalkboard on its easel
/** the back room: the brass kettle on the stove, his desk with the ledger and the cash box */
export const BACK: V3 = [3060, 0, 0];
export const KETTLE: V3 = add(BACK, [0.6, 0, -1.6]);
export const LEDGER: V3 = add(BACK, [-1.8, 0, -1.3]);
/** an Atlanta street, 1888 (outdoors, along x) */
export const STREET: V3 = [0, 0, 0];
/** Candler's office (1891 and 1899): desk, safe, easel, wall map */
export const OFFICE: V3 = [3100, 0, 0];
export const CDESK: V3 = add(OFFICE, [-0.6, 0, -1.2]);
export const SAFE: V3 = add(OFFICE, [1.75, 0, -2.6]);
export const EASEL: V3 = add(OFFICE, [-3.0, 0, -2.2]);
export const MAP: V3 = add(OFFICE, [-0.6, 2.0, -3.45]);
/** Oakland Cemetery, Atlanta (outdoors) */
export const GRAVE: V3 = [-1500, 0, 0];
/** a bottling works (1900s) */
export const PLANT: V3 = [3200, 0, 0];
/** the globe in the dark */
export const GLOBE: V3 = [3300, 0, 0];
/** a tower of crates at sunset (outdoors) */
export const TOWER: V3 = [1500, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number };
const cut = (line: number) => F(La(line), 3);
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day" },     // 1886: a sick pharmacist stirs a kettle; the first fizzing glass
  { id: 2, a: B[1], b: B[2], light: "day" },      // the name on the chalkboard; the money runs out
  { id: 3, a: B[2], b: B[3], light: "day" },      // he sells pieces of it
  { id: 4, a: B[3], b: B[4], light: "day" },      // Candler buys them up one by one (the street)
  { id: 5, a: B[4], b: B[5], light: "day" },      // 1891: he owns it all; the price counter: $2,300
  { id: 6, a: B[5], b: B[6], light: "day" },   // Pemberton's grave
  { id: 7, a: B[6], b: B[7], light: "day" },      // 1899: the terrible-looking deal
  { id: 8, a: B[7], b: B[8], light: "day" },      // the bottling rights for one dollar
  { id: 9, a: B[8], b: B[9], light: "day" },      // the bottling works; the globe lights up
  { id: 10, a: B[9], b: B[10], light: "day" },    // he gives up the bottles, locks up the syrup
  { id: 11, a: B[10], b: B[11], light: "golden" },// cheap deal, giant empire
  { id: 12, a: B[11], b: B[12], light: "golden" },// follow for the next story
];
export const XFADE: Record<number, number> = { 6: 12, 7: 12, 11: 10 };
/** full-frame white (none in this short; kept for Cola.tsx) */
export const whiteAt = (_f: number) => 0;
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
export const CUT1B = F(wt(1, "invented"), 3);       // the kettle -> the first glass at the fountain
export const CUT2B = F(wt(2, "but"), 3);            // the chalkboard -> the empty cash box
export const CUT9B = F(wt(9, "put"), 3);            // the bottling works -> the globe
export const POUR_T = wt(1, "fizzy") - 0.25;        // the soda hits the syrup: fizz
export const BROKE_T = wt(2, "bankrupt") - 0.1;     // the last coin; moths fly out
/** pieces of the business: how many of 6 slices Pemberton still holds (shot 3) / Candler has gathered (shots 4-5) */
export const SLICE_T = [0, 1, 2, 3, 4].map((k) => wt(3, "started") + 0.25 + k * 0.32);
export const GATHER_T = [0, 1, 2, 3, 4, 5].map((k) => wt(4, "bought") - 0.1 + k * ((wt(4, "one", 1, true) - wt(4, "bought") + 0.1) / 5.5));
/** the price counter (shot 5): $0 -> $2,300 between "two" and "dollars" */
export const PRICE_T0 = wt(5, "two") - 0.1, PRICE_T1 = wt(5, "dollars", 0, true);
export const priceAt = (t: number) => Math.round(2300 * smooth((t - PRICE_T0) / (PRICE_T1 - PRICE_T0)) / 10) * 10;
/** the silver dollar (shot 8): tossed on "one", lands on "dollar" */
export const COIN_T0 = wt(8, "for") - 0.05, COIN_T1 = wt(8, "dollar", 0, true) + 0.1;
/** the globe (shot 9b): spins; red dots pop up everywhere from "corner" */
export const DOTS_T0 = wt(9, "corner") - 0.2;
/** shot 10: the crate of bottles pushed across to the bottlers; the syrup jug locked in the safe */
export const PUSH_T = wt(10, "gave") - 0.05, LOCK_T = wt(10, "kept") - 0.05, DOOR_T = wt(10, "syrup") + 0.1;
export const safeDoor = (id: number, t: number) => (id === 10 ? 1 - smooth((t - DOOR_T) / 0.45) : 1); // 1 open .. 0 shut
export const JUG_IN_T = LOCK_T + 0.55;               // the jug appears on the safe's shelf as his hand leaves it
export const crateX = (id: number, t: number) => (id === 10 ? -1.15 * smooth((t - PUSH_T) / 0.7) : 0);
/** the chalkboard: how much of "COCA-COLA 5c" is written (shot 2 writes it; later shots show it whole) */
export const WRITE_T0 = wt(2, "called") - 0.25, WRITE_T1 = wt(2, "coca-cola", 0, true) - 0.1; // fully written before the cut
export const boardReveal = (id: number, t: number) => (id === 1 ? 0 : id === 2 ? clamp01((t - WRITE_T0) / (WRITE_T1 - WRITE_T0)) : 1);
/** the globe's spin (radians) and the bottles' run along the line (m) */
export const globeRot = (t: number) => 19.2 - 0.42 * t; // Americas facing us as the globe shot opens, turning east
export const beltX = (t: number) => 0.55 * t;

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
const kPrice = F(PRICE_T1, 2), kDeal = F(wt(7, "terrible"), 2), kOne = F(wt(8, "one"), 2);

// shot 1: the back room by the stove (fire light), he stirs and coughs; then the counter, the first glass fizzing
const S1a = (f: number) => dolly(add(KETTLE, [-1.1, 1.5, 3.6]), add(KETTLE, [-0.45, 1.1, 0]), pushK(f, f1, 0.0028), { fov: 50, roll: 0.02 });
const S1b = (f: number) => dolly(add(GLASS, [-0.35, 0.5, 2.9]), add(GLASS, [-0.15, 0.28, -0.4]), pushK(f, CUT1B, 0.0025, 0.008, 20), { fov: 50, roll: -0.02 });
// shot 2: the chalkboard; then the desk, the empty cash box
const S2a = (f: number) => dolly(add(BOARD, [0.75, 1.5, 3.8]), add(BOARD, [0.6, 1.25, 0]), pushK(f, f2, 0.0022), { fov: 54, roll: 0.02 });
const S2b = (f: number) => dolly(add(LEDGER, [0.5, 1.5, 3.3]), add(LEDGER, [0.1, 1.0, 0]), pushK(f, CUT2B, 0.0025), { fov: 50, roll: -0.02 });
// shot 3: the counter: he hands out the slices
const S3a = (f: number) => dolly(add(PHARM, [0.0, 1.65, 5.0]), add(PHARM, [0.0, 1.35, -1.0]), pushK(f, f3, 0.0015), { fov: 58, roll: 0.02 });
// shot 4: the street, tracking Candler as he gathers them
export const P4: Path = [[T0(4) - 0.3, -5.2, 0.6], [T1(4) + 0.3, 4.0, 0.6]];
const S4a = (f: number): Shot => { const x = along(P4, T(f)).x; return { pos: [x + 0.4, 1.55, 6.2], look: [x + 0.6, 1.3, 0], fov: 50, roll: 0.02 }; };
// shot 5: the office: the full pie on the easel, the price counter (punch on the final figure)
const S5a = (f: number) => dolly(add(OFFICE, [-2.3, 1.55, 3.6]), add(OFFICE, [-2.4, 1.45, -1.8]), pushK(f, f5, 0.0014) * pushK(f, kPrice, 0, 0.01, 16), { fov: 54, roll: -0.02 });
// shot 6: the grave at dusk, a slow creep in
const S6a = (f: number) => dolly(add(GRAVE, [0.5, 1.05, 3.9]), add(GRAVE, [0.05, 0.85, 0]), pushK(f, f6, 0.0012), { fov: 44, roll: 0.02 });
// shot 7: 1899, the office: the two young lawyers come to Candler (punch on "terrible")
const S7a = (f: number) => dolly(add(OFFICE, [0.2, 1.6, 5.0]), add(OFFICE, [0.2, 1.3, -1.4]), pushK(f, f7, 0.0014) * pushK(f, kDeal, 0, 0.008, 14), { fov: 56, roll: 0.02 });
// shot 8: the deal: the map, the handshake, the silver dollar in the air
const S8a = (f: number) => dolly(add(OFFICE, [0.1, 1.8, 5.0]), add(OFFICE, [0.0, 1.65, -1.6]), pushK(f, f8, 0.0012) * pushK(f, kOne, 0, 0.007, 14), { fov: 56, roll: -0.02 });
// shot 9: the bottling works (tracking along the line); then the globe lighting up
const S9a = (f: number): Shot => { const u = (f - f9) / (CUT9B - f9); return { pos: add(PLANT, [-2.4 + 3.4 * glide(u), 2.0, 5.2]), look: add(PLANT, [-1.8 + 3.4 * glide(u), 1.25, -1.0]), fov: 54, roll: 0.02 }; };
const S9b = (f: number) => dolly(add(GLOBE, [0, 0.4, 9.0]), add(GLOBE, [0, -0.1, 0]), pushK(f, CUT9B, 0.0018), { fov: 44, roll: 0.02 });
// shot 10: the office: the crate across the desk, the jug into the safe
const S10a = (f: number) => dolly(add(OFFICE, [-0.25, 1.65, 5.0]), add(OFFICE, [-0.25, 1.25, -1.4]), pushK(f, f10, 0.001), { fov: 62, roll: -0.02 });
// shot 11-12: the tower of crates at sunset, tilting up to Candler on top; he points at us
const S11a = (f: number): Shot => { const u = (f - f11) / (B[12] - f11); return { pos: add(TOWER, [0, 1.6 + 3.0 * glide(u), 11]), look: add(TOWER, [0, 2.5 + 6.3 * glide(Math.min(1, u * 1.3)), 0]), fov: 54, roll: 0.02 * (1 - u) }; };
const S12a = (f: number) => dolly(add(TOWER, [0.2, 9.6, 4.6]), add(TOWER, [0, 9.4, 0]), pushK(f, f12, 0.003, 0.008, 16), { fov: 48, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: f1, s: S1a }, { f: CUT1B, cut: true, s: S1b }],
  2: [{ f: f2, s: S2a }, { f: CUT2B, cut: true, s: S2b }],
  3: [{ f: f3, s: S3a }],
  4: [{ f: f4, s: S4a }],
  5: [{ f: f5, s: S5a }],
  6: [{ f: f6, s: S6a }],
  7: [{ f: f7, s: S7a }],
  8: [{ f: f8, s: S8a }],
  9: [{ f: f9, s: S9a }, { f: CUT9B, cut: true, s: S9b }],
  10: [{ f: f10, s: S10a }],
  11: [{ f: f11, s: S11a }],
  12: [{ f: f12, s: S12a }],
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
  { f: 0, cInf: 8 },
  { f: CUT1B, cInf: 14, focus: () => add(GLASS, [0, 0.2, 0]) },
  { f: f2, cInf: 8 },
  { f: f3, cInf: 8 },
  { f: f4, cInf: 5 },
  { f: f5, cInf: 8 },
  { f: f6, cInf: 10, focus: () => add(GRAVE, [0, 0.9, 0]) },
  { f: f7, cInf: 8 },
  { f: f9, cInf: 6 },
  { f: CUT9B, cInf: 0 },
  { f: f10, cInf: 8 },
  { f: f11, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
