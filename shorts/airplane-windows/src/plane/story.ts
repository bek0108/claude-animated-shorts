// Timeline of "Why Airplane Windows Have Round Corners". Shots timed to the voice words (timing.ts, from voice/words.json),
// the story state (the crack, the take-off, the overtaking, the break-up, the tank test, the stress flow) and the camera
// grammar of the bridge template: smootherstep glides, cuts on big reframes, every hold creeps in.
// Everything is a pure function of (shot id, frame). The hook is a split screen (modern round window left = shot 1,
// 1950s square window right = shot 2); the last line ("because airplane windows...") cuts back to it (shots 14/15 = 1/2
// replayed at negative time) so the last frame flows into frame 0 when the short loops.
import { LINES, TOTAL } from "./timing";
import type { LightName } from "./lights";
export { TOTAL };
export const FPS = 30;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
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

// ---------------- places ----------------
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** cabins (indoors): the sidewall with its window faces +z at z = WALL_Z; the window centre is at y = WIN_Y */
export const CAB_NEW: V3 = [3000, 0, 0];
export const CAB_OLD: V3 = [3100, 0, 0];
export const WALL_Z = -0.62, WIN_Y = 1.18;
/** the hangar with the water tank (indoors) and the skin-panel studio (dry and underwater) */
export const HANGAR: V3 = [3300, 0, 0];
export const TANK = { len: 34, wid: 9, hgt: 6.6, axisY: 3.6 };
export const PANEL: V3 = [3600, 0, 0];
export const PANEL_W: V3 = [3800, 0, 0];
/** outdoors: the 1952 airfield (runway along x), the sky above the clouds, the stormy sea sky of 1954 */
export const AIRFIELD: V3 = [0, 0, 0];
export const SKY: V3 = [-6000, 3000, 0];
export const STORM: V3 = [-12000, 900, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; pane?: "L" | "R" };
const cut = (line: number) => F(La(line), 3);
/** B[k] = first frame of line k+1's shot (B[0] = 0) */
const B = [0, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(cut), TOTAL];
export const SHOTS: ShotDef[] = [
  { id: 1, a: B[0], b: B[1], light: "day", pane: "L" },   // hook: the modern round window (calm)
  { id: 2, a: B[0], b: B[1], light: "day", pane: "R" },   // hook: the 1950s square window: a crack runs from the corner, the cabin shakes
  { id: 3, a: B[1], b: B[2], light: "day" },              // 1952: the Comet takes off, engineers cheering
  { id: 4, a: B[2], b: B[3], light: "day" },              // twice as high, twice as fast: it overtakes a propeller airliner
  { id: 5, a: B[3], b: B[4], light: "winter" },           // 1954: headlines; a Comet breaks up in mid-air
  { id: 6, a: B[4], b: B[5], light: "day" },              // the water tank: lowered by crane, filled, pressurised again and again
  { id: 7, a: B[5], b: B[6], light: "day" },              // underwater: the skin tears open from the corner of the cut-out
  { id: 8, a: B[6], b: B[7], light: "day" },              // every flight the cabin puffs up like a balloon
  { id: 9, a: B[7], b: B[8], light: "day" },              // sharp corners: the stress lines pile up, the metal cracks
  { id: 10, a: B[8], b: B[9], light: "day" },             // a round corner: the stress flows around evenly
  { id: 11, a: B[9], b: B[10], light: "day" },            // every passenger plane since: modern jets with oval windows
  { id: 12, a: B[10], b: B[11], light: "day" },           // next time you fly: the passenger relaxing, he looks at his window
  { id: 13, a: B[11], b: B[12], light: "day" },           // that curve: a glow traces the window's rounded corner
  { id: 14, a: B[12], b: B[13], light: "day", pane: "L" },// loop: back to the opening split
  { id: 15, a: B[12], b: B[13], light: "day", pane: "R" },
];
export const alias = (id: number): { id: number; df: number } => (id === 14 ? { id: 1, df: -TOTAL } : id === 15 ? { id: 2, df: -TOTAL } : { id, df: 0 });
export const XFADE: Record<number, number> = {};
/** a white pop when the square window bursts, a flash cut on each headline */
export const whiteAt = (_f: number) => 0;
export type Layer = { id: number; alpha: number; pane?: "L" | "R" };
export const layersAt = (f: number): Layer[] => {
  const here = SHOTS.filter((s) => f >= s.a && f < s.b);
  if (here.length > 1) return here.map((s) => ({ id: s.id, alpha: 1, pane: s.pane }));
  return [{ id: (here[0] ?? SHOTS[SHOTS.length - 1]).id, alpha: 1 }];
};
export const sh = (id: number) => SHOTS[id - 1];
export const T0 = (id: number) => sh(id).a / FPS;
export const T1 = (id: number) => sh(id).b / FPS;
export const CUTS = B;

// ---------------- story state ----------------
/** hook: the crack starts on "square", the cabin shakes from "until", it bursts on "breaking" */
export const CRACK_T0 = wt(1, "square") + 0.25, SHAKE_T = wt(1, "until") - 0.05, BURST_T = wt(1, "breaking") + 0.05;
export const crackAt = (t: number) => clamp01((t - CRACK_T0) / (BURST_T - CRACK_T0)) ** 1.4;
/** take-off: the roll starts as the shot opens, the wheels leave on "jet", gear up on "Comet" */
export const ROLL_T0 = T0(3) - 0.8, LIFT_T = wt(2, "jet") - 0.1, GEAR_T = wt(2, "comet") - 0.4;
export const takeoffAt = (t: number) => {
  // distance along the runway (toward -x), height and pitch
  const a = 8, tt = Math.max(0, t - ROLL_T0), x = 90 - 0.5 * a * tt * tt - 8 * tt;
  const air = Math.max(0, t - LIFT_T), h = 0.4 * air * air * 9 + 3.2 * air;
  const pitch = 0.16 * smooth((t - LIFT_T + 0.4) / 0.8);
  return { x, h, pitch };
};
/** the overtaking (shot 4): positions relative to SKY, toward -x */
export const COMET_V = 52, PROP_V = 26; // scene speeds (a cartoon "twice as fast"), m/s
export const HIGH_T = wt(3, "high") - 0.1, FAST_T = wt(3, "fast") - 0.1;
/** the break-up (shot 5) */
export const HEAD1_T = wt(4, "1954") - 0.05, BREAK_T = wt(4, "broke") - 0.1, HEAD2_T = wt(4, "two") - 0.05;
/** the tank (shot 6): lowered, filled, pumped */
export const LOWER_T0 = T0(6) + 0.1, LOWER_T1 = wt(5, "tank") + 0.25, FILL_T0 = wt(5, "tank") + 0.15, FILL_T1 = wt(5, "pressurized") + 0.35;
export const PUMP_T0 = wt(5, "pressurized") - 0.05, RIP_T = wt(6, "ripped") - 0.1;
export const cyclesAt = (t: number) => Math.round(3057 * clamp01((t - PUMP_T0) / (RIP_T - PUMP_T0)) ** 1.6);
/** the pressure pulse 0..1 (in the tank and in flight): one cycle per beat */
export const pumpPulse = (t: number, t0: number, per = 0.62) => (t < t0 ? 0 : 0.5 - 0.5 * Math.cos(((t - t0) / per) * Math.PI * 2));
/** shot 8: the puffs */
export const PUFF_T0 = T0(8) + 0.1;
/** shot 9/10: the stress flow; the corner heats from "stress", cracks on "cracks"; the round panel's check on "no" */
export const HOT_T = wt(8, "stress") - 0.1, CRACK9_T = wt(8, "cracks") - 0.15, EVEN_T = wt(9, "evenly") - 0.1, NOWEAK_T = wt(9, "no") - 0.1;
/** shot 12: the passenger looks at the window on "look"; shot 13: the glow traces the curve from "curve" */
export const LOOK_T = wt(11, "look") - 0.15, TRACE_T0 = wt(12, "curve") - 0.15;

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
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const full = (s: Shot): Cam => ({ fov: 45, roll: 0, ...s });
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const run = (keys: Key[], f: number) => { let cur = full(keys[0].s(f)); for (let i = 1; i < keys.length; i++) { if (f < keys[i].f) break; cur = full(keys[i].s(f)); } return cur; };
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const fs = (id: number) => SHOTS[id - 1].a;
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 47), a * Math.sin(t * 61 + 1), a * 0.6 * Math.sin(t * 53 + 2)];

/** the hook: both cabins framed alike (the window, the passenger beside it); the square side shakes */
const SH = (base: V3, shaky: boolean) => (f: number): Shot => {
  const t = T(f), k = 1 - 0.01 * t, s = shaky ? (t > SHAKE_T ? 0.012 + 0.03 * smooth((t - BURST_T + 0.3) / 0.4) : 0) : 0, j = shakeV(t, s);
  return { pos: add(base, [0.02 + j[0], WIN_Y + 0.0 + j[1], WALL_Z + 2.05 * k + j[2]]), look: add(base, [0.0, WIN_Y - 0.06, WALL_Z]), fov: 56, roll: shaky && t > SHAKE_T ? 0.02 * Math.sin(t * 9) : 0 };
};
// 3: the take-off: low beside the runway behind the engineers, panning with the jet
const S3 = (f: number): Shot => { const t = T(f), p = takeoffAt(t), lx = Math.max(-60, Math.min(70, p.x)); return { pos: [lx * 0.25 + 8, 2.0, 46], look: [lx, 4 + p.h * 0.6, 0], fov: 52, roll: 0.01 }; };
// 4: flying alongside the propeller airliner (it holds still); the Comet sweeps past above
const S4 = (f: number) => { const t = T(f) - T0(4); return { pos: add(SKY, [-PROP_V * t + 13, -1.5, 60]), look: add(SKY, [-PROP_V * t + 15.5, -2.5, 0]), fov: 50, roll: 0.015 } as Shot; };
// 5: the stormy sky: alongside the Comet; pull back as it breaks
const S5 = (f: number): Shot => {
  // track the Comet (root at STORM + (-4 - 4bb, -6bb^2, 0)), pulling back as it breaks
  const t = T(f), bb = Math.max(0, t - BREAK_T), b = smooth(bb / 1.2), lx = -4 - 4 * bb + 13 + 3 * b, ly = -6 * bb * bb * 0.8 - 1;
  return { pos: add(STORM, [lx - 3, ly + 2.5 + 3 * b, 52 + 22 * b]), look: add(STORM, [lx, ly, 0]), fov: 50, roll: -0.03 + 0.01 * Math.sin(t * 1.3) };
};
// 6: the hangar from the gallery, looking down at the tank; push in as the pumping starts
const S6 = (f: number) => dolly(add(HANGAR, [31, 13, 6]), add(HANGAR, [-3, 2.4, 0.5]), pushK(f, fs(6), 0.0016), { fov: 52, roll: 0.01 });
// 7: underwater, close on the cut-out's corner
const S7 = (f: number) => dolly(add(PANEL_W, [0.75, 0.45, 2.7]), add(PANEL_W, [0.6, 0.55, 0]), pushK(f, fs(7), 0.004), { fov: 50, roll: 0.02 });
// 8: alongside the Comet in the sky (its cabin puffing)
const S8 = (f: number) => { const t = T(f) - T0(8); return { pos: add(SKY, [-COMET_V * t + 14, 2, 60]), look: add(SKY, [-COMET_V * t + 14.5, 0.5, 0]), fov: 50, roll: 0.0 } as Shot; };
// 9/10: the skin panel, front on
const S9 = (f: number) => dolly(add(PANEL, [0, 0.1, 3.55]), add(PANEL, [0, 0.0, 0]), pushK(f, fs(9), 0.0014), { fov: 46, roll: 0 });
const S10 = (f: number) => dolly(add(PANEL, [0, 0.1, 3.55]), add(PANEL, [0, 0.0, 0]), pushK(f, fs(10), 0.0014), { fov: 46, roll: 0 });
// 11: the fleet of modern jets above the clouds
const S11 = (f: number) => { const t = T(f) - T0(11); return { pos: add(SKY, [-40 * t + 14, 8, 110]), look: add(SKY, [-40 * t + 10, 0, 0]), fov: 50, roll: 0.02 } as Shot; };
// 12: the modern cabin: the passenger with his drink; a slow push toward the window
const S12 = (f: number): Shot => { const u = glide((T(f) - LOOK_T) / 1.6); return { pos: add(CAB_NEW, [0.36 - 0.2 * u, WIN_Y + 0.02, WALL_Z + 2.7 - 0.9 * u]), look: add(CAB_NEW, [0.3 - 0.2 * u, WIN_Y - 0.12, WALL_Z]), fov: 56, roll: 0 }; };
// 13: close on the window's rounded corner
const S13 = (f: number) => dolly(add(CAB_NEW, [0.02, WIN_Y + 0.02, WALL_Z + 1.3]), add(CAB_NEW, [0.0, WIN_Y, WALL_Z]), pushK(f, fs(13), 0.003), { fov: 48, roll: 0 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: SH(CAB_NEW, false) }], 2: [{ f: 0, s: SH(CAB_OLD, true) }], 3: [{ f: fs(3), s: S3 }], 4: [{ f: fs(4), s: S4 }], 5: [{ f: fs(5), s: S5 }],
  6: [{ f: fs(6), s: S6 }], 7: [{ f: fs(7), s: S7 }], 8: [{ f: fs(8), s: S8 }], 9: [{ f: fs(9), s: S9 }], 10: [{ f: fs(10), s: S10 }],
  11: [{ f: fs(11), s: S11 }], 12: [{ f: fs(12), s: S12 }], 13: [{ f: fs(13), s: S13 }],
};
export const camAt = (id: number, f: number): Cam => { const a = alias(id); return run(CAMS[a.id], f + a.df); };
export const segAt = (id: number, f: number): [number, number] => {
  const al = alias(id), s = SHOTS[al.id - 1];
  return al.df ? [-1e6, 1e6] : [s.a, s.b];
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 3 }, { f: fs(3), cInf: 0.7 }, { f: fs(4), cInf: 0 }, { f: fs(5), cInf: 0 }, { f: fs(6), cInf: 0.6 }, { f: fs(7), cInf: 6 },
  { f: fs(8), cInf: 0 }, { f: fs(9), cInf: 2 }, { f: fs(10), cInf: 2 }, { f: fs(11), cInf: 0 }, { f: fs(12), cInf: 4 }, { f: fs(13), cInf: 4 }, { f: fs(14), cInf: 3 },
];
export const dofAt = (f: number) => { let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++; const d = DOF[i]; return { cInf: d.cInf, focus: d.focus }; };
