// Cast and effects of "The Tower That Should Have Fallen", shot by shot: tourists pretending to push the tower up,
// medieval builders hauling stone and hammering on the scaffold, soldiers marching with spears and shields, police
// waving the crowd off, engineers in yellow hard hats and orange vests (the alarm in the tent, the cheer); the mud
// splashing, the layer labels, the time-lapse sun and moon and seasons, the dust of the imagined fall, the 4.5 m label,
// lightning, the alarm screen, buckets of soil up the tubes, the hard hats flying.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, along,
  TOWER_R, TOWER_TOP, CUT, TENT, TOURISTS, FLASHES,
  leanAt, squishAt, marchAt, fleeAt, lapseAt, packAt, fallAt, jumpAt, digAt, CHEER_T,
} from "./story";

// ---------------- outfits ----------------
const TOURIST = (v: number): Outfit => ({ jacket: ["#e8463a", "#3a8ae0", "#f2c21b", "#3ab86a", "#e07ab0", "#ffffff"][v % 6], pants: ["#3a4a6a", "#d8c8a8", "#2e2e38", "#6a8ab0"][v % 4], boots: ["#f4f4f0", "#2a2420", "#c84a3a"][v % 3],
  hat: ["cap", "hair", "hair", "cap", "hair", "hair"][v % 6], cap: ["#2a6ae0", "#f4f4f0", "#e8463a"][v % 3], hair: ["#1a1a1a", "#6a4426", "#c89a4a", "#3a2a20"][v % 4], skin: SKINS[v % 4], dress: v % 5 === 4 ? "#7ac8e0" : undefined, glasses: v % 4 === 1 });
const BUILDER = (v: number): Outfit => ({ jacket: ["#8a5a34", "#7a6a4a", "#9a6a3a"][v % 3], dress: ["#8a5a34", "#7a6a4a", "#9a6a3a"][v % 3], pants: "#5a4a34", boots: "#3a2a1c", hat: v % 2 ? "flatcap" : "hair", cap: "#6a4a2a", hair: ["#2a1a10", "#5a3a20", "#1a1a1a"][v % 3], skin: SKINS[(v + 1) % 4], beard: v % 3 === 1 ? "#3a2a1c" : undefined });
const SOLDIER = (v: number): Outfit => ({ jacket: v % 2 ? "#b8322c" : "#2a4a8a", pants: "#6a6a70", boots: "#3a2a1c", hat: "helmet", cap: "#9aa0a8", skin: SKINS[v % 4], belt: "#4a3420" });
const POLICE = (v: number): Outfit => ({ jacket: "#1e2a4a", pants: "#1e2a4a", boots: "#111114", hat: "cap", cap: "#1e2a4a", skin: SKINS[(v + 2) % 4], belt: "#f4f4f0", moustache: v === 0 ? "#2a1e16" : undefined });
const ENGINEER = (v: number): Outfit => ({ jacket: "#f47a1e", hivis: true, pants: "#3a4a6a", boots: "#4a3020", hat: "helmet", cap: "#f2c21b", skin: SKINS[v % 4], glasses: v === 1, moustache: v === 2 ? "#3a2a1c" : undefined });
const ENGINEER_BARE = (v: number): Outfit => ({ ...ENGINEER(v), hat: "hair", hair: ["#1a1a1a", "#6a4426", "#3a2a20", "#2a1a10", "#8a6a3a"][v % 5] });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, mirror = false) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const ahead = (cam: CamInfo, d: number, rx: number, uy: number): V3 => {
  const r = cam.right, fx = r.z, fz = -r.x, n = Math.hypot(fx, fz) || 1;
  return [cam.pos.x + (fx / n) * d + r.x * rx, cam.pos.y + uy, cam.pos.z + (fz / n) * d + r.z * rx];
};
/** a point on the leaning tower's axis at height h (lean in degrees, toward +x, about the base centre) */
const onAxis = (h: number, leanDeg: number): V3 => { const a = (leanDeg * Math.PI) / 180; return [Math.sin(a) * h, Math.cos(a) * h, 0]; };

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const textDraw = (txt: string, col: string, size = 150) => (p: Pen) => { const g = p.g; g.font = `900 ${size}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = size * 0.16; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(txt, 400, 110); g.fillStyle = col; g.fillText(txt, 400, 110); };
const sweatDraw = (p: Pen) => { p.poly([[40, 8], [60, 52], [40, 76], [20, 52]], "#8fd0ff", 5); p.ell(34, 46, 5, 9, "#e6f6ff", 0); };
const splatDraw = (sd: number) => (p: Pen) => { const pts: [number, number][] = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, r = (k % 2 ? 40 : 60) + hh(sd, k) * 30; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.6]); } p.poly(pts, "#5e4a34", 6); };
const sunDiscDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,230,1)"); gr.addColorStop(0.35, "rgba(255,236,160,1)"); gr.addColorStop(1, "rgba(255,200,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const moonDraw = (p: Pen) => { p.ell(128, 128, 70, 70, "#f4f2e6", 8); p.ell(108, 110, 14, 12, "rgba(180,180,170,0.6)", 0); p.ell(150, 150, 10, 9, "rgba(180,180,170,0.6)", 0); };
const tuftDraw = (sd: number) => (p: Pen) => { const g = p.g; g.lineCap = "round"; for (let k = 0; k < 9; k++) { const x = 30 + k * 22 + hh(sd, k) * 10, h = 60 + hh(sd, k + 9) * 70; g.strokeStyle = "#141016"; g.lineWidth = 14; g.beginPath(); g.moveTo(x, 250); g.quadraticCurveTo(x - 10, 250 - h / 2, x + (hh(sd, k + 3) - 0.5) * 40, 250 - h); g.stroke(); g.strokeStyle = hh(sd, k) < 0.5 ? "#5aa83a" : "#7ac84a"; g.lineWidth = 8; g.stroke(); } };
const flakeDraw = (p: Pen) => { p.ell(32, 32, 14, 14, "#ffffff", 3); };
const leafDraw = (k: number) => (p: Pen) => { p.poly([[10, 32], [32, 10], [54, 32], [32, 54]], ["#e07a2a", "#c8442a", "#e8b02a"][k % 3], 4); };
const dustDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 6; k++) { const x = 60 + hh(sd, k) * 140, y = 70 + hh(sd, k + 6) * 100, r = 40 + hh(sd, k + 12) * 40; p.ell(x, y, r, r * 0.8, `rgba(${200 + Math.floor(hh(sd, k) * 30)},${180 + Math.floor(hh(sd, k) * 20)},150,0.9)`, 5); } };
const boltDraw = (sd: number) => (p: Pen) => {
  const g = p.g, pts: [number, number][] = [[128 + (hh(sd, 1) - 0.5) * 60, 0]];
  for (let k = 1; k <= 10; k++) pts.push([pts[k - 1][0] + (hh(sd + k, 2) - 0.5) * 70, k * 76]);
  const line = (w: number, col: string, ps: [number, number][]) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "miter"; g.beginPath(); ps.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  line(30, "rgba(150,190,255,0.35)", pts); line(12, "#d8e8ff", pts); line(5, "#ffffff", pts);
};
/** the tilt monitor: a green trace, flat, then the jump; the red ALERT banner */
const screenDraw = (k: number, alert: boolean) => (p: Pen) => {
  const g = p.g; g.fillStyle = "#0e1a14"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "rgba(80,160,110,0.25)"; g.lineWidth = 2; for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 320); g.stroke(); } for (let y = 0; y <= 320; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = alert ? "#ff4a3a" : "#4af08a"; g.lineWidth = 8; g.beginPath();
  for (let x = 0; x <= 480; x += 8) { const u = x / 480, j = u > 0.6 ? k * smooth((u - 0.6) / 0.1) : 0, y = 230 - 150 * j + 6 * Math.sin(x * 0.21 + (x % 24)); x ? g.lineTo(16 + x, y) : g.moveTo(16, y); }
  g.stroke();
  if (alert) { g.fillStyle = "#e8323a"; g.fillRect(0, 0, 512, 60); g.font = `900 46px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("ALERT", 256, 32); }
};
const beaconDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 6, 128, 128, 128); gr.addColorStop(0, "rgba(255,230,220,1)"); gr.addColorStop(0.25, "rgba(255,60,40,0.9)"); gr.addColorStop(1, "rgba(255,30,20,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const crossDraw = (p: Pen) => { for (const s of [-1, 1]) p.poly([[128 + s * -90, 38], [128 + s * -38, 38], [128 + s * 90, 218], [128 + s * 38, 218]], "#ff3a30", 10); };
const bucketDraw = (p: Pen) => { p.poly([[30, 40], [98, 40], [90, 110], [38, 110]], "#7a8088", 5); p.ell(64, 40, 34, 10, "#5e4a34", 5); };
const hatDraw = (p: Pen) => { p.ell(64, 70, 54, 14, "#f2c21b", 6); p.ell(64, 60, 40, 34, "#f2c21b", 6, 180, 360); };
/** a curved arrow (the tower easing back) */
const curlDraw = (p: Pen) => { const g = p.g; g.lineCap = "round"; g.strokeStyle = "#141016"; g.lineWidth = 34; g.beginPath(); g.arc(256, 300, 200, -2.4, -1.2); g.stroke(); g.strokeStyle = "#2fd06a"; g.lineWidth = 20; g.stroke(); const a = -2.4, x = 256 + Math.cos(a) * 200, y = 300 + Math.sin(a) * 200; p.poly([[x - 40, y + 10], [x + 30, y - 30], [x + 20, y + 50]], "#2fd06a", 10); };
const arrowDownDraw = (p: Pen) => { p.poly([[90, 10], [166, 10], [166, 150], [220, 150], [128, 250], [36, 150], [90, 150]], "#ff9a1f", 12); };
const dropDraw = (p: Pen) => { p.poly([[64, 8], [96, 70], [64, 120], [32, 70]], "#5ab4ff", 8); p.ell(54, 72, 8, 14, "rgba(230,246,255,0.8)", 0); };

// ---------------- the shots ----------------
// 1 / 22: tourists pretending to push the tower up; one looks up nervously; others stroll on the lawn
const posers = (out: Stage, cam: CamInfo, t: number) => {
  TOURISTS.forEach((p, i) => {
    const nervous = i === 2;
    actor(out, cam, W(10 + i, TOURIST(i), "tour" + i), p, t, { gesture: nervous ? "shrug" : "up", gk: q(0.5 + 0.25 * Math.sin(t * 3 + i), 6), expr: nervous ? "nervous" : i ? "laugh" : "grin", look: nervous ? -0.6 : -1, headTilt: nervous ? q(-14 + 4 * Math.sin(t * 2), 2) : q(4 * Math.sin(t * 2 + i), 2), tilt: q(nervous ? -3 : -7 + 3 * Math.sin(t * 3 + i), 2) }, 1, true, i === 1);
  });
  for (let k = 0; k < 6; k++) { const x = 46 - ((t * 1.1 + k * 7) % 60), z = 31 + (k % 2) * 3; actor(out, cam, W(20 + k, TOURIST(k + 3), "walk" + k), [x, 0, z], t, { mode: "stroll", phase: q((t * 1.4 + k * 0.3) % 1, 24), expr: "smile", look: -1 }, 1, true, true); }
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => posers(out, cam, t);
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const p = TOURISTS[0];
  actor(out, cam, W(10, TOURIST(0), "tour0"), p, t, { gesture: "up", gk: q(0.5 + 0.2 * Math.sin(t * 3), 6), expr: "nervous", look: -0.4, headTilt: q(-16 + 3 * Math.sin(t * 2.5), 2), tilt: q(-4 + 2 * Math.sin(t * 4), 2) });
  out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: p[0] + 0.25, y: 1.62 - 0.12 * ((t * 1.3) % 1), z: p[2] + 0.1, w: 0.08, h: 0.085 });
  actor(out, cam, W(12, TOURIST(2), "tour2"), TOURISTS[2], t, { gesture: "up", gk: 0.6, expr: "laugh", look: -1 }, 1, true);
};
// 3: 1173: builders haul blocks, hammer on the scaffold, one walks the treadwheel
const builders = (out: Stage, cam: CamInfo, t: number, frozen = 0) => {
  const carry: [number, number, number, number][] = [[24, 20, 12, 14], [27, 11, 15, 18], [10, 25, 19, 16], [20, 27, 25, 13]];
  carry.forEach(([x0, z0, x1, z1], i) => { const u = frozen ? 0.5 : (t * 0.12 + i * 0.25) % 1, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; actor(out, cam, W(30 + i, BUILDER(i), "bld" + i), [x, 0, z], t, frozen ? { prop: "block", expr: "shock", look: i % 2 ? 1 : -1, headTilt: q(8 * (i % 2 ? 1 : -1), 2) } : { mode: "stroll", phase: q((t * 1.3 + i * 0.3) % 1, 24), prop: "block", expr: "stern", look: x1 > x0 ? 1 : -1 }, 1, true, x1 < x0); });
  const scaf: [number, number][] = [[0.6, 3.05], [2.2, 6.25], [3.9, 9.45]];
  scaf.forEach(([a, y], i) => { const Rr = TOWER_R + 1.0, x = Math.cos(a) * Rr, z = Math.sin(a) * Rr; actor(out, cam, W(40 + i, BUILDER(i + 1), "scaf" + i), [x, y, z], t, frozen ? { prop: ["hammer", 0.3], expr: "shock", look: 1 } : { prop: ["hammer", q(0.5 + 0.5 * Math.sin(t * 7 + i), 6)], expr: "stern" }, 1, false); });
  if (!frozen) actor(out, cam, W(45, BUILDER(4), "wheel"), [-16, 0.6, 6], t, { mode: "stroll", phase: q((t * 1.6) % 1, 24), expr: "stern" }, 1, false);
};
const shot3 = (cam: CamInfo, t: number, out: Stage) => builders(out, cam, t);
// 4: the ground squishes under the low side, the stub dips; the builders freeze
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const k = squishAt(t);
  builders(out, cam, t, t > T0(4) + 0.6 ? 1 : 0);
  if (k > 0.02) for (let j = 0; j < 5; j++) { const a = -0.8 + j * 0.4, r = TOWER_R + 1 + 2.5 * k; out.fx.push({ key: "splat" + (j % 3), cw: 256, ch: 256, draw: splatDraw(j % 3), x: Math.cos(a) * r, y: 0.05, z: Math.sin(a) * r, w: 1.6 * k, h: 1.6 * k, flat: true, rot: j }); }
};
// 5: the cutaway: labels for the mud, clay and sand; the footing sinking
const LBL: [string, string, number, number][] = [["MUD", "mud", -1.6, -5.5], ["CLAY", "clay", -6.5, 3.5], ["SAND", "sand", -12, -3.5]];
const shot5 = (_cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CUT;
  LBL.forEach(([txt, w, y, x], i) => { const k = pop(t, wt(3, w) - 0.05, 0.3); if (k > 0.01) out.fx.push({ key: "lbl" + txt, cw: 800, ch: 220, draw: textDraw(txt, ["#ffd8a0", "#d8e4ea", "#fff0b0"][i], 150), x: cx + x, y, z: cz + 0.3, w: 7 * k, h: 1.9 * k }); });
  const ka = pop(t, T0(5) + 0.5, 0.3); if (ka > 0.01) out.fx.push({ key: "down", cw: 256, ch: 256, draw: arrowDownDraw, x: cx + 4, y: 3.5 - 0.3 * Math.sin(t * 5), z: cz + 0.4, w: 2.2 * ka, h: 2.2 * ka });
};
// 6: soldiers march through; the builders drop their tools and run
const soldiers = (out: Stage, cam: CamInfo, t: number, x0: number, z0: number, n: number, spacing = 2.4) => {
  for (let i = 0; i < n; i++) { const row = i % 2, col = Math.floor(i / 2), x = x0 + marchAt(t) - col * spacing, z = z0 + row * 1.8; actor(out, cam, W(50 + i, SOLDIER(i), "sold" + i), [x, 0, z], t, { mode: "march", phase: q((marchAt(t) / 1.6 + row * 0.5) % 1, 24), prop: "spear", expr: "stern", look: 1 }, 1, true); }
};
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  soldiers(out, cam, t, 26, 32, 10);
  const k = fleeAt(t);
  for (let i = 0; i < 4; i++) {
    const p0: V3 = [[14, 0, 10], [16, 0, -8], [-6, 0, 12], [10, 0, 16]][i] as V3, dir: V3 = [[1, 0, 1], [1, 0, 0.4], [0.8, 0, 1], [0.6, 0, 1]][i] as V3, d = 9 * k * k;
    actor(out, cam, W(30 + i, BUILDER(i), "bld" + i), [p0[0] + dir[0] * d, 0, p0[2] + dir[2] * d], t, k > 0.05 ? { mode: "run", phase: q((t * 2.4 + i * 0.3) % 1, 24), expr: "shock", gesture: "up", gk: 0.8, look: 1 } : { prop: "block", expr: "shock", look: -1 }, 1, true);
    if (k > 0.05 && k < 0.95) out.fx.push({ key: "blockFall", cw: 128, ch: 128, draw: (p) => p.poly([[24, 40], [104, 40], [104, 96], [24, 96]], "#e2dccb", 6), x: p0[0] + 0.4, y: Math.max(0.3, 1.2 - 2.5 * k), z: p0[2] + 0.2, w: 0.5, h: 0.5, rot: k * 2 });
  }
};
// 7: "A war": close, shields and spears past the lens
const shot7 = (cam: CamInfo, t: number, out: Stage) => { soldiers(out, cam, t, 9, 12.5, 8, 2.0); actor(out, cam, W(33, BUILDER(3), "bld3"), [20 + (t - T0(7)) * 4, 0, 12.5], t, { mode: "run", phase: q((t * 2.4) % 1, 24), expr: "shock", gesture: "up", gk: 0.9, look: 1 }, 1, true); };
// 8: the time-lapse: sun and moon over, the seasons (leaves, snow), grass growing on the stub
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const u = lapseAt(t), ph = (u * 6) % 1;
  const sky = (a: number): V3 => ahead(cam, 400, Math.cos(a) * 130, 25 + Math.sin(a) * 95);
  const ps = sky(Math.PI * (1 - ph)); out.fx.push({ key: "sunDisc", cw: 256, ch: 256, draw: sunDiscDraw, x: ps[0], y: ps[1], z: ps[2], w: 60, h: 60, glow: 2, additive: true, soft: true });
  const pm = sky(Math.PI * (1 - ((ph + 0.5) % 1))); if (pm[1] > cam.pos.y) out.fx.push({ key: "moon", cw: 256, ch: 256, draw: moonDraw, x: pm[0], y: pm[1], z: pm[2], w: 30, h: 30, glow: 1.3 });
  const g = smooth((u - 0.1) / 0.8), top = 11.3 + 2 * 6.9 + 0.2;
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, P = onAxis(top, 1.05); if (g > 0.02) out.fx.push({ key: "tuft" + (k % 3), cw: 256, ch: 256, draw: tuftDraw(k % 3), x: P[0] + Math.cos(a) * 6.4, y: P[1] + 1.6 * g, z: Math.sin(a) * 6.4, w: 3.6 * g, h: 3.6 * g }); }
  for (let k = 0; k < 8; k++) { const a = 0.2 + (k / 8) * 1.4, hgt = [11.6, 18.5][k % 2], P = onAxis(hgt, 1.05); if (g > 0.3) out.fx.push({ key: "tuft" + (k % 3), cw: 256, ch: 256, draw: tuftDraw(k % 3), x: P[0] + Math.cos(a) * 8.2, y: P[1] + 0.9 * (g - 0.3), z: Math.sin(a) * 8.2, w: 2.2 * (g - 0.3), h: 2.2 * (g - 0.3) }); }
  if (u > 0.3 && u < 0.48) for (let j = 0; j < 14; j++) { const v = ((t * 0.8 + j / 14) % 1); out.fx.push({ key: "leaf" + (j % 3), cw: 64, ch: 64, draw: leafDraw(j % 3), x: -10 + hh(j, 1) * 30, y: 22 - 22 * v, z: 6 + hh(j, 2) * 20, w: 0.6, h: 0.6, rot: v * 9 + j }); }
  if (u > 0.5 && u < 0.7) for (let j = 0; j < 30; j++) { const v = ((t * 0.5 + j / 30) % 1); out.fx.push({ key: "flake", cw: 64, ch: 64, draw: flakeDraw, x: -14 + hh(j, 3) * 40, y: 26 - 26 * v, z: hh(j, 4) * 30 - 4, w: 0.5, h: 0.5 }); }
};
// 9: the soil packing down: arrows pressing, water squeezed up and out
const shot9 = (_cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CUT, k = packAt(t);
  for (const x of [-4, 0, 4]) { const ka = pop(t, T0(9) + 0.3, 0.3); if (ka > 0.01) out.fx.push({ key: "down", cw: 256, ch: 256, draw: arrowDownDraw, x: cx + x, y: -4.5 - 1.2 * k + 0.2 * Math.sin(t * 4 + x), z: cz + 0.4, w: 1.6 * ka, h: 1.6 * ka }); }
  for (let j = 0; j < 14; j++) { const v = ((t * 0.6 + j / 14) % 1); if (k < 0.05) continue; out.fx.push({ key: "drop", cw: 128, ch: 128, draw: dropDraw, x: cx - 10 + hh(j, 1) * 20 + (hh(j, 2) - 0.5) * 4 * v, y: -9 + 7 * v, z: cz + 0.35, w: 0.45, h: 0.45 }); }
};
// 10: the imagined finished tower falls: dust where it lands
const shot10 = (_cam: CamInfo, t: number, out: Stage) => {
  const d = t - (T0(10) + 0.35 + 1.4); if (d < 0) return;
  for (let j = 0; j < 14; j++) { const x = TOWER_R + 6 + j * 4, k = clamp01(d / 1.2); out.fx.push({ key: "dust" + (j % 4), cw: 256, ch: 256, draw: dustDraw(j % 4), x, y: 2 + 6 * k + hh(j, 1) * 3, z: (hh(j, 2) - 0.5) * 10, w: (6 + 8 * k) * (0.7 + hh(j, 3) * 0.6), h: (5 + 6 * k) * (0.7 + hh(j, 3) * 0.6), soft: true }); }
};
// 12: 1990: "4.5 m" over the plumb line
const shot12 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = pop(t, wt(5, "4.5") - 0.1, 0.3), P = onAxis(TOWER_TOP, leanAt(12, t));
  if (k > 0.01) out.fx.push({ key: "lbl45", cw: 800, ch: 220, draw: textDraw("4.5 m", "#ffd43b", 150), x: P[0] / 2, y: TOWER_TOP + 10, z: 0, w: 20 * k, h: 5.5 * k });
};
// 13: police wave the crowd off; tourists walk away from the fence
const shot13 = (cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 2; i++) actor(out, cam, W(60 + i, POLICE(i), "pol" + i), [16.2 - i * 2.2, 0, 12.2 + i * 2.6], t, { wave: q(Math.sin(t * 7 + i), 6), expr: "stern", look: 1, headTilt: q(5 * Math.sin(t * 3), 2) }, 1, true, i === 1);
  for (let i = 0; i < 5; i++) { const d = Math.max(0, t - T0(13) - 0.3) * 1.3, a = 0.35 + i * 0.16, r = 17.5 + d; actor(out, cam, W(10 + i, TOURIST(i), "tour" + i), [Math.cos(a) * r, 0, Math.sin(a) * r], t, { mode: d > 0 ? "stroll" : "stand", phase: q((t * 1.4 + i * 0.3) % 1, 24), expr: "sad", look: 1 }, 1, true); }
};
// 14: lightning over the rainy night
const shot14 = (_cam: CamInfo, t: number, out: Stage) => { FLASHES.forEach((ft, i) => { const d = t - ft; if (d < 0 || d > 0.22) return; out.fx.push({ key: "bolt" + i, cw: 256, ch: 768, draw: boltDraw(i), x: -60 + i * 90, y: 160, z: -200, w: 70, h: 220, glow: 2.4 }); }); };
// 15: the control tent: the trace jumps, the alarm, an engineer grabs his helmet
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  const [tx, , tz] = TENT, k = jumpAt(t), alert = k > 0.3;
  for (const x of [-1.1, 0.25]) out.fx.push({ key: `scr${x}_${q(k, 10)}${alert ? "a" : ""}`, cw: 512, ch: 320, draw: screenDraw(q(k, 10), alert), x: tx + x, y: 1.2, z: tz - 1.77, w: 1.02, h: 0.64 });
  if (alert) out.fx.push({ key: "beacon", cw: 256, ch: 256, draw: beaconDraw, x: tx + 2.2, y: 2.15, z: tz - 2.6, w: 0.9 * (0.6 + 0.4 * Math.sin(t * 18)), h: 0.9 * (0.6 + 0.4 * Math.sin(t * 18)), glow: 2.5, additive: true, soft: true });
  actor(out, cam, W(70, ENGINEER(0), "eng0"), [tx + 0.15, 0, tz - 0.25], t, alert ? { gesture: "temple", gk: 0.6, expr: "shock", look: 0, headTilt: q(4 * Math.sin(t * 6), 2) } : { expr: "nervous", look: 0 });
  actor(out, cam, W(71, ENGINEER(1), "eng1"), [tx - 1.6, 0, tz - 0.6], t, { expr: alert ? "shock" : "neutral", look: 1, gesture: alert ? "shrug" : undefined, gk: 0.5 }, 1, true, true);
  actor(out, cam, W(72, ENGINEER(2), "eng2"), [tx + 1.7, 0, tz - 0.8], t, { expr: alert ? "pained" : "nervous", look: -1 });
};
// 16: the engineers at the base, the plan sounds crazy
const shot16 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(70, ENGINEER(0), "eng0"), [10.5, 0, 9], t, { gesture: "shrug", gk: q(0.5 + 0.3 * Math.sin(t * 4), 6), expr: "grin", look: 1 });
  actor(out, cam, W(71, ENGINEER(1), "eng1"), [12.6, 0, 7.4], t, { expr: "shock", look: -1, headTilt: q(-8, 2) }, 1, true, true);
  actor(out, cam, W(72, ENGINEER(2), "eng2"), [8.8, 0, 10.8], t, { expr: "nervous", look: 1, gesture: "temple", gk: 0.5 });
};
// 17: props under the low side: no
const shot17 = (cam: CamInfo, t: number, out: Stage) => {
  const k = pop(t, T0(17) + 0.5, 0.3); if (k > 0.01) out.fx.push({ key: "cross", cw: 256, ch: 256, draw: crossDraw, x: 17, y: 7, z: 2, w: 7 * k, h: 7 * k });
  actor(out, cam, W(70, ENGINEER(0), "eng0"), [22, 0, 8], t, { gesture: "cross", expr: "stern", headTilt: q(10 * Math.sin(t * 8), 2), look: -1 });
};
// 18: the cutaway: little buckets of soil up the tubes; engineers at the rig
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CUT, u = digAt(t);
  for (let j = 0; j < 3; j++) for (let b = 0; b < 4; b++) { const v = ((t * 0.35 + b / 4 + j * 0.13) % 1), A: V3 = [cx - 6.5 + j * 1.0, -3.2 - j * 0.9, cz + 0.7], Bp: V3 = [cx - 17 - j * 0.6, 0.6, cz + 0.7]; out.fx.push({ key: "bucket", cw: 128, ch: 128, draw: bucketDraw, x: A[0] + (Bp[0] - A[0]) * v, y: A[1] + (Bp[1] - A[1]) * v + 0.4, z: A[2], w: 0.8, h: 0.8 }); }
  out.fx.push({ key: "heap", cw: 256, ch: 256, draw: splatDraw(2), x: cx - 24, y: 0.3 + 0.6 * u, z: cz + 0.8, w: 2.4 + 1.6 * u, h: 1.2 + 1.0 * u });
  for (let i = 0; i < 2; i++) actor(out, cam, W(70 + i, ENGINEER(i), "eng" + i), [cx - 21 - i * 2.2, 0, cz - 1], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 5 + i), 6), expr: "stern", look: 1 }, 1, true);
};
// 19: it eases back: the curled arrow
const shot19 = (_cam: CamInfo, t: number, out: Stage) => { const [cx, , cz] = CUT, k = pop(t, T0(19) + 0.1, 0.3); if (k > 0.01) out.fx.push({ key: "curl", cw: 512, ch: 512, draw: curlDraw, x: cx + 2, y: 13, z: cz + 0.5, w: 8 * k, h: 8 * k }); };
// 20: the cheer: hard hats in the air; "44 cm"
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  const thrown = t > CHEER_T;
  for (let i = 0; i < 5; i++) {
    const p: V3 = [17 + i * 1.6, 0, 13.5 + (i % 2) * 1.2];
    actor(out, cam, W(70 + i, thrown ? ENGINEER_BARE(i) : ENGINEER(i), (thrown ? "engB" : "eng") + i), p, t, thrown ? { gesture: "up", gk: q(Math.sin(t * 10 + i), 8), expr: "laugh", look: 0 } : { expr: "nervous", look: -1 }, 1, true, i % 2 === 1);
    if (thrown) { const d = t - CHEER_T, y = 1.9 + 9 * d - 4.9 * d * d; if (y > 0.2) out.fx.push({ key: "hat", cw: 128, ch: 128, draw: hatDraw, x: p[0] + (hh(i, 1) - 0.5) * 2 * d, y, z: p[2], w: 0.55, h: 0.55, rot: d * (5 + i) }); }
  }
  const k = pop(t, wt(7, "44") - 0.1, 0.3); if (k > 0.01) { const P = onAxis(TOWER_TOP - 6, leanAt(20, t)); out.fx.push({ key: "lbl44", cw: 800, ch: 220, draw: textDraw("44 cm", "#2fd06a", 150), x: P[0] + 9, y: P[1] - 2, z: 4, w: 9 * k, h: 2.5 * k }); }
};
// 21: still leaning: a few tourists strolling again
const shot21 = (cam: CamInfo, t: number, out: Stage) => { for (let k = 0; k < 5; k++) { const x = 34 - ((t * 1.1 + k * 7) % 40), z = 31 + (k % 2) * 3; actor(out, cam, W(20 + k, TOURIST(k + 3), "walk" + k), [x, 0, z], t, { mode: "stroll", phase: q((t * 1.4 + k * 0.3) % 1, 24), expr: "smile", look: -1 }, 1, true, true); } };
const none = () => {};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, none, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot1];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void T1; void along; void fallAt; void squishAt;
  return out;
};
export { FPS };
