// Cast and effects of "The Medic Who Never Carried a Gun", shot by shot. Everybody moves: riflemen fire from behind the
// rocks (muzzle flashes, tracers), shells burst (fireballs, smoke, dirt), Doss runs out and drags a wounded man back,
// the camp laughs and points (COWARD floats over him), men climb and scramble down the cargo nets, the wounded lie in the
// smoke, Doss drags them to the edge, ties the rope, lowers them, the men below catch them, the count climbs to 75,
// the President hangs the medal round his neck and the men who mocked him clap.
// Characters are lit camera-facing cards (cards.ts); a man lying down is the same card rolled onto its side.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, findSun, SUN, setLight } from "./cards";
import { fxSmoke, fxFlame } from "./fx";
import {
  FPS, V3, smooth, clamp01, hh, along, Path, T0, T1, alias, SHOTS, ROCKS, NETS_X, CLIFF_H, BASE_Y, CAMP, LAWN, DOSS_PATH, WOUNDED0, GRAB_T,
  REFUSE_T, MEDIC_T, COWARD_T, climbY, downY, faceZ, drag2Z, DRAG2_T0, knotAt, lowerY, countAt, MEDAL_T, CLAP_T, dossAt, FREEZE_ID, FREEZE_T,
} from "./story";

// ---------------- outfits ----------------
const OLIVE = "#6f7050", OLIVE2 = "#5e5e44";
const DOSS = (o: { cap?: boolean; dirty?: boolean; medal?: boolean } = {}): Outfit => ({ jacket: OLIVE, pants: OLIVE2, boots: "#3a2e22", hat: o.cap ? "cap" : "helmet", cap: o.cap ? "#6a6a48" : "#5c6340", medic: !o.cap,
  skin: SKINS[0], buttons: "#3a3a2a", soot: o.dirty, medal: o.medal, belt: "#5a4a32" });
const SOLDIER = (v: number, rifle = true): Outfit => ({ jacket: [OLIVE, "#666a48", "#727456"][v % 3], pants: [OLIVE2, "#5a5a40"][v % 2], boots: "#3a2e22", hat: "helmet", cap: ["#5c6340", "#545a3a", "#62683f"][v % 3],
  skin: SKINS[v % 4], rifle, moustache: v % 4 === 1 ? "#3a2a1e" : undefined, belt: "#5a4a32" });
const WOUNDED = (v: number): Outfit => ({ ...SOLDIER(v, false), soot: true, bandage: v % 2 === 0 });
const RECRUIT = (v: number): Outfit => ({ jacket: [OLIVE, "#666a48", "#727456", "#6a6c4c"][v % 4], pants: OLIVE2, boots: "#3a2e22", hat: "cap", cap: "#6a6a48", skin: SKINS[(v + 1) % 4], belt: "#5a4a32", moustache: v % 3 === 2 ? "#3a2a1e" : undefined });
const SARGE: Outfit = { jacket: "#a89468", pants: "#8a7a54", boots: "#3a2e22", hat: "fedora", cap: "#8a6a44", skin: SKINS[1], rifle: true, moustache: "#2a1e16", belt: "#5a4a32" };
const TRUMAN: Outfit = { jacket: "#4a4e58", pants: "#42464f", boots: "#1a1820", hat: "hair", hair: "#cfccc4", skin: SKINS[0], glasses: true, buttons: "#c8ccd2" };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; stride?: number };
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, y: number, live: (t: number, moving: boolean) => Live, scale = 1) => {
  const a = along(path, t), L = live(t, a.moving);
  const stride = L.stride ?? 0.72, blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, a.x, a.z, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60), expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, a.x, y, a.z, v, { mode: "stroll", phase: ph, expr, blink, ...L.fo }, { mode: "march", phase: ph, expr, blink, stomp: 0.5, stride: stride * Math.max(0.35, v.fs) }, scale));
  } else {
    out.places.push(person(cam, who, a.x, y + 0.012 * Math.max(0, Math.sin(t * 2.6 + who.i)), a.z, front,
      { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(2.2 * Math.sin(t * 1.3 + who.i), 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), ...L.fo }, {}, scale));
  }
  blob(out, a.x, y + 0.01, a.z, scale);
  return a;
};
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, mirror = false) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
/** a man lying on the ground: the standing card rolled onto its side (head toward -x when roll > 0) */
const lying = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, t: number, fo: FrontOpts, roll = Math.PI / 2, scale = 1) => {
  const pl = person(cam, who, x, y, z, front, { mode: "stand", blink: lidAt(t, who.i), expr: "pained", ...fo }, {}, scale);
  pl.roll = roll; out.places.push(pl);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const pulse = (t: number, per: number, ph = 0) => { const u = ((t + ph) % per) / per; return u < 0.18 ? 1 - u / 0.18 : 0; };

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const flashDraw = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 120); gr.addColorStop(0, "rgba(255,255,230,1)"); gr.addColorStop(0.3, "rgba(255,220,90,0.9)"); gr.addColorStop(1, "rgba(255,150,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const pts: [number, number][] = []; for (let k = 0; k < 16; k++) { const r = k % 2 ? 26 : 110 - 30 * (k % 4 === 0 ? 1 : 0), a = (k / 16) * Math.PI * 2; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } p.poly(pts, "#fff3b0", 0);
};
const dirtDraw = (sd: number, k: number) => (p: Pen) => {
  const g = p.g;
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (hh(i, sd) - 0.5) * 1.6, d = 40 + 90 * k * (0.5 + hh(i, sd + 1)); g.fillStyle = i % 3 ? "#6a5440" : "#8a7258"; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 200 + Math.sin(a) * d, 8 + 6 * hh(i, sd + 2), 6 + 5 * hh(i, sd + 3), a, 0, 7); g.fill(); }
  const gr = g.createRadialGradient(128, 190, 10, 128, 170, 120); gr.addColorStop(0, `rgba(150,124,96,${(0.85 * (1 - k)).toFixed(2)})`); gr.addColorStop(1, "rgba(150,124,96,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const tracerDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 16, 512, 16); gr.addColorStop(0, "rgba(255,200,80,0)"); gr.addColorStop(0.8, "rgba(255,230,140,0.9)"); gr.addColorStop(1, "rgba(255,255,230,1)"); g.fillStyle = gr; g.fillRect(0, 12, 512, 8); };
const textDraw = (txt: string, col: string, size = 150) => (p: Pen) => { const g = p.g; g.font = `900 ${size}px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = size * 0.16; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText(txt, 400, 110); g.fillStyle = col; g.fillText(txt, 400, 110); };
const sweatDraw = (p: Pen) => { p.poly([[40, 8], [60, 52], [40, 76], [20, 52]], "#8fd0ff", 5); p.ell(34, 46, 5, 9, "#e6f6ff", 0); };
const noDraw = (p: Pen) => { const g = p.g; g.strokeStyle = "#e0302a"; g.lineWidth = 26; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); g.beginPath(); g.moveTo(58, 58); g.lineTo(198, 198); g.stroke(); };
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#fff8d8"; g.beginPath(); g.moveTo(64, 0); g.quadraticCurveTo(70, 58, 128, 64); g.quadraticCurveTo(70, 70, 64, 128); g.quadraticCurveTo(58, 70, 0, 64); g.quadraticCurveTo(58, 58, 64, 0); g.fill(); };
/** the knot close-up: two hands working a rope round a chest, the loop pulled tight as k goes 0..1 (512 x 512) */
const knotDraw = (k: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[0, 300], [512, 280], [512, 512], [0, 512]], "#6f7050", 6);                         // the wounded man's chest
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 300); g.lineTo(256, 512); g.stroke();
  for (let i = 0; i < 4; i++) p.ell(256, 340 + i * 44, 7, 7, "#3a3a2a", 2);
  const rope = (pts: [number, number][], w = 20) => { p.stroke(pts, w + 8, "#141016"); p.stroke(pts, w, "#d8c49a"); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; for (let s = 0.2; s < 1; s += 0.25) p.stroke([[a + (c - a) * s - 4, b + (d - b) * s - 5], [a + (c - a) * s + 4, b + (d - b) * s + 5]], 2.5, "#a8946a"); } };
  rope([[0, 330 + 10 * k], [180, 318 + 20 * k], [330, 318 + 20 * k], [512, 330 + 10 * k]]);  // round the chest
  const lx = 256, ly = 300 - 40 * (1 - k), r = 46 - 18 * k;                                     // the loop over the knot, tightening
  rope([[lx - r, ly + 10], [lx - r * 0.8, ly - r], [lx + r * 0.8, ly - r], [lx + r, ly + 10], [lx + 10, ly + 26]]);
  rope([[lx + 10, ly + 26], [lx + 60, 120 - 60 * k], [lx + 90, -20]]);                         // the standing part up to the anchor
  const hand = (x: number, y: number, a: number) => { p.ell(x, y, 46, 36, "#f0c8a0", 6, 0, 360, a); for (let i = 0; i < 3; i++) p.stroke([[x - 20 + i * 16, y - 20], [x - 24 + i * 16, y - 44]], 14, "#141016"); for (let i = 0; i < 3; i++) p.stroke([[x - 20 + i * 16, y - 20], [x - 24 + i * 16, y - 44]], 8, "#f0c8a0"); };
  hand(lx - 90 - 30 * k, ly + 40 - 20 * k, -20); hand(lx + 110 + 30 * k, ly + 10 - 40 * k, 25);
};
/** an explosion: a fireball + a dark smoke cloud, k = 0..1 */
const boom = (out: Stage, x: number, y: number, z: number, t: number, t0: number, size: number, seed: number) => {
  const k = (t - t0) / 1.4;
  if (k < 0 || k > 1) return;
  const fk = clamp01(1 - k * 3);
  if (fk > 0) out.fx.push({ key: `fire${seed % 3}_${q(k * 3, 6)}`, cw: 256, ch: 256, draw: (p) => fxFlame(p, q(k * 3, 6), seed % 3), x, y: y + size * 0.4, z, w: size * (0.8 + 0.6 * k * 3), h: size * (0.9 + 0.7 * k * 3), glow: 2.2 });
  out.fx.push({ key: `bsmk${seed % 4}_${q(1 - k, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, (seed % 4) + 4, 0.75 * (1 - k)), x, y: y + size * (0.5 + 1.2 * k), z: z - 0.1, w: size * (1.2 + 1.8 * k), h: size * (1.2 + 1.8 * k), soft: true });
  if (k < 0.5) out.fx.push({ key: `dirt${seed % 4}_${q(k * 2, 6)}`, cw: 256, ch: 256, draw: dirtDraw(seed % 4, q(k * 2, 6)), x, y: y + size * 0.6, z: z + 0.05, w: size * 1.6, h: size * 1.6 });
};
/** a rifleman firing: a muzzle flash at the rifle's end every so often */
const firing = (out: Stage, x: number, y: number, z: number, t: number, i: number, dirX = -1) => {
  const k = pulse(t, 0.55 + 0.15 * hh(i, 1), hh(i, 2));
  if (k > 0.05) out.fx.push({ key: "muzzle", cw: 256, ch: 256, draw: flashDraw, x: x + dirX * 0.6, y: y + 1.12, z: z - 0.15, w: 0.7 * k, h: 0.7 * k, glow: 2.0 });
};
/** a bullet hitting the dirt: a little brown spurt */
const kick = (out: Stage, x: number, z: number, t: number, t0: number, seed: number, y = 0) => {
  const k = (t - t0) / 0.35; if (k < 0 || k > 1) return;
  out.fx.push({ key: `kick${seed % 4}_${q(k, 6)}`, cw: 256, ch: 256, draw: dirtDraw(seed % 4, q(k, 6)), x, y: y + 0.25, z, w: 0.55, h: 0.55 });
};
const smokeWall = (out: Stage, t: number, cx: number, cz: number, n: number, spread: number, y = 1.2, a = 0.5) => {
  for (let j = 0; j < n; j++) { const v = ((t * 0.12 + j / n) % 1), sd = j % 4; out.fx.push({ key: `haze${sd}_${q(a * (1 - Math.abs(v - 0.5) * 1.6), 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd + 8, a * (1 - Math.abs(v - 0.5) * 1.6)), x: cx + (hh(j, 1) - 0.5) * spread + 3 * v, y: y + hh(j, 2) * 2, z: cz - hh(j, 3) * spread, w: 4 + 3 * hh(j, 4), h: 3 + 2 * hh(j, 5), soft: true }); }
};

// ---------------- 1-4: the battle (4 = the same instant, frozen) ----------------
const battle = (cam: CamInfo, t: number, out: Stage, id: number) => {
  // riflemen behind the rocks, firing toward the enemy (-z)
  ROCKS.slice(0, 5).forEach(([x, z], i) => {
    if (i === 2) return;
    const sx = x + 0.3, sz = z + 0.85;
    actor(out, cam, W(10 + i, SOLDIER(i), "rifle" + i), [sx, 0, sz], t, { expr: i % 2 ? "stern" : "nervous", look: -0.5, headTilt: q(4 * Math.sin(t * 7 + i), 2) }, 1, true, i % 2 === 1);
    firing(out, sx, 0, sz, t, i, i % 2 ? 1 : -1);
  });
  // the medic: crouched behind the middle rock, then out and back with the wounded man
  const d = dossAt(t), running = t > DOSS_PATH[1][0] && t < GRAB_T - 0.1, dragging = t > GRAB_T + 0.05;
  if (running) walker(out, cam, W(1, DOSS(), "doss"), DOSS_PATH, t, 0, () => ({ expr: "stern", stride: 0.9, fo: { prop: "medbag" } }));
  else if (dragging) { actor(out, cam, W(1, DOSS(), "doss"), [d.x, 0, d.z], t, { mode: d.moving ? "stroll" : "stand", phase: q((t * 1.4) % 1, 30), gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 9), 6), expr: "stern", look: 0, headTilt: q(-6 + 3 * Math.sin(t * 9), 2) }); }
  else actor(out, cam, W(1, DOSS(), "doss"), [d.x, 0, d.z], t, { prop: "medbag", expr: t > GRAB_T ? "stern" : "nervous", look: -1, headTilt: q(4 * Math.sin(t * 3), 2) });
  // the wounded man: lying out in the open, then dragged (feet first) behind Doss
  // (dragged head-first: his feet trail toward the enemy, his head at Doss's hands)
  const wx = dragging ? d.x - 0.1 : WOUNDED0[0], wz = dragging ? d.z - 1.85 : WOUNDED0[1];
  lying(out, cam, W(20, WOUNDED(0), "wound0"), wx, 0.38, wz, t, { expr: "pained", gesture: dragging ? "up" : undefined, gk: 0 }, dragging ? -Math.PI / 2 : Math.PI / 2);
  // shells bursting out front, dirt kicking up round the two of them, tracers zipping in
  for (let k = 0; k < 6; k++) { const t0 = -0.4 + k * 0.95 + 0.3 * hh(k, 1); boom(out, -8 + hh(k, 2) * 16, 0, -24 - hh(k, 3) * 14, t, t0, 2.6 + hh(k, 4) * 1.5, k); }
  if (id >= 2) for (let k = 0; k < 14; k++) { const t0 = T0(2) + k * 0.22; kick(out, d.x + (hh(k, 5) - 0.5) * 3, d.z + (hh(k, 6) - 0.5) * 3 - 0.5, t, t0, k); }
  for (let k = 0; k < 5; k++) { const u = ((t * 2.2 + k / 5) % 1); out.fx.push({ key: "tracer", cw: 512, ch: 32, draw: tracerDraw, x: -6 + hh(k, 7) * 12, y: 1.0 + hh(k, 8) * 1.2, z: -40 + 32 * u, w: 1.6, h: 0.08, rot: (hh(k, 9) - 0.5) * 0.4, glow: 1.6, additive: true }); }
  smokeWall(out, t, 0, -16, 10, 14, 0.8, 0.45);
  if (id === 1) for (let j = 0; j < 3; j++) { const u = clamp01(t / 2.0); out.fx.push({ key: `near${j}_${q(0.5 * (1 - u), 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, j + 8, 0.55 * (1 - u)), x: 3.5 - j * 0.8, y: 1.4 + j * 0.3, z: -4.5 - j * 1.2 - 3 * u, w: 3.5, h: 2.6, soft: true }); }
};

// ---------------- 5-9: the training camp ----------------
const drill = (out: Stage, cam: CamInfo, t: number) => {
  // a squad marching past behind, far back
  for (let k = 0; k < 6; k++) walker(out, cam, W(30 + k, RECRUIT(k), "rec" + k), [[T0(5) - 2, -14 + (k % 3) * 1.1 + CAMP[0], CAMP[2] - 7 - Math.floor(k / 3)], [T0(10), 8 + (k % 3) * 1.1 + CAMP[0], CAMP[2] - 7 - Math.floor(k / 3)]], t, 0, () => ({ expr: "neutral", stride: 0.8 }), 1);
};
const shot5 = (cam: CamInfo, t: number, out: Stage) => { const [cx, , cz] = CAMP; actor(out, cam, W(1, DOSS({ cap: true }), "dossCap"), [cx, 0, cz], t, { expr: "smile", wave: t > T0(5) + 0.6 && t < T0(5) + 1.8 ? q(Math.sin(t * 8), 10) : undefined }); drill(out, cam, t); };
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAMP;
  actor(out, cam, W(1, DOSS({ cap: true }), "dossCap"), [cx, 0, cz], t, { prop: "bible", expr: "smile_closed", headTilt: q(-5 + 2 * Math.sin(t * 1.5), 2) });
  for (let k = 0; k < 3; k++) { const ph = (t * 0.9 + k / 3) % 1, s = Math.sin(ph * Math.PI); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: cx - 0.3 + 0.25 * k, y: 1.15 + 0.15 * Math.sin(k * 2), z: cz + 0.15, w: 0.07 * s, h: 0.07 * s, glow: 1.4, additive: true }); }
};
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAMP, no = t > REFUSE_T;
  actor(out, cam, W(1, DOSS({ cap: true }), "dossCap"), [cx, 0, cz], t, no ? { gesture: "cross", expr: "stern", headTilt: q(10 * Math.sin(t * 9), 2), look: 1 } : { prop: "bible", expr: "neutral", look: 1 });
  actor(out, cam, W(2, SARGE, "sarge"), [cx + 0.95, 0, cz + 0.1], t, { gesture: "point", expr: no ? "shock" : "stern", look: -1 }, 1, true, true);
  const k = pop(t, REFUSE_T, 0.25); if (k > 0.01) out.fx.push({ key: "no", cw: 256, ch: 256, draw: noDraw, x: cx + 0.5, y: 1.55, z: cz + 0.35, w: 0.32 * k, h: 0.32 * k });
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAMP, med = t > MEDIC_T;
  actor(out, cam, W(1, DOSS({ cap: !med }), med ? "dossMed" : "dossCap"), [cx, 0, cz], t, med ? { prop: "medbag", expr: "grin" } : { expr: "smile" });
  if (med) for (let k = 0; k < 4; k++) { const kk = pop(t, MEDIC_T + k * 0.06, 0.25) * clamp01(1 - (t - MEDIC_T - 0.8) / 0.5); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: cx - 0.35 + 0.25 * k, y: 1.0 + 0.5 * hh(k, 1), z: cz + 0.2, w: 0.12 * kk, h: 0.12 * kk, glow: 1.5, additive: true }); }
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAMP;
  actor(out, cam, W(1, DOSS(), "dossMed"), [cx, 0, cz], t, { prop: "medbag", expr: t > COWARD_T ? "sad" : "neutral", look: 0 });
  [[-0.85, -0.35], [-1.55, -0.7], [0.85, -0.3], [1.6, -0.75]].forEach(([dx, dz], i) => {
    actor(out, cam, W(40 + i, RECRUIT(i), "mock" + i), [cx + dx, 0, cz + dz], t, { gesture: "point", expr: "laugh", headTilt: q(8 * Math.sin(t * 10 + i), 2), tilt: q(4 * Math.sin(t * 10 + i), 2) }, 0.97, true, dx > 0);
    const ha = pulse(t, 0.7, i * 0.17); if (ha > 0.05) out.fx.push({ key: "ha", cw: 800, ch: 220, draw: textDraw("HA!", "#ffffff", 120), x: cx + dx * 1.05, y: 1.95 + 0.2 * (1 - ha), z: cz + dz + 0.1, w: 0.55, h: 0.15 });
  });
  const k = pop(t, COWARD_T, 0.3);
  if (k > 0.01) out.fx.push({ key: "coward", cw: 800, ch: 220, draw: textDraw("COWARD", "#ff4a3a", 150), x: cx, y: 1.95 + 0.04 * Math.sin(t * 4), z: cz + 0.3, w: 1.3 * k, h: 0.36 * k, rot: 0.06 * Math.sin(t * 3) });
};

// ---------------- 10-15: Hacksaw Ridge ----------------
const topFire = (out: Stage, t: number, n = 5) => { for (let k = 0; k < n; k++) { const t0 = -0.5 + k * 0.7 + 0.3 * hh(k, 1); boom(out, -12 + hh(k, 2) * 24, 0, -4 - hh(k, 3) * 10, ((t - t0) % 3.4) + t0, t0, 3 + hh(k, 4) * 2, k + 10); } };
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  topFire(out, t, 6);
  for (let k = 0; k < 9; k++) actor(out, cam, W(50 + k, SOLDIER(k), "base" + k), [-6 + k * 1.5 + 0.3 * hh(k, 1), BASE_Y, 4 + hh(k, 2) * 4], t, { expr: "neutral", look: hh(k, 3) - 0.5 }, 1);
};
const climbers = (out: Stage, cam: CamInfo, t: number, yOf: (k: number, t: number) => number, up: boolean) => {
  for (let k = 0; k < 9; k++) {
    const nx = NETS_X[k % 3] + ((Math.floor(k / 3) - 1) * 0.9), y = yOf(k, t);
    actor(out, cam, W(60 + k, SOLDIER(k, up), "climb" + k), [nx, y, faceZ(y) + 0.75], t, { gesture: "climb", gk: q((t * 1.6 + k * 0.3) % 1, 8), expr: up ? "stern" : "shock" }, 1, false);
  }
};
const shot11 = (cam: CamInfo, t: number, out: Stage) => { climbers(out, cam, t, climbY, true); topFire(out, t, 3); };
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 7; k++) { const t0 = T0(12) - 0.3 + k * 0.3; boom(out, -6 + hh(k, 2) * 12, 0, -9 - hh(k, 3) * 10, t, t0, 2.2 + hh(k, 4) * 1.6, k + 20); }
  for (let k = 0; k < 4; k++) walker(out, cam, W(70 + k, SOLDIER(k), "run" + k), [[T0(12), -2.5 + k * 1.6, -11], [T0(12) + 2.2, -1.8 + k * 1.4, -4]], t, 0, () => ({ expr: "shock", stride: 0.95 }));
  smokeWall(out, t, 0, -12, 8, 12, 0.6, 0.5);
};
const shot13 = (cam: CamInfo, t: number, out: Stage) => { climbers(out, cam, t, downY, false); topFire(out, t, 6); };
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  [[-0.4, -7.0], [1.6, -8.2], [3.2, -6.6], [0.4, -9.8], [2.8, -10.4], [-1.6, -9.2]].forEach(([x, z], i) => lying(out, cam, W(80 + i, WOUNDED(i), "w" + i), x, 0.18, z, t, { expr: i % 2 ? "pained" : "dazed", gesture: i === 1 ? "up" : undefined, gk: q(Math.sin(t * 2), 6) * 0.3 }, i % 2 ? Math.PI / 2 : -Math.PI / 2));
  smokeWall(out, t, 1, -8, 12, 12, 0.4, 0.5);
  for (let k = 0; k < 3; k++) { const t0 = T0(14) + k * 0.9; boom(out, -4 + k * 5, 0, -18 - k * 3, t, t0, 3, k + 30); }
};
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(1, DOSS({ dirty: true }), "dossDirty"), [0, 0, -0.7], t, { prop: "medbag", expr: "stern", headTilt: q(3 * Math.sin(t * 1.2), 2) });
  smokeWall(out, t, 0, -3, 8, 10, 1.0, 0.45);
  for (let k = 0; k < 6; k++) actor(out, cam, W(50 + k, SOLDIER(k), "base" + k), [-4 + k * 1.6, BASE_Y, 4 + hh(k, 2) * 3], t, { expr: "shock", look: 0 }, 1);
  topFire(out, t, 4);
};

// ---------------- 16-20: one by one ----------------
const shot16 = (cam: CamInfo, t: number, out: Stage) => {
  const u = clamp01((t - DRAG2_T0) / (T1(16) - DRAG2_T0 - 0.2)), z = drag2Z(t);
  actor(out, cam, W(1, DOSS({ dirty: true }), "dossDirty"), [0.2, 0, z], t, { mode: u < 1 ? "stroll" : "stand", phase: q((t * 1.3) % 1, 30), gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 8), 6), expr: "pained", headTilt: q(-8 + 3 * Math.sin(t * 8), 2) });
  lying(out, cam, W(81, WOUNDED(1), "w1"), 0.2, 0.36, z - 1.85, t, { expr: "dazed" }, Math.PI / 2);
  for (let k = 0; k < 4; k++) { const t0 = T0(16) + k * 0.9; boom(out, -6 + k * 4, 0, -14 - k * 2, t, t0, 3, k + 40); }
  for (let k = 0; k < 12; k++) kick(out, 0.2 + (hh(k, 1) - 0.5) * 3, z - 1 + (hh(k, 2) - 0.5) * 3, t, T0(16) + k * 0.3, k);
  for (let k = 0; k < 4; k++) { const v = ((t * 2.0 + k / 4) % 1); out.fx.push({ key: "tracer", cw: 512, ch: 32, draw: tracerDraw, x: -3 + 3 * hh(k, 3), y: 0.8 + hh(k, 4), z: -20 + 18 * v, w: 1.5, h: 0.07, rot: 0.2, glow: 1.6, additive: true }); }
  smokeWall(out, t, 0, -10, 8, 10, 0.8, 0.4);
};
const shot17 = (cam: CamInfo, t: number, out: Stage) => {
  const k = knotAt(t);
  actor(out, cam, W(1, DOSS({ dirty: true }), "dossDirty"), [0, 0, -1.7], t, { mode: "sit", expr: "stern", look: 0 }, 1, false);
  out.fx.push({ key: `knot${q(k, 20)}`, cw: 512, ch: 512, draw: knotDraw(q(k, 20)), x: 0, y: 0.48, z: -0.95, w: 0.6, h: 0.6 });
  for (let j = 0; j < 2; j++) { const v = ((t * 1.3 + j / 2) % 1); out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: -0.2 + 0.4 * j, y: 1.15 - 0.2 * v, z: -1.5, w: 0.06, h: 0.065 }); }
};
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const y = lowerY(t);
  actor(out, cam, W(82, WOUNDED(2), "w2"), [3.6, y, faceZ(y) + 0.6], t, { expr: "dazed", gesture: "up", gk: 0.2, headTilt: q(6 * Math.sin(t * 2), 2) }, 1, false);
  const near = clamp01((y - BASE_Y - 6) / -4);
  for (let k = 0; k < 3; k++) actor(out, cam, W(50 + k, SOLDIER(k, false), "catch" + k), [2.6 + k * 1.1, BASE_Y, 3.6 + 0.4 * k], t, near > 0.2 ? { gesture: "up", gk: q(Math.sin(t * 6 + k), 8), expr: "grin" } : { expr: "neutral", look: 0 }, 1);
};
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(1, DOSS({ dirty: true }), "dossDirty"), [0.2, 0, -0.9], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 5), 6), expr: "pained", headTilt: q(5 * Math.sin(t * 5), 2) });
  for (let j = 0; j < 3; j++) { const v = ((t * 1.1 + j / 3) % 1); out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: 0.0 + 0.3 * j, y: 1.6 - 0.3 * v, z: -0.7, w: 0.07, h: 0.075 }); }
  const n = countAt(t);
  out.fx.push({ key: `cnt${n}`, cw: 800, ch: 220, draw: textDraw(String(n), "#ffd43b", 170), x: -0.75, y: 1.3, z: -0.6, w: 0.9, h: 0.25 });
  for (let k = 0; k < 4; k++) { const t0 = T0(19) - 0.4 + k * 0.85; boom(out, -6 + k * 3, 0, -10 - k * 2, t, t0, 2.6, k + 50); }
  smokeWall(out, t, 0, -6, 6, 8, 1.2, 0.35);
};
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  // the base: the rescued laid out in rows, medics among them; Doss up on the top
  for (let k = 0; k < 14; k++) lying(out, cam, W(90 + k, WOUNDED(k), "res" + k), -4 + (k % 7) * 1.25, BASE_Y + 0.18, 3.5 + Math.floor(k / 7) * 1.8, t, { expr: k % 3 ? "smile" : "dazed" }, k % 2 ? Math.PI / 2 : -Math.PI / 2, 0.95);
  for (let k = 0; k < 2; k++) actor(out, cam, W(110 + k, SOLDIER(k + 2, false), "medic" + k), [k ? 3.8 : -3.8, BASE_Y, 5.2], t, { expr: "smile", look: k ? -1 : 1 }, 1);
  actor(out, cam, W(1, DOSS({ dirty: true }), "dossDirty"), [0, 0, -0.7], t, { expr: "relief", headTilt: -6 }, 1);
  const n = countAt(t), k2 = pop(t, T0(20) + 0.2, 0.3);
  out.fx.push({ key: `cnt${n}`, cw: 800, ch: 220, draw: textDraw(String(n), "#ffd43b", 170), x: 0, y: BASE_Y + 1.2, z: 4.6, w: 2.4 * Math.max(0.6, k2), h: 0.66 * Math.max(0.6, k2) });
};

// ---------------- 21-22: the Medal of Honor ----------------
const crowd = (out: Stage, cam: CamInfo, t: number, clap: boolean) => {
  const [lx, , lz] = LAWN;
  for (let k = 0; k < 6; k++) actor(out, cam, W(40 + (k % 4), RECRUIT(k % 4), "mock" + (k % 4)), [lx - 2.2 + k * 0.95, 0, lz - 1.7 - (k % 2) * 0.4], t, clap ? { gesture: "up", gk: q(Math.sin(t * 11 + k), 8), expr: "laugh" } : { expr: "smile", look: 0 }, 0.97);
};
const shot21 = (cam: CamInfo, t: number, out: Stage) => {
  const [lx, , lz] = LAWN, on = t > MEDAL_T;
  actor(out, cam, W(1, DOSS({ cap: true, medal: on }), on ? "dossMedalCap" : "dossCapL"), [lx, 0, lz], t, { expr: on ? "smile" : "neutral", look: 1 });
  actor(out, cam, W(3, TRUMAN, "truman"), [lx + 0.9, 0, lz + 0.08], t, t < MEDAL_T + 0.2 ? { gesture: "row", gk: q(clamp01((t - MEDAL_T + 0.8) / 0.8), 6), expr: "smile", look: -1 } : { expr: "grin", look: -1, wave: undefined }, 1, true, true);
  crowd(out, cam, t, false);
  if (!on && t > MEDAL_T - 0.8) { const u = smooth((t - MEDAL_T + 0.8) / 0.8); out.fx.push({ key: "medalFly", cw: 128, ch: 128, draw: (p) => { const pts: [number, number][] = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 20 : 50, an = -Math.PI / 2 + (k * Math.PI) / 5; pts.push([64 + Math.cos(an) * r, 70 + Math.sin(an) * r]); } p.poly(pts, "#e8c24a", 5); }, x: lx + 0.55 - 0.5 * u, y: 1.2 + 0.05 * u, z: lz + 0.25, w: 0.12, h: 0.12 }); }
  if (on) for (let k = 0; k < 4; k++) { const kk = pop(t, MEDAL_T + k * 0.06, 0.25) * clamp01(1 - (t - MEDAL_T - 1.0) / 0.5); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: lx - 0.25 + 0.17 * k, y: 1.0 + 0.3 * hh(k, 1), z: lz + 0.25, w: 0.1 * kk, h: 0.1 * kk, glow: 1.5, additive: true }); }
};
const shot22 = (cam: CamInfo, t: number, out: Stage) => {
  const [lx, , lz] = LAWN;
  actor(out, cam, W(1, DOSS({ cap: true, medal: true }), "dossMedalCap"), [lx, 0, lz], t, { expr: t > CLAP_T + 1.2 ? "smile_closed" : "smile", headTilt: q(4 * Math.sin(t * 1.4), 2) });
  crowd(out, cam, t, t > CLAP_T);
};

const SHOTS_FN = [battle, battle, battle, battle, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const al = alias(id);
  setLight(SHOTS[al.id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[al.id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, al.id === FREEZE_ID ? FREEZE_T : t, out, al.id);
  void FPS; void hh;
  return out;
};
export { FPS };
