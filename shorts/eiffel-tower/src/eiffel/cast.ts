// Cast and effects of "Why the Eiffel Tower Grows Every Summer", shot by shot. Everybody MOVES: the winter man
// shivers and puffs breath, the summer man licks a melting ice cream and sweats, riveters hammer, the scientist jumps
// when the girder grows, the atoms jiggle then dance and push apart on their springy bonds, the measurer at the top rides
// the deck up and gapes, Gustave Eiffel points up at his tower and gives a thumbs-up, soldiers march over the gap.
// Characters are lit camera-facing cards (cards.ts); effects (sun, snow, tape measure, arrows, springs, rings) are unlit cards.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, findSun, SUN, setLight } from "./cards";
import { fxBreath, fxSpark, fxThermo } from "./fx";
import {
  FPS, V3, wt, smooth, clamp01, hh, add, along, Path, T0, T1, TWR, BEAM, BEAM_L, ATOMS, BRIDGE, DECK_Y, HOOK_GUY_Z, EIF_Z,
  GROW1_T, STRETCH, HOT_T, GROWS_T, HEAT_T, FAST_T, APART_T, heatAt, spreadAt, STACK_T, ADDS_T, STEP_T, SUN_T0, sunU, FLEX_T, SAFE_T,
  GAPS_T, defAt, towerXY, halfW, gapAt, alias,
} from "./story";

// ---------------- outfits ----------------
const WINTER_MAN: Outfit = { jacket: "#2f4a7a", pants: "#3a3a44", boots: "#2a2024", hat: "cap", cap: "#c0332e", sash: "#d8463e", skin: SKINS[0], build: "adult" };
const SUMMER_MAN: Outfit = { jacket: "#f2c23a", pants: "#4a8ac8", boots: "#c8643f", hat: "cap", cap: "#3f8fd2", skin: SKINS[1], build: "adult" };
const RIVETER = (v: number): Outfit => ({ jacket: ["#3d5a7a", "#6a5a4a", "#4a6a4a"][v % 3], pants: "#3a3a44", boots: "#2a2024", hat: "flatcap", cap: "#4a4a3a", moustache: v % 2 ? "#3a2a20" : undefined, skin: SKINS[v % 4] });
const SCIENTIST: Outfit = { jacket: "#eceae4", pants: "#4a4a5a", boots: "#2a2024", hat: "hair", hair: "#8a8680", glasses: true, skin: SKINS[0], buttons: "#9aa0a8" };
const MEASURER: Outfit = { jacket: "#d8463e", pants: "#3a3a44", boots: "#2a2024", hat: "cap", cap: "#f2c230", skin: SKINS[2] };
const ATOM = (v: number): Outfit => ({ jacket: ["#a4aab4", "#b4bac4", "#989ea8"][v % 3], pants: "#6a707a", boots: "#4a4e56", hat: "bald", build: "kid", skin: ["#c8ccd4", "#d2d6de", "#bcc2cc"][v % 3] });
const EIFFEL: Outfit = { jacket: "#2a2a34", pants: "#2e2e38", boots: "#1a1820", hat: "tophat", hair: "#7a6a5a", moustache: "#8a7a6a", beard: "#8a7a6a", skin: SKINS[0], buttons: "#c9a24a" };
const KOECHLIN: Outfit = { jacket: "#4a3a2a", pants: "#3a3428", boots: "#1a1820", hat: "bowler", beard: "#4a3a2a", moustache: "#4a3a2a", glasses: true, skin: SKINS[0] };
const NOUGUIER: Outfit = { jacket: "#3a4a5a", pants: "#2e2e38", boots: "#1a1820", hat: "hair", hair: "#3a2a20", moustache: "#3a2a20", skin: SKINS[1] };
const SOLDIER: Outfit = { jacket: "#b8312a", pants: "#e8e2d4", boots: "#1a1820", hat: "shako", belt: "#f2efe6", rifle: true, skin: SKINS[0] };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; run?: boolean; stride?: number };
/** a walker: side-view planted steps while moving, alive when standing still */
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, y: number, live: (t: number, moving: boolean) => Live, scale = 1, march = false) => {
  const a = along(path, t), L = live(t, a.moving);
  const stride = L.stride ?? (L.run ? 1.25 : 0.72);
  const blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, a.x, a.z, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60);
    const expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, a.x, y, a.z, v,
      { mode: march ? "march" : L.run ? "run" : "stroll", phase: ph, expr, blink, ...L.fo },
      { mode: "march", phase: ph, expr, blink, stomp: march ? 0.9 : 0.55, stride: stride * Math.max(0.35, v.fs) }, scale));
  } else {
    out.places.push(person(cam, who, a.x, y + 0.012 * Math.max(0, Math.sin(t * 2.6 + who.i)), a.z, front,
      { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(2.2 * Math.sin(t * 1.3 + who.i), 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), ...L.fo }, {}, scale));
  }
  blob(out, a.x, y + 0.01, a.z, scale);
  return a;
};
/** someone doing something in place: living pose (head bob, weight shift) */
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale));
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
/** a short pulse 0..1..0 around time c (half-width w) */
const pulse = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };

// ---------------- effect drawings ----------------
/** the cartoon sun: a disc with a ring of rays (rot spins the rays) */
const sunDraw = (rot: number) => (p: Pen) => {
  const g = p.g;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + rot, r0 = 150, r1 = i % 2 ? 228 : 250; p.poly([[256 + r0 * Math.cos(a - 0.12), 256 + r0 * Math.sin(a - 0.12)], [256 + r1 * Math.cos(a), 256 + r1 * Math.sin(a)], [256 + r0 * Math.cos(a + 0.12), 256 + r0 * Math.sin(a + 0.12)]], "#ffb52e", 8); }
  const gr = g.createRadialGradient(230, 220, 20, 256, 256, 140); gr.addColorStop(0, "#fff6b0"); gr.addColorStop(1, "#ffcf3a");
  p.ell(256, 256, 138, 138, "#ffd84a", 10); g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 128, 0, 7); g.fill();
};
const flakeDraw = (p: Pen) => { p.ell(32, 32, 22, 22, "#ffffff", 3); };
const sweatDraw = (p: Pen) => { p.poly([[40, 8], [60, 52], [40, 76], [20, 52]], "#8fd0ff", 5); p.ell(34, 46, 5, 9, "#e6f6ff", 0); };
/** the tape measure beside the spire, 128 x 1024: yellow, ticks, labels at +0 / +5 / +10 / +15 cm (top = high) */
const TAPE_Y0 = 296, TAPE_Y1 = 352; // world heights the hook tape spans
const tapeDraw = (y0: number, y1: number, marks: [number, string][]) => (p: Pen) => {
  const g = p.g, Y = (y: number) => ((y1 - y) / (y1 - y0)) * 1024;
  p.poly([[10, 4], [246, 4], [246, 1020], [10, 1020]], "#f2c230", 10);
  g.fillStyle = "#1a1418"; for (let y = Math.ceil(y0); y <= y1; y++) g.fillRect(10, Y(y) - 3, 50, 6);
  g.font = "bold 92px Anton, Impact, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
  for (const [y, s] of marks) { p.stroke([[10, Y(y)], [120, Y(y)]], 14, "#d0262a"); g.fillStyle = "#1a1418"; g.fillText(s, 100, Y(y) - 52); }
};
/** a long dashed red line (canvas 1024 x 32) */
const dashDraw = (p: Pen) => { for (let x = 6; x < 1018; x += 64) p.poly([[x, 6], [x + 40, 6], [x + 40, 26], [x, 26]], "#e0302a", 4); };
/** a vertical dashed plumb line (canvas 32 x 1024) */
const plumbDraw = (p: Pen) => { for (let y = 6; y < 1018; y += 70) p.poly([[8, y], [24, y], [24, y + 44], [8, y + 44]], "#ffffff", 4); };
/** a fat arrow pointing up with a + inside (the growth), 256 x 256 */
const upArrowDraw = (p: Pen) => {
  p.poly([[128, 10], [240, 130], [176, 130], [176, 246], [80, 246], [80, 130], [16, 130]], "#ffd43b", 12);
  p.stroke([[128, 150], [128, 222]], 18, "#1a1418"); p.stroke([[92, 186], [164, 186]], 18, "#1a1418");
};
/** a fat arrow pointing left / right (dir -1 / 1), 256 x 160 */
const sideArrowDraw = (dir: number, col = "#ffd43b") => (p: Pen) => {
  const X = (x: number) => (dir > 0 ? x : 256 - x);
  p.poly([[X(10), 50], [X(150), 50], [X(150), 12], [X(246), 80], [X(150), 148], [X(150), 110], [X(10), 110]], col, 12);
};
/** double arrow <-> (the gap opening and closing), 512 x 160 */
const lrArrowDraw = (p: Pen) => p.poly([[10, 80], [100, 12], [100, 52], [412, 52], [412, 12], [502, 80], [412, 148], [412, 108], [100, 108], [100, 148]], "#ffd43b", 12);
/** a red ring (highlight), 256 x 256 */
const ringDraw = (p: Pen) => { p.ell(128, 128, 108, 108, null, 0); p.g.lineWidth = 22; p.g.strokeStyle = "#1a1418"; p.g.beginPath(); p.g.arc(128, 128, 108, 0, 7); p.g.stroke(); p.g.lineWidth = 12; p.g.strokeStyle = "#ff3b30"; p.g.beginPath(); p.g.arc(128, 128, 108, 0, 7); p.g.stroke(); };
/** heat shimmer: three wavy strokes, phase ph, 256 x 256 */
const heatDraw = (ph: number) => (p: Pen) => {
  for (let k = 0; k < 3; k++) { const pts: [number, number][] = []; for (let i = 0; i <= 16; i++) { const y = 240 - i * 14; pts.push([60 + k * 70 + 16 * Math.sin(i * 0.8 + ph * 6.28 + k), y]); } p.stroke(pts, 9, "rgba(255,150,60,0.95)"); }
};
/** a springy bond between two atoms (zigzag), canvas 512 x 64; s = stretch 0..1 (redder, thinner) */
const springDraw = (s: number) => (p: Pen) => {
  const n = 10, pts: [number, number][] = [[0, 32]];
  for (let i = 1; i < n; i++) pts.push([(i / n) * 512, 32 + (i % 2 ? -22 : 22) * (1 - 0.45 * s)]);
  pts.push([512, 32]);
  p.stroke(pts, 16 - 5 * s, "#1a1418"); p.stroke(pts, 9 - 3 * s, s > 0.5 ? "#ff7a3a" : "#e8c070");
};
/** big Anton number/word with an outline (canvas 600 x 220) */
const bigText = (txt: string, col = "#FFD43B") => (p: Pen) => {
  const g = p.g; g.font = `bold ${txt.length > 7 ? 104 : 150}px Anton, Impact, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 22; g.strokeStyle = "#1a1418"; g.lineJoin = "round"; g.strokeText(txt, 300, 110);
  g.fillStyle = col; g.fillText(txt, 300, 110);
};
/** the magnifying glass, 256 x 256 */
const magDraw = (p: Pen) => { p.ell(96, 96, 78, 78, "rgba(210,235,250,0.3)", 10); p.stroke([[150, 150], [230, 230]], 22, "#5a3a24"); p.ell(70, 66, 18, 10, "rgba(255,255,255,0.7)", 0, 0, 360, -40); };
/** a blueprint of the tower (Eiffel's engineers), 512 x 640 */
const blueprintDraw = (p: Pen) => {
  const g = p.g;
  p.poly([[16, 16], [496, 16], [496, 624], [16, 624]], "#2f5fa8", 10);
  g.strokeStyle = "rgba(255,255,255,0.16)"; g.lineWidth = 2;
  for (let x = 40; x < 496; x += 32) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 620); g.stroke(); }
  for (let y = 40; y < 624; y += 32) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
  const Wc = "#f4f8ff", X = (h: number, s: number) => 256 + s * halfW(h) * 3.0, Y = (h: number) => 590 - h * 1.7;
  for (const s of [-1, 1]) { const pts: [number, number][] = []; for (let h = 0; h <= 320; h += 10) pts.push([X(h, s), Y(h)]); p.stroke(pts, 6, Wc); }
  for (const h of [57, 116, 276]) p.stroke([[X(h, -1) - 8, Y(h)], [X(h, 1) + 8, Y(h)]], 6, Wc);
  p.arc(256, Y(9), 92, 80, 180, 360, 5, Wc);
  for (let h = 20; h < 270; h += 26) { p.stroke([[X(h, -1), Y(h)], [X(h + 26, 1), Y(h + 26)]], 2, "rgba(244,248,255,0.6)"); p.stroke([[X(h, 1), Y(h)], [X(h + 26, -1), Y(h + 26)]], 2, "rgba(244,248,255,0.6)"); }
  // a little bent-tower sketch with arrows: it may flex
  p.stroke([[420, 600], [424, 520], [434, 450]], 4, Wc); p.stroke([[440, 440], [462, 450]], 4, Wc); p.stroke([[392, 440], [372, 450]], 4, Wc);
};

// ---------------- the hook (shots 1, 2; replayed as 13, 14) ----------------
const HOOK_DX = 0.45;
const snowfall = (out: Stage, t: number) => {
  for (let i = 0; i < 80; i++) {
    const d = 2.5 + 40 * hh(i, 1) ** 1.6, z = 600 - d, s = 0.012 * d * (0.8 + 0.5 * hh(i, 2));
    const cy = 0.9 + 0.25 * d, hy = 0.66 * d, span = 2 * hy;
    const fall = (0.18 + 0.12 * hh(i, 3)) * span, y = cy + hy - ((((t * fall + hh(i, 4) * span) % span) + span) % span);
    const x = (hh(i, 5) - 0.5) * 2 * 0.19 * d + 0.04 * d * Math.sin(t * 1.3 + i);
    out.fx.push({ key: "flake", cw: 64, ch: 64, draw: flakeDraw, x, y, z, w: s, h: s, soft: true });
  }
};
const hookTop = (out: Stage, t: number, id: number) => {
  const d = defAt(id, t), top = towerXY(326, d)[1];
  out.fx.push({ key: "tapeHook", cw: 256, ch: 1024, draw: tapeDraw(TAPE_Y0, TAPE_Y1, [[326, "0"], [326 * (1 + STRETCH), "+15"]]), x: 34, y: (TAPE_Y0 + TAPE_Y1) / 2, z: 0, w: 22, h: TAPE_Y1 - TAPE_Y0 });
  out.fx.push({ key: "dashLine", cw: 1024, ch: 32, draw: dashDraw, x: 4, y: 326, z: 0, w: 86, h: 4.4 });
  if (id === 2) {
    const k = smooth((t - GROW1_T - 0.6) / 0.3);
    if (k > 0.01) out.fx.push({ key: "upArrowHook", cw: 256, ch: 256, draw: upArrowDraw, x: -24, y: top - 8, z: 0, w: 26 * k, h: 26 * k });
  }
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  // winter: hugging himself, shivering, breath puffs, snow falling
  const shiver = 4 * Math.sin(t * 38), p: V3 = [HOOK_DX, 0, HOOK_GUY_Z];
  out.places.push(person(cam, W(1, WINTER_MAN, "winterMan"), p[0], 0, p[2], front, { mode: "stand", gesture: "cross", expr: "nervous", blink: lidAt(t, 1), tilt: q(shiver, 2), headTilt: q(-4 + 3 * Math.sin(t * 31), 2), look: 1 }, {}, 1));
  blob(out, p[0], 0.13, p[2]);
  for (let k = 0; k < 2; k++) { const u = ((t * 0.7 + k * 0.5) % 1); out.fx.push({ key: `breath${q(u, 10)}`, cw: 300, ch: 200, draw: (pp) => fxBreath(pp, q(u, 10)), x: p[0] + 0.22 + 0.25 * u, y: 1.62 + 0.1 * u, z: p[2] + 0.05, w: 0.55, h: 0.37, soft: true }); }
  snowfall(out, t);
  hookTop(out, t, 1);
};
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  // summer: licking a melting ice cream, sweating; the sun blazing; the tower grows past the line on "taller"
  const p: V3 = [-HOOK_DX, 0, HOOK_GUY_Z], hot = smooth((t - GROW1_T) / 0.6);
  out.places.push(person(cam, W(2, SUMMER_MAN, "summerMan"), p[0], 0, p[2], front, { mode: "stand", prop: "icecream", expr: t % 2.2 < 1.1 ? "lick" : "pained", blink: lidAt(t, 2), tilt: q(2 * Math.sin(t * 1.6), 2), headTilt: q(3 * Math.sin(t * 2.1), 2), look: -1 }, {}, 1));
  blob(out, p[0], 0.06, p[2]);
  for (let k = 0; k < 2; k++) { const u = ((t * 0.8 + k * 0.5) % 1); out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: p[0] + (k ? 0.2 : -0.2), y: 1.78 - 0.35 * u, z: p[2] + 0.06, w: 0.07, h: 0.075 }); }
  out.fx.push({ key: `sunR${q((t * 0.25) % (Math.PI / 6), 40)}`, cw: 512, ch: 512, draw: sunDraw(q((t * 0.25) % (Math.PI / 6), 40)), x: 66, y: 268, z: -40, w: 44 * (1 + 0.04 * Math.sin(t * 3)), h: 44 * (1 + 0.04 * Math.sin(t * 3)), glow: 0.4 });
  for (let k = 0; k < 2; k++) out.fx.push({ key: `heatH${q((t * 0.8 + k * 0.5) % 1, 12)}`, cw: 256, ch: 256, draw: heatDraw(q((t * 0.8 + k * 0.5) % 1, 12)), x: -1.6 + k * 2.6, y: 0.9 + 0.3 * hot, z: HOOK_GUY_Z - 6, w: 0.9, h: 0.9 });
  hookTop(out, t, 2);
};

// ---------------- 3: 7,000 tons of iron: riveters at the foot of a leg ----------------
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const face = 62.0;
  for (let k = 0; k < 2; k++) {
    const x = 41.1 + k * 2.5, ph = (t * 2.6 + k * 0.45) % 1, hit = ph > 0.55 && ph < 0.75;
    actor(out, cam, W(10 + k, RIVETER(k), "riveter" + k), [x, 0, face + 0.9], t, { prop: ["hammer", q(ph < 0.55 ? ph / 0.55 : 1 - (ph - 0.55) / 0.45, 12)], expr: hit ? "stern" : "whistle", look: -1 + 2 * k });
    if (hit) out.fx.push({ key: `spark${q((ph - 0.55) / 0.2, 8)}`, cw: 300, ch: 300, draw: (pp) => fxSpark(pp, q((ph - 0.55) / 0.2, 8)), x: x + (k ? -0.55 : 0.55), y: 1.55, z: face + 0.35, w: 0.5, h: 0.5, glow: 0.6 });
  }
  // a third up on the first-floor gallery, waving down (seen as the camera tilts up)
  actor(out, cam, W(12, RIVETER(2), "riveter2"), [39, 58.5, 37.6], t, { wave: q(Math.sin(t * 7), 10), expr: "grin", look: 0 }, 1, false);
};

// ---------------- 4: the girder in the sun gets hot... and grows ----------------
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const [bx, , bz] = BEAM, hot = smooth((t - HOT_T) / 1.4), grew = t > GROWS_T;
  out.fx.push({ key: `sunR${q((t * 0.25) % (Math.PI / 6), 40)}`, cw: 512, ch: 512, draw: sunDraw(q((t * 0.25) % (Math.PI / 6), 40)), x: bx - 5.5, y: 7.2, z: bz - 14, w: 3.6 * (1 + 0.05 * Math.sin(t * 3)), h: 3.6 * (1 + 0.05 * Math.sin(t * 3)), glow: 0.4 });
  if (hot > 0.05) for (let k = 0; k < 4; k++) { const u = (t * 0.9 + k * 0.25) % 1; out.fx.push({ key: `heat${q(u, 12)}`, cw: 256, ch: 256, draw: heatDraw(q(u, 12)), x: bx - 2.8 + k * 1.9, y: 1.95 + 0.5 * u, z: bz + 0.1, w: 0.8 * hot, h: 0.8 * hot, soft: true }); }
  out.fx.push({ key: `thermo${q(hot, 20)}`, cw: 300, ch: 900, draw: (pp) => fxThermo(pp, q(0.15 + 0.8 * hot, 20)), x: bx - 0.6, y: 2.35, z: bz + 0.7, w: 0.42, h: 1.26 });
  const sx = bx + 2.35;
  actor(out, cam, W(20, SCIENTIST, "scientist"), [sx, t > GROWS_T && t < GROWS_T + 0.5 ? 0.25 * Math.sin(((t - GROWS_T) / 0.5) * Math.PI) : 0, bz + 2.9], t,
    grew ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 6)), 8), expr: "shock", look: 1 } : { gesture: "temple", gk: q((t * 1.5) % 1, 12), expr: hot > 0.3 ? "pained" : "neutral", look: 1 });
  const k = pop(t, GROWS_T + 0.25);
  if (k > 0) out.fx.push({ key: "sideArrowR", cw: 256, ch: 160, draw: sideArrowDraw(1), x: bx + BEAM_L / 2 - 0.75, y: 2.15, z: bz + 0.3, w: 0.8 * k, h: 0.5 * k });
};

// ---------------- 5: inside the iron: the atoms ----------------
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const hk = heatAt(t), fast = smooth((t - FAST_T) / 0.4), sp = spreadAt(t), gap = 1 + 0.32 * sp;
  const cols = 4, rows = 3, P: V3[][] = [];
  for (let r = 0; r < rows; r++) { P.push([]); for (let c = 0; c < cols; c++) {
    const i = r * cols + c, f = 2.2 + 9 * fast, a = 0.03 + 0.05 * hk + 0.09 * fast;
    const x = ATOMS[0] + (c - (cols - 1) / 2) * 0.98 * gap + a * Math.sin(t * f + i * 1.7), y = 3.0 + (r - (rows - 1) / 2) * 1.02 * gap + a * Math.cos(t * f * 1.13 + i * 2.3);
    P[r].push([x, y, ATOMS[2] + 0.02 * (i % 3)]);
  } }
  // bonds first (behind the atoms' bodies is fine: they are thin springs between the bellies)
  const bond = (a: V3, b: V3) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    out.fx.push({ key: `spring${q(sp, 10)}`, cw: 512, ch: 64, draw: springDraw(q(sp, 10)), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 0.38, z: ATOMS[2] - 0.05, w: L, h: 0.11, rot: Math.atan2(dy, dx) });
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (c + 1 < cols) bond(P[r][c], P[r][c + 1]); if (r + 1 < rows) bond(P[r][c], P[r + 1][c]); }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, p = P[r][c];
    const fo: FrontOpts = fast > 0.5
      ? { gesture: "up", gk: q((t * 3.2 + i * 0.37) % 1, 8), expr: i % 3 ? "laugh" : "grin", look: (c < 2 ? -1 : 1) as number }
      : hk > 0.3 ? { gesture: "shrug", expr: "smile", look: 0 } : { expr: "smile_closed", look: 0 };
    out.places.push(person(cam, W(40 + i, ATOM(i), "atom" + (i % 3)), p[0], p[1] - 0.45, p[2], front, { mode: "stand", blink: lidAt(t, 40 + i), headTilt: q(5 * Math.sin(t * (2 + 6 * fast) + i), 2), tilt: q(3 * Math.sin(t * (1.5 + 7 * fast) + i * 1.3), 2), ...fo }, {}, 0.55));
  }
  if (hk > 0.02) out.fx.push({ key: `thermoA${q(hk, 20)}`, cw: 300, ch: 900, draw: (pp) => fxThermo(pp, q(0.15 + 0.82 * hk, 20)), x: ATOMS[0] - 1.45, y: 1.05, z: ATOMS[2] + 1.6, w: 0.32 * Math.min(1, hk * 4), h: 0.96 * Math.min(1, hk * 4) });
  void HEAT_T; void APART_T;
};

// ---------------- 6: one beam grows a tiny bit; stack 300 m of it ----------------
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const [bx, , bz] = BEAM, end = bx + BEAM_L / 2 + 0.045 * BEAM_L;
  if (t < STACK_T - 0.3) {
    actor(out, cam, W(20, SCIENTIST, "scientist"), [end + 0.8, 0, bz - 0.15], t, { gesture: "shrug", expr: "smile_closed", look: -1 });
    out.fx.push({ key: "mag", cw: 256, ch: 256, draw: magDraw, x: end + 0.05, y: 1.45, z: bz + 0.6, w: 0.62, h: 0.62 });
    const k = pop(t, wt(5, "tiny") - 0.1);
    if (k > 0) out.fx.push({ key: "ringEnd", cw: 256, ch: 256, draw: ringDraw, x: end - 0.15, y: 1.3, z: bz + 0.3, w: 0.55 * k, h: 0.55 * k });
    return;
  }
  // the tilt up the whole tower: a + arrow pops on each stretch of iron as the camera climbs
  const H = [18, 50, 85, 120, 158, 196, 236, 276, 312], dur = ADDS_T - STACK_T + 0.3;
  H.forEach((h, i) => {
    const k = pop(t, STACK_T + 0.1 + (i / H.length) * dur, 0.22);
    if (k > 0) out.fx.push({ key: "upArrow", cw: 256, ch: 256, draw: upArrowDraw, x: halfW(h) + 20, y: h, z: 0, w: 24 * k, h: 24 * k });
  });
};

// ---------------- 7: the top: the deck climbs past the tape, a little at a time ----------------
const TAPE7_Y0 = 274, TAPE7_Y1 = 300;
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const d = defAt(7, t), [mx, my] = towerXY(279.2, d, 2.4), deck0 = 279.2;
  const marks: [number, string][] = [0, 1, 2, 3].map((k) => [deck0 + (deck0 * STRETCH * k) / 3, k ? `+${k * 5}` : "0"]);
  out.fx.push({ key: "tape7", cw: 256, ch: 1024, draw: tapeDraw(TAPE7_Y0, TAPE7_Y1, marks), x: -14.5, y: (TAPE7_Y0 + TAPE7_Y1) / 2, z: 8, w: 5.2, h: TAPE7_Y1 - TAPE7_Y0 });
  out.fx.push({ key: "sideArrowL", cw: 256, ch: 160, draw: sideArrowDraw(-1), x: -10.2, y: my, z: 8, w: 4.2, h: 2.6 });
  const step = STEP_T.findIndex((s) => t < s), lastStep = step < 0 ? STEP_T.length : step;
  const done = t > STEP_T[STEP_T.length - 1] + 0.3, jolt = STEP_T.some((s) => t > s && t < s + 0.3);
  actor(out, cam, W(30, MEASURER, "measurer"), [mx, my, 7.3], t, done ? { gesture: "up", gk: q((t * 2.5) % 1, 8), expr: "laugh", look: -1 } : jolt ? { gesture: "shrug", expr: "shock", look: -1 } : { gesture: "point", gk: 0.3, expr: "smile", look: -1 }, 3.0, false);
  const k = pop(t, STEP_T[STEP_T.length - 1] + 0.15, 0.3);
  if (k > 0) out.fx.push({ key: "cm15", cw: 600, ch: 220, draw: bigText("+15 cm"), x: 3, y: my - 11, z: 12, w: 20 * k, h: 7.3 * k });
  void lastStep;
};

// ---------------- 8: "and it gets weirder" ----------------
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const d = defAt(8, t), [mx, my] = towerXY(279.2, d, 2.4), a = t - T0(8);
  actor(out, cam, W(30, MEASURER, "measurer"), [mx, my, 7.3], t, a < 0.6 ? { expr: "smile", look: -1 } : { gesture: "shrug", expr: "dazed", look: 1, headTilt: q(10 * Math.sin(t * 4), 2) }, 1.6, false);
  const k = smooth((a - 0.5) / 0.6);
  if (k > 0) out.fx.push({ key: `sunR${q((t * 0.4) % (Math.PI / 6), 40)}`, cw: 512, ch: 512, draw: sunDraw(q((t * 0.4) % (Math.PI / 6), 40)), x: mx - 9 + 2 * k, y: my + 9 - 1.5 * k, z: -12, w: 6 * k, h: 6 * k, glow: 0.4 });
};

// ---------------- 9: the time-lapse: the sun crosses; the top leans away from it ----------------
export const sunPos = (t: number): V3 => { const a = Math.PI * sunU(t); return [-250 * Math.cos(a), 150 + 330 * Math.sin(a), -820]; };
const shot9 = (_cam: CamInfo, t: number, out: Stage) => {
  const sp = sunPos(t), rot = q((t * 1.2) % (Math.PI / 6), 40);
  out.fx.push({ key: `sunR${rot}`, cw: 512, ch: 512, draw: sunDraw(rot), x: sp[0], y: sp[1], z: sp[2], w: 110, h: 110, glow: 0.45 });
  const d = defAt(9, t), [tx, ty] = towerXY(326, d);
  // the plumb line: where the top would be if it stood straight; an arrow at the top showing the lean
  out.fx.push({ key: "plumb", cw: 32, ch: 1024, draw: plumbDraw, x: 0, y: 265, z: 12, w: 6, h: 130 });
  const lean = tx, dir = lean < 0 ? -1 : 1, k = smooth((Math.abs(lean) - 2) / 4), [ax, ay] = towerXY(236, d);
  if (k > 0.02) out.fx.push({ key: `leanArrow${dir}`, cw: 256, ch: 160, draw: sideArrowDraw(dir), x: ax + dir * 36, y: ay, z: 10, w: 48 * k, h: 30 * k });
  void ty;
  void SUN_T0;
};

// ---------------- 10: Gustave Eiffel and his engineers: built to flex, completely safe ----------------
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const z = EIF_Z, safe = t > SAFE_T;
  actor(out, cam, W(60, EIFFEL, "eiffel"), [0, 0, z], t, safe ? { gesture: "thumb", gk: q(Math.abs(Math.sin(t * 7)), 8), expr: "grin", look: 0 } : t > FLEX_T - 0.3 ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 3)), 8), expr: "smile", look: 1 } : { expr: "smile_closed", look: -1 });
  actor(out, cam, W(61, KOECHLIN, "koechlin"), [-0.98, 0, z - 0.25], t, safe ? { gesture: "thumb", gk: q(Math.abs(Math.sin(t * 6 + 1)), 8), expr: "laugh", look: 1 } : { prop: "paper", expr: "smile", look: 1 });
  actor(out, cam, W(62, NOUGUIER, "nouguier"), [0.98, 0, z - 0.25], t, safe ? { gesture: "up", gk: q((t * 2.2) % 1, 8), expr: "grin", look: -1 } : { gesture: "shrug", expr: "smile", look: -1 });
  const k = smooth((t - T0(10) - 0.2) / 0.4) * (1 - smooth((t - SAFE_T + 0.4) / 0.3));
  if (k > 0.01) out.fx.push({ key: "blueprint", cw: 512, ch: 640, draw: blueprintDraw, x: -0.86, y: 0.98, z: z + 0.05, w: 0.5 * k, h: 0.63 * k });
};

// ---------------- 11/12: the chain bridge and its expansion gap ----------------
const SOLDIER_PATH: Path = [[0, BRIDGE[0] - 0.9, BRIDGE[2] - 32], [200, BRIDGE[0] - 0.9, BRIDGE[2] + 400]];
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 4; k++) {
    const t0 = T0(11) - 0.2, p: Path = [[t0, BRIDGE[0] + (k % 2 ? 0.9 : -0.9), BRIDGE[2] - 9 - k * 1.7], [t0 + 8, BRIDGE[0] + (k % 2 ? 0.9 : -0.9), BRIDGE[2] - 9 - k * 1.7 + 12]];
    walker(out, cam, W(70 + k, SOLDIER, "soldier"), p, t, DECK_Y, () => ({ expr: "stern" }), 1, true);
  }
  const k = pop(t, GAPS_T, 0.3);
  if (k > 0) out.fx.push({ key: "ringGap", cw: 256, ch: 256, draw: ringDraw, x: BRIDGE[0] + 1, y: DECK_Y + 0.2, z: BRIDGE[2], w: 6.5 * k * (1 + 0.06 * Math.sin(t * 9)), h: 6.5 * k * (1 + 0.06 * Math.sin(t * 9)) });
  void SOLDIER_PATH;
};
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const g = gapAt(12, t), t0 = T0(12) - 0.3;
  walker(out, cam, W(70, SOLDIER, "soldier"), [[t0, BRIDGE[0] - 0.7, BRIDGE[2] - 3.4], [T1(12) + 0.2, BRIDGE[0] - 0.7, BRIDGE[2] + 2.2]], t, DECK_Y, () => ({ expr: "stern" }), 1, true);
  out.fx.push({ key: "lrArrow", cw: 512, ch: 160, draw: lrArrowDraw, x: BRIDGE[0] + 0.1, y: DECK_Y + 0.9, z: BRIDGE[2], w: 0.7 + 3 * (g - 0.04), h: 0.24, rot: 0 });
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12];
/** everything with a face or a puff in shot `id` (base id, after alias) at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(id === 1 ? "winter" : "day");
  findSun(cam, SUN);
  SHOTS_FN[alias(id).id - 1](cam, t, out);
  void FPS; void add; void hh; void TWR; void STEP_T;
  return out;
};
export { FPS };
