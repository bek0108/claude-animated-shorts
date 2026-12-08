// Cast and effects of "The Ship With Nobody Aboard", shot by shot. Everybody MOVES: walkers travel along paths with
// planted side-view steps (phase from distance walked), people who stop keep living (weight shifts, head turns, looks,
// gestures), climbers climb, rowers row, the writer writes. Characters are lit camera-facing cards (cards.ts); effects
// (steam, puffs, lantern glow, gulls, the thought cloud) are unlit cards.
import * as THREE from "three";
import { Pen, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxPuff } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxSmoke } from "./fx";
import {
  FPS, SHOTS, V3, La, wt, smooth, clamp01, hh, DECK, RAIL, beamAt, CABIN_HOUSE, FORE_MAST, MAIN_MAST, CHOCKS, WHEEL, LADDER_X,
  ROWBOAT, WHARF_Z, WHARF_Y, GANGWAY_X, shipPose, toWorld, TABLE, FOCSLE, HOLD, PUMP, DESK, STREET, DISHES, dishGone, dishT,
  SAIL_T, dockShift, THOUGHT_T, DOYLE_TURN_T, deveau4X, yawlAt, CUT1B, CUT1C, CUT3B, CUT6B, CUT10B, CUT11B, CUT12B, YAWL_LOWER0, T0,
} from "./story";

// ---------------- outfits (1872 / 1884) ----------------
const DEVEAU: Outfit = { jacket: "#2f4a6e", pants: "#3a3a44", boots: "#2a2024", hat: "cap", cap: "#26304a", beard: "#4a3020", skin: SKINS[1] };
const sailor = (v: number): Outfit => ({
  jacket: ["#8a3a30", "#3a6a5a", "#d8d0bc", "#5a5a72", "#b0823a", "#2f3e5a", "#6a4a3a"][v % 7], pants: ["#3b3f52", "#4a4038", "#2e3446"][v % 3],
  boots: "#2a2024", hat: ["flatcap", "hair", "flatcap", "bowler", "hair", "flatcap", "hair"][v % 7], cap: ["#3a3a44", "#5a4a3a", "#4a3a2a"][v % 3],
  hair: ["#3a2a20", "#7a5a3a", "#1a1a1a", "#a06a3a"][v % 4], skin: SKINS[(v * 3 + 1) % 4], beard: v % 3 === 1 ? "#5a3a2a" : undefined,
  moustache: v % 3 === 2 ? "#3a2a20" : undefined,
});
const BRIGGS: Outfit = { jacket: "#1f2638", pants: "#2a2e3a", boots: "#1a1820", hat: "cap", cap: "#1a2030", buttons: "#e8c45a", beard: "#6a4a30", skin: SKINS[0], build: "stout" };
const SARAH: Outfit = { jacket: "#5a3a6a", pants: "#3a2a40", boots: "#2a2024", dress: "#7a4a86", hat: "bonnet", skin: SKINS[0] };
const SOPHIA: Outfit = { jacket: "#f0b0a8", pants: "#f0e0d0", boots: "#5a3b2a", dress: "#e07a7a", hat: "hair", hair: "#d8a860", build: "kid", skin: SKINS[0] };
const DOYLE: Outfit = { jacket: "#5a4636", pants: "#3a3a40", boots: "#2a2024", hat: "hair", hair: "#6a4a2a", moustache: "#5a3a22", build: "stout", skin: SKINS[2] };
const reader = (v: number): Outfit => v % 2
  ? { jacket: ["#3a3a50", "#5a3a2a", "#2a4a3a"][v % 3], pants: "#2a2a30", boots: "#1a1820", hat: ["tophat", "bowler", "tophat"][v % 3], cap: "#222", moustache: v % 4 === 1 ? "#4a3020" : undefined, skin: SKINS[v % 4] }
  : { jacket: ["#6a3a5a", "#3a5a7a", "#7a5a3a"][v % 3], pants: "#3a2a40", boots: "#2a2024", dress: ["#8a4a6a", "#4a6a8a", "#9a7a4a"][v % 3], hat: "bonnet", skin: SKINS[(v + 1) % 4] };
const NEWSBOY: Outfit = { jacket: "#8a6a3a", pants: "#3b3f52", boots: "#3a2a24", hat: "flatcap", cap: "#5a4a3a", build: "kid", skin: SKINS[1] };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Path = [number, number, number][]; // [t, x, z]
/** where a walker is at t along a timed path: position, heading, distance walked so far, moving? */
const along = (path: Path, t: number) => {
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
type Live = { expr?: Expr; fo?: FrontOpts; so?: SideOpts; run?: boolean; stride?: number };
/** a walker: side-view planted steps while moving (front stroll when coming at the lens), alive when standing still.
 *  toW maps path (x, z) + y to world (ship-local paths use the ship pose). */
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, y: number, live: (t: number, moving: boolean) => Live,
  toW: (x: number, y: number, z: number) => V3 = (x, yy, z) => [x, yy, z], scale = 1, shadow = true) => {
  const a = along(path, t), L = live(t, a.moving);
  const [wx, wy, wz] = toW(a.x, y, a.z);
  const stride = L.stride ?? (L.run ? 1.25 : 0.72);
  const blink = lidAt(t, who.i);
  if (a.moving) {
    // heading in world (ship yaw is 0, so local headings are world headings)
    const v = viewOf(cam, wx, wz, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60);
    const expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, wx, wy, wz, v,
      { mode: L.run ? "run" : "stroll", phase: ph, expr, blink, ...L.fo },
      { mode: "march", phase: ph, expr, blink, stomp: L.run ? 0.9 : 0.55, stride: stride * Math.max(0.35, v.fs), ...L.so }, scale));
  } else {
    // standing still is never frozen: weight shift, a slow sway, head turns
    const sway = 2.2 * Math.sin(t * 1.3 + who.i), look = L.fo?.look ?? q(Math.sin(t * 0.9 + who.i * 1.7), 4);
    out.places.push(person(cam, who, wx, wy + 0.012 * Math.max(0, Math.sin(t * 2.6 + who.i)), wz, front,
      { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(sway, 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), look, ...L.fo }, {}, scale));
  }
  if (shadow) blob(out, wx, wy + 0.01, wz, scale);
  return a;
};
/** someone doing something in place (no walking): living pose + optional bob */
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), ...fo }, {}, scale));
  if (shadow) blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const onShip = (id: number, t: number) => { const pose = shipPose(id, t); return (x: number, y: number, z: number) => toWorld(pose, [x, y, z]); };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------------- effects ----------------
const glowWarm = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,210,120,1)"); gr.addColorStop(0.3, "rgba(255,160,70,0.45)"); gr.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const steamDraw = (p: Pen) => {
  for (let i = 0; i < 4; i++) p.ell(200 + 40 * Math.sin(i * 2.1), 260 - i * 50, 60 - i * 8, 50 - i * 6, "rgba(255,255,255,0.55)", 0);
};
/** a wisp of steam rising from a cup at (x, y, z) */
const steam = (out: Stage, t: number, x: number, y: number, z: number) => {
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.6 + k / 3) % 1, s = 0.12 + 0.22 * u;
    out.fx.push({ key: "steam", cw: 400, ch: 400, draw: steamDraw, x: x + 0.04 * Math.sin(t * 3 + k * 2), y: y + 0.05 + 0.45 * u, z, w: s, h: s, soft: true });
  }
};
/** a seagull: two flapping wings, unlit dark-grey + white */
const gullDraw = (k: number) => (p: Pen) => {
  const up = 26 * Math.sin(k * Math.PI * 2);
  p.stroke([[30, 100 - up], [80, 92 - up * 0.2], [120, 108]], 9, "#2c2a30");
  p.stroke([[210, 100 - up], [160, 92 - up * 0.2], [120, 108]], 9, "#2c2a30");
  p.stroke([[36, 100 - up], [80, 93 - up * 0.2], [120, 108]], 4, "#f4f4f2");
  p.stroke([[204, 100 - up], [160, 93 - up * 0.2], [120, 108]], 4, "#f4f4f2");
};
const gulls = (out: Stage, t: number, c: V3, r: number, n = 3) => {
  for (let i = 0; i < n; i++) {
    const a = t * (0.35 + 0.08 * i) + i * 2.1, k = q((t * 2.4 + i * 0.37) % 1, 8);
    out.fx.push({ key: `gull${k}`, cw: 240, ch: 200, draw: gullDraw(k), x: c[0] + r * Math.cos(a), y: c[1] + 2 * Math.sin(t * 0.7 + i), z: c[2] + r * 0.6 * Math.sin(a), w: 1.3, h: 1.08 });
  }
};
/** the thought cloud over Doyle's head: a cloud with a plate, a cup and a loaf drawn in it; k = grow 0..1 */
const thoughtDraw = (p: Pen) => {
  const C = "#fbf8f0";
  for (const [x, y, r] of [[150, 300, 80], [240, 250, 100], [340, 270, 95], [420, 320, 75], [280, 350, 110], [180, 370, 70], [380, 390, 70]] as const) p.ell(x, y, r, r * 0.8, C, 7);
  for (const [x, y, r] of [[150, 300, 76], [240, 250, 96], [340, 270, 91], [420, 320, 71], [280, 350, 106], [180, 370, 66], [380, 390, 66]] as const) p.ell(x, y, r, r * 0.8, C, 0);
  p.ell(90, 470, 26, 20, C, 6); p.ell(50, 530, 15, 12, C, 5);
  p.ell(250, 330, 80, 26, "#ffffff", 5); p.ell(250, 322, 50, 16, "#8a4a2a", 3); p.ell(285, 318, 14, 9, "#e8c060", 2);
  p.poly([[340, 270], [390, 270], [384, 320], [346, 320]], "#ffffff", 5); p.arc(394, 292, 14, 14, -80, 80, 5);
  for (let i = 0; i < 3; i++) p.arc(352 + i * 14, 240 - i * 6, 8, 18, 200, 340, 3, "#9a9aa8");
  p.ell(170, 330, 50, 28, "#c98a44", 5);
};

// ---------------- shots ----------------
const D = (id: number, i: number, o: Outfit, key: string) => W(i, o, key);

/** shot 1: the boarding party climbs the side; the table; running about the empty deck */
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT1B) {
    const toW = onShip(1, t), pose = shipPose(1, t), bz = beamAt(LADDER_X);
    for (let k = 0; k < 3; k++) {
      const who = D(1, 1 + k, k === 0 ? DEVEAU : sailor(k + 2), k === 0 ? "deveau" : `ds${k}`);
      const c0 = 0.75 + k * 1.15, c1 = c0 + 1.35, step = c1 + 0.35;
      if (t < c0) { // waiting in the boat, looking up at the empty ship
        const bp = toWorld(pose, ROWBOAT), x = bp[0] - 1.2 + k * 0.9;
        actor(out, cam, who, [x, 0.55 + 0.12 * Math.sin(1.3 * t + 0.5), bp[2] + 0.1 * (k - 1)], t, { expr: k === 0 ? "stern" : "nervous", look: -1, headTilt: -6 }, 1, false);
      } else if (t < c1) { // climbing the ladder, hand over hand
        const u = (t - c0) / (c1 - c0), y = 0.6 + (RAIL - 0.75) * smooth(u), gk = q((u * 3.2) % 1, 8);
        const p = toW(LADDER_X, y, bz + 0.42 - 0.05 * y / RAIL);
        out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "march", phase: gk, lift: 90, gesture: "climb", gk, expr: "stern", blink: 0, look: 0 }, {}));
      } else if (t < step) { // over the rail
        const u = smooth((t - c1) / (step - c1)), p = toW(LADDER_X - 0.2 * u, RAIL - 0.15 + 0.25 * Math.sin(u * Math.PI) - (RAIL - DECK - 0.15) * u * u, bz + 0.3 - 1.1 * u);
        out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "fall", expr: "nervous", blink: 0 }, {}));
      } else { // walking aft along the deck, calling out, looking about
        walker(out, cam, who, [[step, LADDER_X - 0.2, bz - 0.8], [step + 4, LADDER_X - 4.6 - k * 0.6, bz - 1.2 - k * 0.5]], t, DECK, (tt, mv) => ({
          expr: k === 0 ? "stern" : "nervous", fo: mv ? {} : { gesture: k === 1 ? "up" : undefined, gk: q((tt * 2) % 1, 8), look: q(Math.sin(tt * 2 + k), 4) } }), toW);
      }
    }
    // the oarsman stays in the boat, holding it alongside
    const bp = toWorld(pose, ROWBOAT);
    out.places.push(person(cam, D(1, 5, sailor(6), "oars"), bp[0] + 1.6, 0.42 + 0.12 * Math.sin(1.3 * t + 0.5), bp[2] + 0.1, front,
      { mode: "sit", gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 2.2), 10), expr: "neutral", blink: lidAt(t, 5), look: -1 }, {}));
    gulls(out, t, [2, 18, -4], 14);
  } else if (f < CUT1C) {
    const [tx, , tz] = TABLE;
    steam(out, t, tx + 0.6, 0.9, tz - 0.28);
    const tStop = wt(1, "table") - 0.25;
    walker(out, cam, D(1, 1, DEVEAU, "deveau"), [[CUT1B / FPS - 0.1, tx + 1.85, tz - 3.0], [tStop, tx + 1.45, tz - 1.45]], t, 0, (tt, mv) => ({
      expr: tt > wt(1, "table") - LEAD ? "shock" : "stern", fo: mv ? {} : { look: -1, headTilt: -4 } }));
  } else {
    // nobody aboard: they scatter over the deck, searching, calling
    const toW = onShip(1, t), t0 = CUT1C / FPS;
    walker(out, cam, D(1, 1, DEVEAU, "deveau"), [[t0, -6.0, 0.6], [t0 + 1.2, -2.2, 1.8], [t0 + 2.2, 0.8, 1.8]], t, DECK, (tt, mv) => ({ run: true, expr: "shock", fo: mv ? {} : { gesture: "up", gk: q((tt * 2) % 1, 8) } }), toW);
    walker(out, cam, D(1, 2, sailor(3), "ds1"), [[t0, -3, -1.2], [t0 + 1.8, 9.5, -1.4]], t, DECK, () => ({ run: true, expr: "nervous" }), toW);
    walker(out, cam, D(1, 3, sailor(4), "ds2"), [[t0, 2, 2.4], [t0 + 0.8, 2, 2.4], [t0 + 2.0, 6.8, 0.8]], t, DECK, (tt, mv) => ({ run: true, expr: "shock", fo: mv ? {} : { gesture: "up", gk: q((tt * 2.5) % 1, 8) } }), toW);
    gulls(out, t, [0, 22, 0], 16);
  }
};

/** shot 2: New York. The captain and his family walk to the gangway and go aboard; she sails; the wharf waves */
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const t0 = T0(2), toW = onShip(2, t), [ddx, ddz] = dockShift(t);
  const wz = WHARF_Z + 2.0;
  const board = (who: Who, start: number, delay: number, kid = false) => {
    // along the wharf toward the gangway, up the gangway, then to the rail to wave
    const a = t0 + delay, b = a + (start - GANGWAY_X) / 1.35, up = b + 1.15;
    if (t < b) walker(out, cam, who, [[a, start, wz], [b, GANGWAY_X, wz]], t, WHARF_Y, () => ({ expr: kid ? "grin" : "smile", stride: kid ? 0.5 : 0.72 }));
    else if (t < up) {
      const u = (t - b) / (up - b), z = wz - (wz - 3.6) * u, y = WHARF_Y + (RAIL + 0.05 - WHARF_Y) * Math.min(1, u * 1.2);
      const v = viewOf(cam, GANGWAY_X, z, 0, -1), ph = q(((t - b) * 1.6) % 1, 60);
      const p = toW(GANGWAY_X, y, z);
      out.places.push(person(cam, who, p[0], p[1], p[2], v, { mode: "stroll", phase: ph, expr: "smile", blink: 0 }, { mode: "march", phase: ph, expr: "smile", stride: 0.5 }));
    } else {
      const k = Math.min(1, (t - up) / 0.6), x = GANGWAY_X + (who.i - 21) * 0.9 * k, p = toW(x, DECK + (kid ? 0.55 : 0), 3.1);
      const waving = t > SAIL_T - LEAD;
      out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "stand", expr: waving ? "grin" : "smile", wave: waving ? q(Math.sin(t * 9 + who.i), 10) : undefined, blink: lidAt(t, who.i), tilt: q(2 * Math.sin(t * 1.4 + who.i), 2) }, {}));
    }
  };
  board(D(2, 21, BRIGGS, "briggs"), GANGWAY_X + 3.2, 0);
  board(D(2, 22, SARAH, "sarah"), GANGWAY_X + 5.6, 0.25);
  board(D(2, 23, SOPHIA, "sophia"), GANGWAY_X + 6.6, 0.25, true);
  // the crew already aboard: one going up the shrouds, two hauling a line, one at the bow
  const climb = clamp01((t - t0 - 0.3) / 4.5), sp = toW(FORE_MAST - 0.6, RAIL + 0.3 + 7 * climb, beamAt(FORE_MAST - 0.6) - 0.1);
  out.places.push(person(cam, D(2, 30, sailor(0), "c0"), sp[0], sp[1], sp[2], front, { mode: "march", phase: q((t * 1.4) % 1, 12), lift: 90, gesture: "climb", gk: q((t * 1.4) % 1, 8), expr: "neutral", blink: lidAt(t, 30) }, {}));
  for (let k = 0; k < 2; k++) {
    const p = toW(MAIN_MAST + 1.2 + k * 0.9, DECK, 1.2), pose = q(0.5 + 0.5 * Math.sin(t * 3 + k * 1.2), 10);
    out.places.push(person(cam, D(2, 31 + k, sailor(1 + k), `c${1 + k}`), p[0], p[1], p[2], { side: true, mirror: true }, {}, { mode: "push", pose, expr: "pained", blink: lidAt(t, 31 + k) }));
  }
  // dockers on the wharf: one wheels past with a sack, then both wave her off
  walker(out, cam, D(2, 40, sailor(5), "dock0"), [[t0, 10, wz + 5], [t0 + 4.5, 2, wz + 4], [SAIL_T + 3, 2, wz + 4]], t, WHARF_Y, (tt, mv) => ({
    expr: "smile", fo: mv ? {} : { wave: tt > SAIL_T ? q(Math.sin(tt * 8), 10) : undefined } }), (x, y, z) => [x + ddx, y, z + ddz]);
  const dp = dockShift(t);
  actor(out, cam, D(2, 41, sailor(4), "dock1"), [6 + dp[0], WHARF_Y, wz + 1.2 + dp[1]], t, { expr: t > SAIL_T ? "grin" : "smile", wave: t > SAIL_T - LEAD ? q(Math.sin(t * 8 + 1), 10) : undefined });
  gulls(out, t, [4, 16, 10], 12, 2);
};
/** shot 3: Briggs at the wheel, Sarah crossing the deck, Sophia running round her, the seven crew at work */
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const toW = onShip(3, t), f = t * FPS;
  // Briggs strides out of his cabin to midships and waves to us on his name
  const t0 = T0(3);
  walker(out, cam, D(3, 21, BRIGGS, "briggs"), [[t0 - 0.3, CABIN_HOUSE.x1 + 0.5, 0.6], [t0 + 1.6, -4.4, 1.7]], t, DECK, (tt, mv) => ({
    expr: tt > wt(3, "briggs") - LEAD ? "grin" : "smile",
    fo: mv ? {} : tt < wt(3, "wife") ? { wave: q(Math.sin(tt * 9), 10), look: 1 } : { look: -1 } }), toW);
  // Sarah comes out after him and crosses toward the rail
  const ts = wt(3, "wife") - 0.7;
  const sa = t < ts ? along([[ts, CABIN_HOUSE.x1 + 0.5, 0.6]], t) : walker(out, cam, D(3, 22, SARAH, "sarah"), [[ts, CABIN_HOUSE.x1 + 0.5, 0.6], [ts + 1.9, -2.6, 2.5]], t, DECK,
    (tt, mv) => ({ expr: "smile", fo: mv ? {} : { look: -1, tilt: q(2 * Math.sin(tt * 1.6), 2) } }), toW);
  // Sophia runs circles round her mother
  const tk = wt(3, "daughter") - 0.9, ang = Math.max(0, t - tk) * 2.6;
  const kx = sa.x + 0.9 * Math.cos(ang), kz = sa.z + 0.7 * Math.sin(ang);
  if (t > tk) {
    const p = toW(kx, DECK, kz), v = viewOf(cam, p[0], p[2], -Math.sin(ang), Math.cos(ang)), ph = q((t * 2.2) % 1, 60);
    out.places.push(person(cam, D(3, 23, SOPHIA, "sophia"), p[0], p[1] + 0.06 * Math.abs(Math.sin(t * 7)), p[2], v,
      { mode: "run", phase: ph, expr: "laugh", blink: 0 }, { mode: "march", phase: ph, expr: "laugh", stride: 0.6 * v.fs, stomp: 0.9 }));
    blob(out, p[0], p[1] + 0.01, p[2], 0.6);
  }
  if (f >= CUT3B - 30) {
    // the seven crew, all busy
    const climb = clamp01((t - CUT3B / FPS + 0.8) / 3), sp = toW(FORE_MAST - 0.8, RAIL + 0.3 + 6.5 * climb, beamAt(FORE_MAST - 0.8) - 0.1);
    out.places.push(person(cam, D(3, 30, sailor(0), "c0"), sp[0], sp[1], sp[2], front, { mode: "march", phase: q((t * 1.5) % 1, 12), lift: 90, gesture: "climb", gk: q((t * 1.5) % 1, 8), expr: "grin", blink: lidAt(t, 30) }, {}));
    for (let k = 0; k < 2; k++) {
      const p = toW(MAIN_MAST + 1.0 + k * 0.85, DECK, -1.4), pose = q(0.5 + 0.5 * Math.sin(t * 3.2 + k * 1.1), 10);
      out.places.push(person(cam, D(3, 31 + k, sailor(1 + k), `c${1 + k}`), p[0], p[1], p[2], { side: true, mirror: true }, {}, { mode: "push", pose, expr: "pained", blink: lidAt(t, 31 + k) }));
      blob(out, p[0], p[1] + 0.01, p[2]);
    }
    const t3 = CUT3B / FPS - 1;
    walker(out, cam, D(3, 33, sailor(3), "c3"), [[t3, -0.5, 1.8], [t3 + 1.6, 2.2, 1.8], [t3 + 3.2, -0.5, 1.8]], t, DECK, () => ({ expr: "whistle", fo: { prop: ["brush", q(Math.sin(t * 10) * 0.5 + 0.5, 10)] } }), toW);
    walker(out, cam, D(3, 34, sailor(4), "c4"), [[t3, 9.5, -1.6], [t3 + 4, 4.4, -2.4]], t, DECK, () => ({ expr: "smile" }), toW);
    walker(out, cam, D(3, 35, sailor(5), "c5"), [[t3, 1.0, -2.6], [t3 + 4, 9.0, -1.5]], t, DECK, () => ({ expr: "neutral" }), toW);
    actor(out, cam, D(3, 36, sailor(6), "c6"), toW(12.5, DECK, 0.4), t, { expr: "grin", wave: q(Math.sin(t * 7), 10) });
  }
  gulls(out, t, [-6, 15, 3], 10, 2);
};

/** shot 4: crew quarters. Deveau walks past the food and the clothes and picks up a pipe; another sailor rummages */
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const [, , fz] = FOCSLE, tp = wt(4, "pipes") - 0.25, x = deveau4X(t), z = fz + 0.2;
  if (t < tp) {
    const v = { side: true, mirror: false }, ph = q(((x - FOCSLE[0]) / (1.6 * 0.72)) % 1, 60);
    const lookClothes = t > wt(4, "dry") - LEAD && t < wt(4, "even") - LEAD;
    out.places.push(person(cam, D(4, 1, DEVEAU, "deveau"), x, 0, z, v, {}, { mode: "march", phase: ((ph % 1) + 1) % 1, expr: lookClothes ? "whistle" : "stern", stride: 0.72, stomp: 0.55, blink: lidAt(t, 1) }));
  } else {
    const k = t - tp;
    out.places.push(person(cam, D(4, 1, DEVEAU, "deveau"), x, 0, z, front, { mode: "stand", prop: k > 0.15 ? "pipe" : undefined, expr: k > 0.3 ? "shock" : "stern",
      look: 1, blink: lidAt(t, 1), headTilt: q(-4 + 3 * Math.sin(t * 2), 2), tilt: q(2 * Math.sin(t * 1.5), 2) }, {}));
  }
  blob(out, x, 0.01, z);
  // a second sailor kneeling by the bunks, going through a sea chest
  out.places.push(person(cam, D(4, 2, sailor(3), "ds1"), FOCSLE[0] + 4.4, 0, fz - 0.2, front, { mode: "sit", gesture: "write", gk: q(Math.sin(t * 6), 8), expr: "nervous", look: 1, blink: lidAt(t, 2) }, {}));
  blob(out, FOCSLE[0] + 4.4, 0.01, fz - 0.2);
};

/** a lantern's warm glow around (x, y, z) */
const lanternGlow = (out: Stage, t: number, x: number, y: number, z: number, s = 1) => {
  out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x, y, z, w: 3.2 * s, h: 3.2 * s, glow: 0.55 + 0.06 * Math.sin(t * 11), additive: true });
};

/** shot 5: the hold by lantern: Deveau walks the rows of barrels, another sailor knocks on them */
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const t0 = T0(5), [hx, , hz] = HOLD;
  const a = walker(out, cam, D(5, 1, DEVEAU, "deveau"), [[t0, hx - 6.5, hz + 0.7], [t0 + 3.6, hx + 1.0, hz + 0.7]], t, 0, () => ({ expr: "stern", so: { carry: "lantern" }, fo: { prop: "lantern" } }));
  lanternGlow(out, t, a.x + 0.55, 1.15, a.z + 0.1, 1.2);
  const kx = hx - 1.5;
  out.places.push(person(cam, D(5, 2, sailor(3), "ds1"), kx, 0, hz - 1.0, front, { mode: "stand", gesture: "point", gk: q(Math.abs(Math.sin(t * 6)), 8), expr: "whistle", look: -1, blink: lidAt(t, 2), headTilt: q(5 * Math.sin(t * 1.5), 2) }, {}));
  blob(out, kx, 0.01, hz - 1.0);
  lanternGlow(out, t, kx - 0.6, 2.3, hz - 1.0, 0.8);
};

/** shot 6: they run to the chocks: the lifeboat is gone */
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const toW = onShip(6, t), t0 = T0(6), f = t * FPS;
  if (f < CUT6B) {
    actor(out, cam, D(6, 1, DEVEAU, "deveau"), toW(CHOCKS[0] - 0.6, DECK, 1.5), t, { expr: "shock", gesture: "point", gk: q(Math.abs(Math.sin(t * 5)), 8), look: -1 });
    walker(out, cam, D(6, 2, sailor(3), "ds1"), [[t0, 8, 2.2], [t0 + 1.8, 0.4, 2.0]], t, DECK, (tt, mv) => ({ run: true, expr: "shock", fo: mv ? {} : { gesture: "up", gk: q((tt * 2.2) % 1, 8) } }), toW);
    walker(out, cam, D(6, 3, sailor(4), "ds2"), [[t0 + 0.3, 9, -0.6], [t0 + 2.2, 0.9, -0.8]], t, DECK, () => ({ run: true, expr: "nervous" }), toW);
  } else {
    // at the starboard rail, staring out at the empty sea
    const tt = CUT6B / FPS;
    walker(out, cam, D(6, 1, DEVEAU, "deveau"), [[tt, CHOCKS[0] - 0.8, 1.6], [tt + 0.9, CHOCKS[0] - 1.0, 2.9]], t, DECK, () => ({ expr: "shock", fo: { look: 0 } }), toW);
    walker(out, cam, D(6, 2, sailor(3), "ds1"), [[tt, 0.4, 1.2], [tt + 0.8, 0.2, 2.9]], t, DECK, (t2, mv) => ({ run: true, expr: "nervous", fo: mv ? {} : { gesture: "shrug" } }), toW);
  }
  gulls(out, t, [0, 14, 12], 12, 3);
};

/** shot 7: the table. The dinner vanishes dish by dish; the sailors gape, then shrug */
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const [tx, , tz] = TABLE;
  if (!dishGone(7, t, 3)) steam(out, t, tx + 0.6, 0.9, tz - 0.28);
  const DX = [-0.55, 0.5, -0.1, 0.6, -0.7, 0.05, 0.95], DZ = [0.25, 0.25, -0.25, -0.28, -0.25, 0.3, 0.05];
  for (let i = 0; i < DISHES; i++) {
    const u = (t - dishT(i)) / 0.45;
    if (u >= 0 && u < 1) { const uu = q(u, 12); out.fx.push({ key: `puff${uu}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, uu), x: tx + DX[i], y: 0.95, z: tz + DZ[i], w: 0.6, h: 0.6, soft: true }); }
  }
  const gone = t > wt(7, "existed") + 0.2, twist = t > wt(7, "twist") - LEAD;
  const ex = (i: number): Expr => gone ? (i ? "dazed" : "shock") : t > wt(7, "never") - LEAD ? "shock" : twist ? "nervous" : "stern";
  const t0 = T0(7);
  walker(out, cam, D(7, 1, DEVEAU, "deveau"), [[t0, tx - 1.0, tz - 1.25], [t0 + 1.0, tx - 0.6, tz - 1.2]], t, 0, () => ({ expr: ex(0), fo: { gesture: gone ? "shrug" : undefined, look: gone ? 1 : -1 } }));
  walker(out, cam, D(7, 2, sailor(3), "ds1"), [[t0, tx + 1.9, tz - 1.6], [t0 + 1.4, tx + 1.3, tz - 1.15]], t, 0, (tt) => ({ expr: ex(1), fo: { gesture: gone ? "up" : undefined, gk: q((tt * 2) % 1, 8), look: -1 } }));
};

/** shot 8: Conan Doyle writing at night; the dinner appears in a thought cloud; he turns to us and grins */
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const [dx, , dz] = DESK, turned = t > DOYLE_TURN_T;
  out.places.push(person(cam, D(8, 50, DOYLE, "doyle"), dx - 0.05, 0.42, dz - 0.6, front, turned
    ? { mode: "sit", expr: t > wt(8, "doyle") - LEAD ? "grin" : "smile_closed", gesture: "point", gk: q(Math.abs(Math.sin(t * 3)), 8), look: 0, blink: lidAt(t, 50), headTilt: q(4 * Math.sin(t * 1.3), 2) }
    : { mode: "sit", expr: t > THOUGHT_T ? "grin" : "smile_closed", gesture: "write", gk: q(Math.sin(t * 9), 10), look: -1, blink: lidAt(t, 50), headTilt: q(-6 + 3 * Math.sin(t * 2.3), 2), tilt: q(2 * Math.sin(t * 2.3), 2) }, {}));
  out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x: dx + 0.65, y: 1.22, z: dz - 0.15, w: 2.4, h: 2.4, glow: 0.7 + 0.05 * Math.sin(t * 13), additive: true });
  const k = smooth((t - THOUGHT_T) / 0.5);
  if (k > 0) out.fx.push({ key: "thought", cw: 520, ch: 560, draw: thoughtDraw, x: dx + 0.85, y: 2.05 + 0.04 * Math.sin(t * 2), z: dz - 0.2, w: 1.25 * k, h: 1.35 * k });
};

/** shot 9: a London street, 1884: everybody reading the story, a newsboy waving the magazine */
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const t0 = T0(9) - 0.3, [sx, , sz] = STREET;
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, x0 = sx - 8 + i * 3.4, z = sz - 3.5 + (i % 3) * 1.6, rd = i % 3 !== 1;
    walker(out, cam, D(9, 60 + i, reader(i), `r${i}`), [[t0, x0, z], [t0 + 4.5, x0 + dir * 4.2, z]], t, 0, (tt) => rd
      ? ({ expr: tt > T0(9) + 0.4 + i * 0.3 ? (i % 2 ? "shock" : "grin") : "neutral", stride: 0.5, fo: { prop: "paper" } })
      : ({ expr: "smile" }));
  }
  actor(out, cam, D(9, 70, NEWSBOY, "newsboy"), [sx + 3.5, 0.12 + 0.08 * Math.abs(Math.sin(t * 6)), sz - 5.6], t, { expr: "laugh", wave: q(Math.sin(t * 10), 10) }, 1);
  actor(out, cam, D(9, 71, reader(2), "r6"), [sx + 6.5, 0, sz - 1.5], t, { expr: "shock", gesture: "up", gk: q((t * 2) % 1, 8) });
};

/** shot 10: the hold again, half flooded; the pump in pieces */
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const t0 = T0(10), [hx, , hz] = HOLD, f = t * FPS;
  if (f < CUT10B) {
    const a = walker(out, cam, D(10, 1, DEVEAU, "deveau"), [[t0, hx + 1.5, hz + 0.6], [CUT10B / FPS, hx + 6.6, hz + 0.6]], t, 0,
      () => ({ expr: "nervous", stride: 0.55, so: { carry: "lantern" }, fo: { prop: "lantern" } }), undefined, 1, false);
    lanternGlow(out, t, a.x + 0.55, 1.15, a.z + 0.1, 1.2);
  } else {
    const p: V3 = [PUMP[0] - 0.15, 0, PUMP[2] - 0.95];
    actor(out, cam, D(10, 1, DEVEAU, "deveau"), p, t, { expr: t > wt(10, "apart") - LEAD ? "shock" : "stern", prop: "lantern", look: 1, headTilt: q(-8 + 2 * Math.sin(t * 2), 2) }, 1, false);
    lanternGlow(out, t, p[0] + 0.45, 1.25, p[2] + 0.1, 1.1);
  }
  // drips from the deck above, rings on the water
  for (let i = 0; i < 4; i++) {
    const per = 1.1 + 0.3 * i, u = ((t + i * 0.37) % per) / 0.5;
    if (u < 1) out.fx.push({ key: `ring${q(u, 10)}`, cw: 256, ch: 256, draw: ringDraw(q(u, 10)), x: hx + 2 + i * 2.1, y: 0.77, z: hz + 1.2 - (i % 2) * 2, w: 0.9, h: 0.9, flat: true, soft: true });
  }
};
const ringDraw = (u: number) => (p: Pen) => { p.ell(128, 128, 30 + 90 * u, 30 + 90 * u, null, 6 * (1 - u) + 0.5); };

/** shot 11: Briggs orders everyone into the yawl; then they row away from the ship */
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const toW = onShip(11, t), f = t * FPS, t0 = T0(11);
  if (f < CUT11B) {
    actor(out, cam, D(11, 21, BRIGGS, "briggs"), toW(MAIN_MAST + 1.2, DECK, 1.3), t, t < wt(11, "so") ? { expr: "nervous", gesture: "point", gk: q(Math.abs(Math.sin(t * 4)), 8), look: -1 } : { expr: "stern", gesture: "up", gk: q((t * 2.5) % 1, 8) });
    for (let k = 0; k < 2; k++) {
      const p = toW(CHOCKS[0] - 1.6 + k * 2.6, DECK, 2.6), pose = q(0.5 + 0.5 * Math.sin(t * 3 + k), 10);
      out.places.push(person(cam, D(11, 31 + k, sailor(1 + k), `c${1 + k}`), p[0], p[1], p[2], { side: true, mirror: k === 0 }, {}, { mode: "push", pose, expr: "pained", blink: lidAt(t, 31 + k) }));
      blob(out, p[0], p[1] + 0.01, p[2]);
    }
    walker(out, cam, D(11, 22, SARAH, "sarah"), [[t0, CABIN_HOUSE.x1 + 0.6, 0.3], [t0 + 2.6, CHOCKS[0] - 0.4, 2.4]], t, DECK, () => ({ expr: "nervous" }), toW);
    walker(out, cam, D(11, 23, SOPHIA, "sophia"), [[t0 + 0.2, CABIN_HOUSE.x1 + 0.2, 0.9], [t0 + 2.8, CHOCKS[0] - 1.0, 2.3]], t, DECK, () => ({ expr: "nervous", stride: 0.5 }), toW, 1);
    walker(out, cam, D(11, 33, sailor(3), "c3"), [[t0, 6, -1], [t0 + 3, 1.2, 1.6]], t, DECK, () => ({ run: true, expr: "nervous" }), toW);
  } else {
    const ya = yawlAt(11, t);
    if (ya) seatedInYawl(out, cam, t, ya.p, ya.rot[1], 1);
  }
  gulls(out, t, [-4, 14, 8], 12, 2);
};
/** the ten in the yawl: five we can see, two of them rowing */
const seatedInYawl = (out: Stage, cam: CamInfo, t: number, p: V3, yaw: number, scale: number) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (lx: number, lz: number): V3 => [p[0] + lx * c + lz * s, p[1] - 0.55, p[2] - lx * s + lz * c];
  const row = q(0.5 + 0.5 * Math.sin(t * 2.4), 10);
  const seat: [Who, number, number, FrontOpts][] = [
    [D(11, 21, BRIGGS, "briggs"), -2.0, 0, { expr: "stern", look: -1 }],
    [D(11, 31, sailor(1), "c1"), -0.7, -0.25, { gesture: "row", gk: row, expr: "pained" }],
    [D(11, 32, sailor(2), "c2"), -0.7, 0.3, { gesture: "row", gk: row, expr: "pained" }],
    [D(11, 22, SARAH, "sarah"), 0.6, 0, { expr: "nervous", look: -1 }],
    [D(11, 23, SOPHIA, "sophia"), 1.4, 0, { expr: "neutral", look: -1 }],
  ];
  for (const [who, lx, lz, fo] of seat) {
    const w = at(lx * scale, lz * scale);
    out.places.push(person(cam, who, w[0], w[1], w[2], front, { mode: "sit", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.4 + who.i), 2), ...fo }, {}, scale));
  }
};

/** shot 12: she sails on alone; the yawl a speck on the empty sea */
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f >= CUT12B) {
    const ya = yawlAt(12, t);
    if (ya) seatedInYawl(out, cam, t, ya.p, ya.rot[1], 1);
  }
  gulls(out, t, f < CUT12B ? [shipPose(12, t).x + 4, 20, 2] : [-8, 10, 26], 12, 3);
};

/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const sd = SHOTS[id - 1];
  setLight(sd.light);
  findSun(cam, SUN);
  switch (id) {
    case 1: shot1(cam, t, out); break;
    case 2: shot2(cam, t, out); break;
    case 3: shot3(cam, t, out); break;
    case 4: shot4(cam, t, out); break;
    case 5: shot5(cam, t, out); break;
    case 6: shot6(cam, t, out); break;
    case 7: shot7(cam, t, out); break;
    case 8: shot8(cam, t, out); break;
    case 9: shot9(cam, t, out); break;
    case 10: shot10(cam, t, out); break;
    case 11: shot11(cam, t, out); break;
    case 12: shot12(cam, t, out); break;
  }
  void THREE; void fxSmoke; void hh; void La; void add; void WHARF_Z; void CUT1C; void YAWL_LOWER0; void PUMP;
  return out;
};
export { FPS };
