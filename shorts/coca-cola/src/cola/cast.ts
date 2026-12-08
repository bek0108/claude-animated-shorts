// Cast and effects of "Coca-Cola for $2,300", shot by shot. Everybody MOVES: Pemberton stirs, coughs, pours, writes,
// pats his empty pockets; buyers walk off with their slices; Candler strides down the street gathering them, gloats at
// the price, flips the silver dollar, pushes the crate across, locks the syrup away and crows from the top of the crates.
// Characters are lit camera-facing cards (cards.ts); effects (fizz, steam, coins, moths, the pie, the price, the dollar,
// leaves, the globe's dots) are unlit cards. Brand care: generic bottles, plain red labels, no logo.
import { Pen, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxPuff } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxSmoke, fxFlame } from "./fx";
import {
  FPS, SHOTS, V3, wt, smooth, clamp01, hh, add, along, Path, T0, T1, PHARM, COUNTER_Z, FOUNTAIN, GLASS, BOARD, KETTLE, LEDGER,
  OFFICE, CDESK, SAFE, EASEL, MAP, GRAVE, PLANT, GLOBE, TOWER, P4, CUT1B, CUT2B, CUT9B, POUR_T, BROKE_T, SLICE_T, GATHER_T,
  PRICE_T0, PRICE_T1, priceAt, COIN_T0, COIN_T1, DOTS_T0, PUSH_T, LOCK_T, JUG_IN_T, DOOR_T, WRITE_T0, WRITE_T1, globeRot,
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

// ---------------- shots ----------------
const pembSick = (t: number, coughAt: number[]) => { let c = 0; for (const tc of coughAt) c = Math.max(c, pulse(t, tc, 0.35)); return c; };
/** shot 1: the back room by the stove: he stirs the syrup, coughing; then the first glass fizzes at the fountain */
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT1B) {
    const p = add(KETTLE, [-0.8, 0, 0.45]), c = pembSick(t, [wt(1, "sick") + 0.1, wt(1, "pemberton") + 0.4]);
    actor(out, cam, W(1, PEMB, "pemb"), p, t, { prop: ["stick", q(148 + 14 * Math.sin(t * 3.4), 4)], expr: c > 0.3 ? "pained" : "stern", blink: c > 0.3 ? 1 : lidAt(t, 1),
      tilt: q(-3 + 10 * c * Math.sin(t * 30), 2), headTilt: q(-6 + 6 * c, 2), look: 1 });
    steam(out, t, KETTLE[0], 1.35, KETTLE[2] + 0.1, 0.8);
    out.fx.push({ key: "glowWarm", cw: 256, ch: 256, draw: glowWarm, x: KETTLE[0], y: 0.4, z: KETTLE[2] + 0.6, w: 2.6, h: 2.6, glow: 0.5 + 0.08 * Math.sin(t * 11), additive: true });
  } else {
    // behind the counter: he pulls the tap; the glass fills and fizzes; he grins at it
    const k = clamp01((t - POUR_T + 0.5) / 0.6), fz = clamp01((t - POUR_T) / 0.3);
    const ph = q((t * 1.4) % 1, 24);
    out.fx.push({ key: `glass${q(k, 12)}_${q(fz, 6)}_${ph}`, cw: 256, ch: 330, draw: glassDraw(q(k, 12), q(fz, 6), ph), x: GLASS[0], y: GLASS[1] + 0.13, z: GLASS[2], w: 0.17, h: 0.22 });
    const pull = t > POUR_T - 0.6 && t < POUR_T + 0.3;
    actor(out, cam, W(1, PEMB, "pemb"), add(PHARM, [0.0, 0, COUNTER_Z - 0.75]), t, pull
      ? { gesture: "point", gk: 0.5, expr: "stern", look: 1, headTilt: q(-8, 2) }
      : { expr: t > POUR_T + 0.2 ? "grin" : "neutral", look: 1, headTilt: q(-6 + 3 * Math.sin(t * 2), 2), gesture: t > POUR_T + 0.4 ? "up" : undefined, gk: q((t * 2) % 1, 8) });
    for (let i = 0; i < 6; i++) { const u = (t * 1.3 + i / 6) % 1; if (fz > 0) out.fx.push({ key: "fizzDot", cw: 64, ch: 64, draw: (pp) => pp.ell(32, 32, 20, 20, "rgba(255,240,210,0.9)", 3), x: GLASS[0] + (hh(i, 1) - 0.5) * 0.1, y: GLASS[1] + 0.24 + 0.25 * u, z: GLASS[2] + 0.02, w: 0.025 * (1 - u), h: 0.025 * (1 - u) }); }
  }
};
/** shot 2: he chalks the name on the board (a customer comes in); then the books: the cash box empties, moths fly out */
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const f = t * FPS;
  if (f < CUT2B) {
    const p = add(BOARD, [1.22, 0, 0.4]), writing = t > WRITE_T0 - 0.1 && t < WRITE_T1;
    if (writing) {
      const pose = q(0.55 + 0.4 * Math.sin(t * 14), 10);
      out.places.push(person(cam, W(1, PEMB, "pemb"), p[0], 0, p[2], { side: true, mirror: true }, {}, { mode: "push", pose, expr: "stern", blink: lidAt(t, 1) }));
    } else actor(out, cam, W(1, PEMB, "pemb"), p, t, { expr: t > WRITE_T1 ? "grin" : "neutral", gesture: t > WRITE_T1 + 0.1 ? "shrug" : undefined, look: -1 });
    blob(out, p[0], 0.01, p[2]);
    walker(out, cam, W(20, gent(1), "cust1"), [[T0(2) - 0.2, PHARM[0] + 2.6, 1.6], [T0(2) + 1.6, PHARM[0] + 0.6, 0.1]], t, 0, (tt, mv) => ({ expr: "smile", fo: mv ? {} : { look: -1 } }));
  } else {
    const [lx, , lz] = LEDGER, sit: V3 = [lx, 0.0, lz - 0.62], broke = t > BROKE_T;
    const fo: FrontOpts = broke
      ? (t < BROKE_T + 0.55 ? { gesture: "pocket", gk: q((t * 3.5) % 1, 8), expr: "nervous", look: 0 } : { gesture: "cover", expr: "sad", blink: 1, headTilt: q(-8 + 2 * Math.sin(t * 3), 2) })
      : { gesture: "write", gk: q(Math.sin(t * 9), 10), expr: t > wt(2, "earned") - LEAD ? "nervous" : "stern", look: -1, headTilt: q(-6, 2) };
    out.places.push(person(cam, W(1, PEMB, "pemb"), sit[0], sit[1] + 0.42, sit[2], front, { mode: "sit", blink: lidAt(t, 1), ...fo }, {}));
    // coins hopping out of the cash box and away (the costs), then moths
    for (let i = 0; i < 8; i++) {
      const t0 = CUT2B / FPS + 0.2 + i * 0.28, u = (t - t0) / 0.7;
      if (u <= 0 || u >= 1) continue;
      const w = Math.cos(u * 12 + i), x = lx + 0.4 - (0.2 + 0.5 * hh(i, 7)) * u, y = 1.0 + 0.9 * Math.sin(Math.PI * u) - 0.3 * u, z = lz + 0.1 + 0.3 * u;
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x, y, z, w: 0.11, h: 0.11 });
    }
    if (broke) for (let i = 0; i < 3; i++) { const u = (t - BROKE_T - i * 0.15) / 1.4; if (u > 0 && u < 1) { const k = q((t * 6 + i * 0.3) % 1, 6); out.fx.push({ key: `moth${k}`, cw: 128, ch: 128, draw: mothDraw(k), x: lx + 0.4 + 0.3 * Math.sin(u * 7 + i), y: 1.0 + 0.9 * u, z: lz - 0.05, w: 0.14, h: 0.14 }); } }
  }
};
/** shot 3: at the counter he breaks the business into pieces: slices fly off to three buyers */
const BUYERS: [number, number, Outfit][] = [[-1.45, 0.8, gent(0)], [0.55, 1.0, gent(2)], [1.45, 0.6, gent(4)]];
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const pc: V3 = add(PHARM, [-0.4, 0, COUNTER_Z - 0.75]), pie: V3 = [pc[0], 2.05, pc[2] + 0.4];
  const gone = SLICE_T.filter((ts) => t > ts).length;
  out.fx.push({ key: `pie${6 - gone}`, cw: 320, ch: 380, draw: pieDraw(6 - gone), x: pie[0], y: pie[1], z: pie[2], w: 0.75, h: 0.89 });
  const c = pembSick(t, [wt(3, "pieces") - 0.1]);
  actor(out, cam, W(1, PEMB, "pemb"), pc, t, { gesture: gone > 0 ? "point" : undefined, gk: q(Math.abs(Math.sin(t * 6)), 8), expr: c > 0.3 ? "pained" : "nervous", blink: c > 0.3 ? 1 : lidAt(t, 1), tilt: q(8 * c * Math.sin(t * 30), 2) });
  SLICE_T.forEach((ts, k) => {
    const u = (t - ts) / 0.45, [bx, bz] = BUYERS[k % 3];
    if (u <= 0 || u >= 1) return;
    out.fx.push({ key: "slice", cw: 160, ch: 160, draw: sliceDraw, x: pie[0] + (PHARM[0] + bx - pie[0]) * u, y: pie[1] + (1.5 - pie[1]) * u + 0.4 * Math.sin(Math.PI * u), z: pie[2] + (bz - pie[2]) * u, w: 0.3, h: 0.3, rot: u * 5 });
  });
  BUYERS.forEach(([bx, bz, o], k) => {
    const got = SLICE_T.some((ts, j) => j % 3 === k && t > ts + 0.45);
    walker(out, cam, W(21 + k, o, `buyer${k}`), [[T0(3) - 0.5, PHARM[0] + bx, bz], [SLICE_T[k] + 0.5, PHARM[0] + bx, bz], [T1(3) + 0.8, PHARM[0] + bx + (k === 1 ? 2.5 : -2.5), bz + 1.4]], t, 0, (tt, mv) => ({
      expr: got ? "grin" : "smile", fo: mv ? (got ? { prop: "paper" } : {}) : { prop: got ? "paper" : undefined, look: -1 }, so: {} }));
  });
};
/** shot 4: the street: Candler strides along, buying the slices off one man after another (coins one way, slices the other) */
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const a = walker(out, cam, W(30, CAND_HAT, "candHat"), P4, t, 0, () => ({ expr: "grin", stride: 0.85, fo: {} }));
  const held = GATHER_T.filter((tg) => t > tg + 0.3).length;
  out.fx.push({ key: `pie${held}`, cw: 320, ch: 380, draw: pieDraw(held), x: a.x + 0.55, y: 1.95, z: a.z + 0.2, w: 0.55, h: 0.65 });
  GATHER_T.forEach((tg, k) => {
    const sx = along(P4, tg).x, sz = k % 2 ? -1.35 : -0.85, o = k % 2 ? gent(k + 1) : lady(k);
    const gave = t > tg + 0.3;
    actor(out, cam, W(40 + k, o, `seller${k}`), [sx + 0.2, 0, sz], t, { expr: gave ? "smile" : "neutral", prop: gave ? undefined : "paper", look: t > tg - 0.8 && t < tg + 0.6 ? 1 : 0, gesture: gave && t < tg + 0.9 ? "point" : undefined, gk: 0.5 });
    const u = (t - tg + 0.1) / 0.4;
    if (u > 0 && u < 1) {
      out.fx.push({ key: "slice", cw: 160, ch: 160, draw: sliceDraw, x: sx + 0.2 + (a.x + 0.55 - sx - 0.2) * u, y: 1.4 + 0.3 * Math.sin(Math.PI * u) + 0.5 * u, z: sz + (a.z + 0.2 - sz) * u, w: 0.24, h: 0.24, rot: u * 4 });
      const w = Math.cos(u * 14);
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x: a.x + (sx + 0.2 - a.x) * u, y: 1.2 + 0.4 * Math.sin(Math.PI * u), z: a.z + (sz - a.z) * u, w: 0.09, h: 0.09 });
    }
  });
};
/** shot 5: 1891, his office: the whole pie on the easel; "the total price?" ... the counter runs up to $2,300 */
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const [ex, , ez] = EASEL;
  out.fx.push({ key: "pie6full", cw: 320, ch: 380, draw: pieDraw(6, "1891"), x: ex, y: 1.4, z: ez + 0.02, w: 0.88, h: 1.04 });
  // he strides in from the right, stops left of the easel, taps the full pie, shrugs at "the total price?", then laughs and bounces
  const p: V3 = [ex - 0.95, 0, ez + 0.75], tIn = T0(5) + 1.3, ask = t > wt(5, "the") - LEAD && t < PRICE_T0, who = W(30, CAND, "cand");
  if (t < tIn) walker(out, cam, who, [[T0(5) - 0.2, ex + 1.6, ez + 1.2], [tIn, p[0], p[2]]], t, 0, () => ({ expr: "grin", stride: 0.8 }));
  else actor(out, cam, who, [p[0], (t > PRICE_T0 ? 0.06 * Math.abs(Math.sin(t * 8)) : 0), p[2]], t, t < wt(5, "the")
    ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 5)), 8), expr: "grin", look: 1, headTilt: q(4 * Math.sin(t * 1.6), 2) }
    : ask ? { gesture: "shrug", expr: "smile_closed", look: 0, headTilt: q(8 * Math.sin(t * 2.5), 2) } : { gesture: "up", gk: q((t * 2.4) % 1, 8), expr: "laugh", look: 0, tilt: q(4 * Math.sin(t * 6), 2) });
  if (t > PRICE_T0 - 0.05) {
    const v = priceAt(t), txt = "$" + v.toLocaleString("en-US"), pop = 1 + 0.18 * pulse(t, PRICE_T1, 0.25);
    out.fx.push({ key: `price${v}`, cw: 600, ch: 220, draw: bigText(txt), x: ex - 0.35, y: 2.2, z: ez + 1.2, w: 1.7 * pop, h: 0.62 * pop });
    for (let i = 0; i < 12; i++) {
      const u = ((t - PRICE_T0) * 0.9 + hh(i, 2)) % 1, w = Math.cos(t * 10 + i);
      out.fx.push({ key: `coin${q(w, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(w, 6), false), x: ex - 0.6 + hh(i, 3) * 2.8, y: 3.0 - 3.0 * u, z: ez + 0.8 + hh(i, 4) * 0.8, w: 0.1, h: 0.1 });
    }
  }
};
/** shot 6: the grave at dusk: leaves drifting down */
const shot6 = (_cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 14; i++) {
    const u = (t * 0.18 + hh(i, 1)) % 1, k = q((t * 0.8 + hh(i, 2)) % 1, 8), col = ["#d9893a", "#b9542e", "#e0b040"][i % 3];
    out.fx.push({ key: `leaf${k}_${col}`, cw: 128, ch: 128, draw: leafDraw(k, col), x: GRAVE[0] - 2.5 + hh(i, 3) * 5 + 0.4 * Math.sin(t + i), y: 3.4 - 3.3 * u, z: GRAVE[2] - 1.5 + hh(i, 4) * 3, w: 0.12, h: 0.12, rot: t * 2 + i });
  }
};
/** shots 7, 8, 10: the office in 1899 with the two young lawyers */
const lawyers = (out: Stage, cam: CamInfo, t: number, mode: "enter" | "deal" | "crate") => {
  const z = CDESK[2] + 1.05;
  if (mode === "enter") {
    walker(out, cam, W(50, LAW1, "law1"), [[T0(7) - 0.4, OFFICE[0] + 3.6, 1.4], [T0(7) + 1.6, CDESK[0] + 0.9, z]], t, 0, (tt, mv) => ({ expr: "smile", fo: mv ? {} : { gesture: "boom", gk: q(0.3 + 0.25 * Math.sin(tt * 5), 10), look: -1 } }));
    walker(out, cam, W(51, LAW2, "law2"), [[T0(7) - 0.1, OFFICE[0] + 3.9, 1.9], [T0(7) + 1.9, CDESK[0] + 1.75, z + 0.15]], t, 0, (tt, mv) => ({ expr: "grin", fo: mv ? {} : { look: -1, prop: "paper" } }));
  } else {
    const got = mode === "deal" ? t > COIN_T1 : t > PUSH_T + 0.7, lx1 = mode === "crate" ? CDESK[0] - 1.05 : CDESK[0] + 0.9, lx2 = mode === "crate" ? CDESK[0] - 1.8 : CDESK[0] + 1.75;
    actor(out, cam, W(50, LAW1, "law1"), [lx1, 0, z], t, got ? { gesture: "up", gk: q((t * 2.5) % 1, 8), expr: "laugh", look: -1 } : { expr: "shock", look: -1, gesture: mode === "deal" && t > COIN_T0 ? "boom" : undefined, gk: 0.15 });
    actor(out, cam, W(51, LAW2, "law2"), [lx2, 0, z + 0.15], t, got ? { expr: "grin", gesture: "shrug", look: -1 } : { expr: "nervous", prop: "paper", look: -1 });
  }
};
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const sit: V3 = [CDESK[0], 0.42, CDESK[2] - 0.62], tt = wt(7, "terrible");
  out.places.push(person(cam, W(30, CAND_OLD, "candOld"), sit[0], sit[1], sit[2], front, t < tt - LEAD
    ? { mode: "sit", gesture: "cross", expr: "stern", look: 1, blink: lidAt(t, 30), headTilt: q(5 * Math.sin(t * 1.4), 2) }
    : { mode: "sit", gesture: "shrug", expr: "smile_closed", look: 1, blink: lidAt(t, 30), tilt: q(3 * Math.sin(t * 2), 2) }, {}));
  lawyers(out, cam, t, "enter");
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const p: V3 = [CDESK[0] - 0.15, 0, CDESK[2] + 0.75];
  actor(out, cam, W(30, CAND_OLD, "candOld"), p, t, t < COIN_T0 ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 3)), 8), expr: "smile", look: 1 } : { gesture: "up", gk: q((t * 2) % 1, 8), expr: "grin", look: 1 });
  lawyers(out, cam, t, "deal");
  // the map glows on "the entire country"
  const kg = smooth((t - wt(8, "across")) / 0.6);
  if (kg > 0) { const pz = 1 + 0.04 * Math.sin(t * 9); out.fx.push({ key: "mapGlow", cw: 256, ch: 160, draw: mapGlow, x: MAP[0], y: MAP[1], z: MAP[2] + 0.1, w: 2.35 * kg * pz, h: 1.5 * kg * pz }); }
  // the silver dollar: tossed up, spinning, lands in the lawyer's hand; "$1" pops above it
  if (t > COIN_T0) {
    const u = clamp01((t - COIN_T0) / (COIN_T1 - COIN_T0)), x0 = p[0] + 0.45, x1 = CDESK[0] + 0.75, w = Math.cos(t * 16);
    const y = 1.3 + 0.95 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0), x = x0 + (x1 - x0) * u;
    out.fx.push({ key: `coinS${q(u < 1 ? w : 1, 6)}`, cw: 128, ch: 128, draw: coinDraw(q(u < 1 ? w : 1, 6), true), x, y, z: CDESK[2] + 1.1, w: 0.16, h: 0.16 });
    const kd = smooth((t - wt(8, "one")) / 0.2);
    if (kd > 0) out.fx.push({ key: "dollar1", cw: 600, ch: 220, draw: bigText("$1", "#d8f0ff"), x: x, y: Math.min(y + 0.4, 2.3), z: CDESK[2] + 1.1, w: 1.3 * kd, h: 0.48 * kd });
  }
};
/** shot 9: the bottling works (workers at the machines); then the globe: dots pop up everywhere */
const CITIES: [number, number][] = [[33.7, -84.4], [40.7, -74], [41.9, -87.6], [34, -118], [29.8, -95.4], [19.4, -99.1], [-23.5, -46.6], [-34.6, -58.4], [4.7, -74.1], [51.5, -0.1], [48.9, 2.4], [52.5, 13.4], [41.9, 12.5], [40.4, -3.7], [55.8, 37.6], [30, 31.2], [6.5, 3.4], [-26.2, 28], [-1.3, 36.8], [28.6, 77.2], [19.1, 72.9], [39.9, 116.4], [31.2, 121.5], [35.7, 139.7], [37.6, 127], [1.35, 103.8], [-6.2, 106.8], [14.6, 121], [-33.9, 151.2], [-37.8, 145], [25.2, 55.3], [41, 29], [59.3, 18.1], [64.1, -21.9], [45.5, -73.6], [49.3, -123.1], [21.3, -157.9], [-12, -77], [10.5, -66.9], [13.7, 100.5]];
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  if (t * FPS < CUT9B) {
    const [bx, , bz] = PLANT;
    actor(out, cam, W(60, worker(0), "wk0"), [bx - 1.2, 0, bz + 0.25], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 4), 10), expr: "whistle", look: -1 });
    actor(out, cam, W(61, worker(1), "wk1"), [bx + 2.2, 0, bz + 0.3], t, { gesture: "write", gk: q(Math.sin(t * 7), 10), expr: "neutral", look: -1 });
    walker(out, cam, W(62, worker(2), "wk2"), [[T0(9) - 0.5, bx + 4.5, bz - 2.2], [CUT9B / FPS + 0.5, bx - 0.5, bz - 2.2]], t, 0, () => ({ expr: "smile", fo: { prop: "bottle" } }));
    actor(out, cam, W(63, worker(1), "wk3"), [bx + 0.6, 0, bz - 2.3], t, { prop: "bottle", expr: "grin", gesture: undefined, look: 1, tilt: q(3 * Math.sin(t * 2), 2) });
    return;
  }
  const rot = globeRot(t), R = 2.03;
  CITIES.forEach(([la, lo], i) => {
    const td = DOTS_T0 + i * 0.045;
    if (t < td) return;
    const k = Math.min(1, (t - td) / 0.15) * (1 + 0.3 * pulse(t, td + 0.15, 0.12));
    // three's SphereGeometry: texture u = (lon + 180) / 360 sits at x = -cos(th) cos(lat), z = sin(th) cos(lat), th = 2 pi u;
    // the mesh is rotated Euler XYZ (0.25, rot, 0): first about y by rot, then about x by 0.25
    const phi = (la * Math.PI) / 180, th = ((lo + 180) * Math.PI) / 180;
    const x0 = -Math.cos(th) * Math.cos(phi), y0 = Math.sin(phi), z0 = Math.sin(th) * Math.cos(phi);
    const x = x0 * Math.cos(rot) + z0 * Math.sin(rot), z1 = -x0 * Math.sin(rot) + z0 * Math.cos(rot), tilt = 0.25;
    const y = y0 * Math.cos(tilt) - z1 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z1 * Math.cos(tilt);
    if (z < 0.12) return;
    out.fx.push({ key: `dot${q(Math.min(1.3, k), 10)}`, cw: 64, ch: 64, draw: dotDraw(q(Math.min(1.3, k), 10) / 1.3), x: GLOBE[0] + R * x, y: GLOBE[1] + R * y, z: GLOBE[2] + R * z, w: 0.22, h: 0.22 });
    void x;
  });
};
/** shot 10: he pushes the crate of bottles across to them, carries the syrup jug to the safe, locks it */
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  lawyers(out, cam, t, "crate");
  const atDesk: V3 = [CDESK[0] + 1.25, 0, CDESK[2] + 0.1], atSafe: V3 = [SAFE[0] - 0.9, 0, SAFE[2] + 1.0];
  const go = PUSH_T + 0.75, there = LOCK_T + 0.15, who = W(30, CAND_OLD, "candOld");
  if (t < go) {
    const pose = q(smooth((t - PUSH_T) / 0.7), 10);
    if (t < PUSH_T) actor(out, cam, who, atDesk, t, { expr: "smile_closed", look: 1 });
    else out.places.push(person(cam, who, atDesk[0], 0, atDesk[2], { side: true, mirror: true }, {}, { mode: "push", pose, expr: "grin", blink: lidAt(t, 30) }));
    blob(out, atDesk[0], 0.01, atDesk[2]);
  } else if (t < there) walker(out, cam, who, [[go, atDesk[0], atDesk[2]], [there, atSafe[0], atSafe[2]]], t, 0, () => ({ expr: "whistle", stride: 0.8, fo: { prop: "jug" } }));
  else actor(out, cam, who, atSafe, t, t < JUG_IN_T ? { prop: "jug", expr: "whistle", look: 1 } : t < DOOR_T + 0.5 ? { gesture: "point", gk: 0.6, expr: "smile_closed", look: 1 } : { expr: "grin", look: 0, blink: q(t % 1 < 0.15 ? 1 : 0, 2) });
};
/** shots 11-12: the tower of crates at sunset: Candler on top, arms up; the crowd below with bottles; he points at us */
const shot11 = (cam: CamInfo, t: number, out: Stage, id: number) => {
  const top = TOWER[1] + 28 * 0.31, p: V3 = [TOWER[0], top, TOWER[2] - 0.1];
  if (id === 11) actor(out, cam, W(30, CAND_OLD, "candOld"), p, t, { gesture: "up", gk: q((t * 2) % 1, 8), expr: "laugh", look: 0, tilt: q(3 * Math.sin(t * 3), 2) }, 1, false);
  else actor(out, cam, W(30, CAND_OLD, "candOld"), p, t, t < wt(12, "for") ? { wave: q(Math.sin(t * 9), 10), expr: "grin", look: 0 } : { gesture: "point", gk: q(Math.abs(Math.sin(t * 4)), 8), expr: "grin", look: 1, headTilt: q(4 * Math.sin(t * 2), 2) }, 1, false);
  if (id === 11) for (let i = 0; i < 7; i++) {
    const x = TOWER[0] - 3.4 + i * 1.1, z = TOWER[2] + 2.0 + (i % 2) * 0.8, o = i % 3 === 0 ? kidO(i) : i % 2 ? lady(i) : gent(i);
    actor(out, cam, W(70 + i, o, `crowd${i}`), [x, 0.05 * Math.abs(Math.sin(t * 5 + i)), z], t, i % 2 ? { prop: "bottle", expr: "laugh", look: 0 } : { gesture: "up", gk: q((t * 2.2 + i * 0.2) % 1, 8), expr: "grin" });
  }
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
    case 11: shot11(cam, t, out, 11); break;
    case 12: shot11(cam, t, out, 12); break;
  }
  void fxSmoke; void fxFlame; void fxPuff; void viewOf; void FOUNTAIN; void PRICE_T1; void T1; void LOCK_T; void DOOR_T;
  return out;
};
export { FPS };
