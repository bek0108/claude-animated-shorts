// Cast and effects of "Why sidewalks have lines cut into them", shot by shot: Tom (young concrete worker, orange
// hi-vis vest), the boss (stout, navy vest, white helmet, grey moustache), the new kid (lime vest). Effects: the crack,
// the strain arrows on the slab, the sun and the moon of the time-lapse, heat shimmer, steam off the drying slab, the
// cutaway's bracket and crack, sparkles, dust. Long tools (the bull float, the groover) are 3D (Stage.tools).
import { Pen, Outfit, FrontOpts, SideOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight, viewOf, SU } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, Lb, Path, along, add,
  Y_S, SW, A_X0, A_L, B_X0, B_JOINTS, LAB, TRUCK, BOSS_SPOT, TOM_SPOT, TOM_B, CRACK_T, walkPath, pourFront, siteAt, labAt, jointCut,
} from "./story";

// ---------------- outfits ----------------
const ORANGE = "#f47a1e", LIME = "#c6dc2a", NAVY = "#2a4a80";
const TOM_O: Outfit = { jacket: ORANGE, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#6a4426", skin: SKINS[0] };
const BOSS_O: Outfit = { jacket: NAVY, hivis: true, pants: "#4a4038", boots: "#3a2a1c", hat: "helmet", cap: "#f4f4f0", moustache: "#a8a8a8", skin: SKINS[1], build: "stout" };
const KID_O: Outfit = { jacket: LIME, hivis: true, pants: "#3a5a8a", boots: "#5a3a22", hat: "hair", hair: "#1a1a1a", skin: SKINS[2] };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const tom = W(1, TOM_O, "tom"), boss = W(2, BOSS_O, "boss"), kid = W(3, KID_O, "kid");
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
  blob(out, a.x, 0.01 + Math.max(0, y - 0.0), a.z, scale);
  return a;
};
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, mirror = false, scale = 1, shadow = true) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], 0.01 + (p[1] > 0.05 && p[1] < 0.15 ? p[1] : 0), p[2], scale);
};
/** someone seen side on, facing a direction (dx, dz), in a side pose (push: hands forward at `hand`, canvas units) */
const sideOn = (out: Stage, cam: CamInfo, who: Who, p: V3, dx: number, dz: number, t: number, so: SideOpts) => {
  const v = viewOf(cam, p[0], p[2], dx, dz);
  out.places.push(person(cam, who, p[0], p[1], p[2], { side: true, mirror: v.mirror }, {}, { mode: "stand", blink: lidAt(t, who.i), ...so }));
  blob(out, p[0], 0.01 + p[1], p[2]);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"] = "talk") => (t > a && t < b && Math.sin(t * 22) > -0.1 ? open : base);
/** the right hand of a front card holding "pole": in world space (the camera's right and up) */
const handOf = (cam: CamInfo, p: V3, mirror = false, stout = false): V3 => {
  const r = cam.right, s = (mirror ? -1 : 1) * (stout ? 0.31 : 0.29);
  return [p[0] + r.x * s, p[1] + (stout ? 1.08 : 1.1), p[2] + r.z * s];
};
/** a side card's hands at `hand` (canvas units) in world space: forward along (dx, dz) */
const sideHand = (p: V3, dx: number, dz: number, hand: [number, number]): V3 => {
  const f = (hand[0] - 300) * SU, up = (975 - hand[1]) * SU;
  return [p[0] + dx * f, p[1] + up, p[2] + dz * f];
};

// ---------------- effect drawings ----------------
/** a fat arrow pointing right (512 x 256) */
const arrowDraw = (fill: string, edge: string) => (p: Pen) => {
  const g = p.g; g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 16; g.lineJoin = "round";
  g.beginPath(); g.moveTo(24, 92); g.lineTo(300, 92); g.lineTo(300, 30); g.lineTo(488, 128); g.lineTo(300, 226); g.lineTo(300, 164); g.lineTo(24, 164); g.closePath(); g.fill(); g.stroke();
};
const ARROW_RED = arrowDraw("#e8323e", "#5a0e16"), ARROW_HOT = arrowDraw("#ff8a2a", "#6a2a08"), ARROW_COLD = arrowDraw("#4aa8f0", "#0e3060");
/** the crack: a jagged dark line down the canvas (256 x 1024), drawn to fraction k */
const crackDraw = (k: number, sd: number, straight = false) => (p: Pen) => {
  const g = p.g, pts: [number, number][] = [[128, 0]]; let x = 128;
  for (let i = 1; i <= 16; i++) { x = 128 + (hh(sd, i) - 0.5) * (straight ? 26 : 120); pts.push([Math.max(20, Math.min(236, x)), (i / 16) * 1024]); }
  const n = Math.max(1, Math.round(k * 16));
  g.lineJoin = "round"; g.lineCap = "round";
  for (const [w, c] of [[22, "rgba(60,54,48,0.35)"], [11, "#1e1a18"]] as const) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.slice(0, n + 1).forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
  }
  // little side branches
  g.lineWidth = 5; g.strokeStyle = "#2a2420";
  for (const i of [4, 9, 13]) if (i < n) { const [a, b] = pts[i]; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (hh(sd, i + 30) - 0.5) * 90, b + 50); g.stroke(); }
};
const sunDraw = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 40, 256, 256, 256);
  gr.addColorStop(0, "rgba(255,250,210,1)"); gr.addColorStop(0.32, "rgba(255,226,120,1)"); gr.addColorStop(0.36, "rgba(255,200,90,0.55)"); gr.addColorStop(1, "rgba(255,180,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
};
const moonDraw = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  gr.addColorStop(0, "rgba(200,220,255,0.0)"); gr.addColorStop(0.4, "rgba(170,200,255,0.25)"); gr.addColorStop(1, "rgba(120,150,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f4f2e4"; g.beginPath(); g.arc(256, 256, 100, 0, 7); g.fill();
  g.fillStyle = "rgba(180,180,170,0.5)"; for (const [x, y, r] of [[220, 230, 22], [290, 290, 16], [270, 210, 10], [230, 300, 12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
};
const starDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(220,230,255,0.6)"); gr.addColorStop(1, "rgba(200,210,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); };
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#ffffff"; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, r = k % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); };
/** heat shimmer: faint wavy lines rising (256 x 256) */
const shimmerDraw = (ph: number) => (p: Pen) => {
  const g = p.g; g.strokeStyle = "rgba(255,240,220,0.5)"; g.lineWidth = 5; g.lineCap = "round";
  for (let k = 0; k < 5; k++) { const x0 = 30 + k * 48; g.beginPath(); for (let y = 240; y > 20; y -= 8) g.lineTo(x0 + 9 * Math.sin(y * 0.06 + ph * 6.28 + k), y); g.stroke(); }
};
const steamDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 5; k++) { const y = 460 - k * 80, x = 128 + 26 * Math.sin(k * 1.4 + sd), r = 30 + k * 12; p.ell(x, y, r, r * 0.8, `rgba(255,255,255,${(0.55 - k * 0.09).toFixed(2)})`, 0); } };
const dustDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 5; k++) { const x = 50 + hh(sd, k) * 150, y = 90 + hh(sd, k + 5) * 70, r = 24 + hh(sd, k + 9) * 26; p.ell(x, y, r, r * 0.8, "rgba(214,208,196,0.75)", 0); } };
/** the cutaway's thickness brackets: a red one under the groove (thin), a grey one at full depth (256 x 512) */
const bracketDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 14; g.lineCap = "round";
  g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 472); g.stroke();
  for (const [y, d] of [[24, 1], [488, -1]] as const) { g.beginPath(); g.moveTo(128, y); g.lineTo(90, y + d * 60); g.lineTo(166, y + d * 60); g.closePath(); g.fill(); }
  g.lineWidth = 10; for (const y of [8, 504]) { g.beginPath(); g.moveTo(70, y); g.lineTo(186, y); g.stroke(); }
};
/** a soft glowing band (the weak spot under the groove) */
const bandDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,60,60,0)"); gr.addColorStop(0.5, "rgba(255,60,60,0.55)"); gr.addColorStop(1, "rgba(255,60,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
/** the sun / moon icon over the cutaway (the day-night cycle), 256 x 256 */
const iconDraw = (sun: boolean) => (p: Pen) => {
  const g = p.g;
  if (sun) { g.fillStyle = "#ffc83a"; g.strokeStyle = "#7a4a08"; g.lineWidth = 10; for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; g.beginPath(); g.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.lineWidth = 16; g.strokeStyle = "#ffb020"; g.stroke(); } g.beginPath(); g.arc(128, 128, 56, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#7a4a08"; g.stroke(); }
  else { g.fillStyle = "#cfe0ff"; g.strokeStyle = "#1e3466"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 84, 0.6, 5.7, false); g.arc(168, 110, 70, 5.2, 1.3, true); g.closePath(); g.fill(); g.stroke(); }
};

// ---------------- the shots ----------------
const hop = (x: number) => { const d = Math.abs(((x % 1.5) + 1.5) % 1.5 - 0.0); const e = Math.min(d, 1.5 - d); return 0.09 * Math.max(0, 1 - e / 0.32) ** 2; };
/** shot 2: Tom walks along the old sidewalk, hopping over every line, frowning */
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const a = along(walkPath(), t);
  walker(out, cam, tom, walkPath(), t, () => ({ expr: "stern", so: { stomp: 0.9 } }), Y_S + hop(a.x));
};
/** the wheelbarrow handles in shot 3: Tom pushes from behind, tipping it at the pour front */
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const fill = siteAt(3, t).fill, ax = pourFront(fill) + 0.42, p: V3 = [ax + 1.48, 0.02, SW / 2];
  sideOn(out, cam, tom, p, -1, 0, t, { mode: "push", pose: 1, hand: [300 + 0.5 / SU, 975 - 1.36 / SU], expr: q(t * 2, 1) % 2 ? "grin" : "smile_closed" });
};
/** shot 4: Tom at the end of the slab floats it with a bull float: the long pole out over the wet concrete */
const floatTool = (out: Stage, p: V3, t: number, reach: number) => {
  const sw = 0.35 * Math.sin((t - T0(4)) * 4.2), hand = sideHand(p, -1, 0, [300 + 0.42 / SU, 975 - 1.05 / SU]);
  out.tools = [...(out.tools ?? []), { kind: "float", a: hand, b: [p[0] - reach + sw, Y_S + 0.004, SW / 2] }];
};
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const p: V3 = [A_X0 + A_L + 0.45, Y_S, SW / 2], sw = Math.sin((t - T0(4)) * 4.2);
  sideOn(out, cam, tom, p, -1, 0, t, { mode: "push", pose: q(0.55 + 0.35 * sw, 8), hand: [300 + 0.42 / SU, 975 - 1.05 / SU], expr: "smile_closed" });
  floatTool(out, p, t, 2.7);
};
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(5);
  actor(out, cam, tom, [A_X0 + A_L + 0.85, 0, 2.0], t, { gesture: "thumb", expr: u > 0.25 ? "grin" : "smile", look: -1, headTilt: q(6 * Math.sin(t * 2), 2) });
  for (let j = 0; j < 4; j++) { const k = pop(t, T0(5) + 0.2 + j * 0.3, 0.2), x = A_X0 + 1.2 + j * 2.1; if (k > 0.01 && t - T0(5) - 0.2 - j * 0.3 < 0.6) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x, y: Y_S + 0.12, z: 0.3 + hh(j, 2) * 0.9, w: 0.3 * k, h: 0.3 * k, additive: true, glow: 1.5 }); }
};
/** shot 6: the boss walks over from his truck, stops at the slab and looks down at it */
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const path: Path = [[T0(6) - 1.2, TRUCK[0] - 1.6, 2.05], [T0(6) + 1.15, BOSS_SPOT[0], BOSS_SPOT[2]]];
  const a = along(path, t);
  walker(out, cam, boss, path, t, (_t, moving) => ({ expr: moving ? "neutral" : "stern", fo: moving ? {} : { look: -1, headTilt: q(-6, 2), tilt: q(-6, 2) } }));
  void a;
  actor(out, cam, tom, TOM_SPOT, t, { expr: "grin", look: -1, gesture: "thumb" });
};
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, boss, BOSS_SPOT, t, { expr: talk(t, wt(3, "cut"), Lb(3), "neutral"), look: 0, headTilt: q(-2, 2) });
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_SPOT, t, { expr: "laugh", look: -1, headTilt: q(7 * Math.sin(t * 13), 1), tilt: q(-1 + 2 * Math.sin(t * 9), 2) });
  actor(out, cam, boss, BOSS_SPOT, t, { expr: "stern", look: 1 });
};
/** shot 9: Tom leans on his float, smug; the float stands on its blade at his side */
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_SPOT, t, { expr: talk(t, wt(4, "why"), Lb(4), "smile", "grin"), look: -1, prop: "pole", tilt: q(-7, 2), headTilt: q(-6 + 3 * Math.sin(t * 2), 2) });
  const h = handOf(cam, TOM_SPOT);
  out.tools = [{ kind: "float", a: add(h, [0, 0.3, 0]), b: [h[0] + 0.12, 0.004, h[2] + 0.05] }];
  actor(out, cam, boss, BOSS_SPOT, t, { expr: "stern", look: 1 });
};
const shot10 = (_cam: CamInfo, t: number, out: Stage) => {
  for (let j = 0; j < 3; j++) { const t0 = T0(10) + 0.3 + j * 0.42, k = pop(t, t0, 0.2); if (k > 0.01 && t - t0 < 0.55) out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: 6.6 - j * 1.3, y: Y_S + 0.05, z: 0.45 + j * 0.3, w: 0.22 * k, h: 0.22 * k, additive: true, glow: 1.4 }); }
};
/** the cutaway: arrows at the block's ends (in = shrinking, out = growing), sun/moon icon, steam */
const labArrows = (out: Stage, t: number, dir: number, draw: (p: Pen) => void, key: string, size = 1) => {
  const [lx] = LAB, s = labAt(11, t), pulse = 1 + 0.08 * Math.sin(t * 9);
  void s;
  for (const side of [-1, 1]) {
    const inward = dir < 0, x = lx + side * (inward ? 0.76 : 0.74);
    out.fx.push({ key, cw: 512, ch: 256, draw, x, y: 1.15, z: 0.5, w: 0.34 * size * pulse, h: 0.17 * size * pulse, rot: (inward ? side > 0 : side < 0) ? Math.PI : 0 });
  }
};
const shot11 = (_cam: CamInfo, t: number, out: Stage) => {
  const [lx] = LAB, u = clamp01((t - T0(11)) / (T1(11) - T0(11)));
  for (let j = 0; j < 4; j++) { const ph = ((t * 0.6 + j / 4) % 1); out.fx.push({ key: "steam" + j, cw: 256, ch: 512, draw: steamDraw(j), x: lx - 0.45 + j * 0.3, y: 1.5 + ph * 0.6, z: 0.2, w: 0.35, h: 0.9 * (1 - u * 0.6), soft: true }); }
  if (u > 0.2) labArrows(out, t, -1, ARROW_RED, "arrowR");
};
const shot14 = (_cam: CamInfo, t: number, out: Stage) => {
  const [lx] = LAB, h = labAt(14, t).heat;
  labArrows(out, t, h > 0 ? 1 : -1, h > 0 ? ARROW_HOT : ARROW_COLD, h > 0 ? "arrowH" : "arrowC", 0.6 + 0.5 * Math.abs(h));
  out.fx.push({ key: h > 0 ? "iconSun" : "iconMoon", cw: 256, ch: 256, draw: iconDraw(h > 0), x: lx, y: 1.85, z: 0.3, w: 0.5, h: 0.5 });
};
/** the sky: a blazing sun (hot day) or the moon and stars (cold night) */
const shot12 = (_cam: CamInfo, t: number, out: Stage) => {
  out.fx.push({ key: "sun", cw: 512, ch: 512, draw: sunDraw, x: 4.5, y: 12.8, z: -40, w: 11, h: 11, additive: true, glow: 1.6 });
  for (let j = 0; j < 3; j++) out.fx.push({ key: "shimmer" + (q(t * 1.5 + j * 0.33, 6) % 1), cw: 256, ch: 256, draw: shimmerDraw(q(t * 1.5 + j * 0.33, 6) % 1), x: 2.0 + j * 2.6, y: Y_S + 0.5, z: 0.75, w: 1.6, h: 1.0, soft: true });
  slabArrows(out, t, 1, ARROW_HOT, "arrowH", 0.75, 1.05);
};
const shot13 = (_cam: CamInfo, t: number, out: Stage) => {
  out.fx.push({ key: "moon", cw: 512, ch: 512, draw: moonDraw, x: 4.5, y: 12.2, z: -40, w: 8, h: 8, glow: 1.3 });
  for (let j = 0; j < 22; j++) out.fx.push({ key: "star", cw: 64, ch: 64, draw: starDraw, x: -8 + hh(j, 1) * 25, y: 8 + hh(j, 2) * 14, z: -45, w: 0.5 + 0.3 * Math.sin(t * 5 + j), h: 0.5 + 0.3 * Math.sin(t * 5 + j), additive: true, glow: 1.3 });
  slabArrows(out, t, -1, ARROW_COLD, "arrowC", 0.75, 1.15);
};
/** arrows lying on slab A at both ends: dir +1 pointing out (growing), -1 pointing in (pulling) */
const slabArrows = (out: Stage, t: number, dir: number, draw: (p: Pen) => void, key: string, size = 1, spread = A_L / 2 - 1.4) => {
  const pulse = 1 + 0.1 * Math.sin(t * 10);
  for (const side of [-1, 1]) {
    const x = A_X0 + A_L / 2 + side * spread, outward = dir > 0;
    out.fx.push({ key, cw: 512, ch: 256, draw, x, y: Y_S + 0.012, z: SW / 2, w: 2.0 * size * pulse, h: 1.0 * size * pulse, flat: true, rot: (outward ? side < 0 : side > 0) ? Math.PI : 0 });
  }
};
const shot15 = (_cam: CamInfo, t: number, out: Stage) => slabArrows(out, t, -1, ARROW_RED, "arrowR", 1.0 + 0.25 * clamp01((t - T0(15)) / (T1(15) - T0(15))));
const shot16 = (cam: CamInfo, t: number, out: Stage) => {
  const u = (t - T0(16)) / (T1(16) - T0(16));
  actor(out, cam, tom, TOM_SPOT, t, { expr: u < 0.3 ? "smile" : u < 0.6 ? "neutral" : "nervous", look: -1, headTilt: q(-8, 2) });
  slabArrows(out, t, -1, ARROW_RED, "arrowR", 1.3);
};
const shot17 = (_cam: CamInfo, t: number, out: Stage) => slabArrows(out, t, -1, ARROW_RED, "arrowR", 1.0 + 0.2 * clamp01((t - T0(17)) / (T1(17) - T0(17))));
/** shot 18: CRACK: the crack runs across the middle; Tom jumps back */
const crackAt = (out: Stage, k: number) => { if (k > 0.001) out.fx.push({ key: "crack" + Math.round(k * 16), cw: 256, ch: 1024, draw: crackDraw(Math.round(k * 16) / 16, 7), x: A_X0 + A_L / 2, y: Y_S + 0.006, z: SW / 2, w: 0.42, h: SW + 0.02, flat: true }); };
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const S = siteAt(18, t), d = t - CRACK_T(), j = clamp01(d / 0.35), up = d > 0 && d < 0.35 ? 0.32 * Math.sin(Math.PI * j) : 0;
  crackAt(out, S.crack);
  if (d < 0) slabArrows(out, t, -1, ARROW_RED, "arrowR", 1.6);
  actor(out, cam, tom, [A_X0 + 5.3, up, 2.0 + 0.45 * smooth(j)], t, { expr: d > 0 ? "shock" : "nervous", look: -1, gesture: d > 0 ? "up" : undefined, gk: q(d * 3, 6) });
  if (d > 0 && d < 0.9) for (let k = 0; k < 3; k++) out.fx.push({ key: "dust" + k, cw: 256, ch: 256, draw: dustDraw(k), x: A_X0 + A_L / 2 + (k - 1) * 0.15, y: Y_S + 0.08 + d * 0.3, z: 0.3 + k * 0.45, w: 0.35 + d * 0.4, h: 0.25 + d * 0.25, soft: true });
};
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  crackAt(out, 1);
  actor(out, cam, boss, [A_X0 + 3.75, 0, 2.05], t, { expr: talk(t, T0(19) + 0.1, T1(19) - 0.2, "neutral"), gesture: "shrug", look: 1 });
  actor(out, cam, tom, [A_X0 + 5.35, 0, 2.25], t, { expr: "sad", look: -1, headTilt: q(-8, 2) });
};
/** shot 20: at the old sidewalk the boss points at a groove like a teacher; Tom nods */
const nod = (t: number, sp = 5): FrontOpts => ({ expr: Math.sin(t * sp) > 0 ? "smile_closed" : "smile", headTilt: q(3 * Math.sin(t * sp), 2), tilt: q(2 * Math.sin(t * sp), 2) });
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, boss, [-2.25, 0, 2.05], t, { expr: talk(t, T0(20) + 0.05, T1(20) - 0.1, "neutral"), gesture: "point", gk: q(0.5 + 0.5 * Math.sin(t * 5), 4), look: 1 });
  actor(out, cam, tom, [-0.85, 0, 2.15], t, { ...nod(t), look: -1 });
};
/** the cutaway with the groove: the thin spot highlighted, the brackets (shot 21); the crack running down (22) */
const shot21 = (_cam: CamInfo, t: number, out: Stage) => {
  const [lx] = LAB, k = pop(t, T0(21) + 0.3, 0.3), k2 = pop(t, T0(21) + 0.75, 0.3);
  out.fx.push({ key: "band", cw: 256, ch: 256, draw: bandDraw, x: lx, y: 1.1, z: 0.47, w: 0.5, h: 0.3, additive: true, soft: true });
  if (k > 0.01) out.fx.push({ key: "brR", cw: 256, ch: 512, draw: bracketDraw("#e8323e"), x: lx + 0.13, y: 1.1, z: 0.5, w: 0.1 * k, h: 0.3 });
  if (k2 > 0.01) out.fx.push({ key: "brG", cw: 256, ch: 512, draw: bracketDraw("#3a3e48"), x: lx - 0.38, y: 1.15, z: 0.5, w: 0.1 * k2, h: 0.4 });
};
const shot22 = (_cam: CamInfo, t: number, out: Stage) => {
  const [lx] = LAB, c = labAt(22, t).crack;
  if (c > 0.001) out.fx.push({ key: "secCrack" + Math.round(c * 16), cw: 256, ch: 1024, draw: crackDraw(Math.round(c * 16) / 16, 3, true), x: lx, y: 1.25 - 0.3 * 0.5, z: 0.47, w: 0.11, h: 0.3 });
  labArrows(out, t, 1, ARROW_RED, "arrowR", 0.9);
};
/** shot 23: the groove from close: the crack is down inside it, out of sight; Tom nods slowly, the boss teaches */
const shot23 = (cam: CamInfo, t: number, out: Stage) => {
  out.fx.push({ key: "hairline", cw: 256, ch: 1024, draw: crackDraw(1, 11, true), x: -1.5, y: Y_S - 0.026, z: SW / 2, w: 0.03, h: SW, flat: true });
  actor(out, cam, boss, [-2.2, 0, -0.75], t, { expr: "smile", gesture: "point", gk: q(0.6 + 0.3 * Math.sin(t * 3), 4), look: 1 });
  actor(out, cam, tom, [-0.85, 0, -0.8], t, { ...nod(t, 3), look: -1 });
};
/** shot 24: next week, site B: Tom cuts the joints with a walking groover; the new kid stares */
const shot24 = (cam: CamInfo, t: number, out: Stage) => {
  const c = jointCut(t), p: V3 = [c.x, 0, 2.0];
  if (c.walking) walker(out, cam, tom, [[t - 0.1, c.x - 0.05, 2.0], [t + 0.1, c.x + 0.05, 2.0]], t, () => ({ expr: "smile_closed", fo: { prop: "pole" } }));
  else actor(out, cam, tom, p, t, { expr: "smile_closed", prop: "pole", look: -1 });
  const h = handOf(cam, p), jx = B_JOINTS[c.i], tipZ = c.walking ? SW + 0.25 : SW - (SW - 0.04) * c.k;
  out.tools = [{ kind: "groover", a: h, b: c.walking ? [h[0] + 0.1, 0.03, h[2] - 0.15] : [jx, Y_S + 0.004, tipZ] }];
  actor(out, cam, kid, [jointCut(t).x - 1.25, 0, -0.75], t, { expr: "dazed", look: 1, headTilt: q(5 * Math.sin(t * 1.5), 2) });
};
const shot25 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, kid, [B_X0 + 1.9, 0, -0.7], t, { expr: talk(t, wt(9, "why"), Lb(9), "nervous", "shock"), gesture: "point", gk: q(0.5 + 0.5 * Math.sin(t * 4), 4), look: 1, headTilt: q(-10 + 4 * Math.sin(t * 3), 2) });
};
const shot26 = (cam: CamInfo, t: number, out: Stage) => {
  const u = (t - T0(26)) / (T1(26) - T0(26));
  actor(out, cam, tom, TOM_B, t, { expr: u < 0.35 ? "smile" : "smile_closed", look: 0, headTilt: q(-3, 2) });
};
const shot27 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, tom, TOM_B, t, { expr: talk(t, wt(10, "cut"), Lb(10), "smile_closed", "talk"), look: 0, headTilt: q(-3, 2) });
};

const none = () => {};
const SHOTS_FN = [none, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22, shot23, shot24, shot25, shot26, shot27];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], tools: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void T1; void TOM_SPOT;
  return out;
};
export { FPS };
