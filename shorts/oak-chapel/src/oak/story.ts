// Timeline of "Private Wojtek" (the soldier bear). Shots cut on the voice words (timing.ts, from voice/words.json).
// Sets, each far from the others: the desert army camp (tents, trucks, the line-up), the mountain road in Iran, the desert
// road for the truck ride, the port (the ship, the gangway, the sign), the hillside supply line at Monte Cassino (distant
// smoke and flashes only), the badge plate, the Scottish zoo. Everything is a pure function of (shot id, frame). The
// opening is a slow pan down the line-up stopping on the saluting bear; the last shot is the same pan, ending one frame
// before the first, so the loop is seamless.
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
/** the camp: the line-up along x at z 0 (soldiers every LINE_DX from LINE_X0, the bear last), tents behind, trucks */
export const LINE_DX = 0.9, LINE_N = 13, LINE_X0 = -10.8, BEAR_X = LINE_X0 + LINE_N * LINE_DX + 0.15;
export const IRAN: V3 = [2000, 0, 0];
export const ROAD: V3 = [4000, 0, 0];
export const PORT: V3 = [6000, 0, 0];
export const CASSINO: V3 = [8000, 0, 0];
export const BADGE: V3 = [9000, 20, 0];
export const ZOO: V3 = [10000, 0, 0];
/** the port: the quay edge at z = -2, the ship beyond; the gangway rises from (RAMP_X0, quay) east to the deck */
export const RAMP_X0 = PORT[0] + 0.5, RAMP_X1 = PORT[0] + 4.3, DECK_Y = 2.2, RAMP_Z = PORT[2] - 1.6;
/** Monte Cassino: the crate stack, the line of men, the truck */
export const STACK: V3 = [CASSINO[0] - 2.4, 0, CASSINO[2] - 0.4], LORRY: V3 = [CASSINO[0] + 5.4, 0, CASSINO[2] - 1.8];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                        // 1  the line-up: a slow pan down the row of soldiers, stopping on the bear saluting
  La(2),                    // 2  1942, Iran: soldiers marching along a mountain road past a parked truck
  wt(2, "met"),             // 3  a boy holds up a tiny bear cub
  wt(2, "they"),            // 4  a soldier hands him tins; the cub goes into the soldier's arms
  wt(2, "named"),           // 5  "...named the cub Wojtek": the cub snuggles in
  La(3),                    // 6  growing up: the cub sits among the soldiers and grows
  wt(3, "wrestled"),        // 7  wrestling a laughing soldier
  wt(3, "rode"),            // 8  riding in the passenger seat of a truck
  wt(3, "copied"),          // 9  copying a soldier's stretches
  wt(3, "he", 1),           // 10 "He even learned to salute"
  La(4),                    // 11 the port: the ship, men filing to the gangway
  wt(4, "one"),             // 12 the officer points at the NO ANIMALS sign
  wt(4, "so"),              // 13 the soldiers huddle; the bear peeks in
  wt(4, "they"),            // 14 the papers: the officer stamps them
  wt(4, "private"),         // 15 the bear walks up the gangway, proud
  wt(5, "at"),              // 16 Monte Cassino: the hillside, smoke and flashes far off
  wt(5, "his"),             // 17 the line of men passing ammunition crates to the guns
  wt(5, "wojtek"),          // 18 the bear watches, head on one side
  wt(5, "then"),            // 19 he walks over, lifts a crate and carries it; the men stop and stare
  La(6),                    // 20 promoted: a corporal's stripes pinned on
  wt(6, "and"),             // 21 the badge: a bear carrying a shell
  La(7),                    // 22 the Scottish zoo: an old soldier waves through the railings; the bear salutes back
  wt(7, "because"),         // 23 the opening pan again, ending on the first frame
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = { 11: "day", 12: "day", 13: "day", 14: "day", 15: "day", 22: "winter" };
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "summer", what: "" }));
export const alias = (id: number): { id: number; df: number } => ({ id, df: 0 });
export const XFADE: Record<number, number> = {};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const TEND = TOTAL / FPS;
export const CUTS = B;
export const whiteAt = (_f: number) => 0;
export const darkAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- the pan (shots 1, 23) ----------------
/** pan time: shot 1 from 0; shot 23 counts up to 0 at the very end. Before 0 the camera glides at PAN_V; from 0 it
 *  eases (Hermite, matching that speed) to a stop on the bear at PAN_T, then a slow push in. */
export const PAN_V = 1.3, PAN_T = 5.6, PAN_X0 = -6.3, PAN_X1 = BEAR_X - 0.1;
export const panW = (id: number, t: number) => (id === 23 ? t - TEND : t);
export const panX = (w: number) => {
  if (w <= 0) return PAN_X0 + PAN_V * w;
  if (w >= PAN_T) return PAN_X1;
  const u = w / PAN_T, m0 = PAN_V * PAN_T;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * PAN_X0 + (u ** 3 - 2 * u ** 2 + u) * m0 + (-2 * u ** 3 + 3 * u ** 2) * PAN_X1;
};

// ---------------- moving things ----------------
export type Pose = { pos: V3; yaw: number; tilt: number; roll: number; on: boolean };
/** shot 8: the truck driving east along the desert road */
export const truckX = (t: number) => ROAD[0] - 3 + 4.2 * (t - T0(8));
/** the bear's size while growing up (shot 6), as a card scale */
export const growAt = (t: number) => 0.38 + 0.77 * smooth((t - T0(6) - 0.2) / 1.2);
/** the gangway walk (shot 15): x along the ramp, y on it */
export const rampAt = (t: number) => { const u = clamp01((t - T0(15) - 0.1) / 2.0), x = RAMP_X0 - 0.4 + (RAMP_X1 - RAMP_X0 + 0.2) * u; return { x, y: clamp01((x - RAMP_X0) / (RAMP_X1 - RAMP_X0)) * DECK_Y, moving: u > 0 && u < 1 }; };
/** shot 19: the bear walks to the stack, lifts a crate, carries it to the truck */
export const BEAR19 = (t: number) => {
  const u = t - T0(19);
  if (u < 0.7) return { p: mix3([CASSINO[0] - 0.6, 0, CASSINO[2] + 0.9], [STACK[0] + 0.7, 0, STACK[2] + 0.6], smooth(u / 0.7)), carry: false, walk: true };
  if (u < 1.2) return { p: [STACK[0] + 0.7, 0, STACK[2] + 0.6] as V3, carry: u > 0.95, walk: false };
  return { p: mix3([STACK[0] + 0.7, 0, STACK[2] + 0.6], [LORRY[0] - 2.9, 0, LORRY[2] + 2.6], smooth((u - 1.2) / 1.8)), carry: true, walk: u < 3.0 };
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
const A = (b: V3, d: V3): V3 => add(b, d);
/** the pan down the line: just in front, a touch high, looking along the row; at the end a slow push in on the bear */
const pan = (w: number): Shot => {
  const x = panX(w), k = smooth((w - PAN_T) / 1.6);
  return { pos: [x + 0.15 - 0.1 * k, 1.62 - 0.05 * k, 3.4 - 0.75 * k], look: [x - 0.1, 1.28 + 0.12 * k, 0], fov: 40 };
};
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => pan(panW(1, T(f))),
  // 2: the mountain road, the column marching past the parked truck
  2: (f) => push(2, f, A(IRAN, [-1.5, 1.7, 7.5]), A(IRAN, [-0.8, 1.6, 6.8]), A(IRAN, [-0.5, 1.4, 0]), A(IRAN, [0.2, 1.4, 0]), 46),
  // 3-5: the boy with the cub, the trade, the cub snuggling
  3: (f) => push(3, f, A(IRAN, [0.1, 1.1, 2.4]), A(IRAN, [0.05, 1.05, 2.0]), A(IRAN, [0.0, 0.95, 0.2]), A(IRAN, [0.0, 0.95, 0.2]), 40),
  4: (f) => push(4, f, A(IRAN, [0.55, 1.35, 3.4]), A(IRAN, [0.5, 1.3, 3.1]), A(IRAN, [0.45, 1.0, 0.2]), A(IRAN, [0.5, 1.0, 0.2]), 42),
  5: (f) => push(5, f, A(IRAN, [0.95, 1.2, 2.9]), A(IRAN, [0.95, 1.18, 2.6]), A(IRAN, [0.9, 1.05, 0.3]), A(IRAN, [0.9, 1.05, 0.3]), 40),
  // 6-7, 9-10: the camp
  6: (f) => push(6, f, [12.0, 1.55, 5.0], [12.0, 1.5, 4.6], [12.0, 1.0, 0.6], [12.0, 1.1, 0.6], 46),
  7: (f) => push(7, f, [16.4, 1.5, 4.0], [16.2, 1.45, 3.6], [16.0, 1.0, 0.5], [16.0, 1.05, 0.5], 44),
  // 8: tracking the truck along the road from its passenger side
  8: (f) => { const x = truckX(T(f)); return { pos: [x + 1.5, 1.65, ROAD[2] - 3.6], look: [x + 1.2, 1.45, ROAD[2]], fov: 42 }; },
  9: (f) => push(9, f, [20.2, 1.5, 4.0], [20.1, 1.48, 3.6], [20.0, 1.2, 0.3], [20.0, 1.2, 0.3], 44),
  10: (f) => push(10, f, [20.15, 1.55, 3.9], [20.1, 1.55, 3.5], [20.15, 1.45, 0.3], [20.15, 1.5, 0.3], 44),
  // 11-15: the port
  11: (f) => push(11, f, A(PORT, [-3.6, 2.6, 8.6]), A(PORT, [-3.2, 2.5, 8.0]), A(PORT, [-1.8, 1.3, -1.0]), A(PORT, [-1.4, 1.3, -1.0]), 48),
  12: (f) => push(12, f, A(PORT, [-1.1, 1.5, 4.3]), A(PORT, [-1.1, 1.5, 4.0]), A(PORT, [-1.0, 1.25, -0.2]), A(PORT, [-1.0, 1.25, -0.2]), 50),
  13: (f) => push(13, f, A(PORT, [-3.5, 1.55, 3.5]), A(PORT, [-3.5, 1.5, 3.2]), A(PORT, [-3.5, 1.2, 0.0]), A(PORT, [-3.5, 1.2, 0.0]), 44),
  14: (f) => push(14, f, A(PORT, [-0.9, 1.6, 3.4]), A(PORT, [-0.95, 1.55, 3.1]), A(PORT, [-0.95, 1.0, -0.2]), A(PORT, [-0.95, 0.98, -0.2]), 48),
  15: (f) => { const r = rampAt(T(f)); return { pos: [r.x - 0.6, 1.6 + r.y * 0.7, PORT[2] + 4.6], look: [r.x + 0.4, 1.0 + r.y * 0.9, RAMP_Z], fov: 46 }; },
  // 16-19: Monte Cassino
  16: (f) => push(16, f, A(CASSINO, [-1.0, 2.6, 7.5]), A(CASSINO, [-0.6, 2.5, 6.8]), A(CASSINO, [-3.0, 13.5, -40]), A(CASSINO, [-3.0, 12.5, -40]), 44),
  17: (f) => push(17, f, A(CASSINO, [-1.2, 1.6, 4.8]), A(CASSINO, [-0.6, 1.55, 4.5]), A(CASSINO, [-0.8, 1.1, -0.2]), A(CASSINO, [-0.2, 1.1, -0.2]), 46),
  18: (f) => push(18, f, A(CASSINO, [-0.4, 1.6, 4.6]), A(CASSINO, [-0.45, 1.6, 4.2]), A(CASSINO, [-0.6, 1.4, 0.9]), A(CASSINO, [-0.6, 1.45, 0.9]), 42),
  19: (f) => { const b = BEAR19(T(f)).p; return { pos: [b[0] + 0.3, 1.7, b[2] + 4.6], look: [b[0] + 0.2, 1.15, b[2] - 0.6], fov: 48 }; },
  // 20: the camp again: the stripes pinned on
  20: (f) => push(20, f, [24.0, 1.6, 4.0], [24.0, 1.6, 3.6], [24.0, 1.4, 0.3], [24.0, 1.45, 0.3], 46),
  // 21: the badge, a push in
  21: (f) => push(21, f, A(BADGE, [0, 0, 14]), A(BADGE, [0, 0, 11]), BADGE, BADGE, 40),
  // 22: the zoo, from outside the railings
  22: (f) => push(22, f, A(ZOO, [0.6, 1.6, 4.6]), A(ZOO, [0.5, 1.6, 4.2]), A(ZOO, [0.0, 1.3, -0.6]), A(ZOO, [0.0, 1.35, -0.6]), 44),
  23: (f) => pan(panW(23, T(f))),
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 1: 5, 23: 5, 3: 6, 4: 5, 5: 7, 6: 4, 7: 4, 10: 5, 12: 5, 13: 5, 14: 6, 18: 6, 19: 3, 20: 5, 22: 5 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus: undefined as ((f: number) => V3) | undefined };
};
