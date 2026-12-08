// Timeline of "The Ship With Nobody Aboard" (Mary Celeste, 1872). Shots timed to the voice words (timing.ts,
// generated from voice/words.json), the story state (ship pose, sails, dock, lifeboat, the vanishing dinner, the water in
// the hold) and the camera grammar of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps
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

// ---------------- the ship (local coordinates: bow toward +x, starboard toward +z, sea level y = 0) ----------------
export const DECK = 2.2;              // deck height above the sea
export const RAIL = 3.25;             // bulwark rail height
export const STERN = -15, BOW = 16;   // hull ends (bowsprit runs on to x = 24)
/** half-beam of the deck outline at x */
export const beamAt = (x: number) => {
  if (x <= -8) return 3.0 + 0.9 * Math.sqrt(clamp01((x - STERN) / 7));
  if (x <= 4) return 3.9;
  return 3.9 * Math.sqrt(Math.max(0, 1 - ((x - 4) / (BOW - 4)) ** 2));
};
export const CABIN_HOUSE = { x0: -12.2, x1: -6.6, z: 2.3, h: 2.1 };   // aft deckhouse (captain's cabin), door on +x
export const GALLEY = { x0: 3.2, x1: 6.0, z: 1.6, h: 2.0 };            // forward deckhouse
export const FORE_MAST = 7.6, MAIN_MAST = -5.4;
export const CHOCKS: V3 = [-1.6, DECK, 0];                           // where the yawl sat, over the main hatch
export const WHEEL: V3 = [-13.4, DECK, 0];
export const LADDER_X = 1.2;                                         // boarding ladder over the starboard side
export const ROWBOAT: V3 = [1.2, 0, 6.3];                            // Dei Gratia's boat alongside in shot 1
export const DEI_GRATIA: V3 = [70, 0, -150];                         // the ship that found her, standing off
/** wharf in New York (shot 2): the wharf edge runs along the starboard side */
export const WHARF_Z = 4.7, WHARF_Y = 2.5;
export const GANGWAY_X = -2.4;

/** sea swell and drift: ship pose for shot id at time t */
export type ShipPose = { x: number; z: number; yaw: number; roll: number; pitch: number; heave: number };
export const shipPose = (id: number, t: number): ShipPose => {
  const docked = id === 2;
  const k = docked ? 0.15 : id === 11 ? 1.5 : 1;
  const p: ShipPose = {
    x: 0, z: 0, yaw: 0,
    roll: k * 0.03 * Math.sin(0.85 * t + 0.4), pitch: k * 0.012 * Math.sin(0.62 * t + 1.3), heave: k * 0.16 * Math.sin(1.05 * t),
  };
  if (id === 12) p.x = 2.4 * Math.max(0, t - (La(12) - 0.2));        // she sails on without them
  return p;
};
/** ship-local point -> world (yaw about y, pitch about z, roll about x) */
export const toWorld = (pose: ShipPose, l: V3): V3 => {
  let [x, y, z] = l;
  const cr = Math.cos(pose.roll), sr = Math.sin(pose.roll);
  [y, z] = [y * cr - z * sr, y * sr + z * cr];
  const cp = Math.cos(pose.pitch), sp = Math.sin(pose.pitch);
  [x, y] = [x * cp - y * sp, x * sp + y * cp];
  const cy = Math.cos(pose.yaw), sy = Math.sin(pose.yaw);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [x + pose.x, y + pose.heave, z + pose.z];
};

// ---------------- interior sets, far from the sea (world coordinates) ----------------
export const CABIN: V3 = [3000, 0, 0];      // the captain's saloon: the dinner table
export const TABLE: V3 = [3000, 0, 0];
export const FOCSLE: V3 = [3000, 0, 60];    // crew quarters: food, clothes, pipes
export const HOLD: V3 = [3100, 0, 0];       // cargo hold: barrels (and the water, the pump)
export const PUMP: V3 = [3108, 0, 1.2];
export const STUDY: V3 = [3200, 0, 0];      // Conan Doyle's study, Southsea 1883
export const DESK: V3 = [3200, 0, -1.2];
export const STREET: V3 = [3400, 0, 0];     // a London street, 1884

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number };
const cut = (line: number) => F(La(line), 3);
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day" },      // hook: boarding a drifting ship; dinner on the table; nobody aboard
  { id: 2, a: B[1], b: B[2], light: "golden" },   // New York, a month earlier: ten people board and sail
  { id: 3, a: B[2], b: B[3], light: "day" },      // the captain, his wife, their daughter, seven crew
  { id: 4, a: B[3], b: B[4], light: "day" },      // the search: food, clothes, pipes (crew quarters)
  { id: 5, a: B[4], b: B[5], light: "fire" },     // 1,700 barrels in the hold, by lantern
  { id: 6, a: B[5], b: B[6], light: "day" },      // the lifeboat is gone
  { id: 7, a: B[6], b: B[7], light: "day" },      // the twist: the dinner never existed
  { id: 8, a: B[7], b: B[8], light: "fire" },     // a young doctor writes a story: Arthur Conan Doyle
  { id: 9, a: B[8], b: B[9], light: "day" },      // readers loved it
  { id: 10, a: B[9], b: B[10], light: "fire" },   // the real clue: water in the hold, the pump in pieces
  { id: 11, a: B[10], b: B[11], light: "day" },   // Briggs puts everyone into the lifeboat
  { id: 12, a: B[11], b: B[12], light: "golden" },// she sails on alone; the lifeboat never seen again
];
export const XFADE: Record<number, number> = { 3: 8, 8: 10, 9: 8, 11: 10, 12: 12 };
export const FLASH_AT = B[1];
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

// ---------------- story state ----------------
/** the yawl on its chocks (shots 2, 3), gone afterwards, lowered over the side in shot 11 */
export const YAWL_LOWER0 = wt(11, "put"), YAWL_LOWER1 = wt(11, "into") + 0.2;
/** the dinner in the saloon: plate i present? it vanishes plate by plate on "never existed" (shot 7) */
export const VANISH_T0 = wt(7, "never") - 0.1, VANISH_T1 = wt(7, "existed", 0, true);
export const DISHES = 7;
export const dishGone = (id: number, t: number, i: number) => {
  if (id !== 7) return id >= 8 ? 1 : 0;
  const ti = VANISH_T0 + ((VANISH_T1 - VANISH_T0) * i) / (DISHES - 1);
  return t >= ti ? 1 : 0;
};
export const dishT = (i: number) => VANISH_T0 + ((VANISH_T1 - VANISH_T0) * i) / (DISHES - 1);
/** the wharf slides away as she sails out (shot 2) */
export const SAIL_T = wt(2, "sailed") - 0.1;
export const dockShift = (t: number): [number, number] => {
  const u = Math.max(0, t - SAIL_T);
  return [-1.4 * u * u * 0.5 - 0.6 * u, 0.9 * u * u * 0.5];
};
/** steam on the tea cup in shots 1 and 7 (until it vanishes) */
export const STEAM = true;
/** the thought cloud with the dinner over Doyle's head (shot 8) */
export const THOUGHT_T = wt(8, "made") - 0.15;
export const DOYLE_TURN_T = wt(8, "his") - 0.1;
/** the yawl at sea (world): lowered over the starboard side in shot 11, then rowing away; left behind in shot 12 */
export const yawlAt = (id: number, t: number): { p: V3; rot: V3; on: boolean } | null => {
  if (id === 11) {
    if (t < YAWL_LOWER0) return null;
    const pose = shipPose(id, t), u = smooth((t - YAWL_LOWER0) / (YAWL_LOWER1 - YAWL_LOWER0));
    const row = Math.max(0, t - CUT11B / FPS), drift = u >= 1 ? 0.3 * Math.max(0, t - YAWL_LOWER1) : 0;
    const lp = toWorld(pose, [CHOCKS[0], DECK + 1.2 - (DECK + 0.9) * u, beamAt(CHOCKS[0]) + 1.4 * u]);
    return { p: [lp[0] - 0.3 * row, Math.max(0.45, lp[1]) + 0.1 * Math.sin(1.6 * t), lp[2] + 1.6 * row + drift], rot: [0.05 * Math.sin(1.3 * t), 0.35, 0.04 * Math.sin(1.1 * t)], on: u >= 1 };
  }
  if (id === 12) {
    if (t * FPS < CUT12B) return null;
    const away = Math.max(0, t - CUT12B / FPS);
    return { p: [-6 - 0.6 * away, 0.45 + 0.12 * Math.sin(1.4 * t), 20 + 3.2 * away], rot: [0.06 * Math.sin(1.3 * t), 0.5, 0.05 * Math.sin(1.0 * t)], on: true };
  }
  return null;
};
/** water in the hold (shot 10): level + slosh */
export const holdWater = (id: number, t: number) => (id === 10 ? { y: 0.75, tilt: 0.035 * Math.sin(1.4 * t), tiltZ: 0.02 * Math.sin(1.1 * t + 1) } : null);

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
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const truck = (a: V3, b: V3, u: number): V3 => a.map((v, i) => v + (b[i] - v) * glide(u)) as V3;

const f2 = B[1], f3 = B[2], f4 = B[3], f5 = B[4], f6 = B[5], f7 = B[6], f8 = B[7], f9 = B[8], f10 = B[9], f11 = B[10], f12 = B[11];
export const CUT1B = F(wt(1, "dinner"), 3), CUT1C = F(wt(1, "and"), 3);
export const CUT3B = F(wt(3, "seven"), 4);
export const CUT6B = F(wt(6, "lifeboat"), 3);
export const CUT10B = F(wt(10, "pump"), 4);
export const CUT11B = F(wt(11, "tiny"), 4);
export const CUT12B = F(wt(12, "the", 1), 3);
const k1 = F(wt(1, "boarded"), 0), k7 = F(wt(7, "dinner"), 4), k8 = F(wt(8, "his"), 4), k5 = F(wt(5, "still"), 4);

// shot 1: the hook. Low over the swell, sailors climbing the side; the dinner table; a crane over the empty deck
const S1a = (f: number) => dolly([13, 1.6, 21], [0.5, 4.6, 0], pushK(f, 0, 0.0018), { fov: 50, roll: 0.03 });
const S1a2 = (f: number) => dolly([9.5, 2.6, 15], [-1, 3.8, 1], pushK(f, k1, 0.0024), { fov: 48, roll: 0.035 });
const S1b = (f: number) => dolly(add(TABLE, [-2.4, 1.85, 2.9]), add(TABLE, [0.15, 0.9, -0.2]), pushK(f, CUT1B, 0.0035, 0.008, 25), { fov: 44, roll: -0.03 });
const S1c = (f: number): Shot => {
  const u = (f - CUT1C) / (f2 - CUT1C);
  return { pos: truck([10, 7, 13], [24, 38, 34], u), look: truck([-2, 2.6, 0], [-1, 0, 0], u), fov: 46, roll: 0.04 * (1 - u) };
};
// shot 2: New York wharf, morning: down the wharf toward the gangway, she pulls away
const S2a = (f: number) => dolly([16, 4.4, 15], [-4, 4.2, 3.6], pushK(f, f2 - 4, 0.0018), { fov: 46 });
// shot 3: along the deck, stern to midships; then up over the crew
const S3a = (f: number) => dolly([2.2, 7.4, 7.6], [-4.2, 2.9, 1.3], pushK(f, f3 - 6, 0.0025), { fov: 48, roll: 0.03 });
const S3b = (f: number) => dolly([14, 12, 15], [1, 4.5, 0], pushK(f, CUT3B, 0.002), { fov: 48, roll: -0.03 });
// shot 4: crew quarters, tracking Deveau past the food, the clothes, the pipes
const DEV4 = (t: number) => FOCSLE[0] - 4.2 + clamp01((t - La(4)) / (wt(4, "pipes") - La(4) - 0.25)) * 6.5;
const S4a = (f: number): Shot => {
  const x = DEV4(T(f));
  return { pos: [x - 0.4, 1.75, FOCSLE[2] + 4.6], look: [x + 0.9, 1.25, FOCSLE[2] - 0.6], fov: 46, roll: 0.025 };
};
export const deveau4X = DEV4;
// shot 5: the hold by lantern
const S5a = (f: number) => dolly(add(HOLD, [-9, 1.2, 2.6]), add(HOLD, [-3, 1.3, -0.5]), pushK(f, f5 - 4, 0.0022), { fov: 48 });
const S5b = (f: number) => dolly(add(HOLD, [-9.5, 3.0, 2.9]), add(HOLD, [3, 0.6, -1.2]), pushK(f, k5, 0.002), { fov: 52, roll: 0.03 });
// shot 6: the empty chocks
const S6a = (f: number) => dolly([7.5, 6.4, 8.5], [-1.6, 2.6, 0], pushK(f, f6 - 4, 0.0025), { fov: 46, roll: -0.03 });
const S6b = (f: number) => dolly([-1.2, 4.6, -4.2], [-1.6, 2.2, 6], pushK(f, CUT6B, 0.0035, 0.008, 25), { fov: 44, roll: 0.035 });
// shot 7: back at the table
const S7a = (f: number) => dolly(add(TABLE, [2.8, 1.9, 3.4]), add(TABLE, [-0.3, 1.2, -0.6]), pushK(f, f7 - 4, 0.0022), { fov: 46 });
const S7b = (f: number) => dolly(add(TABLE, [0.4, 1.8, 3.1]), add(TABLE, [0, 1.05, -0.6]), pushK(f, k7, 0.003, 0.007, 25), { fov: 48, roll: -0.02 });
// shot 8: Conan Doyle at his desk
const S8a = (f: number) => dolly(add(DESK, [2.6, 1.6, 3.6]), add(DESK, [0, 1.35, 0.4]), pushK(f, f8 - 6, 0.0022), { fov: 44, roll: 0.03 });
const S8b = (f: number) => dolly(add(DESK, [0.6, 1.4, 2.6]), add(DESK, [0, 1.35, 0.4]), pushK(f, k8, 0.003, 0.007, 25), { fov: 40 });
// shot 9: the London street
const S9a = (f: number): Shot => {
  const u = (f - (f9 - 6)) / (f10 - f9 + 6);
  return { pos: add(STREET, [truck([-6, 2.2, 9], [3, 2.0, 7.5], u)[0], 2.1, 8.5]), look: add(STREET, [truck([0, 0, 0], [7, 0, 0], u)[0], 1.5, 0]), fov: 46, roll: 0.03 };
};
// shot 10: the hold again, water; then the pump in pieces
const S10a = (f: number) => dolly(add(HOLD, [-1.8, 1.55, 3.1]), add(HOLD, [5, 1.05, 0.2]), pushK(f, f10 - 4, 0.002), { fov: 50, roll: -0.03 });
const S10b = (f: number) => dolly(add(PUMP, [-2.2, 1.7, 2.4]), add(PUMP, [0.05, 1.0, -0.5]), pushK(f, CUT10B, 0.003, 0.007, 25), { fov: 44, roll: 0.03 });
// shot 11: Briggs orders them into the yawl; then the yawl rowing away
const S11a = (f: number) => dolly([5.5, 7.0, 9.0], [-2.4, 2.9, 1.0], pushK(f, f11 - 6, 0.0022), { fov: 48, roll: 0.035 });
const S11b = (f: number) => dolly([-8, 1.5, 22.5], [-2, 2.2, 10], pushK(f, CUT11B, 0.0025), { fov: 48, roll: -0.03 });
// shot 12: she sails on alone; then the empty sea where the yawl was
const S12a = (f: number) => {
  const sx = 2.4 * Math.max(0, T(f) - (La(12) - 0.2));
  return dolly([sx - 30, 5, 34], [sx + 2, 8, 0], pushK(f, f12 - 6, 0.0012), { fov: 48 });
};
const S12b = (f: number): Shot => {
  const u = (f - CUT12B) / (TOTAL - CUT12B);
  return { pos: truck([-24, 2.2, 46], [-40, 34, 88], u), look: truck([-6, 0.8, 22], [-6, 0, 18], u), fov: 44 + 4 * u, roll: 0.02 * (1 - u) };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: k1, dur: 30, s: S1a2 }, { f: CUT1B, cut: true, s: S1b }, { f: CUT1C, cut: true, s: S1c }],
  2: [{ f: f2 - 4, s: S2a }],
  3: [{ f: f3 - 6, s: S3a }, { f: CUT3B, cut: true, s: S3b }],
  4: [{ f: f4 - 6, s: S4a }],
  5: [{ f: f5 - 4, s: S5a }, { f: k5, dur: 30, s: S5b }],
  6: [{ f: f6 - 4, s: S6a }, { f: CUT6B, cut: true, s: S6b }],
  7: [{ f: f7 - 4, s: S7a }, { f: k7, dur: 24, s: S7b }],
  8: [{ f: f8 - 6, s: S8a }, { f: k8, dur: 30, s: S8b }],
  9: [{ f: f9 - 6, s: S9a }],
  10: [{ f: f10 - 4, s: S10a }, { f: CUT10B, cut: true, s: S10b }],
  11: [{ f: f11 - 6, s: S11a }, { f: CUT11B, cut: true, s: S11b }],
  12: [{ f: f12 - 6, s: S12a }, { f: CUT12B, cut: true, s: S12b }],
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
  { f: 0, cInf: 4 },
  { f: CUT1B, cInf: 14, focus: () => add(TABLE, [0.2, 0.95, 0]) },
  { f: CUT1C, cInf: 0 },
  { f: f2, cInf: 4 },
  { f: f3, cInf: 8 },
  { f: CUT3B, cInf: 0 },
  { f: f4, cInf: 10 },
  { f: f5, cInf: 8 },
  { f: f6, cInf: 6 },
  { f: f7, cInf: 10, focus: () => add(TABLE, [0, 0.95, 0]) },
  { f: f8, cInf: 12, focus: () => add(DESK, [0, 1.4, 0.5]) },
  { f: f9, cInf: 6 },
  { f: f10, cInf: 8 },
  { f: CUT10B, cInf: 12, focus: () => add(PUMP, [0, 1.0, 0]) },
  { f: f11, cInf: 8 },
  { f: CUT11B, cInf: 0 },
  { f: f12, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
