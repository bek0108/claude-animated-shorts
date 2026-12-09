// Timeline of "Why the Eiffel Tower Grows Every Summer". Shots timed to the voice words (timing.ts, generated from
// voice/words.json); the story state (the stretch, the lean, the atoms, the beam, the bridge gap) and the camera grammar
// of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps in.
// Everything is a pure function of (shot id, frame).
// The hook is a split screen (winter left = shot 1, summer right = shot 2, rendered side by side); the last line
// ("That's why the Eiffel Tower...") cuts back to the same split (shots 13/14 = 1/2 replayed at negative time), so the
// last frame flows straight into frame 0 when the short loops.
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
/** the Eiffel Tower, its four feet round the origin; the Champ de Mars runs toward +z (where the cameras stand) */
export const TWR: V3 = [0, 0, 0];
/** a single riveted girder on two trestles out on the lawn, in the sun */
export const BEAM: V3 = [0, 0, 200];
export const BEAM_L = 8; // girder length (m)
/** inside the iron: the atoms (an abstract warm "metal" room) */
export const ATOMS: V3 = [3000, 0, 0];
/** the chain bridge from the earlier short, over a river (outdoors, far from Paris) */
export const BRIDGE: V3 = [-1500, 0, 0];
export const DECK_Y = 6;

// ---------------- the tower: profile + deformation ----------------
/** section breaks (m): legs to level 1, legs to level 2, the shaft in two pieces, the top + mast */
export const SEC = [0, 57, 116, 196, 276, 330];
/** half-width of the tower's outline at height h (m) */
export const halfW = (h: number) => lin([[0, 62], [20, 50], [57, 33], [90, 24], [116, 19.5], [160, 14], [196, 11], [240, 8], [276, 5.6], [300, 3.2], [330, 0.6]], h);
/** stretch (fraction of height) and bend (radians at the top section) of the tower in shot id at time t */
export type Def = { s: number; b: number };
export const BEND_K = [0.15, 0.35, 0.6, 0.85, 1.0];
/** height at which the summer stretch is shown: 5% (a cartoon of 15 cm in 300 m) */
export const STRETCH = 0.05;
/** where a point at height h on the tower axis (plus a sideways offset dx along x) ends up: [x, y] */
export const towerXY = (h: number, d: Def, dx = 0): [number, number] => {
  let x = 0, y = 0, ang = 0;
  for (let i = 0; i < SEC.length - 1; i++) {
    const h0 = SEC[i], h1 = SEC[i + 1];
    ang += d.b * BEND_K[i];
    const top = i === SEC.length - 2;
    if (h <= h1 || top) {
      const ly = (h - h0) * (1 + d.s), lx = dx;
      return [x + lx * Math.cos(ang) - ly * Math.sin(ang), y + lx * Math.sin(ang) + ly * Math.cos(ang)];
    }
    const L = (h1 - h0) * (1 + d.s);
    x -= L * Math.sin(ang); y += L * Math.cos(ang);
  }
  return [x, y];
};
/** the base of section i and its accumulated angle (world.ts poses the section groups with this) */
export const secPose = (i: number, d: Def): { x: number; y: number; a: number } => {
  let x = 0, y = 0, ang = 0;
  for (let k = 0; k < i; k++) { ang += d.b * BEND_K[k]; const L = (SEC[k + 1] - SEC[k]) * (1 + d.s); x -= L * Math.sin(ang); y += L * Math.cos(ang); }
  return { x, y, a: ang + d.b * BEND_K[i] };
};

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; pane?: "L" | "R" };
const cut = (line: number) => F(La(line), 3);
/** B[k] = first frame of line k+1's shot (B[0] = 0) */
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "winter", pane: "L" },  // hook: the tower in snow (left half)
  { id: 2, a: B[0], b: B[1], light: "day", pane: "R" },     // hook: the tower in summer sun (right half); it grows past the line
  { id: 3, a: B[1], b: B[2], light: "day" },                // 7,000 tons of iron: riveters at a leg, tilt up the lattice
  { id: 4, a: B[2], b: B[3], light: "day" },                // a girder in the sun gets hot... it grows
  { id: 5, a: B[3], b: B[4], light: "day" },                // inside the iron: the atoms dance faster and push apart
  { id: 6, a: B[4], b: B[5], light: "day" },                // one beam grows a tiny bit; stack 300 m of it (tilt up the tower)
  { id: 7, a: B[5], b: B[6], light: "day" },                // the top: the tower stretches a little at a time, up to 15 cm
  { id: 8, a: B[6], b: B[7], light: "day" },                // "and it gets weirder": the measurer at the top
  { id: 9, a: B[7], b: B[8], light: "day" },                // time-lapse: the sun crosses, the top leans away from it
  { id: 10, a: B[8], b: B[9], light: "day" },               // Gustave Eiffel and his engineers: built to flex, thumbs up
  { id: 11, a: B[9], b: B[10], light: "day" },              // the chain bridge from the earlier short: its expansion gap
  { id: 12, a: B[10], b: B[11], light: "day" },             // metal never stops moving: the gap opens and closes
  { id: 13, a: B[11], b: B[12], light: "winter", pane: "L" }, // loop: back to the opening split (winter)
  { id: 14, a: B[11], b: B[12], light: "day", pane: "R" },    // loop: back to the opening split (summer)
];
/** replayed shots: 13/14 are 1/2 at frame f - TOTAL (so their last frame continues into frame 0) */
export const alias = (id: number): { id: number; df: number } => (id === 13 ? { id: 1, df: -TOTAL } : id === 14 ? { id: 2, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = { 5: 12 };
export const whiteAt = (f: number) => {
  // a quick white pop on the cut into the bridge flash
  const k = f - B[9];
  return k >= 0 && k < 5 ? 0.85 * (1 - k / 5) : 0;
};
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const here = SHOTS.filter((s) => f >= s.a && f < s.b);
  if (here.length > 1) return here.map((s) => ({ id: s.id, alpha: 1, pane: s.pane }));
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: (here[0] ?? SHOTS[SHOTS.length - 1]).id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const HOOK_END = B[1];
/** shot starts by line (CUTS[k] = first frame of line k+1) */
export const CUTS = B;

// ---------------- story state ----------------
/** the hook: the summer tower grows past the winter line on "taller" */
export const GROW1_T = wt(1, "taller") - 0.1;
/** the girder (shot 4): heats from "hot", grows on "grows" */
export const HOT_T = wt(3, "hot") - 0.1, GROWS_T = wt(3, "grows") - 0.08;
export const beamGrow = (id: number, t: number) => (id === 4 ? smooth((t - GROWS_T) / 0.35) : id === 6 ? 1 : 0);
/** the atoms (shot 5): heat from "heat", faster on "faster", apart on "apart" */
export const HEAT_T = wt(4, "heat") - 0.1, FAST_T = wt(4, "faster") - 0.1, APART_T = wt(4, "push") - 0.05;
export const heatAt = (t: number) => smooth((t - HEAT_T) / 1.2);
export const spreadAt = (t: number) => smooth((t - APART_T) / 0.6);
/** shot 6: beam close-up, then the tilt up the whole tower ("but stack...") */
export const CUT6B = F(wt(5, "but"), 3);
export const STACK_T = wt(5, "stack") - 0.1, ADDS_T = wt(5, "adds") - 0.1;
/** shot 7: the stretch in five steps, done on "fifteen" */
export const STEP_T = [wt(6, "hot"), wt(6, "tower"), wt(6, "up"), wt(6, "about"), wt(6, "fifteen")].map((x) => x - 0.12);
export const stretchSteps = (t: number) => STEP_T.reduce((s, t0) => s + smooth((t - t0) / 0.28), 0) / STEP_T.length;
/** shot 9: the time-lapse day: sun progress 0 (east, screen left, low) .. 1 (west, screen right, low) */
export const SUN_T0 = wt(8, "the") - 0.3, SUN_T1 = wt(8, "day") + 0.4;
export const sunU = (t: number) => clamp01((t - SUN_T0) / (SUN_T1 - SUN_T0));
/** the lean (radians at the top section, + = top toward -x / screen left): away from the sun */
export const leanAt = (t: number) => -0.05 * Math.cos(Math.PI * sunU(t)) * smooth((t - SUN_T0) / 0.8);
/** shot 10: built to flex (a gentle sway from "flex"), thumbs up on "safe" */
export const FLEX_T = wt(9, "flex") - 0.1, SAFE_T = wt(9, "safe") - 0.12;
/** shot 11/12: the expansion gap (m): opens/closes */
export const GAPS_T = wt(10, "gaps") - 0.1, MOVING_T = wt(11, "moving");
export const gapAt = (id: number, t: number) => id === 11 ? 0.12 + 0.06 * Math.sin((t - GAPS_T) * 3) * smooth((t - GAPS_T) / 0.3) : id === 12 ? 0.12 + 0.08 * Math.sin((t - T0(12)) * 4.2) : 0.12;

/** the tower's shape in shot id (base id, after alias) at time t */
export const defAt = (id: number, t: number): Def => {
  if (id === 2) return { s: STRETCH * smooth((t - GROW1_T) / 0.9), b: 0 };
  if (id === 6) return { s: 0, b: 0 };
  if (id === 7) return { s: STRETCH * stretchSteps(t), b: 0 };
  if (id === 8) return { s: STRETCH, b: 0.004 * Math.sin(t * 5) };
  if (id === 9) return { s: STRETCH * 0.6, b: leanAt(t) };
  if (id === 10) return { s: 0, b: 0.014 * Math.sin((t - FLEX_T) * 3.2) * smooth((t - FLEX_T) / 0.4) * (1 - smooth((t - SAFE_T - 0.2) / 0.8)) };
  return { s: 0, b: 0 };
};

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

/** the hook (both panes, same lens): low on the lawn 600 m out, a slow zoom that also runs at negative time (loop) */
export const HOOK_GUY_Z = 594.5;
const SH = (f: number): Shot => ({ pos: [0, 0.9, 600], look: [0, 104, 0], fov: 63.5 - 0.35 * T(f), roll: 0 });
// 3: the riveters at the foot of the south-east leg, then a tilt up the lattice
const S3 = (f: number): Shot => {
  const u = glide((T(f) - wt(2, "seven") + 0.2) / 2.4), dr = Math.max(0, T(f) - wt(2, "seven") - 1.6);
  return { pos: [43.2 - 1 * u, 1.45 + 4 * u + 0.8 * dr, 69.5 + 8 * u + 1.2 * dr], look: [42.4 - 6 * u - 1.5 * dr, 2.1 + 70 * u + 9 * dr, 62.5 - 12 * u], fov: 54 + 8 * u, roll: 0.02 + 0.015 * dr };
};
// 4: the girder in the sun; on "grows" a push to its end, then a push INTO the iron (crossfade to the atoms)
const S4 = (f: number): Shot => {
  const u = glide((T(f) - GROWS_T - 0.75) / 1.3);
  const base = dolly(add(BEAM, [1.6, 2.2, 11.5]), add(BEAM, [1.4, 1.6, 0]), pushK(f, fs(4), 0.0014));
  const end: V3 = add(BEAM, [2.0, 1.4, 1.05]), endL: V3 = add(BEAM, [2.0, 1.36, 0]);
  return { pos: base.pos.map((v, i) => v + (end[i] - v) * u) as V3, look: base.look.map((v, i) => v + (endL[i] - v) * u) as V3, fov: 56 - 16 * u, roll: 0.02 * (1 - u) };
};
// 5: inside the iron: front on to the lattice of atoms, easing back as they spread
const S5 = (f: number): Shot => { const k = spreadAt(T(f)); return { pos: add(ATOMS, [0, 2.2, 7.2 + 2.4 * k]), look: add(ATOMS, [0, 2.15, 0]), fov: 52, roll: 0.0 }; };
// 6a: the end of the girder, a magnifier on the tiny growth; 6b: the whole tower, tilting up from the feet to the top
const S6a = (f: number) => dolly(add(BEAM, [BEAM_L / 2 + 1.2, 1.9, 4.4]), add(BEAM, [BEAM_L / 2 + 0.5, 1.35, 0]), pushK(f, fs(6), 0.003), { fov: 50, roll: -0.02 });
const S6b = (f: number): Shot => { const u = glide((T(f) - STACK_T) / (ADDS_T - STACK_T + 0.6)), dr = Math.max(0, T(f) - ADDS_T - 0.2); return { pos: [0, 2 + 60 * u + 6 * dr, 470 - 14 * dr], look: [0, 30 + 230 * u + 6 * dr, 0], fov: 50, roll: 0.012 * dr }; };
// 7: the top of the tower: the tape measure fixed beside it, the deck climbing past the marks
const S7 = (f: number) => dolly([30, 284, 92], [-3, 290, 0], pushK(f, fs(7), 0.0008), { fov: 40, roll: 0.02 });
// 8: close on the measurer (the camera rides with the swaying top)
const S8 = (f: number): Shot => {
  const d = defAt(8, T(f)), [x, y] = towerXY(279.2, d, 2.4);
  return dolly([x + 2.6, y + 2.1, 7.3 + 6.4], [x + 0.2, y + 1.9, 6.0], pushK(f, fs(8), 0.003), { fov: 48, roll: -0.02 });
};
// 9: the time-lapse: the whole tower, the sun crossing the sky behind it
const S9 = (f: number) => dolly([0, 45, 640], [0, 165, 0], pushK(f, fs(9), 0.0006), { fov: 42, roll: 0.0 });
// 10: Gustave Eiffel and his engineers on the Champ de Mars, the whole tower behind them (same grammar as the hook)
export const EIF_Z = 414.5;
const S10 = (f: number): Shot => ({ pos: [0, 0.85, 420], look: [0, 100, 0], fov: 60 - 0.9 * Math.max(0, T(f) - T0(10)), roll: 0.02 });
// 11: the chain bridge, broadside from the bank; 12: close on the expansion gap
const S11 = (f: number) => dolly(add(BRIDGE, [92, 15, 4]), add(BRIDGE, [0, 9.5, 0]), pushK(f, fs(11), 0.0025), { fov: 48, roll: 0.02 });
const S12 = (f: number) => dolly(add(BRIDGE, [1.6, DECK_Y + 4.0, 5.6]), add(BRIDGE, [-0.4, DECK_Y + 0.5, -0.3]), pushK(f, fs(12), 0.0025), { fov: 54, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: SH }], 2: [{ f: 0, s: SH }], 3: [{ f: fs(3), s: S3 }], 4: [{ f: fs(4), s: S4 }], 5: [{ f: fs(5), s: S5 }],
  6: [{ f: fs(6), s: S6a }, { f: CUT6B, cut: true, s: S6b }], 7: [{ f: fs(7), s: S7 }], 8: [{ f: fs(8), s: S8 }], 9: [{ f: fs(9), s: S9 }],
  10: [{ f: fs(10), s: S10 }], 11: [{ f: fs(11), s: S11 }], 12: [{ f: fs(12), s: S12 }],
};
/** camera of shot id at frame f (ids 13/14 replay 1/2 at negative time) */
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
  { f: 0, cInf: 2, focus: () => [0, 1.4, HOOK_GUY_Z] },
  { f: fs(3), cInf: 6 }, { f: fs(4), cInf: 9 }, { f: fs(5), cInf: 4 }, { f: fs(6), cInf: 9 }, { f: CUT6B, cInf: 0 },
  { f: fs(7), cInf: 3 }, { f: fs(8), cInf: 10 }, { f: fs(9), cInf: 0 }, { f: fs(10), cInf: 2, focus: () => [0, 1.4, EIF_Z] },
  { f: fs(11), cInf: 3 }, { f: fs(12), cInf: 10 }, { f: fs(13), cInf: 2, focus: () => [0, 1.4, HOOK_GUY_Z] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
