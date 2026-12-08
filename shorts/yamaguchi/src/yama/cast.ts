// Cast and effects of "The Man Who Survived Both Atomic Bombs", shot by shot. Everybody MOVES: walkers travel along
// paths with planted side-view steps (phase from distance walked), people who stop keep living (weight shifts, head
// turns, looks, gestures), talkers gesture, the doctor circles as he wraps, the old man walks with his cane.
// Characters are lit camera-facing cards (cards.ts); effects (glow, smoke, fire, dust, glass, paper, bandage strips,
// paper cranes, the thought bubble, the distance marker) are unlit cards.
import { Pen, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxPuff } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxSmoke, fxFlame } from "./fx";
import {
  FPS, SHOTS, V3, wt, smooth, clamp01, hh, add, along, Path, T0, T1, OFFICE, YAM_O, BOSS_O, DRAFT, WIN_C, SHELTER, HOSP, BLAST_H,
  FIELDS, NAGA, BLAST_N, PARK, P3, P4, P5, P8, P12, YX6, OLD_T, STOP_T, STAMP_T, TURN_T, EXPLODE_H, EXPLODE_N, SHATTER_T, TEAR_T,
  WRAP_T, bandaged, trainX, CAR_X, CUT1B, CUT2B, CUT5B, CUT6B, CUT7B, CUT9B, CUT10B, CUT11B, CUT12B, W2a, W2b,
} from "./story";

// ---------------- outfits (1945 / 2000s) ----------------
const YAMA: Outfit = { jacket: "#8b8152", pants: "#5a563e", boots: "#2a2024", hat: "hair", hair: "#1d1a1c", skin: SKINS[1] };
const yama = (id: number, t: number, soot = false): Outfit => ({ ...YAMA, bandage: bandaged(id, t), soot: soot || undefined });
const OLDYAMA: Outfit = { jacket: "#56677a", pants: "#4a4a52", boots: "#2a2024", hat: "hair", hair: "#ecebe6", glasses: true, skin: SKINS[1] };
const BOSS: Outfit = { jacket: "#3a3d48", pants: "#2e3038", boots: "#1a1820", hat: "hair", hair: "#5a5a5e", moustache: "#2a2224", glasses: true, build: "stout", skin: SKINS[2], buttons: "#c9a24a" };
const IWANAGA: Outfit = { jacket: "#6e6a50", pants: "#4a4838", boots: "#2a2024", hat: "cap", cap: "#4a4a3a", skin: SKINS[2] };
const SATO: Outfit = { jacket: "#7a7458", pants: "#4e4a3a", boots: "#2a2024", hat: "hair", hair: "#2a2224", glasses: true, skin: SKINS[1] };
const DRAFTER: Outfit = { jacket: "#e6e2d4", pants: "#4a4a52", boots: "#2a2024", hat: "hair", hair: "#241e22", skin: SKINS[1] };
const DOCTOR: Outfit = { jacket: "#f4f2ea", pants: "#3a3a44", boots: "#2a2024", hat: "hair", hair: "#6a6a6e", glasses: true, moustache: "#4a4448", skin: SKINS[2], buttons: "#d8d8d2" };
const NURSE: Outfit = { jacket: "#f4f2ea", pants: "#e8e6de", boots: "#ece8e0", dress: "#f4f2ea", hat: "cap", cap: "#ffffff", skin: SKINS[1] };
const townsfolk = (v: number): Outfit => v % 2
  ? { jacket: ["#5a6a8a", "#7a5a4a", "#4a6a5a"][v % 3], pants: ["#4a4a5a", "#5a4a3a"][v % 2], boots: "#2a2024", dress: ["#6a7a9a", "#8a6a5a", "#5a7a6a"][v % 3], hat: "hair", hair: "#1e1a1c", skin: SKINS[(v + 1) % 3] }
  : { jacket: ["#8a8458", "#6a6a6e", "#e2ddd0"][v % 3], pants: ["#4a4838", "#3a3a44"][v % 2], boots: "#2a2024", hat: v % 4 === 0 ? "cap" : "hair", cap: "#4a4a3a", hair: "#221c1e", skin: SKINS[v % 3] };
const kid = (v: number): Outfit => ({ jacket: ["#e2453c", "#3f8fd2", "#f0b030", "#5aa84a", "#d86aa8"][v % 5], pants: ["#3b5b9a", "#4a4a5a", "#7a4a3a"][v % 3], boots: "#f4f1ea", hat: "hair", hair: "#1e1a1c", build: "kid", skin: SKINS[(v + 1) % 3], dress: v % 2 ? ["#f08aa0", "#f4c04a", "#8ac0f0"][v % 3] : undefined });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const okey = (o: Outfit) => `${o.bandage ? "b" : ""}${o.soot ? "s" : ""}`;
const YW = (id: number, t: number, soot = false) => { const o = yama(id, t, soot); return W(1, o, "yama" + okey(o)); };
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: Expr; fo?: FrontOpts; so?: SideOpts; run?: boolean; stride?: number };
/** a walker: side-view planted steps while moving (front stroll when coming at the lens), alive when standing still */
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, y: number, live: (t: number, moving: boolean) => Live,
  toW: (x: number, y: number, z: number) => V3 = (x, yy, z) => [x, yy, z], scale = 1, shadow = true) => {
  const a = along(path, t), L = live(t, a.moving);
  const [wx, wy, wz] = toW(a.x, y, a.z);
  const stride = L.stride ?? (L.run ? 1.25 : 0.72);
  const blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, wx, wz, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60);
    const expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, wx, wy, wz, v,
      { mode: L.run ? "run" : "stroll", phase: ph, expr, blink, ...L.fo },
      { mode: "march", phase: ph, expr, blink, stomp: L.run ? 0.9 : 0.55, stride: stride * Math.max(0.35, v.fs), ...L.so }, scale));
  } else {
    const sway = 2.2 * Math.sin(t * 1.3 + who.i), look = L.fo?.look ?? q(Math.sin(t * 0.9 + who.i * 1.7), 4);
    out.places.push(person(cam, who, wx, wy + 0.012 * Math.max(0, Math.sin(t * 2.6 + who.i)), wz, front,
      { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(sway, 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), look, ...L.fo }, {}, scale));
  }
  if (shadow) blob(out, wx, wy + 0.01, wz, scale);
  return a;
};
/** someone doing something in place: living pose (head bob, weight shift) */
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale));
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
/** a card lying on the floor (rolled ~90 degrees), feet toward +x of the card */
const lying = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, roll: number, scale = 1) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), ...fo }, {}, scale);
  pl.roll = roll; out.places.push(pl);
};
/** someone lying back on the floor (a sitting card tipped back by `roll`, feet at p); roll 0 = sitting up */
const reclining = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, roll: number) => {
  const pl = person(cam, who, p[0], p[1] + 0.16 * Math.sin(Math.min(1, Math.abs(roll) / 1.35) * Math.PI / 2), p[2], front, { mode: "sit", blink: lidAt(t, who.i), ...fo }, {});
  pl.roll = roll; out.places.push(pl);
};
/** a short pulse 0..1..0 around time c (half-width w) */
const pulse = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);

// ---------------- effects ----------------
const glowWarm = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,210,120,1)"); gr.addColorStop(0.3, "rgba(255,160,70,0.45)"); gr.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const glowWhite = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,250,1)"); gr.addColorStop(0.35, "rgba(255,250,235,0.55)"); gr.addColorStop(1, "rgba(255,240,220,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const lantern = (out: Stage, t: number, x: number, y: number, z: number, s = 1) =>
  out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x, y, z, w: 3.2 * s, h: 3.2 * s, glow: 0.55 + 0.06 * Math.sin(t * 11) + 0.03 * Math.sin(t * 23), additive: true });
const smoke = (out: Stage, t: number, x: number, y: number, z: number, s: number, seed: number, k = 0.8, rate = 0.25) => {
  for (let j = 0; j < 4; j++) {
    const u = (t * rate + j / 4 + hh(seed, 1)) % 1, sd = (seed * 4 + j) % 7;
    out.fx.push({ key: `smoke${sd}_${q(k * (1 - u * 0.7), 10)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd, k * (1 - u * 0.7)), x: x + 1.5 * s * u, y: y + 5 * s * u, z, w: s * (1 + 1.4 * u), h: s * (1 + 1.4 * u), soft: true });
  }
};
const flame = (out: Stage, t: number, x: number, y: number, z: number, s: number, seed: number) => {
  const ph = q((t * 2.2 + hh(seed, 2)) % 1, 12);
  out.fx.push({ key: `flame${ph}_${seed % 3}`, cw: 300, ch: 400, draw: (p) => fxFlame(p, ph, seed % 3), x, y: y + 0.55 * s, z, w: 0.9 * s, h: 1.2 * s, glow: 0.9, soft: true });
  out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x, y: y + 0.5 * s, z: z + 0.1, w: 3 * s, h: 3 * s, glow: 0.45 + 0.08 * Math.sin(t * 13 + seed), additive: true });
};
const dustPuff = (out: Stage, x: number, y: number, z: number, u: number, s = 1) => {
  if (u < 0 || u >= 1) return;
  const uu = q(u, 12);
  out.fx.push({ key: `puff${uu}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, uu), x, y, z, w: 1.2 * s, h: 1.2 * s, soft: true });
};
/** the thought bubble: a cloud with a red personal seal (hanko) stamped in it */
const thoughtStamp = (p: Pen) => {
  const C = "#fbf8f0";
  for (const [x, y, r] of [[150, 280, 80], [240, 230, 100], [340, 250, 95], [420, 300, 75], [280, 330, 110], [180, 350, 70], [380, 370, 70]] as const) p.ell(x, y, r, r * 0.8, C, 7);
  for (const [x, y, r] of [[150, 280, 76], [240, 230, 96], [340, 250, 91], [420, 300, 71], [280, 330, 106], [180, 350, 66], [380, 370, 66]] as const) p.ell(x, y, r, r * 0.8, C, 0);
  p.ell(110, 460, 24, 18, C, 6); p.ell(70, 515, 14, 11, C, 5);
  // the seal: a little wooden stick stamp and its red round impression
  p.poly([[300, 150], [336, 150], [340, 280], [296, 280]], "#b07a44", 5);
  p.ell(318, 150, 20, 8, "#c08a54", 4);
  p.poly([[290, 280], [346, 280], [346, 300], [290, 300]], "#c8323a", 5);
  p.ell(230, 330, 58, 58, null, 9, 0, 360); p.g.strokeStyle = "#c8323a";
  p.ell(230, 330, 54, 54, "rgba(200,50,58,0.12)", 0);
  p.arc(230, 330, 50, 50, 0, 360, 8, "#c8323a");
  p.stroke([[205, 305], [255, 305]], 8, "#c8323a"); p.stroke([[230, 300], [230, 360]], 8, "#c8323a"); p.stroke([[205, 335], [255, 335]], 8, "#c8323a"); p.stroke([[210, 360], [250, 360]], 8, "#c8323a");
  // a big question mark beside it
  p.arc(410, 260, 26, 26, 200, 450, 10, "#4a3a6a"); p.stroke([[410, 286], [410, 306]], 10, "#4a3a6a"); p.dot(410, 330, 7, "#4a3a6a");
};
/** a shard of window glass, spinning (k picks the shape) */
/** the dropped briefcase */
const caseDraw = (p: Pen) => {
  p.poly([[16, 36], [144, 36], [144, 112], [16, 112]], "#7a4a2a", 6); p.stroke([[16, 60], [144, 60]], 4);
  p.stroke([[64, 36], [64, 18], [96, 18], [96, 36]], 6);
};
const shardDraw = (k: number) => (p: Pen) => {
  const pts: [number, number][] = [[[20, 30], [110, 10], [70, 120]], [[10, 60], [100, 20], [120, 90], [40, 110]], [[30, 10], [120, 50], [20, 120]]][k % 3] as [number, number][];
  p.poly(pts, "rgba(215,238,250,0.85)", 4); p.stroke([pts[0], pts[1]], 3, "#ffffff");
};
/** a sheet of paper, tumbling (k = 0..1 flip) */
const paperDraw = (k: number) => (p: Pen) => {
  const s = Math.max(0.15, Math.abs(Math.cos(k * Math.PI * 2)));
  p.poly([[64 - 50 * s, 30], [64 + 50 * s, 22], [64 + 50 * s, 102], [64 - 50 * s, 108]], "#f6f1e2", 4);
  for (let i = 0; i < 4; i++) p.stroke([[64 - 38 * s, 44 + i * 15], [64 + 38 * s, 42 + i * 15]], 2, "#9a9aa8");
};
/** a loose strip of bandage, fluttering (k = wave phase) */
const stripDraw = (k: number) => (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) pts.push([20 + i * 18, 64 + 22 * Math.sin(i * 0.8 + k * Math.PI * 2)]);
  p.stroke(pts, 22, "#241726"); p.stroke(pts, 16, "#f6f2e8");
  for (let i = 1; i < 12; i += 2) p.stroke([[pts[i][0] - 4, pts[i][1] - 7], [pts[i][0] + 4, pts[i][1] + 7]], 2, "#d8d2c6");
};
/** a paper crane, wings up / down */
const craneDraw = (k: number, col: string) => (p: Pen) => {
  const up = 40 * Math.sin(k * Math.PI * 2);
  p.poly([[60, 110], [128, 96], [200, 110], [128, 128]], col, 5);            // body
  p.poly([[128, 100], [92, 60 - up], [150, 100]], col, 5);                     // far wing
  p.poly([[128, 104], [176, 58 - up * 1.1], [118, 112]], col, 5);              // near wing
  p.poly([[60, 110], [40, 70], [52, 72], [70, 106]], col, 4);                  // neck
  p.poly([[40, 70], [28, 74], [44, 78]], col, 3);                              // head
  p.poly([[200, 110], [222, 78], [212, 108]], col, 4);                         // tail
};
const CRANE_COLS = ["#e2453c", "#f4c04a", "#3f8fd2", "#ffffff", "#5aa84a", "#d86aa8", "#f08a2c"];
/** the dashed distance line from the office to the blast, drawn progressively, with its "3 KM" label */
const labelDraw = (p: Pen) => {
  p.poly([[20, 30], [380, 30], [380, 150], [20, 150]], "#fbf8f0", 8);
  p.g.fillStyle = "#c8323a"; p.g.font = "bold 96px Anton, Impact, sans-serif"; p.g.textAlign = "center"; p.g.textBaseline = "middle";
  p.g.fillText("~3 KM", 200, 94);
};
const dashDraw = (p: Pen) => { p.ell(32, 32, 26, 26, "#fbf8f0", 6); p.ell(32, 32, 12, 12, "#c8323a", 0); };
const pinDraw = (p: Pen) => { p.poly([[64, 220], [20, 90], [108, 90]], "#c8323a", 7); p.ell(64, 80, 46, 46, "#c8323a", 7); p.ell(64, 80, 18, 18, "#fbf8f0", 0); };

// ---------------- shots ----------------
/** shot 1: the hook. The bandaged man explains to his boss, arms flung wide on "one bomb ... destroyed an entire city" */
const yamaTalk = (out: Stage, cam: CamInfo, id: number, t: number, big: [number, number][], expr: (t: number) => Expr) => {
  // big = [time of the fling, hold]: gk sweeps 0 -> 1 into each fling; between them small explaining beats
  let gk = 0.25 + 0.2 * Math.sin(t * 5.2), gesture: FrontOpts["gesture"] = "boom";
  for (const [c, hold] of big) {
    if (t > c - 0.35 && t < c + hold) gk = t < c ? 0.1 * (1 - (t - c + 0.35) / 0.35) : Math.min(1, (t - c) / 0.12) - 0.05 * Math.sin((t - c) * 14);
  }
  actor(out, cam, YW(id, t), YAM_O, t, { expr: expr(t), gesture, gk: q(clamp01(gk), 12), look: -1, headTilt: q(-3 + 4 * Math.sin(t * 2.4), 2), tilt: q(2.5 * Math.sin(t * 1.9), 2) });
};
const bossSit = (out: Stage, cam: CamInfo, t: number, fo: FrontOpts) =>
  out.places.push(person(cam, W(2, BOSS, "boss"), BOSS_O[0], BOSS_O[1], BOSS_O[2], front, { mode: "sit", blink: lidAt(t, 2), look: 1, ...fo }, {}));
const drafter = (out: Stage, cam: CamInfo, t: number, fo: FrontOpts = {}) => {
  const p = add(DRAFT, [0, 0, -0.35]), peek = Math.sin(t * 0.7) > 0.55;
  actor(out, cam, W(3, DRAFTER, "drafter"), p, t, { gesture: peek ? undefined : "write", gk: q(Math.sin(t * 8), 8), look: peek ? -1 : 0, headTilt: q(peek ? 2 : -7, 2), expr: peek ? "nervous" : "neutral", ...fo });
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS, wOne = wt(1, "one"), wDes = wt(1, "destroyed"), wCity = wt(1, "city");
  if (f < CUT1B) {
    // he paces two steps toward the boss, then turns to him and starts explaining
    const ta = T0(1) + 0.8, tb = ta + 1.1;
    if (t < ta) { const o = YW(1, t); out.places.push(person(cam, o, YAM_O[0] + 0.35, 0, YAM_O[2], front, { mode: "stand", expr: "nervous", gesture: "boom", gk: q(clamp01(0.3 + 0.7 * pulse(t, T0(1) + 0.55, 0.35)), 12), look: -1, blink: lidAt(t, 1), tilt: q(2.5 * Math.sin(t * 1.9), 2) }, {})); }
    else if (t < tb) walker(out, cam, YW(1, t), [[ta, YAM_O[0] + 0.35, YAM_O[2]], [tb, YAM_O[0], YAM_O[2]]], t, 0, () => ({ expr: "nervous", stride: 0.6 }));
    else yamaTalk(out, cam, 1, t, [], () => "nervous");
    blob(out, YAM_O[0], 0.01, YAM_O[2]);
    bossSit(out, cam, t, { gesture: "cross", expr: "stern", headTilt: q(4 * Math.sin(t * 1.6), 2) });
    drafter(out, cam, t);
  } else {
    yamaTalk(out, cam, 1, t, [[wOne - 0.05, 0.4], [wDes, 0.35], [wCity - 0.1, 1.2]], (tt) => (tt > wOne - LEAD ? "shock" : "nervous"));
    blob(out, YAM_O[0], 0.01, YAM_O[2]);
    bossSit(out, cam, t, { gesture: "cross", expr: "stern" });
  }
};
/** shot 2: the boss calls him crazy (finger circling at the temple); then the window behind the man turns white */
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS, wSays = wt(2, "says") - 0.1, wThen = wt(2, "then");
  if (f < CUT2B) {
    const crazy = t > wSays && t < wThen - 0.05;
    bossSit(out, cam, t, crazy
      ? { gesture: "temple", gk: q((t * 2.6) % 1, 12), expr: t > wt(2, "crazy") - LEAD ? "laugh" : "grin", look: 1, headTilt: q(6 * Math.sin(t * 7), 2), tilt: q(3 * Math.sin(t * 5), 2) }
      : { gesture: "cross", expr: "stern", look: 1, headTilt: q(5 * Math.sin(t * 3.2), 2) });
    yamaTalk(out, cam, 2, t, [], () => "nervous");
  } else {
    // facing us, mid-sentence; the window behind him flares; he freezes, then throws his arms up over his face
    const f0w = Math.round(wt(2, "window") * FPS), fl = 0.3 * smooth((f - f0w) / (W2a - f0w)) + 0.7 * smooth((f - W2a) / (W2b - W2a)), cover = t > wt(2, "white") - 0.15;
    if (cover) actor(out, cam, YW(2, t), YAM_O, t, { expr: "shock", gesture: "cover", blink: 1, tilt: q(-4, 2), headTilt: q(-6, 2) });
    else if (t > wt(2, "window") - LEAD) actor(out, cam, YW(2, t), YAM_O, t, { expr: "shock", gesture: "boom", gk: 0.15, look: 0 });
    else yamaTalk(out, cam, 2, t, [[wThen + 0.05, 0.4]], () => "nervous");
    blob(out, YAM_O[0], 0.01, YAM_O[2]);
    // the glare from the window behind him (bloom carries it)
    if (fl > 0) out.fx.push({ key: "glowWhite", cw: 256, ch: 256, draw: glowWhite, x: WIN_C[0], y: WIN_C[1], z: WIN_C[2] + 0.4, w: 3 + 7 * fl, h: 3 + 7 * fl, glow: 1.6 * fl, additive: true });
  }
};

/** shot 3: Hiroshima, three engineers walking to work; the street lives around them */
const streetLife = (out: Stage, cam: CamInfo, id: number, t: number, cx: number, react: (i: number, t: number) => FrontOpts | null = () => null) => {
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, x0 = cx - 9 + i * 3.6 + hh(i, 3) * 2, z = i % 3 === 0 ? -3.6 : i % 3 === 1 ? -1.3 : -2.5, t0 = T0(id) - 0.5;
    const who = W(20 + i, townsfolk(i), `tf${i}`), r = react(i, t);
    if (r) { actor(out, cam, who, [x0 + dir * (t0 > 0 ? 1.2 : 0), 0, z], t, r); continue; }
    walker(out, cam, who, [[t0, x0, z], [t0 + 7, x0 + dir * 7 * 1.1, z]], t, 0, () => ({ expr: i % 3 ? "neutral" : "smile", stride: 0.62 }));
  }
};
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  walker(out, cam, YW(3, t), P3, t, 0, () => ({ expr: "smile", so: { carry: "briefcase" }, fo: { prop: "briefcase" } }));
  const sh = (p: Path, dx: number, dz: number): Path => p.map(([tt, x, z]) => [tt, x + dx, z + dz]);
  walker(out, cam, W(4, IWANAGA, "iwanaga"), sh(P3, 1.15, -0.9), t, 0, () => ({ expr: "grin", so: { carry: "briefcase" } }));
  walker(out, cam, W(5, SATO, "sato"), sh(P3, -1.1, -0.7), t, 0, () => ({ expr: "smile" }));
  streetLife(out, cam, 3, t, along(P3, t).x);
  // a woman sweeping her doorstep
  const sx = -1.5;
  actor(out, cam, W(30, townsfolk(1), "sweeper"), [sx, 0, -3.9], t, { prop: ["brush", q(0.5 + 0.5 * Math.sin(t * 7), 10)], expr: "smile", look: 1, headTilt: q(-6, 2) });
};
/** shot 4: he stops, pats his pockets: the stamp! He turns back; his colleagues wave and go on to the station */
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const a = along(P4, t);
  if (t < STOP_T || t >= TURN_T) walker(out, cam, YW(4, t), P4, t, 0, () => ({ expr: t < STOP_T ? "smile" : "nervous", stride: t >= TURN_T ? 0.85 : 0.72, so: { carry: "briefcase" }, fo: { prop: "briefcase" } }));
  else {
    const jolt = pulse(t, wt(4, "stamp") + 0.1, 0.3);
    actor(out, cam, YW(4, t), [a.x, 0, a.z], t, { gesture: "pocket", gk: q((t * 3.2) % 1, 8), prop: "briefcase", expr: jolt > 0.1 ? "shock" : t > STAMP_T ? "nervous" : "neutral",
      look: q(Math.sin(t * 4), 4), headTilt: q(-6 + 8 * jolt, 2), tilt: q(-4 * jolt, 2) });
    blob(out, a.x, 0.01, a.z);
  }
  const k = smooth((t - STAMP_T) / 0.3) * (1 - smooth((t - TURN_T - 0.2) / 0.3));
  if (k > 0.01) out.fx.push({ key: "thoughtStamp", cw: 520, ch: 560, draw: thoughtStamp, x: a.x + 0.75, y: 2.35 + 0.04 * Math.sin(t * 2), z: a.z, w: 1.25 * k, h: 1.35 * k });
  // the two colleagues: on toward the station, stop and look back, wave him off, walk on
  const c = (i: number, dz: number, who: Who) => {
    const x0 = 1.2 + (i ? -0.2 : 0.4), xs = 3.9 + (i ? -0.5 : 0.4);
    walker(out, cam, who, [[T0(4) - 0.3, x0, dz], [STOP_T + 0.35, xs, dz], [TURN_T + 0.5, xs, dz], [T1(4) + 0.3, xs + 3.0, dz]], t, 0, (tt, mv) => ({
      expr: tt > STOP_T + 0.3 && tt < TURN_T + 0.5 ? (tt > TURN_T - 0.1 ? "grin" : "neutral") : "smile",
      so: i ? {} : { carry: "briefcase" },
      fo: mv ? {} : { look: -1, wave: tt > TURN_T - 0.1 ? q(Math.sin(tt * 9 + i), 10) : undefined },
    }));
  };
  c(0, -0.4, W(4, IWANAGA, "iwanaga")); c(1, -0.2 + 0.0, W(5, SATO, "sato"));
  streetLife(out, cam, 4, t, 2);
};
/** shot 5: a lone plane high above; people look up. Then the flash: he throws his arms over his face; the blast wave */
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS, wPlane = wt(5, "plane") - 0.1;
  if (f < CUT5B) {
    const a = along(P5, t);
    if (t < wPlane) walker(out, cam, YW(5, t), P5, t, 0, () => ({ expr: "neutral", stride: 0.85, so: { carry: "briefcase" } }));
    else { actor(out, cam, YW(5, t), [a.x, 0, a.z], t, { expr: "whistle", prop: "briefcase", look: 1, headTilt: q(-10, 2), tilt: q(-3, 2) }); }
    // a mother and child further back, the child pointing at the sky
    const mx = a.x - 2.4;
    actor(out, cam, W(40, townsfolk(3), "mother"), [mx, 0, -1.6], t, { expr: "neutral", look: 1, headTilt: q(-8, 2) });
    actor(out, cam, W(41, kid(1), "kid1"), [mx + 0.7, 0.05 * Math.abs(Math.sin(t * 6)), -1.3], t, { expr: "laugh", gesture: "point", gk: q(Math.abs(Math.sin(t * 5)), 8), look: 1 });
  } else {
    const x0 = P5[1][1], tb = EXPLODE_H + 0.75, blown = t > tb, T = { BLOWN: tb };
    if (t < EXPLODE_H - 0.12) actor(out, cam, YW(5, t), [x0, 0, 0.9], t, { expr: "whistle", prop: "briefcase", look: -1 });
    else if (!blown) actor(out, cam, YW(5, t), [x0, 0, 0.9], t, { expr: "shock", gesture: "cover", blink: 1, tilt: q(-6, 2) });
    else {
      const u = clamp01((t - tb) / 0.5), p: V3 = [x0 + 1.8 * u, 0.6 * Math.sin(Math.PI * u), 0.9];
      out.places.push(person(cam, YW(5, t), p[0], p[1], p[2], front, { mode: "fall", expr: "shock", blink: 1 }, {}));
    }
    blob(out, x0, 0.01, 0.9);
    const td = EXPLODE_H - 0.12;
    if (t >= td) {
      const u = clamp01((t - td) / 0.25), b = Math.max(0, t - T.BLOWN);
      out.fx.push({ key: "caseFx", cw: 160, ch: 128, draw: caseDraw, x: x0 + 0.35 + 3.2 * b, y: 0.62 - 0.5 * u + 0.4 * Math.sin(Math.min(1, b * 2) * Math.PI), z: 1.0, w: 0.36, h: 0.29, rot: (u * 0.6 + b * 8) });
    }
    // the wave of dust racing up the street at him
    const wx = x0 - 40 + 55 * Math.max(0, t - EXPLODE_H - 0.1);
    if (t > EXPLODE_H + 0.1) for (let i = 0; i < 14; i++) {
      const x = wx - (i >> 1) * 2.2, s = 3.2 + (i % 4) * 0.8, uu = q(0.15 + 0.25 * ((i * 0.37) % 1), 12);
      if (x > x0 + 2.2) continue;
      out.fx.push({ key: `puff${uu}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, uu), x, y: 0.6 + (i % 3) * 1.1, z: -3.6 + (i % 5) * 1.6, w: s, h: s, soft: true });
    }
    // the fireball's glare
    if (t > EXPLODE_H - 0.05) {
      const k = Math.max(0, 1 - (t - EXPLODE_H) / 1.4);
      out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x: BLAST_H[0], y: BLAST_H[1], z: BLAST_H[2] + 10, w: 140, h: 140, glow: 0.8 * k + 0.25, additive: true });
    }
  }
};
/** shot 6: the street in ruins, fires, the cloud; he gets up, holding his ear. Then the night in the shelter */
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT6B) {
    const up = wt(6, "burned") - 0.1, stand = up + 0.75, ear = wt(6, "eardrums") - 0.2;
    const Z6 = 0.45;
    if (t < stand) { const k = smooth((t - up) / 0.5); reclining(out, cam, YW(6, t, true), [YX6, 0, Z6], t, { expr: k < 0.5 ? "dazed" : "pained", blink: t < up ? q(0.3 + 0.3 * Math.sin(t * 3), 4) : lidAt(t, 1), headTilt: q(-8 * k, 2) }, q(1.35 * (1 - k) + 0.02 * Math.sin(t * 2), 40)); }
    else walker(out, cam, YW(6, t, true), [[stand, YX6, Z6], [ear, YX6, Z6], [T1(6) + 0.5, YX6 + 1.1, 1.0]], t, 0, () => ({
      expr: "pained", stride: 0.45,
      fo: { gesture: t > ear ? "ear" : undefined, tilt: q(6 * Math.sin(t * 3.1), 2), headTilt: q(-6, 2) },
    }));
    blob(out, YX6, 0.01, Z6);
    // dazed figures stumbling through the smoke behind him
    for (let i = 0; i < 3; i++) {
      const z = -2.2 - i * 0.9, x0 = YX6 - 6 - i * 3.5;
      walker(out, cam, W(50 + i, { ...townsfolk(i + 2), soot: true }, `dz${i}`), [[T0(6) - 0.5, x0, z], [T1(6) + 0.5, x0 + 3.2, z + 0.4]], t, 0, () => ({ expr: "dazed", stride: 0.4 }));
    }
    // fires in the wrecks, smoke over everything
    for (let i = 0; i < 7; i++) { const x = YX6 - 3 - i * 4.3, z = i % 2 ? -7.4 : 7.4; flame(out, t, x, 0.2, z + (z > 0 ? -1.5 : 1.5), 1.4 + hh(i, 1), i); smoke(out, t, x, 2.6, z, 3.2, i, 0.75); }
    for (let i = 0; i < 4; i++) smoke(out, t, YX6 - 30 - i * 25, 6, -12 + i * 7, 12, 10 + i, 0.6, 0.12);
    // floating embers
    for (let i = 0; i < 12; i++) { const u = (t * 0.35 + hh(i, 8)) % 1; out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x: YX6 - 2 - hh(i, 9) * 10, y: 0.4 + 4 * u, z: -1.5 + hh(i, 10) * 3, w: 0.18, h: 0.18, glow: 1.2 * (1 - u), additive: true }); }
  } else {
    const [sx, , sz] = SHELTER;
    // in the shelter: he sits holding his ear; a mother rocks her child; an old man; someone keeps watch at the door
    out.places.push(person(cam, YW(6, t, true), sx - 0.6, 0, sz - 0.4, front, { mode: "sit", gesture: "ear", expr: "pained", blink: lidAt(t, 1), tilt: q(3 * Math.sin(t * 1.3), 2), headTilt: q(-6 + 2 * Math.sin(t * 0.9), 2) }, {}));
    blob(out, sx - 0.6, 0.01, sz - 0.4);
    out.places.push(person(cam, W(60, { ...townsfolk(1), soot: true }, "shelterMum"), sx + 0.75, 0.35, sz - 2.0, front, { mode: "sit", expr: "sad", blink: lidAt(t, 60), tilt: q(7 * Math.sin(t * 2.2), 2), look: -1, headTilt: q(-8, 2) }, {}));
    out.places.push(person(cam, W(61, { ...kid(2), soot: true }, "shelterKid"), sx + 1.2, 0.35, sz - 1.9, front, { mode: "sit", expr: "sad", blink: lidAt(t, 61), tilt: q(7 * Math.sin(t * 2.2 + 0.3), 2) }, {}, 0.8));
    out.places.push(person(cam, W(62, { ...townsfolk(4), hair: "#cfcac2", soot: true }, "shelterOld"), sx - 1.6, 0.35, sz - 2.0, front, { mode: "sit", expr: "dazed", blink: lidAt(t, 62), headTilt: q(4 * Math.sin(t * 0.8), 2) }, {}));
    lantern(out, t, sx - 0.4, 1.8, sz - 0.5, 1.4);
    // dust trickling down when the earth shifts
    for (let i = 0; i < 10; i++) { const u = (t * 0.5 + hh(i, 4)) % 1; out.fx.push({ key: "dustMote", cw: 64, ch: 64, draw: (p) => p.ell(32, 32, 20, 20, "rgba(210,190,160,0.8)", 0), x: sx - 2.5 + hh(i, 5) * 5, y: 2.2 - 2.1 * u, z: sz - 1.5 + hh(i, 6) * 2, w: 0.04, h: 0.04, soft: true }); }
  }
};
/** shot 7: the train home (he is at a window of the second carriage); the hospital: the doctor circles, wrapping him */
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT7B) {
    const cx = CAR_X(t), z = FIELDS[2] + 0.75;
    // passengers: sat at the windows, crowded; he is at the middle window, holding his ear
    for (let i = 0; i < 6; i++) {
      const x = cx - 4.6 + i * 1.75 + (i > 2 ? 0.2 : 0), me = i === 3;
      const who = me ? YW(7, t, true) : W(70 + i, { ...townsfolk(i + 5), soot: i % 2 === 0 }, `pass${i}`);
      out.places.push(person(cam, who, x, 1.5 + 0.02 * Math.sin(t * 18 + i), z, front, { mode: "sit", expr: me ? "pained" : i % 3 ? "sad" : "dazed", gesture: me ? "ear" : undefined, blink: lidAt(t, who.i), tilt: q(2 * Math.sin(t * 9 + i), 2), headTilt: q(-4 + 2 * Math.sin(t * 2 + i), 2) }, {}));
      // standing passengers in the other carriage
      const ox = cx + 12.6 - 4 + i * 1.6;
      if (i < 4) actor(out, cam, W(80 + i, townsfolk(i + 1), `stand${i}`), [ox, 1.1, z - 0.1], t, { expr: "sad", tilt: q(3 * Math.sin(t * 8 + i), 2) }, 1, false);
    }
    // smoke streaming back from the funnel
    const lx = trainX(t) + 5.2;
    for (let j = 0; j < 8; j++) {
      const u = ((t * 1.3 + j / 8) % 1), sd = j % 7;
      out.fx.push({ key: `trainSmoke${sd}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd, 0.5), x: lx - 18 * u, y: 4.4 + 3 * u, z: FIELDS[2] - 0.5 * u, w: 1.4 + 4 * u, h: 1.4 + 4 * u, soft: true });
    }
  } else {
    const [hx, , hz] = HOSP, c: V3 = [hx, 0, hz - 0.6];
    // he sits on the stool; the doctor walks round him winding the bandage; the nurse holds the rolls ready
    out.places.push(person(cam, YW(7, t, true), c[0], 0.08, c[2], front, { mode: "sit", expr: t > WRAP_T + 0.3 ? "relief" : "pained", blink: lidAt(t, 1), headTilt: q(3 * Math.sin(t * 1.5), 2), tilt: q(2 * Math.sin(t * 1.8), 2) }, {}));
    const t0 = CUT7B / FPS, ang = Math.PI - 1.35 + Math.max(0, t - t0 - 0.1) * 1.45, R = 0.72; // round the back of him, never between him and us
    const dx = c[0] + R * Math.sin(ang), dz = c[2] + R * Math.cos(ang), vdx = Math.cos(ang), vdz = -Math.sin(ang);
    const v = viewOf(cam, dx, dz, vdx, vdz), ph = q(((t - t0) * 1.4) % 1, 60);
    out.places.push(person(cam, W(90, DOCTOR, "doctor"), dx, 0, dz, v, { mode: "stroll", phase: ph, expr: "stern", blink: lidAt(t, 90), gesture: "boom", gk: q(0.08 + 0.08 * Math.sin(t * 9), 10) }, { mode: "march", phase: ph, expr: "stern", stride: 0.35 * v.fs, stomp: 0.4 }));
    blob(out, dx, 0.01, dz);
    // the bandage running from the doctor's hands to the man's head while he winds
    if (t < T1(7) - 0.1) {
      const hy = 1.25, mx = (dx + c[0]) / 2, mz = (dz + c[2]) / 2, k = q((t * 3) % 1, 8);
      out.fx.push({ key: `strip${k}`, cw: 260, ch: 128, draw: stripDraw(k), x: mx, y: hy, z: mz + 0.05, w: Math.max(0.2, Math.abs(dx - c[0]) + 0.15), h: 0.14 });
    }
    actor(out, cam, W(91, NURSE, "nurse"), [hx + 0.78, 0, hz - 1.9], t, { expr: "smile_closed", prop: "paper", look: -1, headTilt: q(4 * Math.sin(t * 1.7), 2) });
  }
};
/** shot 8: Nagasaki, the next morning: he walks up to the office in his bandages; two colleagues stare, one drops his papers */
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const toN = (x: number, y: number, z: number): V3 => [NAGA[0] + x, y, NAGA[2] + z];
  const a = walker(out, cam, YW(8, t), P8, t, 0, () => ({ expr: "stern", so: { carry: "briefcase" }, fo: { prop: "briefcase" } }), toN);
  const seen = T0(8) + 0.6, drop = wt(8, "went") - 0.1;
  const p1 = toN(0.1, 0.0, -4.9), p2 = toN(0.85, 0.0, -4.6);
  actor(out, cam, W(100, townsfolk(0), "nCol1"), p1, t, t < seen ? { expr: "smile", gesture: "boom", gk: q(0.2 + 0.15 * Math.sin(t * 6), 10), look: 1 } : { expr: "shock", look: -1, prop: t < drop ? "paper" : undefined, gesture: t >= drop ? "up" : undefined, gk: q((t * 2) % 1, 8) });
  actor(out, cam, W(101, townsfolk(2), "nCol2"), p2, t, t < seen + 0.2 ? { expr: "grin", look: -1 } : { expr: "shock", gesture: "point", gk: q(Math.abs(Math.sin(t * 5)), 8), look: -1 });
  for (let i = 0; i < 4; i++) {
    const u = (t - drop - i * 0.06) / 1.1;
    if (u > 0 && u < 1) out.fx.push({ key: `paper${q((u * 2 + i * 0.3) % 1, 8)}`, cw: 128, ch: 128, draw: paperDraw(q((u * 2 + i * 0.3) % 1, 8)), x: p1[0] + 0.2 + (i - 1.5) * 0.3 * u, y: 1.1 + 0.3 * Math.sin(u * 3) - 1.0 * u * u, z: p1[2] + 0.2, w: 0.28, h: 0.28, rot: u * 4 + i });
  }
  void a;
};
/** shot 9: the office: he explains again, harder; the boss shakes his head, then laughs it off */
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  yamaTalk(out, cam, 9, t, [[wt(9, "one") - 0.05, 0.4], [wt(9, "wipe"), 0.3], [wt(9, "city") - 0.1, 0.8]], () => "nervous");
  blob(out, YAM_O[0], 0.01, YAM_O[2]);
  if (f < CUT9B) bossSit(out, cam, t, { gesture: "cross", expr: "stern", headTilt: q(9 * Math.sin(t * 9), 2) });
  else bossSit(out, cam, t, t < wt(9, "bomb") ? { gesture: "shrug", expr: "grin", tilt: q(4 * Math.sin(t * 4), 2) } : { gesture: "temple", gk: q((t * 2.6) % 1, 12), expr: "laugh", headTilt: q(5 * Math.sin(t * 8), 2), tilt: q(3 * Math.sin(t * 6), 2) });
  drafter(out, cam, t);
};
/** shot 10: (the clock) and the valley: the second flash, the cloud rising; the distance marker */
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  if (t * FPS < CUT10B) return;
  if (t > EXPLODE_N - 0.1 && t < EXPLODE_N + 1.6) {
    const k = 1 - clamp01((t - EXPLODE_N) / 1.6);
    out.fx.push({ key: "glowWhite", cw: 256, ch: 256, draw: glowWhite, x: BLAST_N[0], y: BLAST_N[1], z: BLAST_N[2] + 20, w: 300 * (0.5 + k), h: 300 * (0.5 + k), glow: 1.4 * k, additive: true });
  }
  const t3 = wt(10, "once") - 0.1;
  if (t > t3) {
    // dashed line from the office building to the ground under the burst, drawn out over 0.9 s; pins at both ends
    const A: V3 = [NAGA[0], 10.5, NAGA[2] - 11.5], Bp: V3 = [BLAST_N[0], 2, BLAST_N[2]], u = clamp01((t - t3) / 0.9), n = 30;
    for (let i = 0; i <= n * u; i++) { const s = i / n; out.fx.push({ key: "dash", cw: 64, ch: 64, draw: dashDraw, x: A[0] + (Bp[0] - A[0]) * s, y: A[1] + (Bp[1] - A[1]) * s + 26 * Math.sin(Math.PI * s), z: A[2] + (Bp[2] - A[2]) * s, w: 1.6 + 5.5 * s, h: 1.6 + 5.5 * s }); }
    out.fx.push({ key: "pin", cw: 128, ch: 240, draw: pinDraw, x: A[0], y: A[1] + 2.5, z: A[2], w: 2.4, h: 4.5 });
    const kl = smooth((t - t3 - 0.6) / 0.3);
    if (kl > 0) {
      const s = 0.55;
      out.fx.push({ key: "kmLabel", cw: 400, ch: 180, draw: labelDraw, x: A[0] + (Bp[0] - A[0]) * s, y: A[1] + (Bp[1] - A[1]) * s + 26 * Math.sin(Math.PI * s) + 12, z: A[2] + (Bp[2] - A[2]) * s, w: 46 * kl, h: 20.7 * kl });
    }
  }
};
/** shot 11: the window blows in, glass and papers fly, they're thrown down, the bandages tear off; then he sits up */
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS, back = WIN_C[2];
  if (f < CUT11B) {
    const hit = SHATTER_T + 0.08;
    if (t < hit) yamaTalk(out, cam, 11, t, [], () => "shock");
    else {
      const u = clamp01((t - hit) / 0.45);
      if (u < 1) out.places.push(person(cam, YW(11, t), YAM_O[0] - 0.2 * u, 0.5 * Math.sin(Math.PI * u), YAM_O[2] + 1.0 * u, front, { mode: "fall", expr: "shock", blink: 1 }, {}));
      else lying(out, cam, YW(11, t, true), [YAM_O[0] - 0.2, 0.28, YAM_O[2] + 1.0], t, { expr: "dazed", blink: 1 }, 1.45);
    }
    blob(out, YAM_O[0], 0.01, YAM_O[2] + 0.5);
    if (t < hit) bossSit(out, cam, t, { expr: "shock", gesture: "cover", blink: 1 });
    else if (t < hit + 0.35) out.places.push(person(cam, W(2, BOSS, "boss"), BOSS_O[0] - 0.2, BOSS_O[1] - 0.3 * (t - hit) / 0.35, BOSS_O[2] - 0.2, front, { mode: "fall", expr: "shock", blink: 1 }, {}));
    // glass shards blown in toward us, papers whirling, the bandage strips torn away
    if (t > SHATTER_T) {
      for (let i = 0; i < 22; i++) {
        const u = (t - SHATTER_T - hh(i, 1) * 0.12) / 0.7;
        if (u <= 0 || u >= 1) continue;
        const x = WIN_C[0] + (hh(i, 2) - 0.5) * 2.6 * (1 + u), y = WIN_C[1] + (hh(i, 3) - 0.5) * 1.6 - 1.2 * u * u, z = back + 0.2 + u * (3 + 3 * hh(i, 4));
        out.fx.push({ key: `shard${i % 3}`, cw: 128, ch: 128, draw: shardDraw(i), x, y, z, w: 0.14 + 0.12 * hh(i, 5), h: 0.14 + 0.12 * hh(i, 5), rot: u * 9 + i });
      }
      for (let i = 0; i < 10; i++) {
        const u = (t - SHATTER_T - 0.1 - hh(i, 6) * 0.2) / 2.2;
        if (u <= 0 || u >= 1) continue;
        const k = q((u * 3 + hh(i, 7)) % 1, 8), a = u * 5 + i;
        out.fx.push({ key: `paper${k}`, cw: 128, ch: 128, draw: paperDraw(k), x: OFFICE[0] - 2 + hh(i, 8) * 4 + 0.6 * Math.sin(a), y: 0.9 + 1.4 * Math.sin(Math.PI * u) + 0.3 * Math.cos(a), z: OFFICE[2] - 2 + hh(i, 9) * 2 + 1.5 * u, w: 0.3, h: 0.3, rot: a });
      }
      for (let i = 0; i < 6; i++) dustPuff(out, OFFICE[0] - 2.5 + i * 1.1, 0.5 + (i % 2) * 0.8, back + 1 + (i % 3), (t - SHATTER_T - 0.05 * i) / 1.2, 2.2);
    }
    if (t > TEAR_T) for (let i = 0; i < 3; i++) {
      const u = (t - TEAR_T - i * 0.07) / 1.0;
      if (u <= 0 || u >= 1) continue;
      const k = q((u * 4 + i * 0.3) % 1, 8);
      out.fx.push({ key: `strip${k}`, cw: 260, ch: 128, draw: stripDraw(k), x: YAM_O[0] - 0.3 + (i - 1) * 0.5 * u, y: 1.0 + 1.2 * u - 0.5 * u * u + i * 0.2, z: YAM_O[2] + 1.0 + 0.8 * u, w: 0.55, h: 0.27, rot: u * 3 * (i - 1) + i });
    }
  } else {
    // the dust settles; he pushes himself up to sit, blinks, coughs, looks at his hands: alive
    const up = CUT11B / FPS + 0.3, p: V3 = [YAM_O[0] + 0.05, 0, YAM_O[2] + 1.0];
    if (t < up + 0.45) { const k = smooth((t - up) / 0.45); reclining(out, cam, YW(11, t, true), p, t, { expr: "dazed", blink: k < 0.3 ? 1 : lidAt(t, 1) }, q(1.35 * (1 - k), 40)); }
    else out.places.push(person(cam, YW(11, t, true), p[0], 0, p[2], front, {
      mode: "sit", expr: t > wt(11, "survived") - LEAD ? "relief_open" : "dazed", blink: lidAt(t, 1, [wt(11, "survived")]),
      tilt: q(4 * Math.sin(t * 7) * pulse(t, wt(11, "he") + 0.1, 0.4), 2),
      headTilt: q(4 * Math.sin(t * 1.6), 2), look: q(Math.sin(t * 2.2), 4),
    }, {}));
    blob(out, p[0], 0.01, p[2]);
    for (let i = 0; i < 6; i++) { const u = ((t - CUT11B / FPS) * 0.35 + i / 6) % 1; out.fx.push({ key: `puff${q(0.3 + 0.6 * u, 12)}`, cw: 300, ch: 300, draw: (pp) => fxPuff(pp, q(0.3 + 0.6 * u, 12)), x: p[0] - 1.6 + i * 0.6, y: 0.4 + 1.2 * u, z: p[2] - 1.2 + (i % 2) * 0.5, w: 1.8, h: 1.8, soft: true }); }
    // the drafter gets back up behind him
    const dp = add(DRAFT, [-0.3, 0, -0.2]), k = clamp01((t - CUT11B / FPS - 0.6) / 0.8);
    out.places.push(person(cam, W(3, { ...DRAFTER, soot: true }, "drafterS"), dp[0], 0, dp[2], front, k < 1 ? { mode: "sit", expr: "dazed", blink: lidAt(t, 3), tilt: q(10 * (1 - k), 2) } : { mode: "stand", expr: "shock", look: -1, blink: lidAt(t, 3) }, {}));
  }
};
/** shot 12: the park, decades later. Children with paper cranes; he holds the certificate, then walks on with his cane;
 *  the cranes fly up */
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const toP = (x: number, y: number, z: number): V3 => [PARK[0] + x, y, PARK[2] + z];
  const old = W(110, OLDYAMA, "oldYama");
  if (t < OLD_T) actor(out, cam, old, toP(P12[0][1], 0, P12[0][2]), t, { expr: t > wt(12, "only") - LEAD ? "smile_closed" : "smile", prop: "cane", look: 1, headTilt: q(3 * Math.sin(t * 1.2), 2), tilt: q(2 * Math.sin(t * 1.1), 2) });
  else walker(out, cam, old, P12, t, 0, (tt, mv) => ({ expr: "smile", stride: 0.38, so: { carry: "cane" }, fo: mv ? { prop: "cane" } : { prop: "cane" } }), toP);
  // children: two clap for him, then run alongside; three hold up paper cranes and let them go at the end
  const rel = wt(12, "never") - 0.2;
  for (let i = 0; i < 5; i++) {
    const who = W(120 + i, kid(i), `kid${i}`), x0 = [-2.4, -0.2, 0.5, 1.2, 1.9][i], z = [1.0, 1.6, -1.0, -1.2, -0.9][i];
    if (i < 2) {
      if (t < OLD_T + 0.3) actor(out, cam, who, toP(x0, 0, z), t, { expr: "laugh", gesture: "boom", gk: q(0.08 * Math.abs(Math.sin(t * 12 + i)), 10), look: 0 }, 0.8);
      else walker(out, cam, who, [[OLD_T + 0.3, x0, z], [T1(12) + 0.5, x0 + (i === 0 ? 2.3 : 4.8), z]], t, 0, () => ({ expr: "laugh", run: i === 1, stride: i === 0 ? 0.45 : 0.7 }), toP, 0.8);
    } else {
      const up = t > rel;
      actor(out, cam, who, toP(x0, 0.05 * Math.abs(Math.sin(t * 5 + i)), z), t, { expr: up ? "laugh" : "smile", gesture: "up", gk: q((t * 2 + i * 0.3) % 1, 8), look: q(Math.sin(t + i), 4) }, 0.8);
    }
  }
  // the paper cranes: held overhead by the children, then released up into the sky (fly ahead of the camera)
  for (let i = 0; i < 14; i++) {
    const kx = [0.5, 1.2, 1.9][i % 3], kz = [-1.0, -1.2, -0.9][i % 3];
    const k = q((t * 3 + hh(i, 3)) % 1, 6), col = CRANE_COLS[i % CRANE_COLS.length];
    let x: number, y: number, z: number, held = false, u = 0;
    if (i < 3) { // held by the three children, let go one after another
      const tr = rel + i * 0.18; u = Math.max(0, t - tr); held = t < tr;
      x = held ? kx : kx + (hh(i, 4) - 0.5) * 3 * u + Math.sin(u * 2 + i) * 0.5; y = held ? 1.2 + 0.05 * Math.sin(t * 6 + i) : 1.25 + 1.5 * u + 0.25 * u * u; z = held ? kz : kz + (1.2 + hh(i, 5)) * u;
    } else { // a flock already in the air, drifting in from the right edge, high over the park
      u = t - T0(12);
      x = 5.5 + hh(i, 6) * 6 - (0.55 + 0.2 * hh(i, 7)) * u; y = 2.8 + hh(i, 8) * 2.0 + 0.3 * Math.sin(u * 1.3 + i) + (t > rel ? 0.5 * (t - rel) : 0); z = -0.8 - hh(i, 9) * 2.4;
    }
    out.fx.push({ key: `crane${k}_${col}`, cw: 240, ch: 180, draw: craneDraw(k, col), x: PARK[0] + x, y, z: PARK[2] + z, w: 0.5, h: 0.38, rot: held ? 0 : 0.2 * Math.sin(u * 3 + i) });
  }
  // a couple strolling on the far path, a cyclist-less calm
  for (let i = 0; i < 2; i++) walker(out, cam, W(130 + i, townsfolk(i + 6), `park${i}`), [[T0(12) - 1, -9 + i * 1.2, -4 - i * 0.5], [T1(12) + 1, 3 + i * 1.2, -4 - i * 0.5]], t, 0, () => ({ expr: "smile", stride: 0.55 }), toP);
  void CUT12B;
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
  void BLAST_H; void EXPLODE_N; void CUT1B; void CUT6B; void W2b; void TEAR_T; void lantern; void flame;
  return out;
};
export { FPS };
