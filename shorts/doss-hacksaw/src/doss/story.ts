// Timeline of "The Medic Who Never Carried a Gun" (Desmond Doss, Hacksaw Ridge). Shots cut on the voice words (timing.ts,
// from voice/words.json) at the reference's pace (a cut every ~2-3 s), framed close on the characters, the world soft
// behind them. Everything is a pure function of (shot id, frame). The hook ends on a freeze frame (shot 4 holds one
// instant of the battle while the camera creeps in); the last line ("In the middle of this battle...") cuts back to
// the opening shot (shot 23 = shot 1 replayed at negative time), so the end flows into frame 0.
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
/** outdoors: the top of the escarpment (plateau at y = 0 for z < 0; the cliff edge runs along x at z = 0), the cliff
 *  face drops to the base at y = -22 (z > ~1.5). The Americans hold a line of rocks at z ~ -12, the enemy is far off
 *  toward -z. Cargo nets hang down the face at x = -9, 0, 9. */
export const RIDGE: V3 = [0, 0, 0];
export const CLIFF_H = 22, BASE_Y = -22, EDGE_Z = 0;
export const ROCKS: [number, number, number][] = [[-7.0, -12.2, 1.0], [-4.3, -11.9, 1.05], [3.6, -12.6, 1.1], [6.6, -11.2, 0.95], [8.6, -12.4, 1.0], [-3.4, -21.5, 0.7], [5.0, -22, 0.8]];
/** the cliff face's distance out from the edge at height y (0 at the top, leaning out to ~2 m at the foot) */
export const faceZ = (y: number) => { const u = clamp01((y + CLIFF_H) / CLIFF_H); return 0.05 + (1 - u) * (1.4 + 0.6 * Math.sin(y * 0.55)); };
export const NETS_X = [-9, 0, 9];
/** indoors-ish sets far away: the training camp (Doss at its origin, barracks behind), the White House lawn */
export const CAMP: V3 = [3000, 0, 0];
export const LAWN: V3 = [3300, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                         // 1  the battle: a push through the smoke past soldiers firing from the rocks to the medic
  wt(1, "one"),              // 2  he runs out toward the gunfire
  wt(1, "saved"),            // 3  he drags a wounded man back behind a rock, bullets kicking up dirt
  wt(1, "men") + 0.25,       // 4  FREEZE on his face (silence)
  La(2),                     // 5  training camp: "His name was Desmond Doss"
  La(3),                     // 6  his faith (the Bible)
  wt(3, "he"),               // 7  a rifle held out to him: he refuses
  wt(3, "so"),               // 8  the medic: helmet with the red cross, the bag
  La(4),                     // 9  the others laugh and point: COWARD
  La(5),                     // 10 1945: the giant cliff on Okinawa
  wt(5, "called"),           // 11 men climbing the cargo nets
  La(6),                     // 12 the enemy hits back: explosions on top
  wt(6, "and"),              // 13 the soldiers scramble back down the nets
  La(7),                     // 14 the wounded left up top in the smoke
  La(8),                     // 15 tilt up the cliff: Doss stayed
  La(9),                     // 16 under fire he drags them to the edge
  wt(9, "tied"),             // 17 his hands tie the rope
  wt(9, "and"),              // 18 a man lowered down the cliff, caught below
  La(10),                    // 19 again and again: the count climbs, he keeps going
  La(11),                    // 20 75 men: the base full of rescued, Doss on top at dusk
  La(12),                    // 21 the President puts the Medal of Honor round his neck
  wt(12, "without"),         // 22 the men who mocked him clap
  La(13),                    // 23 back to the opening battle shot (loop)
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = {};
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "day", what: "" }));
export const FREEZE_ID = 4;
export const alias = (id: number): { id: number; df: number } => (id === 23 ? { id: 1, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = {};
/** a white pop as the freeze lands */
export const whiteAt = (f: number) => { const a = B[3], d = f - a; return d >= 0 && d < 8 ? 0.55 * (1 - d / 8) : 0; };
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return [{ id: s.id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;
/** the frozen instant of the hook (the cast + effects hold this time through shot 4) */
export const FREEZE_T = T0(4) - 0.03;

// ---------------- story state ----------------
/** the hook: Doss runs from behind the rocks to the wounded man, then drags him back (x, z on the plateau) */
export const RUN_T0 = T0(2) - 0.15, GRAB_T = T0(3) - 0.05, DRAG_T1 = T0(4) - 0.1;
export const DOSS_PATH: [number, number, number][] = [[-99, 2.0, -10.9], [RUN_T0, 2.0, -10.9], [RUN_T0 + 0.45, 2.0, -13.6], [GRAB_T - 0.15, -0.35, -19.0], [GRAB_T + 0.1, -0.35, -19.0], [DRAG_T1 - 0.5, 2.1, -13.4], [DRAG_T1, 2.1, -10.6]];
export const WOUNDED0: [number, number] = [-0.75, -19.6];
/** 7: the rifle offered on "he", refused on "refused" */
export const REFUSE_T = wt(3, "refused") - 0.1;
/** 8: the bag + helmet appear on "medic" */
export const MEDIC_T = wt(3, "medic") - 0.2;
/** 9: COWARD lands on "coward" */
export const COWARD_T = wt(4, "coward") - 0.1;
/** 11/13: climbing up the nets / scrambling down them (y along the face) */
export const climbY = (k: number, t: number) => BASE_Y + 0.3 + Math.max(0, (t - T0(11) + k * 0.6) * 2.6 + k * 2.2) % (CLIFF_H - 1);
export const downY = (k: number, t: number) => -1.2 - Math.max(0, ((t - T0(13)) * 3.6 + k * 2.8)) % (CLIFF_H - 1);
/** 15: the tilt up to the lone medic */
export const TILT_T0 = T0(15) + 0.15;
/** 16: dragging a man to the edge */
export const DRAG2_T0 = T0(16) + 0.1;
export const drag2Z = (t: number) => -5.6 + 3.8 * clamp01((t - DRAG2_T0) / (T1(16) - DRAG2_T0 - 0.2));
/** 17: the knot is tied over the shot */
export const knotAt = (t: number) => clamp01((t - T0(17) - 0.2) / (T1(17) - T0(17) - 0.5));
/** 18: the man lowered down the face (y of his feet) */
export const lowerY = (t: number) => -1.6 - (CLIFF_H - 2.2) * smooth((t - T0(18) + 0.1) / (T1(18) - T0(18) + 0.2));
/** 19-20: the count of men lowered */
export const COUNT_T0 = T0(19) + 0.1, COUNT_T1 = wt(11, "75") + 0.3;
export const countAt = (t: number) => t < T0(18) ? 0 : t < COUNT_T0 ? 1 : Math.min(75, 1 + Math.round(74 * clamp01((t - COUNT_T0) / (COUNT_T1 - COUNT_T0)) ** 1.6));
/** 21: the medal goes round his neck on "Honor" */
export const MEDAL_T = wt(12, "honor") - 0.3;
/** 22: the clapping */
export const CLAP_T = T0(22) + 0.1;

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
export const dossAt = (t: number) => along(DOSS_PATH, t);
const shake = (t: number, a: number): V3 => [a * Math.sin(t * 41), a * Math.sin(t * 53 + 1), a * 0.5 * Math.sin(t * 47 + 2)];
const C = CAMP, Lw = LAWN;

const CAMS: Record<number, (f: number) => Shot> = {
  // 1: a push through the smoke over the line of rocks to the medic crouched behind them
  1: (f) => { const t = Math.max(0, T(f)), u = glide(t / 1.9), j = shake(t, 0.03); return { pos: add(mix3([4.5, 2.6, -1.5], [2.3, 1.4, -8.2], u), j), look: mix3([0.0, 1.3, -14], [1.2, 1.1, -10.9], u), fov: 42, roll: 0.02 * Math.sin(t * 3) }; },
  // 2: low, tracking him as he runs out toward the gunfire
  2: (f) => { const d = dossAt(T(f)), j = shake(T(f), 0.04); return { pos: add([d.x + 1.6, 1.25, d.z - 3.6], j), look: [d.x + 0.2, 1.05, d.z + 1.0], fov: 46 }; },
  // 3: from the side as he drags the man back behind the rock
  3: (f) => { const d = dossAt(T(f)), j = shake(T(f), 0.035); return { pos: add([d.x - 5.0, 1.25, d.z - 0.75], j), look: [d.x, 0.7, d.z - 0.75], fov: 46 }; },
  // 4: FREEZE: close on his face (the camera creeps in over the frozen instant)
  4: (f) => { const d = dossAt(FREEZE_T); return push(4, f, [d.x + 0.35, 1.32, d.z + 1.9], [d.x + 0.28, 1.3, d.z + 1.45], [d.x, 1.24, d.z], [d.x, 1.24, d.z], 38); },
  // 5-9: the training camp
  5: (f) => push(5, f, add(C, [0.2, 1.45, 3.0]), add(C, [0.12, 1.42, 2.2]), add(C, [0, 1.3, 0]), add(C, [0, 1.3, 0]), 40),
  6: (f) => push(6, f, add(C, [-0.15, 1.38, 1.95]), add(C, [-0.1, 1.38, 1.6]), add(C, [0, 1.3, 0]), add(C, [0, 1.3, 0]), 38),
  7: (f) => push(7, f, add(C, [0.5, 1.45, 3.1]), add(C, [0.45, 1.45, 2.6]), add(C, [0.45, 1.3, 0]), add(C, [0.45, 1.3, 0]), 42),
  8: (f) => push(8, f, add(C, [0.1, 1.45, 3.0]), add(C, [0.08, 1.42, 2.2]), add(C, [0, 1.27, 0]), add(C, [0, 1.28, 0]), 40),
  9: (f) => push(9, f, add(C, [0.0, 1.5, 4.8]), add(C, [0.0, 1.5, 4.1]), add(C, [0, 1.45, 0]), add(C, [0, 1.45, 0]), 44),
  // 10: the escarpment from below, huge
  10: (f) => push(10, f, [-7, BASE_Y + 2.2, 44], [-6, BASE_Y + 2.0, 40], [0, -8.5, 0], [0, -8, 0], 46),
  // 11: men climbing the nets
  11: (f) => { const t = st(11, f), u = glide(t / sd(11)); return { pos: [7.5, BASE_Y + 6 + 3 * u, 16], look: [0.5, BASE_Y + 9 + 5 * u, 0.4], fov: 44 }; },
  // 12: the top: the counter-attack, explosions
  12: (f) => { const j = shake(T(f), 0.05); const s2 = push(12, f, [4.2, 1.7, -3.2], [3.6, 1.6, -4.4], [0, 1.4, -15], [0, 1.4, -15], 44); return { ...s2, pos: add(s2.pos, j) }; },
  // 13: the retreat down the nets, from below
  13: (f) => push(13, f, [-8, BASE_Y + 5, 15], [-7.2, BASE_Y + 5.5, 14], [0, -9, 0.4], [0, -9.5, 0.4], 46),
  // 14: the wounded left lying on top in the smoke
  14: (f) => push(14, f, [-1.6, 2.1, -3.6], [-1.2, 2.0, -4.4], [1.4, 0.3, -9.4], [1.6, 0.3, -9.4], 42),
  // 15: from the base, a tilt up the face to the lone medic standing on the edge
  15: (f) => { const u = glide((T(f) - TILT_T0) / 1.5); return { pos: mix3([1.2, BASE_Y + 1.6, 15], [1.0, -3.0, 7.5], u), look: mix3([0, BASE_Y + 5, 0], [0, 1.0, -0.7], u), fov: 44 }; },
  // 16: side on: he drags a man to the edge under fire
  16: (f) => { const j = shake(T(f), 0.025); const z = drag2Z(T(f)), s2: Shot = { pos: [5.6, 1.25, z - 0.9], look: [0, 0.6, z - 0.9], fov: 44 }; return { ...s2, pos: add(s2.pos, j) }; },
  // 17: close on his hands tying the rope
  17: (f) => push(17, f, [0.25, 0.78, -0.05], [0.22, 0.76, -0.18], [0.0, 0.45, -0.95], [0.0, 0.45, -0.95], 40),
  // 18: following the man lowered down the face; the men below reach for him
  18: (f) => { const y = lowerY(T(f)); return { pos: [10.5, y + 1.4, 10.5], look: [3.6, y + 0.4, faceZ(y)], fov: 44 }; },
  // 19: out over the drop, looking back at him at the edge: again and again (late afternoon)
  19: (f) => push(19, f, [2.8, 1.25, 2.6], [2.4, 1.2, 2.2], [0, 0.85, -0.8], [0, 0.85, -0.8], 42),
  // 20: the base full of the rescued, a tilt up to him on the top at dusk
  20: (f) => { const u = glide((T(f) - T0(20) - 1.0) / (sd(20) - 1.05)); return { pos: mix3([-1.5, BASE_Y + 2.6, 10.5], [-1.2, BASE_Y + 3.2, 13.5], u), look: mix3([0, BASE_Y + 0.4, 4.6], [0, -5.0, 0], u), fov: 46 }; },
  // 21-22: the White House lawn
  21: (f) => push(21, f, add(Lw, [0.45, 1.45, 3.1]), add(Lw, [0.4, 1.45, 2.6]), add(Lw, [0.42, 1.3, 0]), add(Lw, [0.42, 1.3, 0]), 42),
  22: (f) => push(22, f, add(Lw, [0.1, 1.45, 3.2]), add(Lw, [0.08, 1.42, 2.3]), add(Lw, [0, 1.3, 0]), add(Lw, [0, 1.3, 0]), 42),
};
export const camAt = (id0: number, f0: number): Cam => { const a = alias(id0); return full(CAMS[a.id](f0 + a.df)); };
export const segAt = (id: number, f: number): [number, number] => {
  const al = alias(id), s = SHOTS[al.id - 1];
  void f;
  return al.df ? [-1e6, 1e6] : [s.a, s.b];
};

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 1: 3, 2: 4, 3: 4, 4: 9, 5: 8, 6: 9, 7: 7, 8: 8, 9: 6, 10: 1.5, 11: 2.5, 12: 3, 13: 2, 14: 5, 15: 2, 16: 4, 17: 10, 18: 3, 19: 5, 20: 2, 21: 7, 22: 7 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1], id = alias(s.id).id;
  return { cInf: DOF_SHOT[id] ?? 4, focus: undefined as ((f: number) => V3) | undefined };
};
