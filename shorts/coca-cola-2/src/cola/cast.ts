// Cast and effects of "The $1 Deal" (Coca-Cola, v2), shot by shot. Everybody MOVES: Pemberton stirs, coughs, pours, writes,
// pats his empty pockets; buyers walk off with their slices; Candler strides down the street gathering them, gloats at
// the price, flips the silver dollar, pushes the crate across, locks the syrup away and crows from the top of the crates.
// Characters are lit camera-facing cards (cards.ts); effects (fizz, steam, coins, moths, the pie, the price, the dollar,
// leaves, the globe's dots) are unlit cards. Brand care: generic bottles, plain red labels, no logo.
import { Pen, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxPuff } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxSmoke, fxFlame } from "./fx";
import {
  FPS, SHOTS, V3, wt, smooth, clamp01, hh, add, along, Path, T0, T1, PHARM, COUNTER_Z, FOUNTAIN, GLASS, KETTLE, LEDGER,
  OFFICE, CDESK, SAFE, EASEL, MAP, PLANT, GLOBE, TOWER, P4, CUT3B, CUT3C, BROKE_T, SLICE_T, GATHER_T,
  PRICE_T0, PRICE_T1, priceAt, DROP_T, COIN_T0, COIN_T1, CATCH_T, DOTS_T0, MONEY_T0, PUSH_T, LOCK_T, JUG_IN_T, DOOR_T, globeRot,
} from "./story";

// ---------------- outfits (1886-1899) ----------------
const PEMB: Outfit = { jacket: "#2a2a34", pants: "#3a3a44", boots: "#1a1820", hat: "hair", hair: "#b8b4ae", moustache: "#a8a49e", beard: "#a8a49e", skin: "#f0d8c4", buttons: "#c9a24a" };
const CAND: Outfit = { jacket: "#3a3428", pants: "#2e2a24", boots: "#1a1820", hat: "bald", hair: "#5a4a3a", moustache: "#4a3a2a", build: "stout", skin: SKINS[0], buttons: "#c9a24a" };
const CAND_HAT: Outfit = { ...CAND, hat: "bowler" };
const CAND_OLD: Outfit = { ...CAND, hair: "#9a9690", moustache: "#8a8680", glasses: true };
const LAW1: Outfit = { jacket: "#c9b896", pants: "#8a7a5a", boots: "#3a2a24", hat: "bowler", moustache: "#3a2a20", skin: SKINS[1] };
const LAW2: Outfit = { jacket: "#7a8aa0", pants: "#4a4a5a", boots: "#2a2024", hat: "hair", hair: "#6a4a2a", skin: SKINS[2] };
const gent = (v: number): Outfit => ({ jacket: ["#4a3a5a", "#3a5a4a", "#6a4a3a", "#3a4a6a", "#5a5a5a"][v % 5], pants: ["#2e2e38", "#3a3428"][v % 2], boots: "#1a1820",
  hat: ["bowler", "tophat", "bowler", "hair", "tophat"][v % 5], hair: "#3a2a20", cap: "#222", moustache: v % 2 ? "#3a2a20" : undefined, skin: SKINS[v % 4] });
const lady = (v: number): Outfit => ({ jacket: ["#7a3a5a", "#3a6a7a", "#8a6a3a"][v % 3], pants: "#3a2a40", boots: "#2a2024", dress: ["#9a4a6a", "#4a7a8a", "#a08a4a"][v % 3], hat: "bonnet", skin: SKINS[(v + 1) % 4] });
const worker = (v: number): Outfit => ({ jacket: ["#3d5a7a", "#6a6a5a", "#8a5a3a"][v % 3], pants: "#3a3a44", boots: "#2a2024", hat: "flatcap", cap: "#4a4a3a", skin: SKINS[v % 4] });
const kidO = (v: number): Outfit => ({ jacket: ["#e2453c", "#3f8fd2", "#f0b030", "#5aa84a"][v % 4], pants: "#3b5b9a", boots: "#5a3b2a", hat: v % 2 ? "cap" : "hair", cap: "#c0332e", hair: "#3a2a20", build: "kid", skin: SKINS[v % 4] });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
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
/** a sheet of paper, tumbling (k = 0..1 flip) */
const paperDraw = (k: number) => (p: Pen) => {
  const s = Math.max(0.15, Math.abs(Math.cos(k * Math.PI * 2)));
  p.poly([[64 - 50 * s, 30], [64 + 50 * s, 22], [64 + 50 * s, 102], [64 - 50 * s, 108]], "#f6f1e2", 4);
  for (let i = 0; i < 4; i++) p.stroke([[64 - 38 * s, 44 + i * 15], [64 + 38 * s, 42 + i * 15]], 2, "#9a9aa8");
};

// ---------------- effects of this story ----------------
const steamDraw = (p: Pen) => { for (let i = 0; i < 4; i++) p.ell(200 + 40 * Math.sin(i * 2.1), 260 - i * 50, 60 - i * 8, 50 - i * 6, "rgba(255,255,255,0.55)", 0); };
const steam = (out: Stage, t: number, x: number, y: number, z: number, s = 1) => {
  for (let k = 0; k < 4; k++) { const u = (t * 0.5 + k / 4) % 1, w = (0.25 + 0.5 * u) * s; out.fx.push({ key: "steam", cw: 400, ch: 400, draw: steamDraw, x: x + 0.15 * Math.sin(t * 2 + k * 2), y: y + 0.1 + 0.9 * u * s, z, w, h: w, soft: true }); }
};
/** a tall soda glass: k = how full (0..1), fz = fizz 0..1 (bubbles + a foam head) */
const glassDraw = (k: number, fz: number, ph: number) => (p: Pen) => {
  const top = 40, bot = 300, lvl = bot - (bot - top - 20) * k;
  if (k > 0) p.poly([[64, lvl], [192, lvl], [176, bot], [80, bot]], "#4a1e10", 0);
  if (k > 0 && fz > 0) {
    for (let i = 0; i < 10; i++) { const u = (ph + i * 0.13) % 1, y = bot - (bot - lvl) * u; p.ell(90 + ((i * 37) % 80), y, 3 + (i % 3), 3 + (i % 3), "rgba(255,235,200,0.8)", 0); }
    p.ell(128, lvl, 66, 10 + 8 * fz, "#e9d6b4", 0);
    for (let i = 0; i < 5; i++) p.ell(80 + i * 24, lvl - 6 - 6 * fz * Math.abs(Math.sin(ph * 6 + i)), 12, 10, "#f2e4c8", 0);
  }
  p.poly([[56, top], [200, top], [180, bot + 10], [76, bot + 10]], null, 7);
  p.stroke([[70, top + 20], [86, bot - 10]], 6, "rgba(255,255,255,0.6)");
  p.ell(128, top, 72, 8, null, 5);
};
/** coins: a gold disc seen at angle a (spin) */
const coinDraw = (w: number, silver: boolean) => (p: Pen) => {
  const c = silver ? "#d8dde4" : "#e8c050", d = silver ? "#8a929c" : "#a8802a";
  p.ell(64, 64, 52 * Math.max(0.12, Math.abs(w)), 52, c, 6); p.ell(64, 64, 34 * Math.max(0.08, Math.abs(w)), 34, null, 3, 0, 360); p.g.strokeStyle = d;
};
const mothDraw = (k: number) => (p: Pen) => {
  const up = 30 * Math.sin(k * Math.PI * 2);
  p.ell(64, 70, 8, 16, "#6a5a4a", 3);
  p.poly([[64, 66], [20, 40 - up], [28, 80]], "#b8a890", 3); p.poly([[64, 66], [108, 40 - up], [100, 80]], "#b8a890", 3);
};
/** the business as a pie: n of 6 slices shown (red), the rest an empty dashed outline */
const pieDraw = (n: number, label = "") => (p: Pen) => {
  const cx = 160, cy = 160, r = 130;
  p.ell(cx, cy, r, r, "#f4ecd8", 6);
  for (let k = 0; k < 6; k++) {
    const a0 = -90 + k * 60, a1 = a0 + 60, pts: [number, number][] = [[cx, cy]];
    for (let j = 0; j <= 10; j++) { const a = ((a0 + (a1 - a0) * j / 10) * Math.PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    if (k < n) p.poly(pts, k % 2 ? "#c0332e" : "#d8463e", 5);
    else p.poly(pts, null, 2);
  }
  if (label) { p.g.fillStyle = "#2a1a1a"; p.g.font = "bold 44px Georgia, serif"; p.g.textAlign = "center"; p.g.fillText(label, cx, 345); }
};
/** one slice of the pie, flying */
const sliceDraw = (p: Pen) => {
  const pts: [number, number][] = [[30, 120]];
  for (let j = 0; j <= 10; j++) { const a = ((-60 + 6 * j) * Math.PI) / 180; pts.push([30 + 100 * Math.cos(a), 120 + 100 * Math.sin(a)]); }
  p.poly(pts, "#c0332e", 5);
};
/** a big number card: "$2,300" style, Anton-like heavy type with an outline */
const bigText = (txt: string, col = "#FFD43B") => (p: Pen) => {
  const g = p.g; g.font = "bold 150px Anton, Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 22; g.strokeStyle = "#1a1418"; g.lineJoin = "round"; g.strokeText(txt, 300, 110);
  g.fillStyle = col; g.fillText(txt, 300, 110);
};
const leafDraw = (k: number, col: string) => (p: Pen) => {
  const s = Math.max(0.2, Math.abs(Math.cos(k * Math.PI * 2)));
  p.poly([[64, 20], [64 + 30 * s, 64], [64, 108], [64 - 30 * s, 64]], col, 4); p.stroke([[64, 24], [64, 104]], 2);
};
const dotDraw = (k: number) => (p: Pen) => { p.ell(32, 32, 26 * k, 26 * k, "#e8302a", 5 * k); p.ell(28, 27, 7 * k, 6 * k, "rgba(255,255,255,0.6)", 0); };
const mapGlow = (p: Pen) => { const g = p.g; g.strokeStyle = "#e0302a"; g.lineWidth = 12; g.lineJoin = "round"; g.strokeRect(8, 8, 240, 144); g.strokeStyle = "#ffd43b"; g.lineWidth = 4; g.strokeRect(8, 8, 240, 144); };

// ---------------- effects of v2 ----------------
/** the 1899 bottling contract (flat on the desk): the syrup clause turns red when the glass finds it (k 0..1) */
const contractDraw = (k: number) => (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#f3ead2"; g.fillRect(0, 0, 400, 520); g.strokeStyle = "#8a6a44"; g.lineWidth = 6; g.strokeRect(8, 8, 384, 504);
  g.fillStyle = "#3a2a1e"; g.textAlign = "center"; g.font = "bold 30px Georgia, serif"; g.fillText("AGREEMENT", 200, 60); g.font = "20px Georgia, serif"; g.fillText("Atlanta, 1899", 200, 88);
  g.fillStyle = "rgba(60,40,30,0.55)"; for (let i = 0; i < 7; i++) g.fillRect(40, 118 + i * 22, i % 3 === 2 ? 220 : 320, 7);
  const red = k > 0;
  g.fillStyle = red ? `rgba(230,60,50,${(0.18 * k).toFixed(2)})` : "rgba(0,0,0,0)"; g.fillRect(30, 290, 340, 92);
  g.strokeStyle = red ? "#d8302a" : "rgba(60,40,30,0.3)"; g.lineWidth = red ? 5 : 2; g.strokeRect(30, 290, 340, 92);
  g.fillStyle = red ? "#b8201a" : "rgba(60,40,30,0.75)"; g.font = "bold 22px Georgia, serif";
  g.fillText("Every bottler must buy", 200, 325); g.fillText("the SYRUP from the Company.", 200, 356);
  g.fillStyle = "rgba(60,40,30,0.55)"; for (let i = 0; i < 2; i++) g.fillRect(40, 400 + i * 22, 300, 7);
  g.font = "italic 20px Georgia, serif"; g.fillStyle = "#2a2a5a"; g.fillText("A. G. Candler", 105, 485); g.fillText("Thomas & Whitehead", 290, 485);
  g.strokeStyle = "rgba(60,40,30,0.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 495); g.lineTo(180, 495); g.moveTo(210, 495); g.lineTo(375, 495); g.stroke();
};
const magDraw = (p: Pen) => { p.ell(96, 96, 78, 78, "rgba(210,235,250,0.25)", 10); p.stroke([[150, 150], [230, 230]], 22, "#5a3a24"); p.ell(70, 66, 18, 10, "rgba(255,255,255,0.7)", 0, 0, 360, -40); };
const tagDraw = (txt: string) => (p: Pen) => { p.poly([[10, 20], [490, 20], [490, 110], [10, 110]], "#fbf3dc", 6); const g = p.g; g.fillStyle = "#3a2a1e"; g.font = `bold ${txt.length > 14 ? 36 : 46}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 250, 66); };
const dropDraw = (p: Pen) => { p.ell(32, 40, 14, 20, "#4a1e10", 3); p.ell(27, 34, 4, 6, "rgba(255,220,180,0.6)", 0); };

// ---------------- the cast in the office (1899) ----------------
const CAND_STAND: V3 = [CDESK[0] - 0.15, 0, CDESK[2] + 0.75];
const LAW1_AT: V3 = [CDESK[0] + 0.9, 0, CDESK[2] + 1.05], LAW2_AT: V3 = [CDESK[0] + 1.75, 0, CDESK[2] + 1.2];
const coinArc = (out: Stage, t: number, t0: number, t1: number, a: V3, b: V3, hgt: number, size = 0.16) => {
  if (t < t0) return null;
  const u = clamp01((t - t0) / (t1 - t0)), w = u < 1 ? Math.cos(t * 16) : 1;
  const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + hgt * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u];
  out.fx.push({ key: `coinS${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), true), x: p[0], y: p[1], z: p[2], w: size, h: size });
  return p;
};

// ---------------- shots ----------------
/** 1 (hook): the lawyer tosses up a single silver dollar; it drops into Candler's open hands; "$1" */
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const landed = t > DROP_T + 0.5;
  actor(out, cam, W(30, CAND_OLD, "candOld"), CAND_STAND, t, { gesture: "shrug", expr: landed ? "grin" : "smile_closed", look: 1, headTilt: q(landed ? 6 * Math.sin(t * 4) : -6, 2) });
  actor(out, cam, W(50, LAW1, "law1"), LAW1_AT, t, { gesture: t < DROP_T - 0.2 ? "boom" : undefined, gk: q(0.15 + 0.1 * Math.abs(Math.sin(t * 3.6)), 10), expr: landed ? "grin" : "smile", look: -1 });
  actor(out, cam, W(51, LAW2, "law2"), LAW2_AT, t, { expr: landed ? "shock" : "neutral", prop: "paper", look: -1 });
  if (t < DROP_T - 0.25) { const w = Math.cos(t * 14), y = 1.5 + 0.32 * Math.abs(Math.sin(t * 3.6)); out.fx.push({ key: `coinS${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), true), x: LAW1_AT[0] - 0.2, y, z: LAW1_AT[2], w: 0.12, h: 0.12 }); }
  const p = coinArc(out, t, DROP_T - 0.25, DROP_T + 0.5, [LAW1_AT[0] - 0.2, 1.5, LAW1_AT[2]], [CAND_STAND[0] + 0.35, 1.18, CAND_STAND[2] + 0.1], 0.65, 0.12);
  const kd = smooth((t - wt(1, "one")) / 0.2);
  if (kd > 0 && p) out.fx.push({ key: "dollar1", cw: 600, ch: 220, draw: bigText("$1", "#d8f0ff"), x: CDESK[0] + 0.3, y: 1.75, z: CDESK[2] + 0.9, w: 1.0 * kd * (1 + 0.15 * pulse(t, wt(1, "one") + 0.2, 0.2)), h: 0.37 * kd });
};
/** 2: they walk off with the bottles; he waves them goodbye, grinning */
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(30, CAND_OLD, "candOld"), CAND_STAND, t, { wave: q(Math.sin(t * 8), 10), expr: "grin", look: 1 });
  walker(out, cam, W(50, LAW1, "law1"), [[T0(2) - 0.3, LAW1_AT[0], LAW1_AT[2]], [T1(2) + 0.5, OFFICE[0] + 2.6, 1.0]], t, 0, () => ({ expr: "laugh", stride: 0.7 }));
  walker(out, cam, W(51, LAW2, "law2"), [[T0(2), LAW2_AT[0], LAW2_AT[2]], [T1(2) + 0.6, OFFICE[0] + 3.0, 1.5]], t, 0, () => ({ expr: "grin", stride: 0.7 }));
  // the crate of bottles goes with them (carried between them as a card would read badly; it bobs along at their side)
  const a = along([[T0(2) - 0.3, LAW1_AT[0], LAW1_AT[2]], [T1(2) + 0.5, OFFICE[0] + 2.6, 1.0]], t);
  out.fx.push({ key: "crateFx", cw: 200, ch: 140, draw: crateCardDraw, x: a.x + 0.45, y: 0.75 + 0.04 * Math.abs(Math.sin(t * 7)), z: a.z + 0.15, w: 0.5, h: 0.35 });
};
const crateCardDraw = (p: Pen) => {
  p.poly([[10, 40], [190, 40], [190, 130], [10, 130]], "#b98a56", 5); p.poly([[60, 70], [140, 70], [140, 100], [60, 100]], "#c0332e", 3);
  for (let i = 0; i < 5; i++) { const x = 28 + i * 36; p.poly([[x, 40], [x + 14, 40], [x + 12, 12], [x + 2, 12]], "#5f9a7a", 3); }
};
/** 3: 1888: the kettle and the cough; the cash box empties; the pieces fly off to buyers */
const pembSick = (t: number, coughAt: number[]) => { let c = 0; for (const tc of coughAt) c = Math.max(c, pulse(t, tc, 0.35)); return c; };
const BUYERS: [number, number, Outfit][] = [[-1.45, 0.8, gent(0)], [0.55, 1.0, gent(2)], [1.45, 0.6, gent(4)]];
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT3B) {
    const p = add(KETTLE, [-0.8, 0, 0.45]), c = pembSick(t, [wt(3, "pemberton") + 0.35, wt(3, "coke") + 0.2]);
    actor(out, cam, W(1, PEMB, "pemb"), p, t, { prop: ["stick", q(148 + 14 * Math.sin(t * 3.4), 4)], expr: c > 0.3 ? "pained" : "stern", blink: c > 0.3 ? 1 : lidAt(t, 1),
      tilt: q(-3 + 10 * c * Math.sin(t * 30), 2), headTilt: q(-6 + 6 * c, 2), look: 1 });
    steam(out, t, KETTLE[0], 1.35, KETTLE[2] + 0.1, 0.8);
    out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x: KETTLE[0], y: 0.4, z: KETTLE[2] + 0.6, w: 2.6, h: 2.6, glow: 0.5 + 0.08 * Math.sin(t * 11), additive: true });
  } else if (f < CUT3C) {
    const [lx, , lz] = LEDGER, sit: V3 = [lx, 0.0, lz - 0.62], broke = t > BROKE_T;
    const fo: FrontOpts = broke ? (t < BROKE_T + 0.45 ? { gesture: "pocket", gk: q((t * 3.5) % 1, 8), expr: "nervous", look: 0 } : { gesture: "cover", expr: "sad", blink: 1, headTilt: q(-8 + 2 * Math.sin(t * 3), 2) })
      : { gesture: "write", gk: q(Math.sin(t * 9), 10), expr: "nervous", look: -1, headTilt: q(-6, 2) };
    out.places.push(person(cam, W(1, PEMB, "pemb"), sit[0], sit[1] + 0.42, sit[2], front, { mode: "sit", blink: lidAt(t, 1), ...fo }, {}));
    for (let i = 0; i < 6; i++) {
      const t0 = CUT3B / FPS + 0.05 + i * 0.22, u = (t - t0) / 0.6;
      if (u <= 0 || u >= 1) continue;
      const w = Math.cos(u * 12 + i), x = lx + 0.4 - (0.2 + 0.5 * hh(i, 7)) * u, y = 1.0 + 0.9 * Math.sin(Math.PI * u) - 0.3 * u, z = lz + 0.1 + 0.3 * u;
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x, y, z, w: 0.11, h: 0.11 });
    }
    if (broke) for (let i = 0; i < 3; i++) { const u = (t - BROKE_T - i * 0.12) / 1.0; if (u > 0 && u < 1) { const k = q((t * 6 + i * 0.3) % 1, 6); out.fx.push({ key: `moth${k}`, cw: 128, ch: 128, draw: mothDraw(k), x: lx + 0.4 + 0.3 * Math.sin(u * 7 + i), y: 1.0 + 0.9 * u, z: lz - 0.05, w: 0.14, h: 0.14 }); } }
  } else {
    const pc: V3 = add(PHARM, [-0.4, 0, COUNTER_Z - 0.75]), pie: V3 = [pc[0], 2.05, pc[2] + 0.4];
    const gone = SLICE_T.filter((ts) => t > ts).length;
    out.fx.push({ key: `pie${6 - gone}`, cw: 320, ch: 380, draw: pieDraw(6 - gone), x: pie[0], y: pie[1], z: pie[2], w: 0.75, h: 0.89 });
    const c = pembSick(t, [wt(3, "pieces") - 0.1]);
    actor(out, cam, W(1, PEMB, "pemb"), pc, t, { gesture: gone > 0 ? "point" : undefined, gk: q(Math.abs(Math.sin(t * 6)), 8), expr: c > 0.3 ? "pained" : "nervous", blink: c > 0.3 ? 1 : lidAt(t, 1), tilt: q(8 * c * Math.sin(t * 30), 2) });
    SLICE_T.forEach((ts, k) => {
      const u = (t - ts) / 0.4, [bx, bz] = BUYERS[k % 3];
      if (u <= 0 || u >= 1) return;
      out.fx.push({ key: "slice", cw: 160, ch: 160, draw: sliceDraw, x: pie[0] + (PHARM[0] + bx - pie[0]) * u, y: pie[1] + (1.5 - pie[1]) * u + 0.4 * Math.sin(Math.PI * u), z: pie[2] + (bz - pie[2]) * u, w: 0.3, h: 0.3, rot: u * 5 });
    });
    BUYERS.forEach(([bx, bz, o], k) => {
      const got = SLICE_T.some((ts, j) => j % 3 === k && t > ts + 0.4);
      walker(out, cam, W(21 + k, o, `buyer${k}`), [[CUT3C / FPS - 0.5, PHARM[0] + bx, bz], [SLICE_T[k] + 0.6, PHARM[0] + bx, bz], [T1(3) + 1.0, PHARM[0] + bx + (k === 1 ? 2.5 : -2.5), bz + 1.4]], t, 0, (tt, mv) => ({
        expr: got ? "grin" : "smile", fo: mv ? {} : { prop: got ? "paper" : undefined, look: -1 } }));
    });
  }
};
/** 4: the street: Candler buys the pieces back, one trade at a time */
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const a = walker(out, cam, W(30, CAND_HAT, "candHat"), P4, t, 0, () => ({ expr: "grin", stride: 0.85 }));
  const held = GATHER_T.filter((tg) => t > tg + 0.3).length;
  out.fx.push({ key: `pie${Math.min(6, held + 2)}`, cw: 320, ch: 380, draw: pieDraw(Math.min(6, held + 2)), x: a.x + 0.55, y: 1.95, z: a.z + 0.2, w: 0.55, h: 0.65 });
  GATHER_T.forEach((tg, k) => {
    const sx = along(P4, tg).x, sz = k % 2 ? -1.35 : -0.85, o = k % 2 ? gent(k + 1) : lady(k), gave = t > tg + 0.3;
    actor(out, cam, W(40 + k, o, `seller${k}`), [sx + 0.2, 0, sz], t, { expr: gave ? "smile" : "neutral", prop: gave ? undefined : "paper", look: t > tg - 0.8 && t < tg + 0.6 ? 1 : 0 });
    const u = (t - tg + 0.1) / 0.4;
    if (u > 0 && u < 1) {
      out.fx.push({ key: "slice", cw: 160, ch: 160, draw: sliceDraw, x: sx + 0.2 + (a.x + 0.55 - sx - 0.2) * u, y: 1.4 + 0.3 * Math.sin(Math.PI * u) + 0.5 * u, z: sz + (a.z + 0.2 - sz) * u, w: 0.24, h: 0.24, rot: u * 4 });
      const w = Math.cos(u * 14);
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x: a.x + (sx + 0.2 - a.x) * u, y: 1.2 + 0.4 * Math.sin(Math.PI * u), z: a.z + (sz - a.z) * u, w: 0.09, h: 0.09 });
    }
  });
};
/** 5: 1891: the full pie; the price runs up to $2,300 */
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const [ex, , ez] = EASEL;
  out.fx.push({ key: "pie6full", cw: 320, ch: 380, draw: pieDraw(6, "1891"), x: ex, y: 1.4, z: ez + 0.02, w: 0.88, h: 1.04 });
  const p: V3 = [ex - 0.95, 0, ez + 0.75], tIn = T0(5) + 1.1, who = W(30, CAND, "cand");
  if (t < tIn) walker(out, cam, who, [[T0(5) - 0.2, ex + 1.6, ez + 1.2], [tIn, p[0], p[2]]], t, 0, () => ({ expr: "grin", stride: 0.8 }));
  else actor(out, cam, who, [p[0], (t > PRICE_T0 ? 0.06 * Math.abs(Math.sin(t * 8)) : 0), p[2]], t, t < PRICE_T0
    ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 5)), 8), expr: "grin", look: 1, headTilt: q(4 * Math.sin(t * 1.6), 2) }
    : { gesture: "up", gk: q((t * 2.4) % 1, 8), expr: "laugh", look: 0, tilt: q(4 * Math.sin(t * 6), 2) });
  if (t > PRICE_T0 - 0.05) {
    const v = priceAt(t), txt = "$" + v.toLocaleString("en-US"), pop = 1 + 0.18 * pulse(t, PRICE_T1, 0.25);
    out.fx.push({ key: `price${v}`, cw: 600, ch: 220, draw: bigText(txt), x: ex - 0.35, y: 2.2, z: ez + 1.2, w: 1.7 * pop, h: 0.62 * pop });
    for (let i = 0; i < 12; i++) {
      const u = ((t - PRICE_T0) * 0.9 + hh(i, 2)) % 1, w = Math.cos(t * 10 + i);
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x: ex - 0.6 + hh(i, 3) * 2.8, y: 3.0 - 3.0 * u, z: ez + 0.8 + hh(i, 4) * 0.8, w: 0.1, h: 0.1 });
    }
  }
};
/** 6: two men from Chattanooga come in; the map lights up on "the entire country" */
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const sit: V3 = [CDESK[0], 0.42, CDESK[2] - 0.62];
  out.places.push(person(cam, W(30, CAND_OLD, "candOld"), sit[0], sit[1], sit[2], front, { mode: "sit", gesture: "cross", expr: "stern", look: 1, blink: lidAt(t, 30), headTilt: q(5 * Math.sin(t * 1.4), 2) }, {}));
  walker(out, cam, W(50, LAW1, "law1"), [[T0(6) - 0.4, OFFICE[0] + 3.6, 1.4], [T0(6) + 1.6, LAW1_AT[0], LAW1_AT[2]]], t, 0, (tt, mv) => ({ expr: "smile", fo: mv ? {} : { gesture: "boom", gk: q(0.3 + 0.25 * Math.sin(tt * 5), 10), look: -1 } }));
  walker(out, cam, W(51, LAW2, "law2"), [[T0(6) - 0.1, OFFICE[0] + 3.9, 1.9], [T0(6) + 1.9, LAW2_AT[0], LAW2_AT[2]], [T1(6) + 1, LAW2_AT[0], LAW2_AT[2]]], t, 0, (tt, mv) => ({ expr: "grin", fo: mv ? {} : { look: -1, prop: "paper" } }));
  const kt = smooth((t - wt(6, "chattanooga") + 0.1) / 0.25) * (1 - smooth((t - wt(6, "chattanooga") - 1.6) / 0.3));
  if (kt > 0.01) out.fx.push({ key: "tagChat", cw: 500, ch: 130, draw: tagDraw("from Chattanooga, Tenn."), x: LAW1_AT[0] - 0.15, y: 2.25, z: LAW1_AT[2] + 0.2, w: 1.35 * kt, h: 0.35 * kt });
  const kg = smooth((t - wt(6, "entire") + 0.2) / 0.5);
  if (kg > 0) { const pz = 1 + 0.04 * Math.sin(t * 9); out.fx.push({ key: "mapGlow", cw: 256, ch: 160, draw: mapGlow, x: MAP[0], y: MAP[1], z: MAP[2] + 0.1, w: 2.35 * kg * pz, h: 1.5 * kg * pz }); }
};
/** 7: Candler said yes: he nods hard and holds out his hand */
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const yes = t > wt(7, "yes") - LEAD;
  actor(out, cam, W(30, CAND_OLD, "candOld"), CAND_STAND, t, yes
    ? { gesture: "point", gk: 0.5, expr: "grin", look: 1, headTilt: q(10 * Math.sin(t * 14), 2) }
    : { gesture: "cross", expr: "smile_closed", look: 1, headTilt: q(4 * Math.sin(t * 2), 2) });
  if (yes) actor(out, cam, W(50, LAW1, "law1"), LAW1_AT, t, { expr: "laugh", gesture: "up", gk: q((t * 2.5) % 1, 8), look: -1 });
};
/** 8: "The price?" the lawyer flips the silver dollar to him: "$1" */
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const caught = t > COIN_T1;
  actor(out, cam, W(30, CAND_OLD, "candOld"), CAND_STAND, t, caught ? { gesture: "up", gk: q((t * 2) % 1, 8), expr: "grin", look: 1 } : { gesture: "shrug", expr: "smile", look: 1 });
  actor(out, cam, W(50, LAW1, "law1"), LAW1_AT, t, t < COIN_T0 + 0.2 ? { gesture: "up", gk: 0.2, expr: "smile", look: -1 } : { expr: caught ? "laugh" : "grin", look: -1 });
  actor(out, cam, W(51, LAW2, "law2"), LAW2_AT, t, { expr: "shock", prop: "paper", look: -1 });
  const p = coinArc(out, t, COIN_T0, COIN_T1, [LAW1_AT[0] - 0.1, 1.55, LAW1_AT[2]], [CAND_STAND[0] + 0.35, 1.2, CAND_STAND[2] + 0.1], 0.9);
  const kd = smooth((t - wt(8, "one")) / 0.2);
  if (kd > 0 && p) out.fx.push({ key: "dollar1", cw: 600, ch: 220, draw: bigText("$1", "#d8f0ff"), x: p[0], y: Math.min(p[1] + 0.4, 2.3), z: p[2], w: 1.3 * kd, h: 0.48 * kd });
};
/** 9: the street: everybody thinks he's mad (laughing, head-shaking, face-palming); a newsboy waves the paper */
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const R: [number, number, Outfit, FrontOpts][] = [
    [-1.8, -0.6, gent(1), { gesture: "temple", gk: q((t * 2.6) % 1, 12), expr: "laugh" }],
    [-0.8, 0.2, lady(0), { gesture: "shrug", expr: "laugh", headTilt: q(10 * Math.sin(t * 9), 2) }],
    [0.3, -0.9, gent(3), { gesture: "shrug", expr: "dazed", headTilt: q(12 * Math.sin(t * 10), 2) }],
    [1.3, 0.3, lady(2), { gesture: "point", gk: q(Math.abs(Math.sin(t * 6)), 8), expr: "laugh", tilt: q(5 * Math.sin(t * 7), 2) }],
    [2.3, -0.5, gent(4), { gesture: "up", gk: q((t * 2.4) % 1, 8), expr: "shock" }],
  ];
  R.forEach(([x, z, o, fo], i) => actor(out, cam, W(80 + i, o, `street${i}`), [x, 0, z], t, { look: 0, ...fo }));
  actor(out, cam, W(86, kidO(1), "newsboy"), [-0.3, 0.08 * Math.abs(Math.sin(t * 7)), 1.0], t, { prop: "paper", expr: "laugh", look: 0 }, 0.85);
  const kt = smooth((t - wt(9, "mistake") + 0.2) / 0.2);
  if (kt > 0) out.fx.push({ key: "tagMad", cw: 500, ch: 130, draw: tagDraw("$1?! MAD!"), x: 0.35, y: 2.6, z: 1.0, w: 1.2 * kt, h: 0.31 * kt });
};
/** 10: a lone little crate of bottles by the door (small business); then the busy fountain: Candler pouring for a crowd */
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const stx = [-1.9, -0.75, 0.4, 1.55], cz1 = COUNTER_Z;
  stx.forEach((x, i) => {
    out.places.push(person(cam, W(90 + i, i % 2 ? lady(i) : gent(i + 2), `cust${i}`), PHARM[0] + x, 0.33, cz1 + 0.55, front, { mode: "sit", expr: i % 2 ? "smile" : "grin", look: -1, blink: lidAt(t, 90 + i), headTilt: q(5 * Math.sin(t * 3 + i), 2), tilt: q(2 * Math.sin(t * 2 + i), 2) }, {}));
    const ph = q((t * 1.3 + i * 0.3) % 1, 24);
    out.fx.push({ key: `glass1_1_${ph}`, cw: 256, ch: 330, draw: glassDraw(1, 1, ph), x: PHARM[0] + x + 0.15, y: 1.05 + 0.13, z: cz1 - 0.15, w: 0.17, h: 0.22 });
  });
  const pour = (t * 1.4) % 1 < 0.45;
  actor(out, cam, W(30, CAND, "cand"), add(PHARM, [-0.18, 0, COUNTER_Z - 0.75]), t, pour ? { gesture: "point", gk: 0.5, expr: "grin", look: 1 } : { gesture: "up", gk: q((t * 2.2) % 1, 8), expr: "laugh", look: -1 });
  for (let i = 0; i < 3; i++) walker(out, cam, W(95 + i, i % 2 ? gent(i + 5) : lady(i + 4), `queue${i}`), [[T0(10) - 0.5, PHARM[0] - 2.6 - i * 0.5, 0.2 + i * 0.3], [T1(10) + 1, PHARM[0] - 2.2 - i * 0.5, 0.1 + i * 0.3]], t, 0, () => ({ expr: "smile", stride: 0.5, fo: { prop: i === 1 ? "paper" : undefined, look: -1 } }));
  void FOUNTAIN; void GLASS;
};
/** 11: the contract on the desk; the magnifying glass slides to the syrup clause, which turns red on "catch" */
const shot11 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = smooth((t - CATCH_T) / 0.35);
  out.fx.push({ key: `contract${q(k, 8)}`, cw: 400, ch: 520, draw: contractDraw(q(k, 8)), x: CDESK[0], y: 0.9, z: CDESK[2] + 0.05, w: 0.6, h: 0.78, flat: true });
  const u = smooth((t - T0(11)) / (CATCH_T - T0(11) + 0.1));
  const mx = CDESK[0] + 0.32 - 0.3 * u, mz = CDESK[2] - 0.32 + 0.38 * u;
  out.fx.push({ key: "mag", cw: 260, ch: 260, draw: magDraw, x: mx + 0.05, y: 0.96, z: mz + 0.05, w: 0.3 + 0.04 * k, h: 0.3 + 0.04 * k, flat: true, rot: 0.3 });
};
/** 12: the filler: a drop of the secret syrup into every bottle that passes; workers at the line */
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const [bx, , bz] = PLANT;
  for (let k = 0; k < 4; k++) {
    const x = bx - 1.2 - 0.45 + k * 0.3, u = ((t * 1.8 + k * 0.25) % 1);
    out.fx.push({ key: "drop", cw: 64, ch: 80, draw: dropDraw, x, y: 1.95 - 0.75 * u, z: bz - 0.55, w: 0.08, h: 0.1 });
  }
  out.fx.push({ key: "tagSyrup", cw: 500, ch: 130, draw: tagDraw("SECRET SYRUP"), x: bx - 1.2, y: 3.15, z: bz - 0.6, w: 1.2, h: 0.31 });
  actor(out, cam, W(60, worker(0), "wk0"), [bx - 1.98, 0, bz + 0.25], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 4), 10), expr: "whistle", look: 1 });
  actor(out, cam, W(61, worker(1), "wk1"), [bx + 0.1, 0, bz + 0.3], t, { prop: "bottle", expr: "grin", look: -1, tilt: q(3 * Math.sin(t * 2), 2) });
};
/** 13: the globe: bottlers pop up everywhere; then coins stream back from every dot to Atlanta */
const CITIES: [number, number][] = [[33.7, -84.4], [35, -85.3], [36.2, -86.8], [32.4, -86.3], [29.9, -90.1], [39.1, -84.5], [40.7, -74], [41.9, -87.6], [42.4, -71.1], [39.95, -75.2], [38.9, -77], [29.8, -95.4], [32.8, -96.8], [39.7, -105], [34, -118], [37.8, -122.4], [47.6, -122.3], [44.98, -93.3], [19.4, -99.1], [23.1, -82.4], [45.5, -73.6], [43.7, -79.4], [-23.5, -46.6], [-34.6, -58.4], [51.5, -0.1], [48.9, 2.4], [52.5, 13.4], [41.9, 12.5], [40.4, -3.7], [55.7, 12.6], [59.3, 18.1], [30, 31.2], [6.5, 3.4], [-26.2, 28], [-33.9, 18.4]];
const globePos = (la: number, lo: number, rot: number, R = 2.03): V3 & { 3?: number } => {
  const phi = (la * Math.PI) / 180, th = ((lo + 180) * Math.PI) / 180;
  const x0 = -Math.cos(th) * Math.cos(phi), y0 = Math.sin(phi), z0 = Math.sin(th) * Math.cos(phi);
  const x = x0 * Math.cos(rot) + z0 * Math.sin(rot), z1 = -x0 * Math.sin(rot) + z0 * Math.cos(rot), tilt = 0.25;
  const y = y0 * Math.cos(tilt) - z1 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z1 * Math.cos(tilt);
  return [GLOBE[0] + R * x, GLOBE[1] + R * y, GLOBE[2] + R * z];
};
const shot13 = (_cam: CamInfo, t: number, out: Stage) => {
  const rot = globeRot(t), atl = globePos(33.7, -84.4, rot, 2.05);
  CITIES.forEach(([la, lo], i) => {
    const td = DOTS_T0 + i * 0.05;
    if (t < td) return;
    const p = globePos(la, lo, rot);
    if (p[2] - GLOBE[2] < 0.85) return;
    const k = Math.min(1, (t - td) / 0.15) * (1 + 0.3 * pulse(t, td + 0.15, 0.12));
    out.fx.push({ key: `dot${q(Math.min(1.3, k), 10)}`, cw: 64, ch: 64, draw: dotDraw(q(Math.min(1.3, k), 10) / 1.3), x: p[0], y: p[1], z: p[2], w: i === 0 ? 0.3 : 0.22, h: i === 0 ? 0.3 : 0.22 });
    // the money coming back: a coin leaves each dot for Atlanta, again and again
    if (i > 0 && t > MONEY_T0 + i * 0.03) {
      for (let j = 0; j < 2; j++) {
        const u = ((t - MONEY_T0 - i * 0.03) * 0.9 + j * 0.5) % 1, w = Math.cos(t * 12 + i);
        const x = p[0] + (atl[0] - p[0]) * u, y = p[1] + (atl[1] - p[1]) * u + 0.3 * Math.sin(Math.PI * u), z = Math.max(p[2], atl[2]) + 0.4 * Math.sin(Math.PI * u);
        out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x, y, z, w: 0.13, h: 0.13 });
      }
    }
  });
};
/** 14: he pushes the crate of bottles across to them, carries the syrup jug to the safe, locks it */
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const z = CDESK[2] + 1.05, got = t > PUSH_T + 0.7;
  actor(out, cam, W(50, LAW1, "law1"), [CDESK[0] - 1.05, 0, z], t, got ? { gesture: "up", gk: q((t * 2.5) % 1, 8), expr: "laugh", look: -1 } : { expr: "shock", look: 1 });
  actor(out, cam, W(51, LAW2, "law2"), [CDESK[0] - 1.4, 0, z - 0.4], t, got ? { expr: "grin", gesture: "shrug", look: 1 } : { expr: "nervous", prop: "paper", look: 1 });
  const atDesk: V3 = [CDESK[0] + 0.82, 0, CDESK[2] + 0.1], atSafe: V3 = [SAFE[0] - 0.05, 0, SAFE[2] + 1.65];
  const go = PUSH_T + 0.75, there = LOCK_T + 0.1, who = W(30, CAND_OLD, "candOld");
  if (t < go) {
    const pose = q(smooth((t - PUSH_T) / 0.7), 10);
    if (t < PUSH_T) actor(out, cam, who, atDesk, t, { expr: "smile_closed", look: 1 });
    else out.places.push(person(cam, who, atDesk[0], 0, atDesk[2], { side: true, mirror: true }, {}, { mode: "push", pose, expr: "grin", blink: lidAt(t, 30) }));
    blob(out, atDesk[0], 0.01, atDesk[2]);
  } else if (t < there) walker(out, cam, who, [[go, atDesk[0], atDesk[2]], [there, atSafe[0], atSafe[2]]], t, 0, () => ({ expr: "whistle", stride: 0.8, fo: { prop: "jug" } }));
  else actor(out, cam, who, atSafe, t, t < JUG_IN_T ? { prop: "jug", expr: "whistle", look: 1 } : t < DOOR_T + 0.5 ? { gesture: "point", gk: 0.6, expr: "smile_closed", look: 1 } : { expr: "grin", look: 0 });
};
/** 15: on top of the tower of crates: he waves, then points at us */
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  const top = TOWER[1] + 28 * 0.31, p: V3 = [TOWER[0], top, TOWER[2] - 0.1];
  actor(out, cam, W(30, CAND_OLD, "candOld"), p, t, t < wt(15, "for") ? { wave: q(Math.sin(t * 9), 10), expr: "grin", look: 0 } : { gesture: "point", gk: q(Math.abs(Math.sin(t * 4)), 8), expr: "grin", look: 1, headTilt: q(4 * Math.sin(t * 2), 2) }, 1, false);
};

/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const sd = SHOTS[id - 1];
  setLight(sd.light);
  findSun(cam, SUN);
  [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15][id - 1](cam, t, out);
  void fxSmoke; void fxFlame; void fxPuff; void viewOf; void LOCK_T; void DOOR_T;
  return out;
};
export { FPS };
