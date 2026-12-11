// Cast and effects of "The Giant Ball Inside Taipei 101", shot by shot: visitors at the rail beside the golden ball,
// green-faced office workers clutching their desks as the floor sways, engineers in hard hats guiding the ball down,
// holding their breath in the typhoon and cheering when it passes; lightning, the height ruler, the floor bracket,
// the cutaway diagram (building leans one way, ball swings the other), the sway meter, the wind gauge.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight } from "./cards";
import { fxSmoke } from "./fx";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, alias, SHOTS, BALL_Y, WALK_Y, OFFICE, DIAG, ballAt, rulerAt, diagLean, diagSwing, meterAt, windAt, CHEER_T, FLASHES, wt,
} from "./story";

// ---------------- outfits ----------------
const GREEN_SKIN = "#b8d890";
const WORKER = (v: number, sick = true): Outfit => ({ jacket: ["#f4f4f0", "#3a4a6a", "#c8d8e8", "#6a4a5a", "#f0e0c8"][v % 5], pants: ["#2e2e38", "#3a3e48", "#4a4038"][v % 3], boots: "#1a1820",
  hat: ["hair", "hair", "bald", "hair", "hair"][v % 5], hair: ["#1a1a1a", "#3a2a20", "#8a6a3a", "#2a2018"][v % 4], skin: sick ? GREEN_SKIN : SKINS[v % 4], glasses: v % 3 === 1, dress: v % 4 === 3 ? "#7a8ac8" : undefined, buttons: "#c8ccd2" });
const ENGINEER = (v: number): Outfit => ({ jacket: "#f07a1b", pants: "#3a4a6a", boots: "#3a2e22", hat: "helmet", cap: ["#f2c21b", "#f4f4f0", "#f2c21b"][v % 3], skin: SKINS[(v + 1) % 4], buttons: "#d8dce0", glasses: v === 1, moustache: v === 2 ? "#2a1e16" : undefined });
const VISITOR = (v: number): Outfit => ({ jacket: ["#d8323a", "#3a8ae0", "#f2c21b", "#3ab86a"][v % 4], pants: ["#2e2e38", "#4a5a7a"][v % 2], boots: "#2a2420", hat: ["hair", "cap", "hair", "hair"][v % 4], hair: ["#1a1a1a", "#3a2a20", "#8a6a3a"][v % 3], cap: "#2a2a30", skin: SKINS[v % 4], dress: v % 3 === 2 ? "#e07a9a" : undefined });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, mirror = false) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const textDraw = (txt: string, col: string, size = 150) => (p: Pen) => { const g = p.g; g.font = `900 ${size}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = size * 0.16; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(txt, 400, 110); g.fillStyle = col; g.fillText(txt, 400, 110); };
/** a forked lightning bolt (256 x 768), seed picks the shape */
const boltDraw = (sd: number) => (p: Pen) => {
  const g = p.g, pts: [number, number][] = [[128 + (hh(sd, 1) - 0.5) * 60, 0]];
  for (let k = 1; k <= 10; k++) pts.push([pts[k - 1][0] + (hh(sd + k, 2) - 0.5) * 70, k * 76]);
  const line = (w: number, col: string, ps: [number, number][]) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "miter"; g.beginPath(); ps.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  line(30, "rgba(150,190,255,0.35)", pts); line(12, "#d8e8ff", pts); line(5, "#ffffff", pts);
  const br = pts.slice(4, 8).map(([x, y], i) => [x + (i + 1) * 22 * (hh(sd, 9) < 0.5 ? -1 : 1), y + i * 10] as [number, number]); br.unshift(pts[4]); line(7, "#d8e8ff", br); line(3, "#ffffff", br);
};
/** the queasy swirl over a seasick head */
const dizzyDraw = (p: Pen) => { const g = p.g; g.strokeStyle = "#3fae3a"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); for (let a = 0; a < Math.PI * 4; a += 0.2) { const r = 8 + a * 7; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r * 0.55; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
const sweatDraw = (p: Pen) => { p.poly([[40, 8], [60, 52], [40, 76], [20, 52]], "#8fd0ff", 5); p.ell(34, 46, 5, 9, "#e6f6ff", 0); };
const confettiDraw = (k: number) => (p: Pen) => p.poly([[10, 20], [54, 10], [58, 30], [14, 40]], ["#e8323a", "#ffd43b", "#3a8ae0", "#3ab86a", "#ffffff"][k % 5], 3);
/** the height ruler beside the tower: a tall tick bar filling up to k, the metres count beside (256 x 1024) */
const rulerDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "rgba(20,16,22,0.85)"; g.fillRect(100, 0, 56, 1024);
  const h = 1024 * k; g.fillStyle = "#ffd43b"; g.fillRect(108, 1024 - h, 40, h);
  g.fillStyle = "#ffffff"; for (let y = 1024; y > 0; y -= 51.2) g.fillRect(100, y - 3, y % 204.8 < 52 ? 80 : 66, 6);
};
/** the bracket marking floors 87-92 with its label (512 x 512) */
const bracketDraw = (p: Pen) => {
  const g = p.g; g.strokeStyle = "#141016"; g.lineWidth = 22; g.lineJoin = "round"; g.beginPath(); g.moveTo(180, 120); g.lineTo(130, 120); g.lineTo(130, 392); g.lineTo(180, 392); g.stroke();
  g.strokeStyle = "#ffd43b"; g.lineWidth = 12; g.stroke();
  g.font = `900 72px ${MONT}`; g.textAlign = "right"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "#141016"; g.fillStyle = "#ffffff";
  for (const [txt, y] of [["92", 120], ["87", 392]] as const) { g.strokeText(txt, 112, y); g.fillText(txt, 112, y); }
};
/** the cutaway diagram (800 x 1400): the tower's outline in white on the blueprint, leaning `lean` deg about its base,
 *  the ball hanging inside near the top swinging `swing` deg from vertical (relative to the tower), arrows */
const diagDraw = (lean: number, swing: number, arrows: number) => (p: Pen) => {
  const g = p.g, bx = 400, by = 1330;
  g.save(); g.translate(bx, by); g.rotate((lean * Math.PI) / 180);
  // the tower: tapering base, 8 flared segments, the top, the spire (white lines, translucent fill)
  const seg = (y0: number, y1: number, a: number, b: number) => { g.beginPath(); g.moveTo(-a, -y0); g.lineTo(a, -y0); g.lineTo(b, -y1); g.lineTo(-b, -y1); g.closePath(); g.fillStyle = "rgba(160,220,255,0.12)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#e8f4ff"; g.stroke(); };
  seg(0, 220, 120, 96);
  for (let k = 0; k < 8; k++) seg(220 + k * 100, 320 + k * 100, 82, 96);
  seg(1020, 1110, 66, 56); seg(1110, 1160, 44, 34);
  g.lineWidth = 8; g.strokeStyle = "#e8f4ff"; g.beginPath(); g.moveTo(0, -1160); g.lineTo(0, -1290); g.stroke();
  // the ball on its cables, swinging
  const px = 0, py = -1045, L = 90, a = (swing * Math.PI) / 180, cx = px + Math.sin(a) * L, cy = py + Math.cos(a) * L;
  g.lineWidth = 5; g.strokeStyle = "#c8d4e0"; for (const dx of [-14, 14]) { g.beginPath(); g.moveTo(px + dx, py); g.lineTo(cx + dx * 0.6, cy - 24); g.stroke(); }
  const gr = g.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, 34); gr.addColorStop(0, "#fff1b0"); gr.addColorStop(1, "#d89a24"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = "#141016"; g.stroke();
  g.restore();
  // the arrows: red (building, right) and blue (ball, left)
  const arrow = (x: number, y: number, dir: number, col: string, k: number) => { if (k <= 0.01) return; const L2 = 170 * k; g.save(); g.translate(x, y); g.scale(dir, 1); g.fillStyle = col; g.strokeStyle = "#141016"; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(0, -22); g.lineTo(L2 - 50, -22); g.lineTo(L2 - 50, -50); g.lineTo(L2, 0); g.lineTo(L2 - 50, 50); g.lineTo(L2 - 50, 22); g.lineTo(0, 22); g.closePath(); g.stroke(); g.fill(); g.restore(); };
  arrow(470, 560, 1, "#ff4a3a", clamp01(arrows));
  arrow(330, 360, -1, "#3a9aff", clamp01(arrows - 1));
};
/** the sway meter (800 x 900): two bars, BEFORE and WITH THE BALL, the second shrinking to `k` */
const meterDraw = (k: number) => (p: Pen) => {
  const g = p.g, base = 800, H = 600;
  const bar = (x: number, h: number, col: string, lab: string) => { g.fillStyle = col; g.strokeStyle = "#141016"; g.lineWidth = 10; g.beginPath(); g.rect(x, base - h, 200, h); g.fill(); g.stroke(); g.font = `900 46px ${MONT}`; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = "#141016"; g.fillStyle = "#ffffff"; g.strokeText(lab, x + 100, base + 60); g.fillText(lab, x + 100, base + 60); };
  bar(150, H, "#ff4a3a", "NO BALL"); bar(450, H * k, "#3ab86a", "BALL");
  g.font = `900 64px ${MONT}`; g.textAlign = "center"; g.lineWidth = 12; g.strokeStyle = "#141016"; g.fillStyle = "#ffffff"; g.strokeText("SWAY", 400, 110); g.fillText("SWAY", 400, 110);
  if (k < 0.99) { g.fillStyle = "#ffd43b"; g.strokeText(`-${Math.round((1 - k) * 100)}%`, 550, base - H * k - 50); g.fillText(`-${Math.round((1 - k) * 100)}%`, 550, base - H * k - 50); }
};

// ---------------- shots ----------------
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  // visitors on the walkway (seen after the fly-in)
  for (let k = 0; k < 4; k++) { const a = 0.55 + k * 0.32, x = Math.cos(a) * 7.2, z = Math.sin(a) * 7.2; actor(out, cam, W(10 + k, VISITOR(k), "vis" + k), [x, WALK_Y, z], t, { expr: k % 2 ? "shock" : "smile", look: -0.5, gesture: k === 1 ? "point" : undefined }, 1, true, k % 2 === 1); }
};
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 3; k++) { const a = 0.6 + k * 0.28, x = Math.cos(a) * 7.0, z = Math.sin(a) * 7.0; actor(out, cam, W(10 + k, VISITOR(k), "vis" + k), [x, WALK_Y, z], t, { expr: k === 1 ? "shock" : "grin", look: -1, gesture: k === 0 ? "point" : undefined }, 1, true, k % 2 === 1); }
};
const lightning = (out: Stage, t: number, x: number, y: number, z: number, scale: number) => {
  FLASHES.forEach((ft, i) => { const d = t - ft; if (d < 0 || d > 0.22) return; out.fx.push({ key: "bolt" + (i % 3), cw: 256, ch: 768, draw: boltDraw(i % 3), x: x + (hh(i, 3) - 0.5) * scale * 0.8, y, z, w: scale * 0.33, h: scale, glow: 2.4 }); });
};
const shot4 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = rulerAt(t);
  out.fx.push({ key: `ruler${q(k, 30)}`, cw: 256, ch: 1024, draw: rulerDraw(q(k, 30)), x: -70, y: 254, z: 30, w: 127, h: 508 });
  out.fx.push({ key: `m${Math.round(508 * k / 4)}`, cw: 800, ch: 220, draw: textDraw(`${Math.round(508 * k)} m`, "#ffd43b", 150), x: -110, y: 40 + 340 * k, z: 30, w: 170, h: 47 });
};
const shot5 = (_cam: CamInfo, t: number, out: Stage) => lightning(out, t, -120, 520, -300, 520);
const shot6 = (_cam: CamInfo, t: number, out: Stage) => {
  for (let j = 0; j < 8; j++) { const v = ((t * 0.7 + j / 8) % 1); out.fx.push({ key: `dust${j % 4}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, (j % 4) + 12, 0.45 * (1 - v)), x: -40 + hh(j, 1) * 80, y: 2 + 10 * v, z: 70 + hh(j, 2) * 40, w: 14 + 20 * v, h: 10 + 14 * v, soft: true }); }
};
const shot7 = (_cam: CamInfo, t: number, out: Stage) => lightning(out, t, 160, 560, -260, 560);
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const [ox, , oz] = OFFICE;
  [[-1.0, 0.2], [1.1, 0.2], [-0.85, 2.4], [0.95, 2.4], [-4.6, 0.2]].forEach(([x, z], i) => {
    const wob = Math.sin(t * 1.6 + i);
    actor(out, cam, W(20 + i, WORKER(i), "work" + i), [ox + x, 0, oz + z], t, { gesture: "row", gk: q(0.6 + 0.2 * wob, 6), expr: i % 2 ? "pained" : "nervous", tilt: q(8 * wob, 2), headTilt: q(10 * Math.sin(t * 1.6 + i + 1), 2) }, 1);
    out.fx.push({ key: "dizzy", cw: 128, ch: 128, draw: dizzyDraw, x: ox + x, y: 1.95 + 0.04 * Math.sin(t * 5 + i), z: oz + z + 0.1, w: 0.32, h: 0.32, rot: t * 3 + i });
  });
  // a coffee cup sliding along a desk, papers fluttering down
  const u = 0.5 + 0.5 * Math.sin(t * 1.6); out.fx.push({ key: "cup", cw: 128, ch: 128, draw: (p) => { p.poly([[40, 30], [88, 30], [82, 100], [46, 100]], "#f4f0e8", 6); p.ell(64, 32, 24, 7, "#6a3a1a", 4); p.stroke([[88, 50], [104, 58], [86, 80]], 8); }, x: ox + 0.8 + 0.9 * (u - 0.5), y: 0.86, z: oz - 0.2, w: 0.16, h: 0.16 });
  for (let j = 0; j < 4; j++) { const v = ((t * 0.5 + j / 4) % 1); out.fx.push({ key: "paper", cw: 128, ch: 160, draw: (p) => p.poly([[30, 20], [98, 26], [94, 140], [26, 134]], "#fbfaf6", 4), x: ox - 2.5 + j * 1.6, y: 2.4 - 2.2 * v, z: oz + 0.6, w: 0.18, h: 0.22, rot: v * 6 + j }); }
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  [[-0.6, 0], [0.5, 1], [1.6, 2]].forEach(([da, v], i) => { const a = 0.75 + da * 0.3, x = Math.cos(a) * 7.4, z = Math.sin(a) * 7.4; actor(out, cam, W(30 + i, ENGINEER(v), "eng" + v), [x, WALK_Y, z], t, { gesture: i === 1 ? "up" : "point", gk: q(Math.sin(t * 3), 6) * 0.3, expr: "stern", look: -1 }, 1, true, i === 2); });
};
const shot10 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = pop(t, T0(10) + 0.3, 0.3);
  // the camera looks from (150, 230): the bracket stands just off the tower's left edge, a lit band marks the floors
  if (k > 0.01) out.fx.push({ key: "bracket2", cw: 512, ch: 512, draw: bracketDraw, x: 6.55, y: BALL_Y, z: 31.5, w: 36 * k, h: 36 * k });
  const kb = smooth((t - T0(10) - 0.15) / 0.4);
  if (kb > 0.01) out.fx.push({ key: "floorBand", cw: 512, ch: 128, draw: (p) => { const g = p.g, gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,210,90,0)"); gr.addColorStop(0.2, "rgba(255,214,96,0.85)"); gr.addColorStop(0.8, "rgba(255,214,96,0.85)"); gr.addColorStop(1, "rgba(255,210,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128); }, x: 16.4, y: BALL_Y, z: 25.1, w: 56 * kb, h: 22, glow: 0.8, additive: true, soft: true });
};
const diagram = (_cam: CamInfo, t: number, out: Stage, id: number) => {
  const [dx, , dz] = DIAG, lean = diagLean(t), swing = diagSwing(t);
  const arrows = id === 11 ? 2 * smooth((t - T0(11) - 0.3) / 0.6) * 0.5 : id === 12 ? 1 + smooth((t - T0(12) - 0.2) / 0.6) : id === 13 ? 2 : id === 14 ? 2 * (1 - smooth((t - T0(14)) / 1.2)) : 0;
  out.fx.push({ key: `diag${q(lean, 40)}_${q(swing, 60)}_${q(arrows, 10)}`, cw: 800, ch: 1400, draw: diagDraw(q(lean, 40), q(swing, 60), q(arrows, 10)), x: dx, y: DIAG[1] - 1.0, z: dz, w: 10, h: 17.5 });
  if (id === 14 && t > T0(14) + 0.8) { const k2 = pop(t, T0(14) + 0.8, 0.3); out.fx.push({ key: "steady", cw: 800, ch: 220, draw: textDraw("STEADY", "#3ab86a", 130), x: dx, y: DIAG[1] - 6.2, z: dz + 0.5, w: 7.2 * k2, h: 2.0 * k2 }); }
};
const shot15 = (_cam: CamInfo, t: number, out: Stage) => { const [dx, , dz] = DIAG, k = meterAt(t); out.fx.push({ key: `meter${q(k, 40)}`, cw: 800, ch: 900, draw: meterDraw(q(k, 40)), x: dx, y: DIAG[1] + 0.9, z: dz, w: 6.75, h: 7.6 }); };
const shot16 = (_cam: CamInfo, t: number, out: Stage) => lightning(out, t, -80, 520, -320, 560);
const shot17 = (_cam: CamInfo, t: number, out: Stage) => {
  lightning(out, t, 40, 420, -200, 300);
  const n = windAt(t); out.fx.push({ key: `wind${n}`, cw: 800, ch: 220, draw: textDraw(`${n} MPH`, n >= 100 ? "#ff4a3a" : "#ffffff", 140), x: 44, y: 343, z: 82, w: 14, h: 3.9 });
};
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const b = ballAt(18, t), k = Math.abs(b);
  void k;
  for (let j = 0; j < 3; j++) { const ang = 0.55 + j * 0.25; actor(out, cam, W(30 + j, ENGINEER(j), "eng" + j), [Math.cos(ang) * 7.4, WALK_Y, Math.sin(ang) * 7.4], t, { expr: "shock", look: b > 0 ? 1 : -1 }, 1); }
};
const engineers = (out: Stage, cam: CamInfo, t: number, cheer: boolean) => {
  [-1.3, -0.1, 1.1].forEach((x, i) => {
    actor(out, cam, W(30 + i, ENGINEER(i), "eng" + i), [x, WALK_Y, 11 - 0.3 * Math.abs(x)], t, cheer ? { gesture: "up", gk: q(Math.sin(t * 10 + i), 8), expr: "laugh" } : { expr: "nervous", look: ballAt(19, t) > 0 ? 1 : -1, tilt: q(7 * ballAt(19, t - 0.15 * i), 2), headTilt: q(9 * Math.sin(t * 2.2 + i), 2), gesture: i === 1 ? "row" : undefined, gk: q(0.5 + 0.3 * Math.sin(t * 4.4), 6) }, 1);
    if (!cheer) out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: x + 0.22, y: WALK_Y + 1.55 - 0.15 * ((t * 1.2 + i * 0.3) % 1), z: 11.1, w: 0.07, h: 0.075 });
  });
};
const shot19 = (cam: CamInfo, t: number, out: Stage) => engineers(out, cam, t, false);
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  if (t < T0(20) + 1.2) return;
  engineers(out, cam, t, t > CHEER_T);
  if (t > CHEER_T) for (let j = 0; j < 22; j++) { const u = clamp01((t - CHEER_T) / 2.0), x = -2 + hh(j, 1) * 4, y = WALK_Y + 3.0 - 2.8 * u * (0.7 + 0.6 * hh(j, 2)); if (y > WALK_Y + 0.1) out.fx.push({ key: "conf" + (j % 5), cw: 64, ch: 50, draw: confettiDraw(j % 5), x, y, z: 11.3 + hh(j, 3) * 0.8, w: 0.08, h: 0.06, rot: t * (4 + hh(j, 4) * 6) + j }); }
};
const none = () => {};

const SHOTS_FN = [shot1, shot2, none, shot4, shot5, shot6, shot7, shot8, shot9, shot10, diagram, diagram, diagram, diagram, shot15, shot16, shot17, shot18, shot19, shot20, none, none];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const al = alias(id);
  setLight(SHOTS[al.id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[al.id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, al.id);
  void FPS; void T1; void wt;
  return out;
};
export { FPS };
