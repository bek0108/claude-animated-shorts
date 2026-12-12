// Cast and effects of "Try Turning It", shot by shot: Tom (orange hi-vis) proud of his shiny square cover, the old boss
// (navy, white hard hat, grey moustache) arms crossed, the sewer worker down in the tunnel (yellow helmet, a torch),
// years later Tom as the boss and the nervous new kid; the sparkle, the light bulb, the torch glow far below, the impact
// on landing, "HEY!", the two blueprint diagrams (corner to corner vs side to side; a circle's equal widths).
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt,
  TOM_P, BOSS_P, TOM_B, SEWER_P, RHOLE, SHOP, DIAG, TUN_FLOOR, SHAFT_Y, LAND_T, coverAt, roundAt,
} from "./story";

// ---------------- outfits ----------------
const ORANGE = "#f47a1e", NAVY = "#2a4a80";
const TOM: Outfit = { jacket: ORANGE, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#6a4426", skin: SKINS[0] };
const TOM_OLD: Outfit = { jacket: NAVY, hivis: true, pants: "#3a4a5a", boots: "#4a3020", hat: "helmet", cap: "#f4f4f0", moustache: "#6a4426", skin: SKINS[0] };
const BOSS: Outfit = { jacket: NAVY, hivis: true, pants: "#4a4038", boots: "#3a2a1c", hat: "helmet", cap: "#f4f4f0", moustache: "#a8a8a8", skin: SKINS[1], build: "stout" };
const KID: Outfit = { jacket: ORANGE, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#1a1a1a", skin: SKINS[2] };
const SEWER: Outfit = { jacket: "#3a4a3a", hivis: true, pants: "#3a4a3a", boots: "#1e1e22", hat: "helmet", cap: "#f2c21b", skin: SKINS[3], moustache: "#2a1e16" };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };
const tom = W(1, TOM, "tom"), boss = W(2, BOSS, "boss"), tomOld = W(3, TOM_OLD, "tomOld"), kid = W(4, KID, "kid"), sewer = W(5, SEWER, "sewer");

const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, mirror = false) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"]) => (t > a && t < b && Math.sin(t * 22) > 0 ? open : base);
const ahead = (cam: CamInfo, d: number, rx: number, uy: number): V3 => {
  const r = cam.right, fx = r.z, fz = -r.x, n = Math.hypot(fx, fz) || 1;
  return [cam.pos.x + (fx / n) * d + r.x * rx, cam.pos.y + uy, cam.pos.z + (fz / n) * d + r.z * rx];
};

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const textDraw = (txt: string, col: string, size = 150) => (p: Pen) => { const g = p.g; g.font = `900 ${size}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = size * 0.16; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(txt, 400, 110); g.fillStyle = col; g.fillText(txt, 400, 110); };
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#ffffff"; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, r = k % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); };
const bulbDraw = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 110, 10, 128, 110, 128); gr.addColorStop(0, "rgba(255,240,150,0.9)"); gr.addColorStop(1, "rgba(255,220,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  p.ell(128, 110, 54, 58, "#fff3a0", 8); p.poly([[100, 160], [156, 160], [150, 205], [106, 205]], "#b8bec6", 8);
  for (const y of [175, 190]) p.stroke([[104, y], [152, y]], 4, "#7a828a");
  for (let k = 0; k < 7; k++) { const a = -2.6 + k * 0.35; p.stroke([[128 + Math.cos(a) * 74, 110 + Math.sin(a) * 74], [128 + Math.cos(a) * 100, 110 + Math.sin(a) * 100]], 9, "#ffd43b"); }
};
const glowDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, "rgba(255,250,210,1)"); gr.addColorStop(0.25, "rgba(255,230,150,0.8)"); gr.addColorStop(1, "rgba(255,210,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const beamDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 128, 512, 128); gr.addColorStop(0, "rgba(255,248,210,0.85)"); gr.addColorStop(1, "rgba(255,240,180,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 116); g.lineTo(512, 0); g.lineTo(512, 256); g.lineTo(0, 140); g.closePath(); g.fill(); };
const dustDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 5; k++) { const x = 50 + hh(sd, k) * 150, y = 80 + hh(sd, k + 5) * 80, r = 30 + hh(sd, k + 9) * 30; p.ell(x, y, r, r * 0.8, "rgba(170,160,140,0.85)", 4); } };
const heyDraw = (p: Pen) => {
  const pts: [number, number][] = []; for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.283, r = k % 2 ? 150 : 210; pts.push([256 + Math.cos(a) * r * 1.15, 200 + Math.sin(a) * r * 0.8]); }
  p.poly(pts, "#ffffff", 12);
  const g = p.g; g.font = `900 150px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 22; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText("HEY!", 256, 205); g.fillStyle = "#ff3a30"; g.fillText("HEY!", 256, 205);
};
/** the square diagram (800 x 800): the cover from above, the side line, the diagonal growing and glowing longer */
const squareDiag = (k: number, kd: number) => (p: Pen) => {
  const g = p.g, x0 = 200, y0 = 200, s = 400;
  g.fillStyle = "rgba(160,220,255,0.12)"; g.fillRect(x0, y0, s, s); g.strokeStyle = "#e8f4ff"; g.lineWidth = 10; g.strokeRect(x0, y0, s, s);
  g.setLineDash([18, 14]); g.strokeStyle = "rgba(232,244,255,0.5)"; g.lineWidth = 5; g.strokeRect(x0 + 14, y0 + 14, s - 28, s - 28); g.setLineDash([]);
  if (k > 0) { g.strokeStyle = "#141016"; g.lineWidth = 26; g.beginPath(); g.moveTo(x0, y0 + s + 60); g.lineTo(x0 + s * k, y0 + s + 60); g.stroke(); g.strokeStyle = "#3a9aff"; g.lineWidth = 14; g.stroke(); }
  if (kd > 0) { g.shadowColor = "#ffd43b"; g.shadowBlur = 40; g.strokeStyle = "#141016"; g.lineWidth = 28; g.beginPath(); g.moveTo(x0, y0 + s); g.lineTo(x0 + s * kd, y0 + s - s * kd); g.stroke(); g.strokeStyle = "#ffd43b"; g.lineWidth = 16; g.stroke(); g.shadowBlur = 0; }
};
/** the circle diagram (800 x 800): a circle, equal arrows all round, turning */
const circleDiag = (rot: number, k: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "rgba(160,220,255,0.12)"; g.beginPath(); g.arc(400, 400, 220, 0, 7); g.fill(); g.strokeStyle = "#e8f4ff"; g.lineWidth = 10; g.stroke();
  const n = Math.max(1, Math.round(8 * k));
  for (let i = 0; i < n; i++) { const a = rot + (i / 8) * Math.PI; const dx = Math.cos(a) * 220, dy = Math.sin(a) * 220; g.strokeStyle = "#141016"; g.lineWidth = 24; g.beginPath(); g.moveTo(400 - dx, 400 - dy); g.lineTo(400 + dx, 400 + dy); g.stroke(); g.strokeStyle = "#2fd06a"; g.lineWidth = 12; g.stroke(); for (const s of [-1, 1]) { const tx = 400 + s * dx, ty = 400 + s * dy, ux = s * Math.cos(a), uy = s * Math.sin(a); p.poly([[tx, ty], [tx - ux * 40 - uy * 22, ty - uy * 40 + ux * 22], [tx - ux * 40 + uy * 22, ty - uy * 40 - ux * 22]], "#2fd06a", 6); } }
};

// ---------------- the shots ----------------
const openPair = (out: Stage, cam: CamInfo, t: number, young: boolean, talkA = -1, talkB = -1) => {
  if (young) {
    actor(out, cam, tom, TOM_P, t, { prop: "hold", expr: "grin", look: -1, headTilt: q(6 * Math.sin(t * 2.2), 2), tilt: q(-3 + 2 * Math.sin(t * 1.6), 2) });
    actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: "stern", look: 1, headTilt: q(-6 + 3 * Math.sin(t * 1.3), 2) });
  } else {
    actor(out, cam, kid, TOM_P, t, { prop: "hold", expr: "nervous", look: -1, tilt: q(2 * Math.sin(t * 3), 2) });
    actor(out, cam, tomOld, BOSS_P, t, { gesture: "cross", expr: talk(t, talkA, talkB, "smile", "grin"), look: 1, headTilt: q(-6 + 3 * Math.sin(t * 1.3), 2) });
  }
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => { openPair(out, cam, t, true); const k = (t * 1.3) % 1; out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: TOM_P[0] - 0.62, y: 1.18, z: TOM_P[2] + 0.2, w: 0.22 * Math.sin(Math.PI * k), h: 0.22 * Math.sin(Math.PI * k), glow: 1.5, additive: true }); };
const shot2 = (cam: CamInfo, t: number, out: Stage) => { actor(out, cam, tom, TOM_P, t, { prop: "hold", expr: "laugh", look: 0, headTilt: q(8 * Math.sin(t * 3), 2) }); actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: "stern", look: 1 }); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: TOM_P[0] - 0.25, y: 1.25, z: TOM_P[2] + 0.3, w: 0.2, h: 0.2, glow: 1.5, additive: true, rot: t * 2 }); };
const shot3 = (cam: CamInfo, t: number, out: Stage) => { actor(out, cam, tom, [TOM_P[0] - 0.5, 0, TOM_P[2] + 0.6], t, { gesture: "point", gk: 0.5, expr: "neutral", look: -1 }, 1, true, true); };
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_P, t, { prop: "hold", expr: "grin", look: 0, headTilt: q(10 * Math.sin(t * 2), 2) });
  const k = pop(t, T0(4) + 0.2, 0.3); if (k > 0.01) out.fx.push({ key: "bulb", cw: 256, ch: 256, draw: bulbDraw, x: TOM_P[0], y: 2.25 + 0.03 * Math.sin(t * 5), z: TOM_P[2], w: 0.5 * k, h: 0.5 * k, glow: 1.2 });
};
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, [SHOP[0] + 1.9, 0, SHOP[2] + 0.6], t, { gesture: "point", gk: q(0.5 + 0.3 * Math.sin(t * 4), 6), expr: "grin", look: -1 }, 1, true, true);
  for (let j = 0; j < 4; j++) { const k = ((t * 1.1 + j * 0.27) % 1); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: SHOP[0] - 1 + j * 0.65, y: 0.7 + hh(j, 1) * 0.3, z: SHOP[2] - 0.3 + hh(j, 2) * 0.6, w: 0.25 * Math.sin(Math.PI * k), h: 0.25 * Math.sin(Math.PI * k), glow: 1.5, additive: true }); }
};
const shot6 = (cam: CamInfo, t: number, out: Stage) => { actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: "stern", look: 1, headTilt: q(-10 + 2 * Math.sin(t * 2), 2) }); actor(out, cam, tom, TOM_P, t, { prop: "hold", expr: "grin", look: -1 }); };
const shot7 = (cam: CamInfo, t: number, out: Stage) => { actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: talk(t, wt(2, "try") - 0.02, wt(2, "it", 0, true), "stern", "shock"), look: 0.4, headTilt: q(-12 + 2 * Math.sin(t * 2), 2) }); };
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_P, t, { prop: "hold", expr: t < T0(8) + 0.9 ? "laugh" : "grin", look: -1, headTilt: q(t < T0(8) + 0.9 ? 10 * Math.sin(t * 12) : 4, 2) });
  actor(out, cam, boss, BOSS_P, t, { gesture: "cross", expr: "stern", look: 1 });
};
// 9 / 13: the torch glow far down the shaft
const glowBelow = (out: Stage, t: number, s = 1) => out.fx.push({ key: "glow", cw: 256, ch: 256, draw: glowDraw, x: 0.6, y: TUN_FLOOR + 1.4, z: 0.3, w: 1.6 * s * (0.9 + 0.1 * Math.sin(t * 7)), h: 1.6 * s * (0.9 + 0.1 * Math.sin(t * 7)), glow: 1.6, additive: true, soft: true });
const shot9 = (_cam: CamInfo, t: number, out: Stage) => glowBelow(out, t);
const shot10 = (cam: CamInfo, t: number, out: Stage) => actor(out, cam, tom, TOM_B, t, { prop: "hold", expr: "smile", look: -1, tilt: q(-6, 2) });
const shot11 = (cam: CamInfo, t: number, out: Stage) => actor(out, cam, tom, TOM_B, t, { prop: "hold", expr: t > T0(11) + 0.6 ? "shock" : "nervous", look: -1, tilt: q(-10, 2) });
const shot12 = (_cam: CamInfo, t: number, out: Stage) => {
  const [dx, dy, dz] = DIAG, k = smooth((t - T0(12) - 0.2) / 0.7), kd = smooth((t - wt(4, "corner", 1) + 0.6) / 0.8);
  out.fx.push({ key: `sqd${q(k, 10)}_${q(kd, 12)}`, cw: 800, ch: 800, draw: squareDiag(q(k, 10), q(kd, 12)), x: dx, y: dy, z: dz, w: 9, h: 9 });
};
const shot13 = (_cam: CamInfo, t: number, out: Stage) => glowBelow(out, t, 1.3);
const torch = (out: Stage, t: number, p: V3, aim: number) => out.fx.push({ key: "beam", cw: 512, ch: 256, draw: beamDraw, x: p[0] - 0.5, y: p[1] + 1.15, z: p[2] + 0.05, w: 1.8, h: 0.9, rot: aim + 0.05 * Math.sin(t * 3), glow: 1.4, additive: true, soft: true });
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const d = t - LAND_T;
  actor(out, cam, sewer, SEWER_P, t, d < 0 ? { prop: "lantern", expr: "neutral", look: -1 } : { gesture: "up", gk: 0.9, expr: "shock", look: -1, tilt: q(4, 2) }, 1, true);
  torch(out, t, SEWER_P, d < 0 ? 3.0 : 2.4);
  if (d > 0 && d < 0.8) for (let j = 0; j < 5; j++) out.fx.push({ key: "dust" + (j % 3), cw: 256, ch: 256, draw: dustDraw(j % 3), x: -0.25 + (j - 2) * 0.25 * (1 + d * 2), y: TUN_FLOOR + 0.2 + d * 0.6, z: 0.3, w: 0.4 + d, h: 0.3 + d * 0.7, soft: true });
  void SHAFT_Y;
};
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, sewer, SEWER_P, t, { gesture: "point", gk: q(0.6 + 0.3 * Math.sin(t * 10), 6), expr: "stern", look: 0, headTilt: q(-12 + 5 * Math.sin(t * 9), 2), tilt: q(4 * Math.sin(t * 9), 2) }, 1, true, true);
  const k = pop(t, wt(5, "hey") - 0.05, 0.2); if (k > 0.01) { const P = ahead(cam, 1.7, -0.12, 0.22); out.fx.push({ key: "hey", cw: 512, ch: 400, draw: heyDraw, x: P[0], y: P[1], z: P[2], w: 0.8 * k, h: 0.62 * k }); }
};
const shot16 = (_cam: CamInfo, t: number, out: Stage) => {
  const [dx, dy, dz] = DIAG, k = smooth((t - T0(16) - 0.3) / 1.4), rot = (t - T0(16)) * 0.6;
  out.fx.push({ key: `cird${q(rot % Math.PI, 30)}_${q(k, 8)}`, cw: 800, ch: 800, draw: circleDiag(q(rot % Math.PI, 30), q(k, 8)), x: dx, y: dy, z: dz, w: 9, h: 9 });
};
const shot17 = (cam: CamInfo, t: number, out: Stage) => { actor(out, cam, boss, [RHOLE[0] + 0.85, 0, RHOLE[2] + 0.35], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 4), 6), expr: "grin", look: -1 }); actor(out, cam, tom, [RHOLE[0] - 0.9, 0, RHOLE[2] + 0.6], t, { expr: "shock", look: 1, gesture: "shrug", gk: 0.4 }, 1, true, true); };
const shot18 = (cam: CamInfo, t: number, out: Stage) => { const p = roundAt(18, t).pos; actor(out, cam, boss, [p[0] + 0.55, 0, p[2] + 0.25], t, { mode: "stroll", phase: q((t * 1.8) % 1, 24), gesture: "row", gk: 0.6, expr: "grin", look: -1 }); };
const shot19 = (cam: CamInfo, t: number, out: Stage) => { const p = roundAt(19, t).pos, u = t - T0(19); actor(out, cam, boss, [Math.max(RHOLE[0] + 0.7, p[0] + 0.55), 0, RHOLE[2] + 0.45], t, u < 1.0 ? { mode: "stroll", phase: q((t * 1.8) % 1, 24), gesture: "row", gk: 0.6, expr: "grin", look: -1 } : { gesture: "thumb", expr: "smile", look: 1 }); actor(out, cam, tom, [RHOLE[0] - 1.0, 0, RHOLE[2] + 0.9], t, { expr: u > 1.5 ? "relief_open" : "nervous", look: 1 }, 1, true, true); };
const shot20 = (cam: CamInfo, t: number, out: Stage) => openPair(out, cam, t, false);
const shot21 = (cam: CamInfo, t: number, out: Stage) => openPair(out, cam, t, false, wt(7, "try") - 0.02, wt(7, "it", 0, true));
const none = () => {};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void T1; void coverAt; void none;
  return out;
};
export { FPS };
