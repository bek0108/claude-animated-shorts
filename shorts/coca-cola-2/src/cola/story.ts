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
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(cut), TOTAL];
export const NSHOT = 15;
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day" },        // hook: the $1 lands in Candler's palm; "$1"
  { id: 2, a: B[1], b: B[2], light: "day" },        // the lawyers walk off with the bottles; he waves them off
  { id: 3, a: B[2], b: B[3], light: "day" },        // 1888: Pemberton sick (kettle), broke (cash box), sells pieces (counter)
  { id: 4, a: B[3], b: B[4], light: "day" },        // Candler buys them up (street)
  { id: 5, a: B[4], b: B[5], light: "day" },        // 1891: he owns it all: $2,300
  { id: 6, a: B[5], b: B[6], light: "day" },        // two men from Chattanooga; the map lights up
  { id: 7, a: B[6], b: B[7], light: "day" },        // Candler said yes
  { id: 8, a: B[7], b: B[8], light: "day" },        // the price? the coin toss: $1
  { id: 9, a: B[8], b: B[9], light: "day" },        // the street laughs: a mistake
  { id: 10, a: B[9], b: B[10], light: "day" },      // a tiny crate of bottles; Candler busy at the soda fountain
  { id: 11, a: B[10], b: B[11], light: "day" },     // the catch: the clause under the magnifying glass
  { id: 12, a: B[11], b: B[12], light: "day" },     // every bottle needs his syrup (the filler)
  { id: 13, a: B[12], b: B[13], light: "day" },     // the globe: bottlers everywhere, money flowing back to Atlanta
  { id: 14, a: B[13], b: B[14], light: "day" },     // he gives away the bottles, locks up the syrup
  { id: 15, a: B[14], b: B[15], light: "golden" },  // follow for the next story
];
export const XFADE: Record<number, number> = { 3: 10, 5: 8, 15: 10 };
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
export const CUT3B = F(wt(3, "sick"), 3);            // the kettle -> the desk and the cash box
export const CUT3C = F(wt(3, "so"), 3);             // the desk -> the counter: selling the pieces
export const CUT13B = F(wt(13, "every", 1), 3);     // (unused cut; the money starts flowing back here)
export const BROKE_T = wt(3, "bankrupt") - 0.1;
export const SLICE_T = [0, 1, 2, 3, 4].map((k) => wt(3, "sold") + 0.1 + k * 0.28);
export const GATHER_T = [0, 1, 2, 3].map((k) => wt(4, "named") + k * ((wt(4, "up", 0, true) - wt(4, "named")) / 3.6));
export const PRICE_T0 = wt(5, "two") - 0.1, PRICE_T1 = wt(5, "dollars", 0, true);
export const priceAt = (t: number) => Math.round(2300 * smooth((t - PRICE_T0) / (PRICE_T1 - PRICE_T0)) / 10) * 10;
/** the hook: the dollar drops into his palm on "one dollar" */
export const DROP_T = wt(1, "one") - 0.35;
/** the coin toss (shot 8): the lawyer flips it to Candler */
export const COIN_T0 = wt(8, "one") - 0.55, COIN_T1 = wt(8, "dollar", 0, true) + 0.05;
/** the magnifying glass (shot 11): slides over the clause, which turns red on "catch" */
export const CATCH_T = wt(11, "catch") - 0.05;
/** the globe (shot 13): dots spread from "spread"; coins stream back to Atlanta from "every bottler" */
export const DOTS_T0 = wt(13, "spread") - 0.1, MONEY_T0 = wt(13, "every", 1) - 0.1;
/** shot 14: the crate pushed across; the jug locked in the safe */
export const PUSH_T = wt(14, "gave") - 0.1, LOCK_T = wt(14, "kept") - 0.25, DOOR_T = wt(14, "make") - 0.2;
export const safeDoor = (id: number, t: number) => (id === 14 ? 1 - smooth((t - DOOR_T) / 0.45) : 1); // 1 open .. 0 shut
export const JUG_IN_T = LOCK_T + 0.5;
export const crateX = (id: number, t: number) => (id === 14 ? -1.15 * smooth((t - PUSH_T) / 0.7) : 0);
/** the chalkboard is not written on in this cut: always shown whole */
export const boardReveal = (_id: number, _t: number) => 1;
export const globeRot = (t: number) => 0.35 - 0.185 * (t - 46.9); // North America facing us through shot 13, turning gently east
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
const fs = (i: number) => B[i - 1];
const kOne1 = F(wt(1, "one"), 2), kPrice = F(PRICE_T1, 2), kYes = F(wt(7, "yes"), 2), kOne8 = F(wt(8, "one"), 2), kMis = F(wt(9, "mistake"), 2);

// 1: the hook, close on the desk: the lawyer's hand drops the dollar into Candler's palm
const S1 = (f: number) => dolly(add(CDESK, [0.25, 1.5, 3.8]), add(CDESK, [0.2, 1.3, 0.85]), pushK(f, 0, 0.0016) * pushK(f, kOne1, 0, 0.006, 14), { fov: 54, roll: 0.02 });
// 2: wide: the lawyers walk out with the bottles, he waves
const S2 = (f: number) => dolly(add(OFFICE, [-0.2, 1.6, 5.2]), add(OFFICE, [0.1, 1.3, -1.4]), pushK(f, fs(2), 0.0015), { fov: 58, roll: -0.02 });
// 3: the back room (kettle), the desk (cash box), the counter (slices)
const S3a = (f: number) => dolly(add(KETTLE, [-1.1, 1.5, 3.6]), add(KETTLE, [-0.45, 1.1, 0]), pushK(f, fs(3), 0.0028), { fov: 50, roll: 0.02 });
const S3b = (f: number) => dolly(add(LEDGER, [0.5, 1.5, 3.3]), add(LEDGER, [0.1, 1.0, 0]), pushK(f, CUT3B, 0.0025), { fov: 50, roll: -0.02 });
const S3c = (f: number) => dolly(add(PHARM, [0.0, 1.65, 5.0]), add(PHARM, [0.0, 1.35, -1.0]), pushK(f, CUT3C, 0.0015), { fov: 58, roll: 0.02 });
// 4: the street, tracking Candler
export const P4: Path = [[T0(4) - 0.3, -4.0, 0.6], [T1(4) + 0.3, 2.6, 0.6]];
const S4 = (f: number): Shot => { const x = along(P4, T(f)).x; return { pos: [x + 0.4, 1.55, 6.2], look: [x + 0.6, 1.3, 0], fov: 50, roll: 0.02 }; };
// 5: 1891, the easel, the price
const S5 = (f: number) => dolly(add(OFFICE, [-3.2, 1.55, 3.9]), add(OFFICE, [-3.3, 1.45, -1.8]), pushK(f, fs(5), 0.001) * pushK(f, kPrice, 0, 0.01, 16), { fov: 56, roll: -0.02 });
// 6: the two lawyers come in; the map
const S6 = (f: number) => dolly(add(OFFICE, [0.2, 1.6, 5.0]), add(OFFICE, [0.1, 1.45, -1.4]), pushK(f, fs(6), 0.0014), { fov: 56, roll: 0.02 });
// 7: close on Candler: yes
const S7 = (f: number) => dolly(add(CDESK, [-0.15, 1.55, 3.0]), add(CDESK, [-0.15, 1.35, 0.75]), pushK(f, fs(7), 0.003) * pushK(f, kYes, 0, 0.012, 14), { fov: 46, roll: -0.02 });
// 8: the coin toss (wide)
const S8 = (f: number) => dolly(add(OFFICE, [0.1, 1.8, 5.0]), add(OFFICE, [0.0, 1.65, -1.6]), pushK(f, fs(8), 0.0012) * pushK(f, kOne8, 0, 0.007, 14), { fov: 56, roll: -0.02 });
// 9: the street laughs
const S9 = (f: number) => dolly([0.4, 1.6, 6.0], [0.3, 1.3, -1.0], pushK(f, fs(9), 0.002) * pushK(f, kMis, 0, 0.01, 14), { fov: 54, roll: 0.02 });
// 10: low on the little crate of bottles, then up to the busy fountain
const S10 = (f: number): Shot => { const u = clamp01((T(f) - wt(10, "and") + 0.3) / 0.9); return { pos: add(PHARM, [2.4 - 2.2 * glide(u), 0.7 + 1.0 * glide(u), 2.2 + 2.8 * glide(u)]), look: add(PHARM, [3.3 - 3.2 * glide(u), 0.25 + 1.1 * glide(u), -0.2 - 0.9 * glide(u)]), fov: 54, roll: 0.02 }; };
// 11: the contract on the desk, from above
const S11 = (f: number) => dolly(add(CDESK, [0.0, 2.25, 1.1]), add(CDESK, [0.0, 0.82, 0.0]), pushK(f, fs(11), 0.0035), { fov: 44, roll: 0.0 });
// 12: the filler: bottles passing under the syrup nozzles
const S12 = (f: number) => dolly(add(PLANT, [-1.0, 2.1, 4.6]), add(PLANT, [-1.2, 1.7, -0.8]), pushK(f, fs(12), 0.0018), { fov: 54, roll: 0.02 });
// 13: the globe
const S13 = (f: number) => dolly(add(GLOBE, [0, 0.4, 9.0]), add(GLOBE, [0, -0.1, 0]), pushK(f, fs(13), 0.0016), { fov: 44, roll: 0.02 });
// 14: the office: crate across, jug in the safe
const S14 = (f: number): Shot => { const u = glide(clamp01((T(f) - PUSH_T - 0.55) / (LOCK_T - PUSH_T - 0.4))), x = -0.65 + 1.9 * u; return { pos: add(OFFICE, [x, 1.6, 4.2 - 0.3 * u]), look: add(OFFICE, [x, 1.2, -1.4]), fov: 56, roll: -0.02 }; };
// 15: on top of the crate tower at sunset
const S15 = (f: number) => dolly(add(TOWER, [0.2, 9.6, 4.6]), add(TOWER, [0, 9.4, 0]), pushK(f, fs(15), 0.003, 0.008, 16), { fov: 48, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: fs(1), s: S1 }], 2: [{ f: fs(2), s: S2 }],
  3: [{ f: fs(3), s: S3a }, { f: CUT3B, cut: true, s: S3b }, { f: CUT3C, cut: true, s: S3c }],
  4: [{ f: fs(4), s: S4 }], 5: [{ f: fs(5), s: S5 }], 6: [{ f: fs(6), s: S6 }], 7: [{ f: fs(7), s: S7 }], 8: [{ f: fs(8), s: S8 }],
  9: [{ f: fs(9), s: S9 }], 10: [{ f: fs(10), s: S10 }], 11: [{ f: fs(11), s: S11 }], 12: [{ f: fs(12), s: S12 }], 13: [{ f: fs(13), s: S13 }],
  14: [{ f: fs(14), s: S14 }], 15: [{ f: fs(15), s: S15 }],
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
  { f: 0, cInf: 12, focus: () => add(CDESK, [0.3, 1.1, 0.55]) },
  { f: fs(2), cInf: 6 }, { f: fs(3), cInf: 8 }, { f: fs(4), cInf: 5 }, { f: fs(5), cInf: 8 }, { f: fs(6), cInf: 8 },
  { f: fs(7), cInf: 12, focus: () => add(CDESK, [-0.15, 1.35, 0.75]) }, { f: fs(8), cInf: 8 }, { f: fs(9), cInf: 5 },
  { f: fs(10), cInf: 8 }, { f: fs(11), cInf: 10, focus: () => add(CDESK, [0, 0.82, 0]) }, { f: fs(12), cInf: 8 },
  { f: fs(13), cInf: 0 }, { f: fs(14), cInf: 8 }, { f: fs(15), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
