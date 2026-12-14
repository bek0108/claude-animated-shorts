// Cast and effects of "The Chapel Oak", shot by shot: today's tourist gaping up at the tree, villagers of the 1600s,
// the priest in his black cassock, the schoolchildren, the carpenters, the Revolution's mob with torches (bonnets
// rouges, tricolour sashes), the schoolmaster who saves the tree, today's visitors. Effects: the lightning bolt, the
// slow fire glowing in the trunk, smoke and embers, the children counter, the faces packed in the hollow, a crown in a
// thought bubble, sawdust, sparkles of the time-lapse, candle flames.
import { Pen, Outfit, FrontOpts, SideOpts, SKINS, fxNote } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight, viewOf } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, Path, along, mix3,
  TOURIST, CHAPEL, DOOR_TH, trunkR, onStep, STEP_N, UPPER_TH, STRIKE_T, NAIL_T, mobAt,
} from "./story";

// ---------------- outfits ----------------
const TOURIST_O: Outfit = { jacket: "#e2453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#2a6ae0", skin: SKINS[1] };
const PRIEST: Outfit = { jacket: "#1e1e26", dress: "#1e1e26", pants: "#1e1e26", boots: "#121216", hat: "bald", hair: "#8a8a8a", skin: SKINS[0], buttons: "#3a3a46" };
const villager = (k: number): Outfit => ({ jacket: ["#7a5a3a", "#5a6a4a", "#8a7a5a", "#6a4a3a"][k % 4], pants: ["#4a3a2a", "#5a5040", "#3a3a3a"][k % 3], boots: "#3a2a1c", hat: k % 2 ? "flatcap" : "hair", cap: "#5a4a3a", hair: ["#4a3020", "#2a1e16", "#8a6a3a"][k % 3], moustache: k % 3 === 0 ? "#4a3020" : undefined, skin: SKINS[k % 4] });
const kid = (k: number): Outfit => k % 2
  ? { jacket: ["#c8a070", "#8a9a6a", "#b87a5a"][k % 3], dress: ["#a85a4a", "#5a7a9a", "#8a6a4a"][k % 3], pants: "#4a3a2a", boots: "#3a2a1c", hat: "bonnet", skin: SKINS[k % 4], build: "kid" }
  : { jacket: ["#7a6a4a", "#5a6a7a", "#8a5a3a"][k % 3], pants: "#5a4a3a", boots: "#3a2a1c", hat: k % 4 === 0 ? "flatcap" : "hair", cap: "#5a4a3a", hair: ["#6a4426", "#c8a050", "#2a1e16"][k % 3], skin: SKINS[(k + 1) % 4], build: "kid" };
const CARP = (k: number): Outfit => ({ jacket: ["#8a6a44", "#6a5a44", "#9a7a54"][k % 3], pants: "#4a3a2a", boots: "#3a2a1c", hat: k % 2 ? "cap" : "hair", cap: "#5a4430", hair: "#4a3020", moustache: k % 2 ? "#4a3020" : undefined, skin: SKINS[k % 4], belt: "#4a2e1a" });
const MOB = (k: number): Outfit => ({ jacket: ["#3a3e4a", "#5a4a3a", "#4a5a4a", "#6a4a4a"][k % 4], pants: ["#d8d0c0", "#4a3a2a", "#3a3a3a"][k % 3], boots: "#1e1e1e", hat: k % 3 === 2 ? "hair" : "cap", cap: "#c8283a", hair: "#3a2a1e", sash: k % 2 ? "#2a4aa8" : undefined, moustache: k % 3 === 0 ? "#3a2a1e" : undefined, skin: SKINS[k % 4] });
const SCHOOLMASTER: Outfit = { jacket: "#2a2a3a", pants: "#d8d0c0", boots: "#1e1e1e", hat: "hair", hair: "#5a4030", skin: SKINS[0], glasses: true, scarf: "#f4f0e6" };
const VISITOR = (k: number): Outfit => ({ jacket: ["#2a9aa8", "#f2c21b", "#7a4ab0", "#3a7a3a", "#f08a2c", "#e8e4dc"][k % 6], pants: ["#3b5b9a", "#2a2a2e", "#8a7a6a"][k % 3], boots: ["#f4f1ea", "#1e1e22"][k % 2], hat: k % 3 === 0 ? "cap" : "hair", cap: "#2a2a2e", hair: ["#1a1a1a", "#6a4426", "#c8a050"][k % 3], skin: SKINS[k % 4], build: k % 5 === 3 ? "kid" : "adult" });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const tourist = W(1, TOURIST_O, "tourist"), priest = W(2, PRIEST, "priest"), master = W(3, SCHOOLMASTER, "master");
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; so?: SideOpts; stride?: number };
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, live: (t: number, moving: boolean) => Live, y = 0, scale = 1) => {
  const a = along(path, t), L = live(t, a.moving);
  const stride = L.stride ?? 0.72, blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, a.x, a.z, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60), expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, a.x, y, a.z, v, { mode: "stroll", phase: ph, expr, blink, ...L.fo }, { mode: "march", phase: ph, expr, blink, stomp: 0.55, stride: stride * Math.max(0.35, v.fs), ...L.so }, scale));
  } else out.places.push(person(cam, who, a.x, y, a.z, front, { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(2.2 * Math.sin(t * 1.3 + who.i), 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), ...L.fo }, {}, scale));
  blob(out, a.x, y + 0.01, a.z, scale);
  return a;
};
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, mirror = false, scale = 1, shadow = true) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
/** someone seen side on, facing toward a point (the tourist looking at the tree) */
const facingTo = (out: Stage, cam: CamInfo, who: Who, p: V3, target: V3, t: number, so: SideOpts) => {
  const dx = target[0] - p[0], dz = target[2] - p[2], n = Math.hypot(dx, dz) || 1, v = viewOf(cam, p[0], p[2], dx / n, dz / n);
  out.places.push(person(cam, who, p[0], p[1], p[2], { side: true, mirror: v.mirror }, {}, { mode: "stand", blink: lidAt(t, who.i), ...so }));
  blob(out, p[0], p[1] + 0.01, p[2]);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"]) => (t > a && t < b && Math.sin(t * 22) > 0 ? open : base);
const onTrunkV = (y: number, th: number, out = 0.05): V3 => { const r = trunkR(y, th) + out; return [Math.cos(th) * r, y, Math.sin(th) * r]; };
const DOOR = onTrunkV(1.0, DOOR_TH, 0.1);

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
/** a forked lightning bolt (256 x 1024), drawn from the top */
const boltDraw = (sd: number) => (p: Pen) => {
  const g = p.g; let x = 128, y = 0; const pts: [number, number][] = [[x, y]];
  for (let k = 0; k < 12; k++) { x += (hh(sd, k) - 0.5) * 70; y += 85; pts.push([Math.max(20, Math.min(236, x)), y]); }
  g.shadowColor = "#bcd8ff"; g.shadowBlur = 30; g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineJoin = "round"; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(pts[4][0], pts[4][1]); g.lineTo(pts[4][0] + 60, pts[4][1] + 120); g.lineTo(pts[4][0] + 50, pts[4][1] + 220); g.stroke();
};
const glowDraw = (col: string) => (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, "0.45)")); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const smokeDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 6; k++) { const y = 460 - k * 70, x = 128 + 24 * Math.sin(k * 1.3 + sd), r = 34 + k * 10; p.ell(x, y, r, r * 0.8, `rgba(${80 + k * 14},${76 + k * 14},${74 + k * 14},0.75)`, 0); } };
const emberDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, "rgba(255,230,140,1)"); gr.addColorStop(0.4, "rgba(255,140,40,0.8)"); gr.addColorStop(1, "rgba(255,80,20,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); };
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#ffffff"; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, r = k % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); };
const dustDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 5; k++) { const x = 50 + hh(sd, k) * 150, y = 90 + hh(sd, k + 5) * 70, r = 24 + hh(sd, k + 9) * 26; p.ell(x, y, r, r * 0.8, "rgba(220,196,150,0.7)", 0); } };
/** the head count: a big number in a round badge */
const countDraw = (n: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = "#241726"; g.stroke();
  g.font = `900 ${n >= 40 ? 120 : 108}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = n >= 40 ? "#e8323e" : "#241726"; g.fillText(String(n), 128, 136);
};
/** children's faces packed into the hollow (256 x 512): rows of little round heads with caps and bonnets */
const packedDraw = (p: Pen) => {
  const g = p.g;
  for (let row = 0; row < 7; row++) for (let c = 0; c < 4; c++) {
    const x = 40 + c * 58 + (row % 2) * 24, y = 470 - row * 64, r = 26, k = row * 4 + c;
    p.ell(x, y, r, r * 0.95, ["#f5c9a0", "#ecd0b6", "#c99067", "#f0d0a8"][k % 4], 5);
    p.dot(x - 8, y - 2, 3.5); p.dot(x + 8, y - 2, 3.5); p.arc(x, y + 7, 8, 5, 20, 160, 3);
    if (k % 3 === 0) p.ell(x, y - 18, r * 0.9, 10, ["#6a4426", "#5a4a3a"][k % 2], 4, 180, 360);
  }
  void g;
};
const bubbleDraw = (p: Pen) => {
  for (const [x, y, r] of [[40, 230, 12], [70, 200, 18]] as const) p.ell(x, y, r, r, "#ffffff", 5);
  p.ell(160, 110, 92, 76, "#ffffff", 6);
  // a crown with three points and jewels
  p.poly([[100, 140], [220, 140], [232, 70], [196, 104], [160, 56], [124, 104], [88, 70]], "#e8b830", 5);
  for (const x of [128, 160, 192]) p.dot(x, 124, 7, "#c8283a");
};
const flameDraw = (k: number) => (p: Pen) => { p.poly([[32, 60], [20, 38], [32 + 4 * Math.sin(k * 6.28), 4], [44, 38]], "#ffb030", 3); p.poly([[32, 56], [26, 40], [32, 20], [38, 40]], "#fff0a0", 0); };

// ---------------- the shots ----------------
/** the tourist, side on, gaping up at the tree; a camera in hand */
const gaper = (out: Stage, cam: CamInfo, t: number) => facingTo(out, cam, tourist, TOURIST, [0, 0, 0], t, { expr: "shock", carry: "phone" });
const shot1 = (cam: CamInfo, t: number, out: Stage) => gaper(out, cam, t);
const shot23 = (cam: CamInfo, t: number, out: Stage) => gaper(out, cam, t);
const shot22 = (cam: CamInfo, t: number, out: Stage) => actor(out, cam, tourist, TOURIST, t, { expr: "shock", look: -1, headTilt: q(-8 + 2 * Math.sin(t * 1.5), 2), prop: "phone" });
/** centuries back: a peasant leading a cow past the whole oak */
const shot2 = (cam: CamInfo, t: number, out: Stage) => { const path: Path = [[T0(2), 6.5, 5.5], [T1(2), 2.4, 6.6]]; walker(out, cam, W(20, villager(0), "vil0"), path, t, () => ({ expr: "smile", so: { carry: "cane" } })); };
const shot3 = (_cam: CamInfo, t: number, out: Stage) => {
  const d = t - STRIKE_T();
  if (d > -0.05 && d < 0.32) out.fx.push({ key: "bolt" + (d < 0.15 ? 0 : 1), cw: 256, ch: 1024, draw: boltDraw(d < 0.15 ? 1 : 2), x: 0.6, y: 14, z: 0.5, w: 3.5, h: 14, additive: true, glow: 2.0 });
  if (d > 0) for (let j = 0; j < 4; j++) { const ph = (d * 1.2 + j / 4) % 1; out.fx.push({ key: "ember", cw: 64, ch: 64, draw: emberDraw, x: 0.6 + (hh(j, 1) - 0.5) * 2, y: 6.0 + ph * 2, z: 0.6, w: 0.3, h: 0.3, additive: true, glow: 1.6 }); }
};
const shot4 = (_cam: CamInfo, t: number, out: Stage) => {
  const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
  out.fx.push({ key: "fireGlow", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.95)"), x: DOOR[0], y: 1.0, z: DOOR[2] + 0.05, w: 1.4 * fl, h: 2.0 * fl, additive: true, soft: true, glow: 1.8 });
  out.fx.push({ key: "fireCore", cw: 256, ch: 256, draw: glowDraw("rgba(255,220,120,0.9)"), x: DOOR[0], y: 0.7, z: DOOR[2] + 0.1, w: 0.6 * fl, h: 0.9 * fl, additive: true, soft: true, glow: 1.8 });
  for (let j = 0; j < 3; j++) out.fx.push({ key: "smoke" + j, cw: 256, ch: 512, draw: smokeDraw(j), x: -0.4 + j * 0.4, y: 4.0 + 0.3 * Math.sin(t + j), z: 1.8, w: 1.4, h: 3.2, soft: true });
  for (let j = 0; j < 6; j++) { const ph = (t * 0.7 + j / 6) % 1; out.fx.push({ key: "ember", cw: 64, ch: 64, draw: emberDraw, x: DOOR[0] + (hh(j, 3) - 0.5) * 0.8, y: 1.0 + ph * 3, z: DOOR[2] + 0.2, w: 0.12, h: 0.12, additive: true, glow: 1.6 }); }
};
const shot5 = (_cam: CamInfo, t: number, out: Stage) => { for (let j = 0; j < 2; j++) out.fx.push({ key: "smokeL" + j, cw: 256, ch: 512, draw: smokeDraw(j + 4), x: 0.2 + j * 0.5, y: 3.4 + 0.4 * Math.sin(t * 0.5 + j), z: 2.0, w: 1.0, h: 2.6, soft: true }); };
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(21, villager(1), "vil1"), [-1.9, 0, 4.4], t, { gesture: "point", gk: q(0.5 + 0.5 * Math.sin(t * 5), 4), expr: talk(t, T0(6), T0(6) + 0.9, "stern", "shock"), look: 1 }, true);
  actor(out, cam, W(22, villager(2), "vil2"), [-0.8, 0, 4.9], t, { gesture: "shrug", expr: "sad", look: -1, headTilt: q(8 * Math.sin(t * 4), 2) });
};
const shot7 = (cam: CamInfo, t: number, out: Stage) => { const u = t - T0(7); actor(out, cam, priest, [DOOR[0] + 0.55, 0, DOOR[2] + 0.25], t, { expr: u > 0.9 ? "grin" : "neutral", look: -1, tilt: q(-14 * smooth(u / 0.5), 2), headTilt: q(-10, 2) }); };
/** shot 8: children file into the hollow one after another (a short loop of cards), the count ticking up to 39 */
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(8), dur = T1(8) - T0(8), rate = 9;
  for (let j = 0; j < 7; j++) {
    const ph = ((u * rate / 7 + j / 7) % 1), p0: V3 = [2.6, 0, 4.8], p1: V3 = [DOOR[0] + 0.05, 0, DOOR[2] + 0.05], p = mix3(p0, p1, ph);
    if (ph > 0.94) continue;
    const k = Math.floor(u * rate / 7 + j / 7) * 7 + j;
    out.places.push(person(cam, W(30 + (k % 9), kid(k % 9), "kid" + (k % 9)), p[0], 0, p[2], { side: false, mirror: false }, { mode: "stroll", phase: q((ph * 6) % 1, 24), expr: ["grin", "laugh", "smile_closed"][k % 3] as FrontOpts["expr"], blink: lidAt(t, 30 + k) }, {}, 1));
    blob(out, p[0], 0.01, p[2], 0.7);
  }
  actor(out, cam, priest, [-1.0, 0, DOOR[2] + 0.5], t, { expr: "smile", look: 1, gesture: "cross" });
  const n = Math.min(39, Math.floor(1 + 38 * clamp01(u / dur)));
  out.fx.push({ key: "count" + n, cw: 256, ch: 256, draw: countDraw(n), x: DOOR[0] + 0.9, y: 2.7, z: DOOR[2] + 0.3, w: 0.62, h: 0.62 });
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  out.fx.push({ key: "packed", cw: 256, ch: 512, draw: packedDraw, x: DOOR[0], y: 1.0, z: DOOR[2] + 0.02, w: 0.7, h: 1.4 });
  const k = pop(t, T0(9) + 0.05, 0.3); out.fx.push({ key: "count40", cw: 256, ch: 256, draw: countDraw(40), x: DOOR[0] + 0.55, y: 2.35, z: DOOR[2] + 0.4, w: 0.55 * k, h: 0.55 * k, rot: 0.1 * Math.sin(t * 6) });
  actor(out, cam, priest, [DOOR[0] - 0.75, 0, DOOR[2] + 0.4], t, { expr: "laugh", look: 1, gesture: "up", gk: q(t * 2, 8) });
};
const hammerer = (out: Stage, cam: CamInfo, k: number, p: V3, t: number, mirror = false) => actor(out, cam, W(40 + k, CARP(k), "carp" + k), p, t, { prop: ["hammer", q(0.5 + 0.5 * Math.sin(t * 9 + k), 4)], expr: "stern", look: mirror ? -1 : 1 }, mirror);
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  hammerer(out, cam, 0, [DOOR[0] - 0.7, 0, DOOR[2] + 0.2], t); hammerer(out, cam, 1, [DOOR[0] + 0.75, 0, DOOR[2] + 0.25], t, true);
  const u = t - T0(10); if (u > 0.5 && u < 1.2) for (let j = 0; j < 3; j++) out.fx.push({ key: "dust" + j, cw: 256, ch: 256, draw: dustDraw(j), x: DOOR[0] - 0.3 + j * 0.3, y: 0.4 + (u - 0.5) * 0.8, z: DOOR[2] + 0.3, w: 0.5 + u * 0.3, h: 0.4 + u * 0.2, soft: true });
};
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const [hx, , hz] = CHAPEL, u = t - T0(11);
  actor(out, cam, W(40, CARP(0), "carp0"), [hx - 0.75, 0, hz - 0.5], t, { prop: ["hammer", q(0.5 + 0.5 * Math.sin(t * 9), 4)], expr: "stern", look: 1 });
  actor(out, cam, priest, [hx + 0.7, 0, hz - 0.55], t, { expr: u > 0.5 ? "grin" : "smile", look: -1, gesture: u > 0.5 ? "up" : undefined, gk: q(u, 8) }, true);
  if (u > 0.35) candles(out, t);
  if (u > 0.3 && u < 0.9) for (let j = 0; j < 3; j++) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: hx - 0.4 + j * 0.4, y: 1.2 + 0.3 * j, z: hz - 0.8, w: 0.12, h: 0.12, additive: true, glow: 1.4 });
};
const candles = (out: Stage, t: number) => {
  const [hx, , hz] = CHAPEL;
  for (const dx of [-0.32, 0.32]) { const k = q((t * 3 + dx) % 1, 6); out.fx.push({ key: `flame${k}`, cw: 64, ch: 64, draw: flameDraw(k), x: hx + dx, y: 1.33, z: hz - 0.98, w: 0.07, h: 0.07, additive: false }); out.fx.push({ key: "candleGlow", cw: 256, ch: 256, draw: glowDraw("rgba(255,200,110,0.7)"), x: hx + dx, y: 1.32, z: hz - 0.95, w: 0.5, h: 0.5, additive: true, soft: true, glow: 1.3 }); }
};
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const th = UPPER_TH + 0.35, p: V3 = [Math.cos(th) * 3.6, 0, Math.sin(th) * 3.6];
  actor(out, cam, W(41, CARP(1), "carp1"), p, t, { gesture: "point", gk: q(Math.sin(t * 4), 4), expr: "grin", look: 0 });
  const u = t - T0(12);
  for (const [t0, y, dth] of [[0.3, 2.4, 0.62], [0.75, 4.4, 0]] as const) { const k = pop(t, T0(12) + t0, 0.3); if (k > 0.01 && k < 1.2 && u - t0 < 0.8) { const P = onTrunkV(y, (dth ? DOOR_TH + dth : UPPER_TH), 0.3); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: P[0], y: P[1] + 0.3, z: P[2], w: 0.3 * k, h: 0.3 * k, additive: true, glow: 1.5 }); } }
};
const shot13 = (cam: CamInfo, t: number, out: Stage) => {
  // time-lapse: the carpenters jump about from step to step as the stair grows
  const u = clamp01((t - T0(13) - 0.1) / (T1(13) - T0(13) - 0.7)), n = Math.floor(u * STEP_N), hop = Math.floor((t - T0(13)) * 3);
  for (let k = 0; k < 3; k++) { const s = Math.max(0, n - 1 - k * 5 - (hop + k) % 3); if (n < 2) continue; const p = onStep(s); hammerer(out, cam, k, p, t, k % 2 === 1); }
  const P = onStep(Math.max(0, n - 1)); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: P[0], y: P[1] + 0.2, z: P[2], w: 0.35, h: 0.35, additive: true, glow: 1.4 });
  if (t > T1(13) - 0.5) { const k = pop(t, T1(13) - 0.5, 0.2); for (let j = 0; j < 3; j++) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: -1 + j, y: 7.4 + 0.3 * j, z: 0.5, w: 0.6 * k, h: 0.6 * k, additive: true, glow: 1.5 }); }
};
/** the mob: torches up (raised) or lowered, flame flicker as a card variant */
const mobber = (out: Stage, cam: CamInfo, k: number, p: V3, t: number, fo: FrontOpts, down = false, mirror = false) => {
  const fl = q((t * 2.2 + k * 0.37) % 1, 6);
  actor(out, cam, W(50 + k, MOB(k), "mob" + k), p, t, { prop: [down ? "torchdown" : "torch", fl], ...fo }, mirror);
  const up = !down, h = up ? 2.35 : 1.0;
  out.fx.push({ key: "torchGlow", cw: 256, ch: 256, draw: glowDraw("rgba(255,170,70,0.6)"), x: p[0] + 0.32, y: h, z: p[2] + 0.05, w: 0.5, h: 0.5, additive: true, soft: true, glow: 1.3 });
};
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const u = clamp01((t - T0(14)) / (T1(14) - T0(14) + 1.5));
  for (let k = 0; k < 8; k++) { const p = mobAt(k, u), ph = q((u * 10 + k * 0.3) % 1, 24), fl = q((t * 2.2 + k * 0.37) % 1, 6);
    out.places.push(person(cam, W(50 + k, MOB(k), "mob" + k), p[0], 0, p[2], front, { mode: "stroll", phase: ph, expr: k % 2 ? "stern" : "shock", prop: ["torch", fl], blink: lidAt(t, 50 + k) }, {})); blob(out, p[0], 0.01, p[2]);
    out.fx.push({ key: "torchGlow", cw: 256, ch: 256, draw: glowDraw("rgba(255,170,70,0.6)"), x: p[0] + 0.32, y: 2.35, z: p[2] + 0.05, w: 0.5, h: 0.5, additive: true, soft: true, glow: 1.3 }); }
};
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 6; k++) { const p = mobAt(k, 1); mobber(out, cam, k, p, t, { expr: talk(t, T0(15) + k * 0.15, T1(15), "stern", "shock"), look: -1, tilt: q(3 * Math.sin(t * 3 + k), 2) }, false, k === 0); }
  const k = pop(t, T0(15) + 0.3, 0.3), p = mobAt(0, 1); if (k > 0.01) out.fx.push({ key: "crown", cw: 256, ch: 256, draw: bubbleDraw, x: p[0] - 0.5, y: 2.75, z: p[2] + 0.1, w: 0.75 * k, h: 0.75 * k });
};
const shot16 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(16), path: Path = [[T0(16), -2.6, 4.0], [T0(16) + 0.8, DOOR[0] + 0.2, DOOR[2] + 0.9]];
  if (u < 0.8) walker(out, cam, master, path, t, () => ({ expr: "shock", stride: 1.0 }));
  else actor(out, cam, master, [DOOR[0] + 0.2, 0, DOOR[2] + 0.9], t, { gesture: "boom", gk: q(smooth((u - 0.8) / 0.25), 8), expr: "stern", look: 0 });
  for (let k = 0; k < 6; k++) mobber(out, cam, k, mobAt(k, 1), t, { expr: u > 0.9 ? "shock" : "stern", look: -1 });
};
const shot17 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(17), hit = t < NAIL_T() + 0.3;
  actor(out, cam, master, [DOOR[0] + 0.65, 0, DOOR[2] + 0.45], t, { prop: ["hammer", q(hit ? 0.5 + 0.5 * Math.sin(u * 14) : 1, 4)], expr: hit ? "stern" : "grin", look: -1 }, true);
  if (Math.abs(t - NAIL_T()) < 0.15) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: DOOR[0] + 0.8, y: 2.6, z: DOOR[2] + 0.35, w: 0.2, h: 0.2, additive: true, glow: 1.5 });
};
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(18);
  for (let k = 0; k < 6; k++) { const down = u > 0.4 + k * 0.12; mobber(out, cam, k, mobAt(k, 1), t, { expr: down ? "nervous" : "neutral", look: q(Math.sin(t * 3 + k * 1.7), 4), headTilt: q(8 * Math.sin(t * 2 + k), 2) }, down, k % 2 === 1); }
};
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 3; k++) { const a = T0(19) - 2 - k * 1.2, path: Path = [[a, 7 - k, 9.5 + k * 0.6], [a + 8, -1 + k * 0.8, 5.6 + k * 0.4]]; walker(out, cam, W(70 + k, VISITOR(k), "vis" + k), path, t, () => ({ expr: "smile" })); }
};
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 4; k++) { const s = (t - T0(20)) * 3.2 + 2 + k * 4.5; if (s > STEP_N - 0.5) continue; const p = onStep(s); out.places.push(person(cam, W(70 + k, VISITOR(k), "vis" + k), p[0], p[1], p[2], front, { mode: "stroll", phase: q((s * 0.5) % 1, 24), expr: k % 2 ? "grin" : "smile", blink: lidAt(t, 70 + k), look: 0 }, {}, 1)); }
  void UPPER_TH;
};
const shot21 = (cam: CamInfo, t: number, out: Stage) => {
  const [hx, , hz] = CHAPEL;
  candles(out, t);
  actor(out, cam, priest, [hx - 0.62, 0, hz - 0.7], t, { gesture: "up", gk: q(0.2 + 0.1 * Math.sin(t * 2), 8), expr: "smile_closed", look: 1 });
  for (let k = 0; k < 2; k++) actor(out, cam, W(70 + k, VISITOR(k), "vis" + k), [hx - 0.78 + k * 1.56, 0, hz - 0.25], t, { expr: "smile_closed", look: k ? -1 : 1, gesture: "cross" }, false, 0.85);
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22, shot23];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void hh; void fxNote; void wt;
  return out;
};
export { FPS };
