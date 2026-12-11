// Cast and effects of "Put Rocks on the Tracks", shot by shot: Tom (skinny, orange hi-vis vest, shovel), the old boss
// (white hard hat, lime vest, grey moustache), crews down the line, years later Tom as the boss and the nervous new
// kid; flying shovelfuls of stones, the question mark, the smash, the blazing sun, heat shimmer, the thermometer, the
// push and hold arrows, the stones' grip glowing, rain drops running down through the gaps, the payoff's cross / tick
// and the load spreading into the ground.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, along,
  TOM_P, BOSS_P, PILE, CUT, CUT_DEEP, BEDS, RAIL_Z, BED_Y, BED_HW, BED_TOP_HW, TIE_Y, TIE_HL, RAIL_Y,
  FLASHES, SMASH_T, tempAt, trainX, shovelAt, gripAt, shoveAt, waterT, slideAt, crackAt, spreadAt, HANDOFF_T, kidAt, BOSS_WALK, heatAt,
} from "./story";

// ---------------- outfits ----------------
const ORANGE = "#f47a1e", LIME = "#c6dc2a", NAVY = "#2a4a80";
const TOM: Outfit = { jacket: ORANGE, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#6a4426", skin: SKINS[0] };
const TOM_OLD: Outfit = { jacket: NAVY, hivis: true, pants: "#3a4a5a", boots: "#4a3020", hat: "helmet", cap: "#f4f4f0", moustache: "#6a4426", skin: SKINS[0] };
const BOSS: Outfit = { jacket: NAVY, hivis: true, pants: "#4a4038", boots: "#3a2a1c", hat: "helmet", cap: "#f4f4f0", moustache: "#a8a8a8", skin: SKINS[1], build: "stout" };
const KID: Outfit = { jacket: ORANGE, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#1a1a1a", skin: SKINS[2] };
const CREW = (v: number): Outfit => ({ jacket: v % 2 ? ORANGE : LIME, hivis: true, pants: ["#3a5a8a", "#4a4038", "#3a3e48"][v % 3], boots: "#3a2a1c", hat: "helmet", cap: ["#f2c21b", "#f4f4f0", "#f2c21b"][v % 3], skin: SKINS[v % 4] });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };
const tom = W(1, TOM, "tom"), boss = W(2, BOSS, "boss"), tomOld = W(3, TOM_OLD, "tomOld"), kid = W(4, KID, "kid");

const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, mirror = false) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
/** talking: the mouth opens and shuts on a syllable rhythm while the line is spoken */
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"]) => (t > a && t < b && Math.sin(t * 22) > 0 ? open : base);
/** a point in front of the lens: d metres ahead, rx right, uy up (for screen-anchored effects) */
const ahead = (cam: CamInfo, d: number, rx: number, uy: number): V3 => {
  const r = cam.right, fx = r.z, fz = -r.x, n = Math.hypot(fx, fz) || 1;
  return [cam.pos.x + (fx / n) * d + r.x * rx, cam.pos.y + uy, cam.pos.z + (fz / n) * d + r.z * rx];
};

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const textDraw = (txt: string, col: string, size = 150) => (p: Pen) => { const g = p.g; g.font = `900 ${size}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = size * 0.16; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(txt, 400, 110); g.fillStyle = col; g.fillText(txt, 400, 110); };
/** a flying chip of grey stone (seeded) */
const chipDraw = (sd: number) => (p: Pen) => {
  const pts: [number, number][] = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + hh(sd, k) * 0.5, r = 22 + hh(sd, k + 9) * 18; pts.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.8]); }
  p.poly(pts, ["#8f9298", "#a6a9ae", "#787b81", "#9c978e"][sd % 4], 5); p.poly([pts[0], pts[1], [64, 64]], "rgba(255,255,255,0.35)", 0);
};
const questionDraw = (p: Pen) => { const g = p.g; g.font = `900 200px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 26; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText("?", 128, 140); g.fillStyle = "#ffd43b"; g.fillText("?", 128, 140); };
const boltDraw = (sd: number) => (p: Pen) => {
  const g = p.g, pts: [number, number][] = [[128 + (hh(sd, 1) - 0.5) * 60, 0]];
  for (let k = 1; k <= 10; k++) pts.push([pts[k - 1][0] + (hh(sd + k, 2) - 0.5) * 70, k * 76]);
  const line = (w: number, col: string, ps: [number, number][]) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "miter"; g.beginPath(); ps.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  line(30, "rgba(150,190,255,0.35)", pts); line(12, "#d8e8ff", pts); line(5, "#ffffff", pts);
};
/** the impact burst of the smash: a white star, cracks running out */
const smashDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.save(); g.translate(256, 256);
  g.fillStyle = `rgba(255,250,220,${(0.9 * (1 - k)).toFixed(2)})`; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = (i % 2 ? 60 : 200) * (0.5 + 0.5 * k); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  g.strokeStyle = `rgba(20,16,22,${(1 - k * 0.6).toFixed(2)})`; g.lineWidth = 7; for (let i = 0; i < 7; i++) { g.beginPath(); let x = 0, y = 0; g.moveTo(x, y); for (let s = 0; s < 4; s++) { const a = (i / 7) * 6.283 + (hh(i, s) - 0.5) * 0.7; x += Math.cos(a) * 55 * (0.4 + k); y += Math.sin(a) * 55 * (0.4 + k); g.lineTo(x, y); } g.stroke(); }
  g.restore();
};
/** the blazing sun: a white-yellow disc, a big soft halo */
const sunDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(256, 256, 30, 256, 256, 256); gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(0.18, "rgba(255,246,190,1)"); gr.addColorStop(0.3, "rgba(255,214,120,0.55)"); gr.addColorStop(1, "rgba(255,190,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); };
/** a heat shimmer: a few wavy translucent streaks */
const shimmerDraw = (sd: number) => (p: Pen) => {
  const g = p.g; g.lineWidth = 10; g.lineCap = "round";
  for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(255,240,210,${(0.22 + 0.1 * hh(sd, k)).toFixed(2)})`; g.beginPath(); const x0 = 60 + k * 120 + hh(sd, k + 4) * 40; for (let y = 500; y > 20; y -= 12) { const x = x0 + Math.sin(y * 0.05 + sd + k) * 16; y === 500 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
};
/** the thermometer: a red column up to `deg` (scale 0..50), the reading underneath */
const thermoDraw = (deg: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[100, 40], [156, 40], [156, 700], [100, 700]], "#f4f4f0", 10); p.ell(128, 760, 64, 64, "#e8323a", 10);
  const top = 700 - (660 * deg) / 50; p.poly([[112, top], [144, top], [144, 740], [112, 740]], "#e8323a", 0);
  g.fillStyle = "#141016"; for (let d = 0; d <= 50; d += 10) { const y = 700 - (660 * d) / 50; g.fillRect(156, y - 4, 28, 8); }
  g.font = `900 120px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 20; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(`${deg}°C`, 128, 900); g.fillStyle = deg >= 40 ? "#ff4a3a" : "#ffffff"; g.fillText(`${deg}°C`, 128, 900);
};
/** a fat arrow pointing right (red push, green hold) */
const arrowDraw = (col: string) => (p: Pen) => { p.poly([[20, 90], [300, 90], [300, 30], [490, 128], [300, 226], [300, 166], [20, 166]], col, 14); };
const arrowLDraw = (col: string) => (p: Pen) => { p.poly([[492, 90], [212, 90], [212, 30], [22, 128], [212, 226], [212, 166], [492, 166]], col, 14); };
/** a down arrow fanning into several (the load spreading into the ground), k grows */
const fanDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.lineCap = "round";
  p.poly([[226, 20], [286, 20], [286, 150], [330, 150], [256, 240], [182, 150], [226, 150]], "#ff9a1f", 12);
  for (let i = -3; i <= 3; i++) { const a = (i / 3) * 0.95, L = 330 * k, x1 = 256 + Math.sin(a) * L, y1 = 250 + Math.cos(a) * L;
    if (k < 0.05) continue; g.strokeStyle = "#141016"; g.lineWidth = 30; g.beginPath(); g.moveTo(256, 250); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = "#ffb43a"; g.lineWidth = 16; g.beginPath(); g.moveTo(256, 250); g.lineTo(x1, y1); g.stroke(); }
};
const crossDraw = (p: Pen) => { for (const s of [-1, 1]) p.poly([[128 + s * -90, 38], [128 + s * -38, 38 - 0], [128 + s * 90, 218], [128 + s * 38, 218]].map(([x, y]) => [x, y] as [number, number]), "#ff3a30", 10); };
const tickDraw = (p: Pen) => { p.poly([[24, 140], [70, 96], [110, 138], [212, 30], [244, 76], [112, 222]], "#2fd06a", 12); };
/** a glowing contact spark between two gripping stones */
const gripDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,250,200,1)"); gr.addColorStop(0.3, "rgba(255,200,60,0.85)"); gr.addColorStop(1, "rgba(255,150,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); };
const dropDraw = (p: Pen) => { p.poly([[64, 8], [96, 70], [64, 120], [32, 70]], "#5ab4ff", 8); p.ell(54, 72, 8, 14, "rgba(230,246,255,0.8)", 0); };
const wetDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(256, 128, 10, 256, 128, 256); gr.addColorStop(0, "rgba(30,50,90,0.55)"); gr.addColorStop(1, "rgba(30,50,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); };
/** the crack across the slab (drawn flat on its top), k grows it */
const crackDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.strokeStyle = "#141016"; g.lineWidth = 46; g.lineJoin = "miter"; g.beginPath();
  const n = Math.max(1, Math.round(16 * k)); let y = 0; g.moveTo(256 + Math.sin(0) * 20, y);
  for (let i = 1; i <= n; i++) { y = (i / 16) * 1024; g.lineTo(256 + (hh(i, 3) - 0.5) * 70, y); } g.stroke();
  g.lineWidth = 18; for (let i = 3; i < n; i += 4) { const y0 = (i / 16) * 1024; g.beginPath(); g.moveTo(256, y0); g.lineTo(256 + (hh(i, 7) - 0.5) * 200, y0 + 50); g.stroke(); }
};
const headlightDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,245,1)"); gr.addColorStop(0.15, "rgba(255,248,210,0.9)"); gr.addColorStop(1, "rgba(255,230,160,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const puffDraw = (p: Pen) => { for (const [x, y, r] of [[60, 70, 34], [100, 60, 40], [138, 74, 30]] as const) p.ell(x, y, r, r * 0.8, "rgba(255,255,255,0.85)", 4); };

// ---------------- helpers for the crew and the shovel ----------------
/** the shovel's tilt (deg) through a stroke k (0 blade in the pile, 1 thrown) */
const shovelDeg = (k: number) => -32 + 62 * k;
/** stones thrown off the blade: each stroke throws a little spray from Tom's side onto the bed */
const spray = (out: Stage, t: number, period: number, from: V3, to: V3, n = 6, key = "") => {
  const u = (t / period) % 1, k = Math.floor(t / period);
  if (u < 0.5 || u > 0.98) return;
  const s = (u - 0.5) / 0.48;
  for (let j = 0; j < n; j++) {
    const jj = k * 31 + j, dx = (hh(jj, 1) - 0.5) * 0.6, dz = (hh(jj, 2) - 0.5) * 0.5, sp = 0.8 + hh(jj, 3) * 0.3, v = clamp01(s * sp);
    const x = from[0] + (to[0] + dx - from[0]) * v, z = from[2] + (to[2] + dz - from[2]) * v, y = from[1] + (to[1] - from[1]) * v + 0.9 * v * (1 - v);
    out.fx.push({ key: `chip${jj % 8}${key}`, cw: 128, ch: 128, draw: chipDraw(jj % 8), x, y, z, w: 0.07 + hh(jj, 4) * 0.04, h: 0.07 + hh(jj, 4) * 0.04, rot: v * 6 + j });
  }
};
/** the crews shovelling at the piles down the line (shot 3) */
const crews = (out: Stage, cam: CamInfo, t: number) => {
  for (let k = 0; k < 14; k++) {
    const x = (k + 1) * 16 + 6 + hh(k + 1, 5) * 4 + 2.4, z = 3.4 + hh(k + 1, 8) * 1.0, ph = shovelAt(t + k * 0.37, 1.1);
    actor(out, cam, W(20 + k, CREW(k), "crew" + k), [x, 0, z], t, { prop: ["shovel", q(shovelDeg(ph), 10)], tilt: q(8 * ph, 4) }, 1, true, k % 2 === 1);
  }
};

// ---------------- shots ----------------
// 1 (and 25's mirror): Tom stares at the pile, the boss points down the line
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_P, t, { prop: ["shovel", q(4 + 2 * Math.sin(t * 1.3), 2)], expr: t > 2.2 ? "dazed" : "nervous", look: -1, tilt: q(2 * Math.sin(t * 1.1), 2) });
  actor(out, cam, boss, BOSS_P, t, { gesture: "point", gk: q(0.5 + 0.5 * Math.sin(t * 2.2), 6), expr: talk(t, 0.3, 4.2, "stern", "grin"), look: 1, headTilt: q(4 * Math.sin(t * 2.6), 2) });
};
// 2: the shovelling, stones flying onto the bed
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const P = 1.05, k = shovelAt(t - T0(2), P);
  actor(out, cam, tom, TOM_P, t, { prop: ["shovel", q(shovelDeg(k), 12)], tilt: q(-10 + 16 * k, 4), expr: "stern", look: -0.5 });
  spray(out, t - T0(2), P, [TOM_P[0] + 0.6, 0.6, TOM_P[2] - 0.1], [TOM_P[0] + 0.4, BED_Y + 0.05, 1.6]);
  actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: "stern", look: -1 });
};
// 3: the line to the horizon, crews at every pile
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  crews(out, cam, t);
  const k = shovelAt(t, 1.05); actor(out, cam, tom, TOM_P, t, { prop: ["shovel", q(shovelDeg(k), 10)], tilt: q(8 * k, 4) });
  actor(out, cam, boss, BOSS_P, t, { gesture: "point", gk: 0.5 });
};
// 4: the time-lapse: shovelling flat out, day after day
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const P = 0.36, k = shovelAt(t, P);
  actor(out, cam, tom, TOM_P, t, { prop: ["shovel", q(shovelDeg(k), 8)], tilt: q(-10 + 16 * k, 4), expr: "dazed", look: -0.5 });
  spray(out, t, P, [TOM_P[0] + 0.6, 0.6, TOM_P[2] - 0.1], [TOM_P[0] + 0.4, BED_Y + 0.05, 1.6], 4, "f");
};
// 5: he stops, bends for a rock, comes up holding it; a "?" pops
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(5), bend = u < 0.35 ? 0 : u < 0.8 ? smooth((u - 0.35) / 0.25) * (1 - smooth((u - 0.6) / 0.2)) : 0, has = u > 0.62;
  actor(out, cam, tom, TOM_P, t, { prop: has ? ["rock", q(u * 70, 10)] : ["shovel", 6], tilt: q(28 * bend, 2), lift: 60, expr: has ? "dazed" : "neutral", look: has ? 0.6 : -1, headTilt: has ? q(10 * Math.sin(u * 2.2), 2) : 0 });
  const kq = pop(t, T0(5) + 1.0, 0.3); if (kq > 0.01) { const P = ahead(cam, 2.2, 0.3, 0.32 + 0.03 * Math.sin(t * 5)); out.fx.push({ key: "q", cw: 256, ch: 256, draw: questionDraw, x: P[0], y: P[1], z: P[2], w: 0.3 * kq, h: 0.3 * kq }); }
};
// 6: close: turning the rock over, looking at every side
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(6);
  if (u < 1.2) { const P = ahead(cam, 1.2, 0.17, 0.22 + 0.02 * Math.sin(t * 5)); out.fx.push({ key: "q", cw: 256, ch: 256, draw: questionDraw, x: P[0], y: P[1], z: P[2], w: 0.16, h: 0.16 }); }
  actor(out, cam, tom, TOM_P, t, { prop: ["rock", q(u * 110, 6)], expr: Math.floor(u / 0.7) % 2 ? "dazed" : "nervous", look: q(Math.sin(u * 2.4), 4), headTilt: q(12 * Math.sin(u * 1.7), 2), tilt: q(3 * Math.sin(u * 1.3), 2) });
};
// 8: the smash: a burst on "smashed", chips flying
const shot8 = (_cam: CamInfo, t: number, out: Stage) => {
  const d = t - SMASH_T; if (d < 0 || d > 0.6) return;
  const k = clamp01(d / 0.6);
  out.fx.push({ key: `smash${q(k, 10)}`, cw: 512, ch: 512, draw: smashDraw(q(k, 10)), x: -7.98, y: BED_Y + 0.06, z: 1.82, w: 0.42, h: 0.42, glow: 1.2 });
  for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283, r = 0.35 * k; out.fx.push({ key: `chip${j}`, cw: 128, ch: 128, draw: chipDraw(j), x: -7.98 + Math.cos(a) * r, y: BED_Y + 0.08 + 0.25 * k - 0.4 * k * k, z: 1.82 + Math.sin(a) * r * 0.5, w: 0.035, h: 0.035, rot: k * 8 + j }); }
};
// 9: Tom asks; the boss listens, arms crossed
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const qa = wt(4, "why") - 0.1, qb = wt(4, "concrete", 0, true);
  actor(out, cam, tom, TOM_P, t, { prop: t < qa ? ["rock", 30] : null, gesture: t >= qa ? "shrug" : undefined, gk: 0.6, expr: talk(t, qa, qb, "nervous", "shock"), look: 1, headTilt: q(6 * Math.sin(t * 3), 2) });
  actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: t > qb ? "smile" : "stern", look: -1, headTilt: q(5 * Math.sin(t * 1.6), 2) });
};
// 10: the boss laughs
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, boss, BOSS_P, t, { expr: "laugh", gesture: "shrug", gk: 0.4, tilt: q(6 * Math.sin(t * 13), 2), headTilt: q(-10 + 6 * Math.sin(t * 13), 2), look: -0.5 });
  actor(out, cam, tom, TOM_P, t, { expr: "nervous", look: 1, gesture: "shrug", gk: 0.3 });
};
// 11: "Wait till summer": he strolls off down the line, waving over his shoulder
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const w = along(BOSS_WALK(), t);
  actor(out, cam, boss, [w.x, 0, w.z], t, { mode: w.moving ? "stroll" : "stand", phase: q((w.dist / 1.3) % 1, 24), wave: q(Math.sin(t * 6), 6), expr: talk(t, wt(4, "wait"), wt(4, "summer", 0, true), "grin", "laugh"), look: -1 });
  actor(out, cam, tom, TOM_P, t, { expr: "dazed", look: 1, prop: ["shovel", 4] });
};
// 12: July: the blazing sun, shimmer over the line, the thermometer climbing to 40
const shimmer = (out: Stage, t: number, xs: number[], z0: number, h: number, heat: number) => {
  xs.forEach((x, i) => { const v = ((t * 0.9 + i * 0.27) % 1); out.fx.push({ key: `shim${i % 4}`, cw: 512, ch: 512, draw: shimmerDraw(i % 4), x, y: RAIL_Y + h * (0.35 + 0.5 * v), z: z0 + (hh(i, 3) - 0.5) * 1.6, w: h * 1.2, h, soft: true, glow: 0.3 * heat * Math.sin(Math.PI * v) }); });
};
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  out.fx.push({ key: "sun", cw: 512, ch: 512, draw: sunDraw, x: -700, y: 300, z: -150, w: 260, h: 260, glow: 2.2, additive: true, soft: true });
  shimmer(out, t, [-4, -9, -15, -22, -30, -40], 0, 1.6, heatAt(12, t));
  const P = ahead(cam, 2.6, 0.36, 0.45), d = tempAt(t);
  out.fx.push({ key: `thermo${d}`, cw: 256, ch: 1000, draw: thermoDraw(d), x: P[0], y: P[1], z: P[2], w: 0.3, h: 1.17 });
};
// 13: the rails in the heat: shimmer, red push arrows as they swell sideways
const shot13 = (_cam: CamInfo, t: number, out: Stage) => {
  shimmer(out, t, [-2, -4, -6, -8, -11], 0, 0.6, 1);
  const k = pop(t, T0(13) + 1.5, 0.3);
  if (k > 0.01) for (const [j, x] of [-3.6, -6.2].entries()) out.fx.push({ key: "arrowRedL", cw: 512, ch: 256, draw: arrowLDraw("#ff3a30"), x, y: RAIL_Y + 0.28, z: RAIL_Z + 0.32 + 0.03 * Math.sin(t * 14 + j * 2), w: 0.55 * k, h: 0.28 * k });
};
// 14: the headlight far down the line, shimmering
const shot14 = (_cam: CamInfo, t: number, out: Stage) => {
  const x = trainX(14, t), fl = 0.85 + 0.15 * Math.sin(t * 23);
  out.fx.push({ key: "headlight", cw: 256, ch: 256, draw: headlightDraw, x: x - 1.4, y: 3.95, z: 0, w: 4 * fl, h: 4 * fl, glow: 2.5, additive: true, soft: true });
  for (const s of [-1, 1]) out.fx.push({ key: "headlight", cw: 256, ch: 256, draw: headlightDraw, x: x + 0.1, y: 1.5, z: s * 0.9, w: 2.4 * fl, h: 2.4 * fl, glow: 2.2, additive: true, soft: true });
  shimmer(out, t, [-12, -20, -30, -45, -60], 0, 1.4, 1);
};
// 15: from above: the rails push (red), the ties hold (green, from the stones at their ends)
const shot15 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = pop(t, T0(15) + 0.25, 0.3), kg = pop(t, T0(15) + 0.75, 0.3), w = 0.04 * Math.sin(t * 9);
  if (k > 0.01) for (const x of [-4.2, -5.4]) out.fx.push({ key: "arrowRed", cw: 512, ch: 256, draw: arrowDraw("#ff3a30"), x, y: RAIL_Y + 0.03, z: RAIL_Z + 0.32 + w, w: 0.56 * k, h: 0.28 * k, flat: true, rot: -Math.PI / 2 });
  if (kg > 0.01) for (const x of [-4.8, -6.0, -3.6]) out.fx.push({ key: "arrowGreen", cw: 512, ch: 256, draw: arrowDraw("#2fd06a"), x, y: BED_Y + 0.05, z: TIE_HL + 0.42, w: 0.48 * kg, h: 0.24 * kg, flat: true, rot: Math.PI / 2 });
};
// 16: the cutaway: the shove on the tie, the grip spreading through the stones
const GRIPS: { z: number; y: number; d: number }[] = (() => {
  const g: { z: number; y: number; d: number }[] = [];
  for (let i = 0; i < 110; i++) { const z = (hh(i, 61) - 0.5) * 2 * (BED_HW - 0.3), y = CUT_DEEP + 0.04 + hh(i, 62) * (BED_Y - CUT_DEEP - 0.05); const top = Math.abs(z) < BED_TOP_HW ? BED_Y : BED_Y * (1 - (Math.abs(z) - BED_TOP_HW) / (BED_HW - BED_TOP_HW)); if (y > Math.max(top, 0) - 0.03 && y > 0) continue; if (Math.abs(z) < TIE_HL && y > TIE_Y - 0.2) continue; g.push({ z, y, d: Math.abs(Math.abs(z) - TIE_HL) + Math.abs(y - 0.2) }); }
  return g.sort((a, b) => a.d - b.d);
})();
const shot16 = (_cam: CamInfo, t: number, out: Stage) => {
  const cx = CUT[0] + 0.06, k = shoveAt(t), gk = gripAt(t);
  if (k > 0.01) out.fx.push({ key: "arrowRedL", cw: 512, ch: 256, draw: arrowLDraw("#ff3a30"), x: cx + 0.1, y: TIE_Y + 0.3, z: 0.75 + 0.04 * Math.sin(t * 8) * k, w: 0.62 * k, h: 0.31 * k });
  GRIPS.forEach((p, i) => { const on = clamp01(gk * GRIPS.length * 1.1 - i); if (on <= 0.01) return; const pul = 0.75 + 0.25 * Math.sin(t * 7 + i); out.fx.push({ key: "grip", cw: 128, ch: 128, draw: gripDraw, x: cx, y: p.y, z: p.z, w: 0.16 * on * pul, h: 0.16 * on * pul, glow: 1.6, additive: true, soft: true }); });
  const kg = pop(t, T0(16) + 2.2, 0.3);
  if (kg > 0.01) out.fx.push({ key: "arrowGreen", cw: 512, ch: 256, draw: arrowDraw("#2fd06a"), x: cx + 0.1, y: 0.12, z: TIE_HL + 0.75, w: 0.5 * kg, h: 0.25 * kg });
};
// 17: the storm: lightning
const shot17 = (_cam: CamInfo, t: number, out: Stage) => {
  FLASHES.forEach((ft, i) => { const d = t - ft; if (d < 0 || d > 0.22) return; out.fx.push({ key: "bolt" + (i % 3), cw: 256, ch: 768, draw: boltDraw(i % 3), x: -140 + i * 60, y: 160, z: -260, w: 90, h: 280, glow: 2.4 }); });
};
// 18: water running down through the gaps into the ground; no puddle on top
const DROPS = Array.from({ length: 30 }, (_, i) => ({ z: 0.1 + hh(i, 71) * 2.3, t0: hh(i, 72) * 2.2, sp: 0.32 + hh(i, 73) * 0.15, w: hh(i, 74) }));
const shot18 = (_cam: CamInfo, t: number, out: Stage) => {
  const cx = CUT[0] + 0.07, u = waterT(t);
  for (const [i, dr] of DROPS.entries()) {
    const a = u - dr.t0; if (a < 0) continue;
    const y = BED_Y + 0.08 - dr.sp * a, z = dr.z + 0.05 * Math.sin(a * 9 + i) + 0.04 * Math.sin(a * 4.3 + i * 2);
    if (y < -1.15) continue;
    const fade = y < -0.6 ? clamp01((y + 1.15) / 0.55) : 1;
    out.fx.push({ key: "drop", cw: 128, ch: 128, draw: dropDraw, x: cx, y, z, w: 0.08 * fade, h: 0.08 * fade });
  }
  const kw = clamp01((u - 1.0) / 2.0);
  if (kw > 0.01) out.fx.push({ key: "wet", cw: 512, ch: 256, draw: wetDraw, x: cx - 0.01, y: -0.95 - 0.2 * kw, z: 1.1, w: 3.2 * kw, h: 1.0 * kw, soft: true });
};
// 19: the train thunders past in the rain; Tom watches, then lets out his breath
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(19), ex = u > 1.2;
  actor(out, cam, tom, [3.1, 0, 4.4], t, { prop: ["shovel", 4], expr: ex ? "relief" : "nervous", look: -1, tilt: q(ex ? -4 : 2 * Math.sin(t * 9), 2), headTilt: ex ? q(-8, 2) : 0 });
  const kp = clamp01((u - 1.25) / 0.6); if (kp > 0.01 && kp < 0.99) out.fx.push({ key: "puff", cw: 200, ch: 128, draw: puffDraw, x: 3.1 + 0.2 + 0.25 * kp, y: 1.62, z: 4.4, w: 0.36 * (0.6 + kp), h: 0.23 * (0.6 + kp), soft: true });
  const x = trainX(19, t); out.fx.push({ key: "headlight", cw: 256, ch: 256, draw: headlightDraw, x: x - 1.4, y: 3.95, z: 0, w: 3, h: 3, glow: 2.5, additive: true, soft: true });
};
// 20: the pebbles roll, the tie slides: a red cross
const shot20 = (_cam: CamInfo, t: number, out: Stage) => {
  const [bx] = BEDS[0], k = pop(t, T0(20) + 0.2, 0.3), kx = pop(t, T0(20) + 0.95, 0.3), s = slideAt(t);
  if (k > 0.01 && s < 0.27) out.fx.push({ key: "arrowRed", cw: 512, ch: 256, draw: arrowDraw("#ff3a30"), x: bx, y: TIE_Y + 0.02, z: s + 0.1, w: 0.55 * k, h: 0.27 * k, flat: true, rot: -Math.PI / 2 });
  if (kx > 0.01) out.fx.push({ key: "cross", cw: 256, ch: 256, draw: crossDraw, x: bx - 0.35, y: 1.15, z: 0.4, w: 0.45 * kx, h: 0.45 * kx });
};
// 21: the slab cracks: a red cross
const shot21 = (_cam: CamInfo, t: number, out: Stage) => {
  const [bx] = BEDS[1], k = crackAt(t), kx = pop(t, T0(21) + 1.0, 0.3);
  if (k > 0.01) out.fx.push({ key: `crack${q(k, 10)}`, cw: 512, ch: 1024, draw: crackDraw(q(k, 10)), x: bx + 0.3, y: TIE_Y - 0.155, z: 0.35, w: 0.6, h: 3.3, flat: true, rot: 0 });
  if (kx > 0.01) out.fx.push({ key: "cross", cw: 256, ch: 256, draw: crossDraw, x: bx - 0.2, y: 0.75, z: 1.4, w: 0.42 * kx, h: 0.42 * kx });
};
// 22: grip, drain, spread: the load fans down into the ground; a green tick
const shot22 = (_cam: CamInfo, t: number, out: Stage) => {
  const [bx] = BEDS[2], k = spreadAt(t), kd = pop(t, wt(8, "spread") - 0.4, 0.3), kt = pop(t, T0(22) + 0.5, 0.3);
  if (kd > 0.01) out.fx.push({ key: `fan${q(k, 12)}`, cw: 512, ch: 640, draw: fanDraw(q(k, 12)), x: bx + 0.5, y: 0.25, z: 1.0, w: 1.4 * kd, h: 1.75 * kd });
  if (kt > 0.01) out.fx.push({ key: "tick", cw: 256, ch: 256, draw: tickDraw, x: bx - 0.55, y: 1.05, z: 0.6, w: 0.5 * kt, h: 0.5 * kt });
  // drops running straight through (drain)
  const dr = t - wt(8, "drain");
  if (dr > 0 && dr < 1.4) for (let i = 0; i < 8; i++) { const a = dr - i * 0.08; if (a < 0) continue; out.fx.push({ key: "drop", cw: 128, ch: 128, draw: dropDraw, x: bx - 0.3 + (i % 4) * 0.2, y: RAIL_Y + 0.4 - a * 0.7, z: 1.8 + (i % 2) * 0.25, w: 0.06, h: 0.06 }); }
};
// 23: years later: Tom, the boss now, arms crossed by the pile; a young crew shovelling behind
const shot23 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tomOld, BOSS_P, t, { gesture: "cross", expr: "smile", look: -1, headTilt: q(4 * Math.sin(t * 1.5), 2) });
  for (let k = 0; k < 2; k++) { const ph = shovelAt(t + k * 0.5, 1.0); actor(out, cam, W(40 + k, CREW(k + 1), "young" + k), [-2.4 - k * 1.5, 0, 3.4 + k * 0.6], t, { prop: ["shovel", q(shovelDeg(ph), 10)], tilt: q(8 * ph, 4) }, 1, true, k === 0); }
};
// 24: the kid walks up; Tom hands him the shovel
const shot24 = (cam: CamInfo, t: number, out: Stage) => {
  const p = kidAt(t), moving = t < T0(24) + 1.4, has = t > HANDOFF_T;
  actor(out, cam, kid, p, t, { mode: moving ? "stroll" : "stand", phase: q(((t - T0(24)) * 1.6) % 1, 24), expr: "nervous", look: 1, prop: has ? ["shovel", 6] : null, gesture: !has && !moving ? "shrug" : undefined, gk: 0.3 });
  actor(out, cam, tomOld, BOSS_P, t, { prop: has ? null : ["shovel", q(t > HANDOFF_T - 0.6 ? -40 : 4, 2)], gesture: has ? "thumb" : undefined, expr: talk(t, wt(9, "a"), wt(9, "shovel", 0, true), "grin", "smile"), look: -1 });
};
// 25: the opening frame again: the kid stares at the pile; Tom points down the line
const shot25 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, kid, TOM_P, t, { prop: ["shovel", q(4 + 2 * Math.sin(t * 1.3), 2)], expr: t > wt(10, "put") ? "dazed" : "nervous", look: -1, tilt: q(2 * Math.sin(t * 1.1), 2) });
  actor(out, cam, tomOld, BOSS_P, t, { gesture: "point", gk: q(0.5 + 0.5 * Math.sin(t * 2.2), 6), expr: talk(t, wt(10, "your"), wt(10, "tracks", 0, true), "grin", "laugh"), look: 1, headTilt: q(4 * Math.sin(t * 2.6), 2) });
};
const none = () => {};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, none, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22, shot23, shot24, shot25];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void T1; void PILE;
  return out;
};
export { FPS };
