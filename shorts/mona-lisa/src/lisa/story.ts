// Timeline of "The Man Who Walked Out" (the 1911 theft of the Mona Lisa). Shots cut on the voice words (timing.ts,
// from voice/words.json). Sets, each far from the others: the museum gallery (a long hall of gold frames under a glass
// vault, the Mona Lisa in its glass case on the north wall), the service stairwell with the locked door at the bottom,
// the newspapers, the police interview room, Vincenzo's room in Paris, the dealer's office in Florence, the modern room
// with its crowd. Everything is a pure function of (shot id, frame). The opening is a slow tracking shot beside
// Vincenzo walking out with the painting under his smock; the last shot is the same walk, ending one frame before the
// first, so the loop is seamless.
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
/** the gallery: a long hall along x (x -30..30), walls at z = +-GAL_Z, the glass vault above; the Mona Lisa on the
 *  north wall (z = -GAL_Z) at ML_X, its centre ML_Y up; the workers' side door just west of it */
export const GAL_Z = 4.5, GAL_H = 7.2, ML_X = -10, ML_Y = 1.55, ML_Z = -GAL_Z + 0.07, SIDE_DOOR_X = -14.2;
/** the painting: poplar panel 53 x 77 cm; its gilt frame and the glass case outside it */
export const PAN_W = 0.53, PAN_H = 0.77, FR_W = 0.78, FR_H = 1.02, CASE_W = 0.86, CASE_H = 1.1, CASE_D = 0.12;
export const STAIR: V3 = [2000, 0, 0];
export const NEWS: V3 = [4000, 20, 0];
export const OFFICE: V3 = [6000, 0, 0];
export const APT: V3 = [8000, 0, 0];
export const FLOR: V3 = [10000, 0, 0];
export const MODERN: V3 = [12000, 0, 0];
/** stairwell: the flight comes down from the west (top at x -3.6, 2.4 m up) to the floor at x -1.0; the locked door
 *  in the east wall (x +3.5), hinged on its south side (z +0.45), its knob at z -0.3 */
export const DOOR_X = 3.5, KNOB: V3 = [STAIR[0] + DOOR_X - 0.06, 1.08, STAIR[2] - 0.3];
export const V_DOOR: V3 = [STAIR[0] + 3.1, 0, STAIR[2] - 0.7];
/** Vincenzo's room: the trunk against the back wall, the door in the west wall */
export const TRUNK: V3 = [APT[0] + 0.55, 0, APT[2] - 1.25];
export const APT_DOOR: V3 = [APT[0] - 2.2, 0, APT[2] - 0.2];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; what: string };
const cutAt = (t: number) => Math.max(0, F(t, 3));
export const CUT_T: number[] = [
  0,                        // 1  tracking beside Vincenzo walking out down the gallery, whistling, the lump under his smock
  wt(1, "and"),             // 2  "And nobody stopped him": he tiptoes past the guard asleep in his chair
  La(2),                    // 3  two years before: Vincenzo the handyman fitting the glass case with a screwdriver
  wt(2, "he", 0),           // 4  "He wasn't a master thief": a burglar in a thought bubble, crossed out
  wt(2, "he", 1),           // 5  "He was a handyman who had worked at the Louvre": carrying his toolbox down the gallery
  wt(2, "and", 0),          // 6  "And he knew the...": close on his eyes, a sideways glance
  wt(2, "mona"),            // 7  "...Mona Lisa's glass case very well": the painting in its case, a glint across the glass
  La(3),                    // 8  "On a Monday, when the museum was closed": the empty gallery, low; he slips in by the side door
  wt(3, "he", 1),           // 9  he lifts the painting off the wall
  wt(3, "pulled"),          // 10 the stairwell: out of its case and frame, both left against the wall
  wt(3, "hid"),             // 11 the panel goes under the smock
  wt(3, "and", 1),          // 12 "and headed for the exit": down to the door
  La(4),                    // 13 "But the door was locked": he rattles the knob
  wt(4, "he"),              // 14 unscrewing the doorknob, sweating
  wt(4, "then"),            // 15 a plumber comes down the stairs, shrugs, unlocks it and holds it open; he walks out
  La(5),                    // 16 the newspapers spin in
  wt(5, "police"),          // 17 "Police questioned hundreds of people": the queue past the inspector's desk
  wt(5, "even"),            // 18 Picasso, shocked, at the interview table
  wt(5, "then"),            // 19 the knock on Vincenzo's door; two officers step in
  wt(5, "he"),              // 20 the alibi, smiling; the camera sinks to the trunk behind him
  wt(5, "they", 1),         // 21 they leave; he collapses onto the bed
  wt(5, "trunk"),           // 22 the trunk: the lid lifts, the painting inside
  La(6),                    // 23 two years: the calendar flips 1911, 1912, 1913
  wt(6, "in"),              // 24 Florence, 1913: the dealer studies the painting through his loupe
  wt(6, "the", 0),          // 25 the dealer quietly picks up the telephone
  wt(6, "police"),          // 26 the police burst in
  La(7),                    // 27 today: the crowd with their phones in front of the painting
  wt(7, "all"),             // 28 the opening walk again, ending on the first frame
];
const B = CUT_T.map((t, i) => (i === 0 ? 0 : cutAt(t)));
B.push(TOTAL);
const LIGHT_OF: Record<number, LightName> = {};
export const SHOTS: ShotDef[] = CUT_T.map((_, i) => ({ id: i + 1, a: B[i], b: B[i + 1], light: LIGHT_OF[i + 1] ?? "inside", what: "" }));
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

// ---------------- the walk out (shots 1, 2, 28) ----------------
/** walk time: shot 1 and 2 count from 0; shot 28 counts up to 0 at the very end, so its last frame runs into shot 1's
 *  first. Vincenzo walks east (+x) down the middle of the gallery at a calm 1 m/s. */
export const walkW = (id: number, t: number) => (id === 28 ? t - TEND : t);
export const WALK_X0 = 9, WALK_V = 1.0, WALK_Z = 0.55;
export const walkX = (w: number) => WALK_X0 + WALK_V * w;
/** the guard asleep in his chair against the south wall, past which he tiptoes in shot 2 */
export const GUARD: V3 = [WALK_X0 + 7.6, 0, 2.95];

// ---------------- the painting ----------------
export type Pose = { pos: V3; yaw: number; tilt: number; roll: number; on: boolean };
const onWall = (dz = 0): Pose => ({ pos: [ML_X, ML_Y, ML_Z + dz], yaw: 0, tilt: 0, roll: 0, on: true });
/** Vincenzo at the wall (shots 8-9), in the stairwell (10-12) */
export const V_WALL: V3 = [ML_X - 0.48, 0, ML_Z + 0.5];
export const V_STAIR: V3 = [STAIR[0] + 0.35, 0, STAIR[2] - 0.35];
/** held in both hands at the chest, just in front of the card (toward the camera) */
const held = (p: V3, toward: V3, y = 1.0, d = 0.16): Pose => {
  const dx = toward[0] - p[0], dz = toward[2] - p[2], n = Math.hypot(dx, dz) || 1;
  return { pos: [p[0] + (dx / n) * d, y, p[2] + (dz / n) * d], yaw: Math.atan2(dx, dz), tilt: 0, roll: 0, on: true };
};
/** the panel with its frame and case together (until shot 10), then the panel alone */
export const paintAt = (id: number, t: number): Pose => {
  if (id >= 3 && id <= 8) return onWall();
  if (id === 9) {
    const u = t - T0(9), c = camAt(9, Math.round(t * FPS)).pos;
    const h = held(V_WALL, c, 0.72, 0.2);
    const lift = smooth((u - 0.15) / 0.35), take = smooth((u - 0.5) / 0.7);
    const w = onWall(0.06 * lift); w.pos[1] += 0.06 * lift;
    return { ...h, pos: mix3(w.pos, h.pos, take), yaw: h.yaw * take };
  }
  if (id === 10) { const c = camAt(10, Math.round(t * FPS)).pos, u = smooth((t - T0(10) - 0.6) / 0.8); return held(V_STAIR, c, 0.82 + 0.13 * u, 0.18); }
  if (id === 11) {
    const c = camAt(11, Math.round(t * FPS)).pos, u = smooth((t - T0(11) - 0.1) / 0.55), h = held(V_STAIR, c, 0.85, 0.18);
    return { ...h, pos: [h.pos[0], 0.85 - 0.08 * u, h.pos[2]], on: u < 0.98 };
  }
  if (id === 22) return { pos: [TRUNK[0], 0.36, TRUNK[2] + 0.02], yaw: 0, tilt: -Math.PI / 2, roll: Math.PI / 2, on: true };
  if (id === 24 || id === 25 || id === 26) return { pos: [FLOR[0] + 0.05, 0.98 + 0.38, FLOR[2] - 0.62], yaw: 0, tilt: -0.22, roll: 0, on: true };
  if (id === 27) return { pos: [MODERN[0], 1.62, MODERN[2] - 3.9 + 0.08], yaw: 0, tilt: 0, roll: 0, on: true };
  return { ...onWall(), on: false };
};
/** the panel fades under the smock in shot 11; the lump grows as it goes */
export const panelFade = (id: number, t: number) => (id === 11 ? 1 - smooth((t - T0(11) - 0.15) / 0.5) : 1);
export const lumpAt = (id: number, t: number) => (id === 11 ? smooth((t - T0(11) - 0.2) / 0.5) : id === 1 || id === 2 || id === 28 || (id >= 12 && id <= 15) ? 1 : 0);
/** the case and the frame, carried with the panel until shot 10 strips them off and leans them on the stairwell wall */
export const CASE_REST: Pose = { pos: [STAIR[0] + 1.55, 0.58, STAIR[2] - 1.36], yaw: 0, tilt: -0.12, roll: 0, on: true };
export const FRAME_REST: Pose = { pos: [STAIR[0] + 1.05, 0.54, STAIR[2] - 1.38], yaw: 0, tilt: -0.1, roll: 0.02, on: true };
export const caseAt = (id: number, t: number): Pose => {
  if (id <= 9) { const p = paintAt(id, t); return id >= 3 ? p : { ...p, on: false }; }
  if (id === 10) {
    const u = smooth((t - T0(10) - 0.15) / 0.55), p = paintAt(10, t);
    return { pos: mix3(p.pos, CASE_REST.pos, u), yaw: p.yaw * (1 - u), tilt: CASE_REST.tilt * u, roll: 0, on: true };
  }
  if (id === 11 || id === 12) return CASE_REST;
  return { ...CASE_REST, on: false };
};
export const frameAt = (id: number, t: number): Pose => {
  if (id <= 9) return caseAt(id, t);
  if (id === 10) {
    const u = smooth((t - T0(10) - 0.75) / 0.55), p = paintAt(10, t);
    return { pos: mix3(p.pos, FRAME_REST.pos, u), yaw: p.yaw * (1 - u), tilt: FRAME_REST.tilt * u, roll: FRAME_REST.roll * u, on: true };
  }
  if (id === 11 || id === 12) return FRAME_REST;
  if (id === 24 || id === 25 || id === 26) return { ...paintAt(id, t), on: false };
  if (id === 27) return paintAt(27, t);
  return { ...FRAME_REST, on: false };
};
/** the stairwell door: closed and locked, swung open by the plumber in shot 15 (radians, + opens into the room) */
export const doorAt = (id: number, t: number) => (id === 15 ? 1.45 * smooth((t - T0(15) - 1.35) / 0.5) : 0);
/** the trunk lid in shot 22 (radians open) */
export const lidOpen = (id: number, t: number) => (id === 22 ? 1.45 * smooth((t - T0(22) - 0.25) / 0.6) : 0);
/** Vincenzo's room door in shots 19-21 */
export const aptDoorAt = (id: number, t: number) => {
  if (id === 19) return 1.3 * smooth((t - T0(19) - 1.3) / 0.4);
  if (id === 20) return 1.3;
  if (id === 21) return 1.3 * (1 - smooth((t - T0(21) - 1.0) / 0.35));
  return 0;
};
/** the Florence door bursting open (shot 26) */
export const florDoorAt = (id: number, t: number) => (id === 26 ? 1.5 * easeOut((t - T0(26)) / 0.18) : 0);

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
const SX = STAIR[0], SZ = STAIR[2];
/** 8: in by the side door, along the wall to the painting */
export const P8 = (): Path => { const a = T0(8); return [[a, SIDE_DOOR_X, -GAL_Z + 0.55], [a + 0.5, SIDE_DOOR_X, -GAL_Z + 0.55], [a + 1.7, SIDE_DOOR_X + 1.3, -GAL_Z + 0.75], [a + 2.2, SIDE_DOOR_X + 1.3, -GAL_Z + 0.75], [a + 3.7, V_WALL[0], V_WALL[2]]]; };
/** 5: carrying his toolbox east along the north wall */
export const P5 = (): Path => { const a = T0(5); return [[a, ML_X - 3.4, -GAL_Z + 1.4], [a + 2.6, ML_X - 0.8, -GAL_Z + 1.4]]; };
/** 12: from the stair foot to the door */
export const P12 = (): Path => { const a = T0(12); return [[a, V_STAIR[0], V_STAIR[2]], [a + 1.4, V_DOOR[0], V_DOOR[2]]]; };
/** 15: the plumber off the bottom step to the door; Vincenzo out through it */
export const P15plumber = (): Path => { const a = T0(15); return [[a, SX + 0.2, SZ + 1.0], [a + 1.0, SX + 2.75, SZ + 0.85]]; };
export const P15vinc = (): Path => { const a = T0(15); return [[a, V_DOOR[0], V_DOOR[2]], [a + 1.85, V_DOOR[0], V_DOOR[2]], [a + 2.25, SX + 3.2, SZ + 0.0], [a + 3.0, SX + 4.4, SZ + 0.0]]; };
/** the stair: y on the flight for x (top x -3.6 at 2.4 m, foot x -1.0) */
export const stairY = (x: number) => clamp01((SX - 1.0 - x) / 2.6) * 2.4;
/** 21: the two officers out of the door */
export const P21a = (): Path => { const a = T0(21); return [[a, APT[0] - 0.9, APT[2] + 0.3], [a + 1.0, APT_DOOR[0] + 0.1, APT_DOOR[2]]]; };
export const P21b = (): Path => { const a = T0(21); return [[a, APT[0] - 1.45, APT[2] - 0.1], [a + 0.7, APT_DOOR[0] + 0.1, APT_DOOR[2]]]; };
/** 19: the officers step in */
export const P19a = (): Path => { const a = T0(19); return [[a + 1.5, APT_DOOR[0] - 0.2, APT_DOOR[2]], [a + 2.1, APT[0] - 1.45, APT[2] - 0.1]]; };
/** 17: the queue shuffles one place along */
export const Q17 = (k: number, t: number): V3 => { const u = smooth((t - T0(17) - 0.4) / 0.9); return [OFFICE[0] - 1.0 - (k - u) * 0.8, 0, OFFICE[2] + 0.2 + 0.1 * (k % 2)]; };
/** 26: two officers burst in */
export const P26 = (k: number): Path => { const a = T0(26); return [[a + 0.05 + 0.12 * k, FLOR[0] - 2.4, FLOR[2] + 0.4], [a + 0.6 + 0.12 * k, FLOR[0] - 1.2 + 0.1 * k, FLOR[2] + 0.4 + 0.55 * k]]; };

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
/** the tracking shot: beside him on the south side, a touch ahead, matching his pace; a slow sway */
const track = (w: number): Shot => {
  const x = walkX(w);
  return { pos: [x + 0.5, 1.32 + 0.02 * Math.sin(w * 0.8), WALK_Z + 3.7], look: [x + 0.3, 1.02, WALK_Z - 1.0], fov: 40 };
};
const ML: V3 = [ML_X, ML_Y, ML_Z];
const CAMS: Record<number, (f: number) => Shot> = {
  1: (f) => track(walkW(1, T(f))),
  // 2: ahead of him at the east end, low on the south side: he tiptoes past the sleeping guard toward us
  2: (f) => push(2, f, [WALK_X0 + 12.6, 1.3, -0.6], [WALK_X0 + 12.4, 1.28, -0.55], [WALK_X0 + 7.6, 1.0, 1.6], [WALK_X0 + 7.6, 1.0, 1.6], 48),
  // 3: at the case, a medium shot, Vincenzo screen left
  3: (f) => push(3, f, A(ML, [-0.3, -0.3, 3.4]), A(ML, [-0.35, -0.32, 3.1]), A(ML, [-0.38, -0.42, 0.4]), A(ML, [-0.38, -0.42, 0.4]), 40),
  // 4: closer on him (the thought bubble above, screen right)
  4: (f) => push(4, f, A(ML, [-0.45, -0.05, 2.9]), A(ML, [-0.5, -0.05, 2.7]), A(ML, [-0.5, -0.12, 0.55]), A(ML, [-0.5, -0.12, 0.55]), 40),
  // 5: wide on the gallery, him crossing with his toolbox
  5: (f) => push(5, f, A(ML, [-1.0, -0.2, 6.6]), A(ML, [-1.3, -0.25, 6.1]), A(ML, [-1.8, -0.4, 0]), A(ML, [-1.6, -0.35, 0]), 46),
  // 6: tight on his eyes; he glances toward the painting
  6: (f) => push(6, f, A(ML, [-0.58, -0.16, 1.65]), A(ML, [-0.6, -0.16, 1.55]), A(ML, [-0.66, -0.18, 0.55]), A(ML, [-0.66, -0.18, 0.55]), 30),
  // 7: the painting in its case, a slow push
  7: (f) => push(7, f, A(ML, [0.15, 0.012, 2.2]), A(ML, [0.04, 0.012, 1.55]), A(ML, [0.02, 0.0, 0]), A(ML, [0.0, 0.0, 0]), 40),
  // 8: low and wide down the empty gallery toward the side door; he slips in and along the wall
  8: (f) => push(8, f, [ML_X + 2.6, 0.42, -GAL_Z + 5.2], [ML_X + 2.2, 0.45, -GAL_Z + 4.8], [ML_X - 2.8, 1.5, -GAL_Z + 0.4], [ML_X - 1.6, 1.45, -GAL_Z + 0.4], 46),
  // 9: low angle beside him at the wall as the painting comes down
  9: (f) => push(9, f, A(ML, [1.2, -0.6, 2.6]), A(ML, [1.1, -0.6, 2.4]), A(ML, [-0.35, -0.2, 0.3]), A(ML, [-0.45, -0.5, 0.5]), 46),
  // 10-11: the stairwell
  10: (f) => push(10, f, [SX + 1.2, 1.35, SZ + 2.4], [SX + 1.15, 1.3, SZ + 2.15], [SX + 0.7, 0.95, SZ - 0.7], [SX + 0.75, 0.9, SZ - 0.75], 44),
  11: (f) => push(11, f, [SX + 0.55, 1.3, SZ + 1.5], [SX + 0.5, 1.3, SZ + 1.32], [SX + 0.35, 1.08, SZ - 0.35], [SX + 0.35, 1.05, SZ - 0.35], 42),
  12: (f) => push(12, f, [SX + 1.0, 1.55, SZ + 4.0], [SX + 1.3, 1.5, SZ + 3.8], [SX + 1.4, 1.0, SZ - 0.4], [SX + 2.0, 1.0, SZ - 0.4], 46),
  // 13-14: at the door, looking east along the room
  13: (f) => push(13, f, [SX + 1.0, 1.45, SZ + 1.4], [SX + 1.25, 1.42, SZ + 1.2], [SX + 3.2, 1.08, SZ - 0.55], [SX + 3.25, 1.08, SZ - 0.55], 42),
  14: (f) => { const s = push(14, f, [SX + 1.9, 1.32, SZ + 0.9], [SX + 2.0, 1.3, SZ + 0.8], [SX + 3.3, 1.12, SZ - 0.55], [SX + 3.3, 1.1, SZ - 0.55], 42); const k = 0.004; s.pos = [s.pos[0] + k * Math.sin(T(f) * 23), s.pos[1] + k * Math.sin(T(f) * 31), s.pos[2]]; return s; },
  15: (f) => push(15, f, [SX - 0.8, 1.55, SZ + 0.15], [SX - 0.6, 1.55, SZ + 0.12], [SX + 3.5, 1.1, SZ + 0.1], [SX + 3.5, 1.1, SZ + 0.1], 56),
  // 16: the newspapers
  16: (f) => push(16, f, A(NEWS, [0, 0, 9.5]), A(NEWS, [0, 0, 8.6]), NEWS, NEWS, 40),
  // 17: along the queue to the inspector's desk
  17: (f) => push(17, f, [OFFICE[0] - 4.4, 1.6, OFFICE[2] + 4.6], [OFFICE[0] - 3.4, 1.55, OFFICE[2] + 4.4], [OFFICE[0] - 2.4, 1.1, OFFICE[2]], [OFFICE[0] - 0.8, 1.05, OFFICE[2] - 0.2], 50),
  // 18: Picasso at the table under the lamp
  18: (f) => push(18, f, [OFFICE[0] + 3.6, 1.35, OFFICE[2] + 2.2], [OFFICE[0] + 3.5, 1.32, OFFICE[2] + 1.9], [OFFICE[0] + 3.05, 1.05, OFFICE[2] - 0.6], [OFFICE[0] + 3.05, 1.08, OFFICE[2] - 0.6], 40),
  // 19-21: Vincenzo's room
  19: (f) => push(19, f, [APT[0] - 1.0, 1.5, APT[2] + 3.4], [APT[0] - 0.85, 1.48, APT[2] + 3.2], [APT[0] - 1.0, 1.1, APT[2] - 0.3], [APT[0] - 0.95, 1.1, APT[2] - 0.3], 58),
  // 20: on the three of them, then sinking down to the trunk behind his legs
  20: (f) => { const u = glide(clamp01((st(20, f) - 0.3) / (sd(20) - 0.4))); return { pos: [APT[0] - 0.55 + 0.6 * u, 1.55 - 0.85 * u, APT[2] + 3.2 - 0.9 * u], look: [APT[0] - 0.65 + 1.1 * u, 1.3 - 0.95 * u, APT[2] - 0.3 - 0.85 * u], fov: 56 - 12 * u }; },
  21: (f) => push(21, f, [APT[0] + 0.5, 1.45, APT[2] + 3.0], [APT[0] + 0.55, 1.42, APT[2] + 2.85], [APT[0] + 0.75, 0.95, APT[2] - 0.6], [APT[0] + 0.8, 0.92, APT[2] - 0.6], 56),
  22: (f) => push(22, f, A(TRUNK, [0.0, 1.95, 0.8]), A(TRUNK, [0.0, 1.85, 0.7]), A(TRUNK, [0, 0.3, -0.05]), A(TRUNK, [0, 0.3, -0.05]), 44),
  // 23: the wall calendar flipping, Vincenzo at his table glancing at the trunk
  23: (f) => push(23, f, [APT[0] + 0.2, 1.55, APT[2] + 2.5], [APT[0] + 0.1, 1.55, APT[2] + 2.2], [APT[0] - 0.5, 1.4, APT[2] - 1.0], [APT[0] - 0.5, 1.42, APT[2] - 1.0], 44),
  // 24-26: Florence
  24: (f) => push(24, f, [FLOR[0] - 0.1, 1.6, FLOR[2] + 3.0], [FLOR[0] - 0.15, 1.55, FLOR[2] + 2.8], [FLOR[0] - 0.1, 1.15, FLOR[2] - 0.6], [FLOR[0] - 0.1, 1.15, FLOR[2] - 0.6], 52),
  25: (f) => push(25, f, [FLOR[0] + 1.45, 1.5, FLOR[2] + 1.6], [FLOR[0] + 1.4, 1.5, FLOR[2] + 1.45], [FLOR[0] + 0.85, 1.4, FLOR[2] - 1.0], [FLOR[0] + 0.85, 1.4, FLOR[2] - 1.0], 40),
  26: (f) => push(26, f, [FLOR[0] + 1.6, 1.65, FLOR[2] + 3.6], [FLOR[0] + 1.5, 1.65, FLOR[2] + 3.5], [FLOR[0] - 1.0, 1.15, FLOR[2] - 0.1], [FLOR[0] - 1.0, 1.15, FLOR[2] - 0.1], 56),
  // 27: behind the crowd, a slow push toward the painting
  27: (f) => push(27, f, [MODERN[0] + 5.0, 3.0, MODERN[2] + 3.2], [MODERN[0] + 4.5, 2.85, MODERN[2] + 2.6], [MODERN[0] - 0.2, 1.2, MODERN[2] - 2.6], [MODERN[0] - 0.2, 1.25, MODERN[2] - 2.8], 44),
  28: (f) => track(walkW(28, T(f))),
};
export const camAt = (id0: number, f0: number): Cam => full(CAMS[id0](f0));
export const segAt = (id: number, f: number): [number, number] => { const s = SHOTS[id - 1]; void f; return [s.a, s.b]; };

// ---------------- lens ----------------
const DOF_SHOT: Record<number, number> = { 1: 6, 28: 6, 3: 5, 4: 6, 6: 8, 7: 4, 9: 4, 10: 5, 11: 6, 13: 4, 14: 7, 18: 6, 20: 4, 22: 5, 24: 4, 25: 6, 27: 4 };
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number) => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  return { cInf: DOF_SHOT[s.id] ?? 1.5, focus: undefined as ((f: number) => V3) | undefined };
};
