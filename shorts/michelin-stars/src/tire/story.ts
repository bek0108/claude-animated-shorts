// Timeline of "The Tire Company Behind the Michelin Star". Shots cut on the voice words (timing.ts, from voice/words.json)
// at the reference's pace (a cut every ~2-3 s), framed close on the characters like the reference: medium close-ups
// at eye level, the world thrown soft behind them, quick push-ins and pull-backs, one big reveal (the hook's tyre
// mountain). Everything is a pure function of (shot id, frame). The last line ("Because the most famous award for
// chefs...") cuts back to the opening shot (shot 21 = shot 1 replayed at negative time), so the end flows into frame 0.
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
/** outdoors: the 1900 town street runs along x (cobbles z -4..4); the tyre shop's front is at z = -6.5, x -4..4.
 *  East of x = 52 the street becomes a country road lined with poplars; the 1926 auberge stands at x = 420 north of it. */
export const STREET: V3 = [0, 0, 0];
export const SHOPFRONT_Z = -6.5;
export const ROAD_Z = 0;
export const INN_X = 420, INN_FRONT_Z = -10;
/** indoors: the modern kitchen (the chef stands at its origin facing +z, the tyre mountain rises behind from z = -4),
 *  the tyre shop's interior (counter along x, front face at z = -0.6; the brothers stand behind it at z = -1.4),
 *  the auberge's dining room (the inspector's table at its origin) */
export const KITCHEN: V3 = [3000, 0, 0];
export const SHOP: V3 = [3200, 0, 0];
export const INN: V3 = [3400, 0, 0];
export const COUNTER_Z = -0.6, COUNTER_Y = 1.02, BEHIND_Z = -1.45;

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  hook: the chef holds up his star; pull back: a mountain of tyres behind him
  La(2),                     // 2  1900: the town street, down onto the two brothers at their shop door
  wt(2, "sold"),             // 3  in the shop: stacking tyres, rolling one across
  La(3),                     // 4  "Problem:" the brothers behind the counter, a shrug
  wt(3, "cars"),             // 5  the street: one lonely car putters past
  La(4),                     // 6  nobody needs tyres: slumped on the counter
  La(5),                     // 7  the idea: a free red guidebook held up
  wt(5, "full"),             // 8  the open book: icons pop off the pages (fuel, garage, hotel, restaurant)
  La(6),                     // 9  handing out the books; the cars drive off
  wt(6, "the", 1),           // 10 the wheel on the country road: the tread wears smooth
  wt(6, "and"),              // 11 back at the shop: a new tyre, the register rings
  La(7),                     // 12 a queue outside, a pile of books, 35,000
  La(8),                     // 13 1926: the secret inspector sneaks to the auberge
  La(9),                     // 14 he tastes the soup
  wt(9, "awarded") - 0.2,    // 15 under the table he draws a star in his notebook
  wt(9, "stars") - 0.1,      // 16 a star bursts over the auberge
  La(10),                    // 17 the road: a line of cars to the auberge
  wt(10, "and"),             // 18 the brothers (older) in their busy shop: ring, ring
  La(11),                    // 19 today: a chef wins a star, the cooks cheer
  wt(11, "theyre"),          // 20 the chef with the star; a tyre rolls in beside him
  La(12),                    // 21 back to the opening shot (loop)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const IN = new Set([1, 3, 4, 6, 7, 8, 11, 14, 15, 18, 19, 20]);
const LIGHT: LightName[] = CUT_T.map((_, i) => (IN.has(i + 1) ? "inside" : "day"));
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT[i], what: "" }));
export const alias = (id: number): { id: number; df: number } => (id === 21 ? { id: 1, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = {};
export const whiteAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;

// ---------------- story state ----------------
/** 1: the chef shows the star; the pull-back starts on "invented", he glances back at the tyres on "tire" */
export const PULL_T0 = wt(1, "invented") - 0.25, PULL_T1 = wt(1, "company") + 0.55, GLANCE_T = wt(1, "tire") - 0.05;
/** 5: the lonely car passes the shop (x along the street) */
export const LONE_T0 = T0(5) - 0.6;
export const loneX = (t: number) => -13.5 + 7 * (t - LONE_T0 - 0.6);
/** 7: the idea (bulb) on "made", the book up on "free" */
export const BULB_T = wt(5, "made") - 0.15, BOOKUP_T = wt(5, "free") - 0.1;
/** 8: the icons pop on their words */
export const ICON_T = [wt(5, "gas"), wt(5, "garages"), wt(5, "hotels"), wt(5, "restaurants")].map((t) => t - 0.08);
/** 9: the cars pull away on "drove" */
export const DRIVE_T = wt(6, "drove") - 0.2;
/** 10: the tyre wears from new to bald over the shot */
export const wearAt = (t: number) => clamp01((t - T0(10) - 0.15) / (T1(10) - T0(10) - 0.35));
/** 11: the register rings on "bought" */
export const RING_T = wt(6, "bought") - 0.05;
/** 12: the counter climbs to 35,000 from "gave" to "copies" */
export const COPY_T0 = wt(7, "gave"), COPY_T1 = wt(7, "copies") + 0.2;
export const copiesAt = (t: number) => Math.round(35000 * easeOut(clamp01((t - COPY_T0) / (COPY_T1 - COPY_T0))));
/** 13: the inspector's walk to the door */
export const SNEAK_T0 = T0(13);
/** 14: the taste: spoon up, eyes wide on "1926" */
export const TASTE_T = wt(9, "1926") + 0.25;
/** 15: the star drawn in the notebook */
export const DRAW_T0 = T0(15) + 0.15, DRAW_T1 = T1(15) - 0.1;
/** 16: the star bursts over the auberge on "stars" */
export const STAR_T = wt(9, "stars");
/** 17: the queue of cars creeping forward */
export const QUEUE_T0 = T0(17);
/** 18: the register rings on "tires" */
export const RING2_T = wt(10, "tires") - 0.1;
/** 19: the star lands in the chef's hands on "star", the cooks cheer */
export const WIN_T = wt(11, "star") - 0.15;
/** 20: the pull-back to the tyre mountain on "tire" */
export const ROLL_T = wt(11, "tire") - 0.35;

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

// ---------------- cars ----------------
/** 9: two voiturettes at the kerb, pulling away east one after the other */
export const carAway = (k: number, t: number) => { const t0 = DRIVE_T + k * 0.45, u = Math.max(0, t - t0); return { x: (k ? 4.6 : -1.4) + 1.6 * u * u + 0.4 * u, z: -2.6 + (k ? 0 : 0.1) }; };
/** 10: the car on the country road (x increases) */
export const ROAD_CAR_X0 = 160, ROAD_V = 9;
export const roadCarX = (t: number) => ROAD_CAR_X0 + ROAD_V * (t - T0(10));
/** 17: the queue: car k creeps toward the auberge */
export const queueX = (k: number, t: number) => INN_X - 6 - k * 5.4 + 0.9 * smooth((t - QUEUE_T0 - 0.3 - k * 0.15) / 1.2);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
const full = (s: Shot): Cam => ({ fov: 38, roll: 0, ...s });
const T = (f: number) => f / FPS;
const st = (id: number, f: number) => T(f) - T0(id);       // seconds into shot id
const sd = (id: number) => T1(id) - T0(id);                 // shot length
/** a slow push from p0 to p1 over the shot (keeps every hold alive) */
const push = (id: number, f: number, p0: V3, p1: V3, l0: V3, l1: V3, fov = 38, roll = 0): Shot => {
  const u = glide(st(id, f) / sd(id)) * 0.85 + 0.15 * clamp01(st(id, f) / sd(id));
  return { pos: mix3(p0, p1, u), look: mix3(l0, l1, u), fov, roll };
};
const K = KITCHEN, Sh = SHOP, I = INN;

const CAMS: Record<number, (f: number) => Shot> = {
  // 1: close on the chef and his star (eye level, a touch low), then the big pull-back + crane up on "invented"
  1: (f) => {
    const t = T(f), u = glide((t - PULL_T0) / (PULL_T1 - PULL_T0)), drift = 0.04 * Math.min(t, PULL_T0);
    const p0: V3 = add(K, [0.32 - drift, 1.5, 2.15 - drift]), l0: V3 = add(K, [0.2, 1.42, 0]);
    const p1: V3 = add(K, [0.8, 2.0, 12.5]), l1: V3 = add(K, [0, 2.65, -2]);
    return { pos: mix3(p0, p1, u), look: mix3(l0, l1, u), fov: 34 + 10 * u, roll: 0.02 * (1 - u) };
  },
  // 2: high over the 1900 street, craning down onto the brothers at their shop door
  2: (f) => { const u = glide(st(2, f) / 2.2); return { pos: mix3([-9, 11, 17], [1.4, 1.55, 1.6], u), look: mix3([-1, 7, -6], [0.1, 1.9, -6.2], u), fov: 42 }; },
  // 3: the shop: the brothers among the tyres (medium wide)
  3: (f) => push(3, f, add(Sh, [-0.4, 1.5, 3.6]), add(Sh, [-0.25, 1.5, 3.1]), add(Sh, [-0.2, 1.3, -1.0]), add(Sh, [-0.15, 1.32, -1.0]), 44),
  // 4: two-shot over the counter, pushing in
  4: (f) => push(4, f, add(Sh, [0.1, 1.5, 2.5]), add(Sh, [0.05, 1.5, 2.0]), add(Sh, [0.03, 1.38, BEHIND_Z]), add(Sh, [0.03, 1.4, BEHIND_Z]), 40),
  // 5: the street, low across the cobbles: the lonely car passes between us and the shop
  5: (f) => { const t = T(f); return { pos: [5.2 - 0.25 * (t - T0(5)), 1.35, 5.4], look: [-0.6, 1.35, -5.0], fov: 44, roll: 0.01 }; },
  // 6: slumped at the counter (a slow push)
  6: (f) => push(6, f, add(Sh, [-0.1, 1.45, 2.6]), add(Sh, [-0.05, 1.42, 2.0]), add(Sh, [0.0, 1.3, BEHIND_Z]), add(Sh, [0.0, 1.32, BEHIND_Z]), 40),
  // 7: the idea: close on the brother with the book, a quick punch-in on "free"
  7: (f) => { const t = T(f), u = glide((t - BOOKUP_T) / 0.35); return { pos: mix3(add(Sh, [0.05, 1.5, 2.6]), add(Sh, [-0.2, 1.5, 1.9]), u), look: mix3(add(Sh, [0.05, 1.42, BEHIND_Z]), add(Sh, [-0.25, 1.45, BEHIND_Z]), u), fov: 40 }; },
  // 8: over the open book on the counter (looking down)
  8: (f) => {
    // over the open book; on "hotels" a cut to a lower three-quarter angle across the pages
    if (T(f) < wt(5, "hotels") - 0.12) return push(8, f, add(Sh, [-0.75, 1.72, 0.35]), add(Sh, [-0.78, 1.6, 0.18]), add(Sh, [-0.8, COUNTER_Y, -0.85]), add(Sh, [-0.8, COUNTER_Y + 0.02, -0.85]), 38);
    const u = glide((T(f) - wt(5, "hotels")) / 2.2);
    return { pos: mix3(add(Sh, [-0.05, 1.32, 0.05]), add(Sh, [-0.2, 1.3, -0.05]), u), look: mix3(add(Sh, [-0.82, COUNTER_Y + 0.08, -0.85]), add(Sh, [-0.84, COUNTER_Y + 0.1, -0.85]), u), fov: 38 };
  },
  // 9: on the pavement: books handed into the cars, which pull away
  9: (f) => push(9, f, [-5.4, 1.45, 2.8], [-4.6, 1.5, 2.4], [0.6, 1.25, -3.6], [1.4, 1.2, -3.4], 42),
  // 10: tracking the rear wheel down the country road
  10: (f) => { const x = roadCarX(T(f)); return { pos: [x - 2.5, 0.48, ROAD_Z + 1.05], look: [x - 0.78, 0.34, ROAD_Z + 0.68], fov: 38, roll: 0.006 * Math.sin(T(f) * 7) }; },
  // 11: the shop counter, the register
  11: (f) => push(11, f, add(Sh, [0.55, 1.5, 3.0]), add(Sh, [0.5, 1.5, 2.5]), add(Sh, [0.45, 1.3, BEHIND_Z]), add(Sh, [0.45, 1.32, BEHIND_Z]), 42),
  // 12: the queue outside the shop, the pile of books
  12: (f) => push(12, f, [10.5, 1.55, -1.9], [9.8, 1.55, -2.1], [1.2, 1.4, -5.6], [1.2, 1.4, -5.6], 40),
  // 13: the auberge: following the inspector along the terrace to the door
  13: (f) => { const t = st(13, f), x = INN_X - 7 + 1.7 * Math.min(t, 3.0); return { pos: [x - 0.8, 1.55, INN_FRONT_Z + 4.6], look: [x + 0.6, 1.35, INN_FRONT_Z + 1.1], fov: 40 }; },
  // 14: close on the inspector at his table, the spoon at his lips
  14: (f) => push(14, f, add(I, [0.12, 1.3, 1.9]), add(I, [0.08, 1.3, 1.55]), add(I, [0.0, 1.22, -0.3]), add(I, [0.0, 1.24, -0.3]), 38),
  // 15: under the tablecloth: the notebook on his knee
  15: (f) => push(15, f, add(I, [0.35, 1.05, 1.75]), add(I, [0.3, 1.02, 1.5]), add(I, [0.02, 0.82, 0.2]), add(I, [0.02, 0.82, 0.2]), 38),
  // 16: the auberge front, the star bursting over the sign (low angle)
  16: (f) => push(16, f, [INN_X - 2.2, 1.3, INN_FRONT_Z + 11.5], [INN_X - 1.8, 1.35, INN_FRONT_Z + 10.6], [INN_X, 3.2, INN_FRONT_Z], [INN_X, 3.35, INN_FRONT_Z], 44),
  // 17: the road: the queue of cars up to the auberge (high, looking along the line)
  17: (f) => push(17, f, [INN_X - 34, 5.5, ROAD_Z + 9], [INN_X - 31, 5.2, ROAD_Z + 8.5], [INN_X - 6, 1.6, ROAD_Z - 4], [INN_X - 5, 1.6, ROAD_Z - 4], 42),
  // 18: the busy shop, 1926 (the same counter, wider)
  18: (f) => push(18, f, add(Sh, [0.3, 1.6, 4.6]), add(Sh, [0.25, 1.6, 4.0]), add(Sh, [0.1, 1.3, -1.0]), add(Sh, [0.1, 1.32, -1.0]), 44),
  // 19: today: the chef among his cooks (medium), the tyre mountain soft behind
  19: (f) => push(19, f, add(K, [0.15, 1.5, 4.4]), add(K, [0.1, 1.5, 3.8]), add(K, [0.0, 1.38, 0]), add(K, [0.0, 1.4, 0]), 42),
  // 20: close on the chef and his star; a tyre rolls in from the right
  20: (f) => {
    // close on the chef and his star, then on "tire" the same big pull-back as the hook: the tyre mountain again
    const t = T(f), u = glide((t - ROLL_T) / 1.0);
    const p0: V3 = add(K, [0.4, 1.45, 2.8 - 0.1 * Math.min(1, st(20, f))]), l0: V3 = add(K, [0.3, 1.32, 0]);
    const p1: V3 = add(K, [-0.6, 2.0, 12.0]), l1: V3 = add(K, [0, 2.65, -2]);
    return { pos: mix3(p0, p1, u), look: mix3(l0, l1, u), fov: 40 + 4 * u, roll: 0 };
  },
};
export const camAt = (id0: number, f0: number): Cam => { const a = alias(id0); return full(CAMS[a.id](f0 + a.df)); };
export const segAt = (id: number, f: number): [number, number] => {
  const al = alias(id), s = SHOTS[al.id - 1];
  void f;
  return al.df ? [-1e6, 1e6] : [s.a, s.b];
};

// ---------------- lens ----------------
/** depth of field per shot (cInf = blur of infinity in px at 1080p): the reference throws backgrounds soft */
const DOF_SHOT: Record<number, number> = { 1: 7, 2: 2, 3: 5, 4: 8, 5: 3, 6: 8, 7: 9, 8: 9, 9: 4, 10: 5, 11: 8, 12: 4, 13: 5, 14: 9, 15: 10, 16: 3, 17: 2, 18: 5, 19: 6, 20: 7 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1], id = alias(s.id).id;
  let c = DOF_SHOT[id] ?? 4;
  if (id === 1) { const t = T(f + alias(s.id).df), u = glide((t - PULL_T0) / (PULL_T1 - PULL_T0)); c = 7 - 5 * u; }
  if (id === 20) { const u = glide((T(f) - ROLL_T) / 1.0); c = 7 - 5 * u; }
  return { cInf: c, focus: undefined as ((f: number) => V3) | undefined };
};
