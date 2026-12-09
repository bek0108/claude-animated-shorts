// Timeline of "Why Costco's Hot Dog Still Costs $1.50". Shots timed to the voice words (timing.ts, generated from
// voice/words.json); the story state (the calendar, the price tags, the money, the factory, the mountain) and the camera
// grammar of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps in.
// Everything is a pure function of (shot id, frame). The last line ("And that's why this hot dog...") cuts back to the
// opening shot (shot 13 = shot 1 replayed at negative time), so the last frame flows into frame 0 when the short loops.
// Brand care: no logo anywhere; generic warehouse, generic signage, a generic "MEMBER" card.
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
/** the warehouse food court: counter + menu board on the back wall (z = -3.2), tables in front; racking behind the cameras' sides */
export const FOOD: V3 = [3000, 0, 0];
export const COUNTER_Z = -2.2;
/** a demo aisle in the warehouse: four pedestals (burger, gas, soda, hot dog) with price tags on poles */
export const EXHIBIT: V3 = [3300, 0, 0];
export const PED_X = [-1.32, -0.44, 0.44, 1.32];
/** a warehouse aisle with the money chain: hot dog -> happy member -> membership card -> vault */
export const CHAIN: V3 = [3600, 0, 0];
export const CHAIN_X = [-3.6, -1.2, 1.45, 3.45];
/** head office (modest: plain desk, chart on the wall) */
export const OFFICE: V3 = [3900, 0, 0];
export const DESK: V3 = add(OFFICE, [0.4, 0, -1.2]);
/** the hot dog plant inside: the sausage line */
export const FACT: V3 = [4200, 0, 0];
/** outdoors: the new plant going up (construction), the mountain of hot dogs, the warehouse entrance with its queue */
export const FEXT: V3 = [600, 0, 0];
export const MOUNT: V3 = [1200, 0, 0];
export const ENTR: V3 = [0, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName };
const cut = (line: number) => F(La(line), 3);
/** B[k] = first frame of line k+1's shot (B[0] = 0) */
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day" },     // hook: the food court; hot dog held up; the calendar flips 1985 -> 2026
  { id: 2, a: B[1], b: B[2], light: "day" },     // everything else got more expensive: burger, gas, soda tags shoot up
  { id: 3, a: B[2], b: B[3], light: "day" },     // kept up with inflation: the ghost $4.65 tag beside the frozen $1.50
  { id: 4, a: B[3], b: B[4], light: "day" },     // so why not raise it? a worker on a ladder with a $1.75 card
  { id: 5, a: B[4], b: B[5], light: "day" },     // years ago: the CEO walks in with the cost chart and asks Sinegal
  { id: 6, a: B[5], b: B[6], light: "day" },     // Sinegal: "I'll kill you" (pointing); the CEO wilts
  { id: 7, a: B[6], b: B[7], light: "day" },     // the hot dog isn't there to make money: the register tape, profit $0.00
  { id: 8, a: B[7], b: B[8], light: "day" },     // profit from membership fees: the card, money pouring into the vault
  { id: 9, a: B[8], b: B[9], light: "day" },     // the chain: hot dog -> happy member -> card -> vault (truck along it)
  { id: 10, a: B[9], b: B[10], light: "day" },   // costs up -> it builds its own plant (construction), the sausage line
  { id: 11, a: B[10], b: B[11], light: "day" },  // 245 million combos: the mountain of hot dogs
  { id: 12, a: B[11], b: B[12], light: "day" }, // the most loyal brand: a queue of happy members at opening, cards up
  { id: 13, a: B[12], b: B[13], light: "day" },  // loop: back to the opening shot
];
export const alias = (id: number): { id: number; df: number } => (id === 13 ? { id: 1, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = {};
export const whiteAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: (SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1]).id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
/** shot starts by line (CUTS[k] = first frame of line k+1) */
export const CUTS = B;

// ---------------- story state ----------------
/** the calendar: 1985 from "1985", flips page by page to 2026 by "change it" */
export const CAL_T0 = wt(1, "1985") + 0.35, CAL_T1 = wt(1, "change") + 0.1;
export const yearAt = (t: number) => Math.round(1985 + 41 * Math.pow(clamp01((t - CAL_T0) / (CAL_T1 - CAL_T0)), 1.35));
/** the price tags (shot 2/3): start prices (1985) -> now; the hot dog stays */
export const TAG_T0 = [wt(2, "everything") + 0.1, wt(2, "else") + 0.05, wt(2, "got") + 0.05];
export const TAG_DUR = 1.25;
export const PRICES: { from: number; to: number; unit: string }[] = [
  { from: 1.25, to: 6.49, unit: "" },     // a burger
  { from: 1.12, to: 3.29, unit: "/gal" }, // gas, per gallon
  { from: 0.5, to: 2.49, unit: "" },      // a soda
];
export const tagRise = (i: number, t: number) => smooth((t - TAG_T0[i]) / TAG_DUR);
export const GHOST_T = wt(3, "kept") - 0.1, GHOST_T1 = wt(3, "four") + 0.1;
/** shot 4: the worker reaches the $1.75 card to the board, stops, looks at us */
export const ASK_T = wt(4, "raise") - 0.15;
/** shots 5-6: the CEO walks in, asks on "asked"; Sinegal blows up on "kill" */
export const ASKED_T = wt(5, "asked") - 0.1, KILL_T = wt(6, "kill") - 0.12, SAID_T = wt(6, "said") - 0.2;
/** shot 7: the register tape prints from "money" */
export const TAPE_T = wt(7, "make") - 0.1;
/** shot 8: the card swipes on "membership", money pours from "fees" */
export const SWIPE_T = wt(8, "membership") - 0.25, POUR_T = wt(8, "fees") - 0.2;
/** shot 9: the chain lights up link by link */
export const LINK_T = [wt(9, "hot"), wt(9, "people"), wt(9, "loving"), wt(9, "membership")].map((x) => x - 0.05);
/** shot 10: costs up (arrow), the plant rises on "built", cut inside on "factories" */
export const COSTS_T = wt(10, "costs") - 0.05, BUILT_T = wt(10, "built") - 0.15, CUT10B = F(wt(10, "factories"), 3);
/** shot 11: the pile grows; the counter counts to 245,000,000 by "combos" */
export const PILE_T0 = T0(11) + 0.1, PILE_T1 = wt(11, "combos", 0, true);
export const pileK = (t: number) => smooth((t - PILE_T0) / (PILE_T1 - PILE_T0));
/** shot 12: the cards go up on "loyal" */
export const LOYAL_T = wt(12, "loyal") - 0.1;

// ---------------- walkers ----------------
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
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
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
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const fs = (id: number) => SHOTS[id - 1].a;

/** the hook: the member holding the combo up, the counter and the calendar behind; a slow push that also runs at negative time */
export const HOOK_GUY: V3 = add(FOOD, [-0.15, 0, 0.6]);
const S1 = (f: number): Shot => { const t = T(f), k = 1 - 0.012 * t; return { pos: add(FOOD, [0.15 * k, 1.42, 0.6 + 3.9 * k]), look: add(FOOD, [0.05, 1.72, 0.0]), fov: 50, roll: 0.0 }; };
// 2: the four pedestals (wide); 3: push in to the hot dog's frozen tag and the ghost tag
const S2 = (f: number) => dolly(add(EXHIBIT, [0, 1.85, 5.6]), add(EXHIBIT, [0, 1.85, 0]), pushK(f, fs(2), 0.0012), { fov: 58, roll: 0.0 });
const S3 = (f: number): Shot => { const u = glide((T(f) - T0(3) + 0.1) / 1.2); return { pos: add(EXHIBIT, [0.0 + 1.75 * u, 1.85 + 0.1 * u, 5.6 - 2.0 * u]), look: add(EXHIBIT, [0 + 1.75 * u, 1.85 + 0.15 * u, 0]), fov: 58 - 4 * u, roll: 0.0 }; };
// 4: the menu board and the worker on his step ladder
const S4 = (f: number) => dolly(add(FOOD, [-1.75, 1.85, 2.4]), add(FOOD, [-2.2, 2.3, COUNTER_Z - 0.7]), pushK(f, fs(4), 0.0022), { fov: 54, roll: 0.02 });
// 5-6: the office two-shot; on "kill" a punch-in toward Sinegal
const S5 = (f: number) => dolly(add(OFFICE, [1.05, 1.5, 3.2]), add(OFFICE, [1.05, 1.22, -0.9]), pushK(f, fs(5), 0.0012), { fov: 54, roll: -0.02 });
const kKill = F(KILL_T, 2);
const S6 = (f: number) => { const p = 1 - 0.1 * glide((f - kKill) / 6); return dolly(add(OFFICE, [1.08, 1.5, 3.6]), add(OFFICE, [1.08, 1.3, -0.9]), p * pushK(f, fs(6), 0.001), { fov: 52, roll: -0.02 + (f > kKill && f < kKill + 12 ? 0.012 * Math.sin((f - kKill) * 2.6) : 0) }); };
// 7: the combo on a tray, close
const S7 = (f: number) => dolly(add(FOOD, [-2.5, 1.42, 2.8]), add(FOOD, [-2.64, 0.86, 1.42]), pushK(f, fs(7), 0.0024), { fov: 54, roll: 0.02 });
// 8: the card and the vault; 9: truck along the whole chain, left to right
const S8 = (f: number) => dolly(add(CHAIN, [(CHAIN_X[2] + CHAIN_X[3]) / 2 - 0.1, 1.6, 6.9]), add(CHAIN, [(CHAIN_X[2] + CHAIN_X[3]) / 2 - 0.1, 1.45, 0]), pushK(f, fs(8), 0.0012), { fov: 56, roll: 0.02 });
const S9 = (f: number): Shot => { const u = clamp01((T(f) - T0(9)) / (T1(9) - T0(9))), x = lin([[0, CHAIN_X[0] - 0.2], [0.33, CHAIN_X[1]], [0.66, CHAIN_X[2]], [1, CHAIN_X[3] - 0.4]], u); return { pos: add(CHAIN, [x, 1.6, 4.3]), look: add(CHAIN, [x + 0.15, 1.3, 0]), fov: 54, roll: 0.0 }; };
// 10: outside the new plant (costs up, the walls rise); inside on "factories": along the sausage line
const S10a = (f: number) => dolly(add(FEXT, [3, 2.2, 30]), add(FEXT, [0, 5, 0]), pushK(f, fs(10), 0.001), { fov: 58, roll: 0.02 });
const S10b = (f: number) => dolly(add(FACT, [-0.35, 1.4, 1.55]), add(FACT, [-1.15, 0.98, -0.42]), pushK(f, CUT10B, 0.002), { fov: 56, roll: -0.02 });
// 11: the mountain grows; the camera rises with it
const S11 = (f: number): Shot => { const k = pileK(T(f)); return { pos: add(MOUNT, [3 + 2 * k, 2.6 + 5 * k, 19 + 6 * k]), look: add(MOUNT, [0, 2.6 + 4.4 * k, 0]), fov: 56, roll: 0.02 }; };
// 12: the queue at the warehouse door at opening time
const S12 = (f: number) => dolly(add(ENTR, [11.2, 1.3, 10.4]), add(ENTR, [7.2, 1.95, 1.2]), pushK(f, fs(12), 0.0014), { fov: 56, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: fs(2), s: S2 }], 3: [{ f: fs(3), s: S3 }], 4: [{ f: fs(4), s: S4 }], 5: [{ f: fs(5), s: S5 }], 6: [{ f: fs(6), s: S6 }],
  7: [{ f: fs(7), s: S7 }], 8: [{ f: fs(8), s: S8 }], 9: [{ f: fs(9), s: S9 }], 10: [{ f: fs(10), s: S10a }, { f: CUT10B, cut: true, s: S10b }],
  11: [{ f: fs(11), s: S11 }], 12: [{ f: fs(12), s: S12 }],
};
/** camera of shot id at frame f (13 replays 1 at negative time) */
export const camAt = (id: number, f: number): Cam => { const a = alias(id); return run(CAMS[a.id], f + a.df); };
export const segAt = (id: number, f: number): [number, number] => {
  const al = alias(id), s = SHOTS[al.id - 1];
  let a = s.a, b = s.b;
  if (al.df) { a = -1e6; b = 1e6; }
  for (const k of CAMS[al.id]) if (k.cut) { if (k.f <= f + al.df) a = k.f; else { b = Math.min(b, k.f); break; } }
  return [a, b];
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => add(HOOK_GUY, [0, 1.5, 0]) },
  { f: fs(2), cInf: 6 }, { f: fs(3), cInf: 8 }, { f: fs(4), cInf: 8 }, { f: fs(5), cInf: 8 }, { f: fs(6), cInf: 8 }, { f: fs(7), cInf: 12 },
  { f: fs(8), cInf: 8 }, { f: fs(9), cInf: 6 }, { f: fs(10), cInf: 3 }, { f: CUT10B, cInf: 8 }, { f: fs(11), cInf: 3 }, { f: fs(12), cInf: 6 },
  { f: fs(13), cInf: 10, focus: () => add(HOOK_GUY, [0, 1.5, 0]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
