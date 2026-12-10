// Cast and effects of "The Tire Company Behind the Michelin Star", shot by shot. Everybody moves: the chef shows off
// his star (and glances back at the tyres), the brothers wave from their door, stack and roll tyres, slump, get the
// idea (a bulb), hold up the red book, hand books into cars and to a queue, ring the register; drivers wave; the
// inspector sneaks along the terrace looking left and right, tastes the soup, draws a star in his notebook; the star
// bursts over the auberge; the cooks cheer the chef. Icons pop off the guide's pages; coins jump from the register.
// Characters are lit camera-facing cards (cards.ts); effects are unlit cards. Brand care: no logo, no mascot.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, findSun, SUN, setLight } from "./cards";
import { fxSmoke } from "./fx";
import {
  FPS, V3, smooth, clamp01, hh, along, Path, T0, T1, alias, SHOTS, KITCHEN, SHOP, INN, STREET, SHOPFRONT_Z, INN_X, INN_FRONT_Z, ROAD_Z,
  COUNTER_Y, COUNTER_Z, BEHIND_Z, GLANCE_T, PULL_T0, loneX, BULB_T, BOOKUP_T, ICON_T, DRIVE_T, carAway, roadCarX, RING_T, copiesAt, COPY_T0,
  SNEAK_T0, TASTE_T, DRAW_T0, DRAW_T1, STAR_T, queueX, RING2_T, WIN_T, ROLL_T,
} from "./story";

// ---------------- outfits ----------------
const CHEF: Outfit = { jacket: "#f8f8f4", pants: "#2a2a30", boots: "#1a1820", hat: "toque", skin: SKINS[0], buttons: "#2a2a30", moustache: "#3a2a20", scarf: "#c8282e" };
const COOK = (v: number): Outfit => ({ jacket: "#f4f4f0", pants: ["#2a2a30", "#3a3a44"][v % 2], boots: "#1a1820", hat: "toque", skin: SKINS[(v + 2) % 4], buttons: "#8a8a92" });
const ANDRE = (old = false): Outfit => ({ jacket: "#6a4a32", pants: "#4a3a2e", boots: "#2a2018", hat: "bowler", skin: SKINS[0], buttons: "#e8c45a", moustache: old ? "#d8d6d0" : "#2a1e16" });
const EDOUARD = (old = false): Outfit => ({ jacket: "#4a5060", pants: "#3a3e48", boots: "#1a1820", hat: old ? "bald" : "hair", hair: old ? "#d8d6d0" : "#3a2a20", skin: SKINS[1], buttons: "#c8ccd2", beard: old ? "#e2e0da" : "#3a2a1e" });
const MOTORIST = (v: number): Outfit => ({ jacket: ["#c8b48a", "#8a7a5a", "#d8d0b8", "#6a5a4a"][v % 4], pants: "#4a4a52", boots: "#2a2420", hat: v % 2 ? "flatcap" : "cap", cap: ["#5a4a3a", "#3a3a3a", "#6a5a3a"][v % 3], skin: SKINS[v % 4], glasses: v % 3 === 0, moustache: v % 2 ? "#4a3a2a" : undefined });
const TOWN = (v: number): Outfit => ({ jacket: ["#3a4a6a", "#6a3a3a", "#4a6a4a", "#5a4a6a", "#7a6a4a", "#2a2a30"][v % 6], pants: ["#2e2e38", "#3a3028"][v % 2], boots: "#2a2420",
  hat: ["bowler", "bonnet", "tophat", "hair", "flatcap", "bonnet"][v % 6], cap: "#4a3e34", hair: ["#3a2a20", "#8a6a3a", "#1a1a1a"][v % 3], skin: SKINS[v % 4], dress: v % 6 === 1 || v % 6 === 5 ? ["#c87a8a", "#7a8ac8"][v % 2] : undefined, moustache: v % 6 === 2 ? "#3a2a20" : undefined });
const INSPECTOR: Outfit = { jacket: "#c8b088", pants: "#4a4238", boots: "#2a2018", hat: "fedora", cap: "#5a4a3c", skin: SKINS[0], shades: true, moustache: "#3a2a1e", buttons: "#5a4a3a", belt: "#8a6a42" };
const WAITER: Outfit = { jacket: "#1e1e24", pants: "#1e1e24", boots: "#111", hat: "hair", hair: "#1a1a1a", skin: SKINS[2], buttons: "#f4f4f0", moustache: "#1a1a1a" };
const DINER = (v: number): Outfit => ({ jacket: ["#7a3a4a", "#3a5a7a", "#5a5a3a", "#6a4a7a"][v % 4], pants: "#2e2e38", boots: "#2a2420", hat: ["hair", "bonnet", "hair", "bowler"][v % 4], hair: ["#3a2a20", "#a8743f", "#1a1a1a"][v % 3], skin: SKINS[(v + 1) % 4], dress: v % 2 ? "#b8687a" : undefined });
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
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const bounce = (t: number, f = 7) => Math.abs(Math.sin(t * f)) * 0.05;

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#fff8d8"; g.beginPath(); g.moveTo(64, 0); g.quadraticCurveTo(70, 58, 128, 64); g.quadraticCurveTo(70, 70, 64, 128); g.quadraticCurveTo(58, 70, 0, 64); g.quadraticCurveTo(58, 58, 64, 0); g.fill(); };
const glowDraw = (r: number, gg: number, b: number) => (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, `rgba(${r},${gg},${b},0.95)`); gr.addColorStop(0.4, `rgba(${r},${gg},${b},0.4)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const bulbDraw = (p: Pen) => {
  const g = p.g;
  const gr = g.createRadialGradient(128, 100, 10, 128, 100, 120); gr.addColorStop(0, "rgba(255,240,150,0.9)"); gr.addColorStop(1, "rgba(255,230,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  p.ell(128, 100, 56, 58, "#ffe066", 7); p.poly([[100, 150], [156, 150], [150, 196], [106, 196]], "#b8bec6", 6);
  for (const y of [164, 178]) p.stroke([[104, y], [152, y]], 4, "#7a808a");
  p.stroke([[112, 118], [122, 92], [134, 118], [144, 92]], 5, "#c8781a");
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; p.stroke([[128 + Math.cos(a) * 74, 100 + Math.sin(a) * 74], [128 + Math.cos(a) * 100, 100 + Math.sin(a) * 100]], 8, "#ffd43b"); }
};
/** guide pictograms, 256 x 256 on a round badge */
const iconDraw = (k: number) => (p: Pen) => {
  const g = p.g; p.ell(128, 128, 112, 112, ["#2f7fd0", "#e07a1a", "#7a4ab8", "#c8282e"][k], 9); g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff"; g.lineCap = "round"; g.lineJoin = "round";
  if (k === 0) { // fuel pump
    g.fillRect(84, 70, 64, 110); g.fillStyle = ["#2f7fd0"][0]; g.fillRect(94, 82, 44, 30); g.fillStyle = "#fff"; g.fillRect(76, 176, 80, 12);
    g.lineWidth = 9; g.beginPath(); g.moveTo(148, 96); g.lineTo(176, 108); g.lineTo(176, 160); g.lineTo(190, 150); g.stroke();
  } else if (k === 1) { // spanner
    g.lineWidth = 26; g.beginPath(); g.moveTo(84, 172); g.lineTo(160, 96); g.stroke();
    g.beginPath(); g.arc(170, 86, 30, 0, 7); g.fill(); g.fillStyle = "#e07a1a"; g.fillRect(162, 54, 20, 34);
  } else if (k === 2) { // bed
    g.fillRect(60, 130, 140, 30); g.fillRect(60, 100, 16, 80); g.fillRect(184, 140, 16, 40); g.beginPath(); g.ellipse(100, 120, 22, 14, 0, 0, 7); g.fill(); g.fillRect(120, 112, 80, 20);
  } else { // fork, plate, knife
    g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.stroke();
    g.lineWidth = 8; for (const dx of [-10, 0, 10]) { g.beginPath(); g.moveTo(66 + dx, 70); g.lineTo(66 + dx, 110); g.stroke(); } g.lineWidth = 12; g.beginPath(); g.moveTo(66, 110); g.lineTo(66, 190); g.stroke();
    g.beginPath(); g.moveTo(190, 70); g.quadraticCurveTo(206, 110, 190, 130); g.lineTo(190, 190); g.stroke();
  }
};
const coinDraw = (s: number) => (p: Pen) => { const w = Math.max(0.15, Math.abs(s)); p.ell(64, 64, 52 * w, 52, "#f2c33b", 6); p.ell(64, 64, 34 * w, 34, "#e6ac22", 0); if (w > 0.5) { const g = p.g; g.fillStyle = "#a8781a"; g.font = `bold 52px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("F", 64, 66); } };
const ringDraw = (p: Pen) => { const g = p.g; g.strokeStyle = "rgba(255,220,90,0.9)"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; p.stroke([[128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70], [128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118]], 9, "#ffe066"); } };
/** a big golden star with bursting rays (512) */
const bigStarDraw = (rays: number) => (p: Pen) => {
  const g = p.g;
  if (rays > 0) { const gr = g.createRadialGradient(256, 256, 30, 256, 256, 250); gr.addColorStop(0, `rgba(255,236,150,${(0.75 * rays).toFixed(2)})`); gr.addColorStop(1, "rgba(255,220,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; p.stroke([[256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150], [256 + Math.cos(a) * (170 + 70 * rays), 256 + Math.sin(a) * (170 + 70 * rays)]], 12, "#ffe066"); } }
  const pts: [number, number][] = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 58 : 140, an = -Math.PI / 2 + (k * Math.PI) / 5; pts.push([256 + Math.cos(an) * r, 262 + Math.sin(an) * r]); }
  p.poly(pts, "#ffc93b", 12);
  const inner = pts.map(([x, y]) => [256 + (x - 256) * 0.6, 262 + (y - 262) * 0.6] as [number, number]); p.poly(inner, "#ffe07a", 0);
  p.ell(214, 200, 16, 26, "rgba(255,255,255,0.85)", 0, 0, 360, 30);
};
/** the inspector's notebook (lined), a star drawn in pencil up to k (0..1), 400 x 300 */
const notebookDraw = (k: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[20, 40], [380, 24], [388, 270], [28, 286]], "#fbf6e6", 7);
  g.strokeStyle = "rgba(90,120,170,0.5)"; g.lineWidth = 3; for (let y = 70; y < 270; y += 26) { g.beginPath(); g.moveTo(36, y + 2); g.lineTo(372, y - 14); g.stroke(); }
  g.strokeStyle = "#c8282e"; g.beginPath(); g.moveTo(70, 44); g.lineTo(78, 280); g.stroke();
  const pts: [number, number][] = []; for (let i = 0; i <= 10; i++) { const r = i % 2 ? 34 : 86, an = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([230 + Math.cos(an) * r, 160 + Math.sin(an) * r]); }
  const n = k * 10, whole = Math.floor(n);
  g.strokeStyle = "#2a2a30"; g.lineWidth = 7; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i <= whole; i++) g.lineTo(...pts[i]);
  if (whole < 10) { const [a, b] = pts[whole], [c, d] = pts[whole + 1], u = n - whole; g.lineTo(a + (c - a) * u, b + (d - b) * u); }
  g.stroke();
  if (k >= 1) { g.fillStyle = "rgba(255,201,59,0.55)"; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < 10; i++) g.lineTo(...pts[i]); g.fill(); }
  const tip = whole < 10 ? (() => { const [a, b] = pts[whole], [c, d] = pts[whole + 1], u = n - whole; return [a + (c - a) * u, b + (d - b) * u]; })() : pts[10];
  p.band([[tip[0], tip[1]], [tip[0] + 70, tip[1] - 90]], "#e8b83a", 14, 2.4, "round"); p.poly([[tip[0], tip[1]], [tip[0] + 6, tip[1] - 16], [tip[0] + 14, tip[1] - 8]], "#2a2a30", 2);
};
const flyDraw = (w: number) => (p: Pen) => { p.ell(32, 36, 9, 7, "#1a1a1e", 2); p.ell(26, 26 - 4 * w, 9, 5, "rgba(220,230,240,0.8)", 2, 0, 360, -30); p.ell(38, 26 - 4 * w, 9, 5, "rgba(220,230,240,0.8)", 2, 0, 360, 30); };
const markDraw = (txt: string, col: string) => (p: Pen) => { const g = p.g; g.font = `900 110px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.lineJoin = "round"; g.strokeStyle = "#1a1418"; g.strokeText(txt, 64, 70); g.fillStyle = col; g.fillText(txt, 64, 70); };
const bigNum = (txt: string) => (p: Pen) => { const g = p.g; g.font = `900 150px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 22; g.lineJoin = "round"; g.strokeStyle = "#1a1418"; g.strokeText(txt, 400, 110); g.fillStyle = "#ffffff"; g.fillText(txt, 400, 110); };
const confettiDraw = (k: number) => (p: Pen) => p.poly([[10, 20], [54, 10], [58, 30], [14, 40]], ["#e8323a", "#ffd43b", "#3a8ae0", "#3ab86a", "#ffffff"][k % 5], 3);
const paperDraw = (k: number) => (p: Pen) => { const s = Math.max(0.2, Math.abs(Math.cos(k * Math.PI * 2))); p.poly([[64 - 40 * s, 20], [64 + 40 * s, 26], [64 + 36 * s, 110], [64 - 42 * s, 104]], "#b8252c", 4); };

// ---------------- 1 (and 21): the hook ----------------
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const [kx, , kz] = KITCHEN, glance = t > GLANCE_T && t < GLANCE_T + 1.3;
  actor(out, cam, W(1, CHEF, "chef"), [kx, 0, kz], t, { prop: "star", expr: glance ? "shock" : t > PULL_T0 + 1.4 ? "laugh" : "grin", look: glance ? -1 : 0.3, headTilt: q(4 * Math.sin(t * 1.6), 2), tilt: q(2 * Math.sin(t * 1.3), 2) }, 1);
  if (glance) out.fx.push({ key: "excl", cw: 128, ch: 140, draw: markDraw("!?", "#ff4a3a"), x: kx - 0.45, y: 2.1, z: kz + 0.2, w: 0.3 * pop(t, GLANCE_T, 0.2), h: 0.33 * pop(t, GLANCE_T, 0.2) });
  // the star twinkles: sparkles around it
  for (let k = 0; k < 4; k++) { const ph = (t * 1.4 + k * 0.25) % 1, s = Math.sin(ph * Math.PI); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: kx + 0.4 + 0.3 * Math.cos(k * 1.7), y: 2.32 + 0.25 * Math.sin(k * 2.1), z: kz + 0.1, w: 0.12 * s, h: 0.12 * s, glow: 1.6, additive: true }); }
  out.fx.push({ key: "starGlow", cw: 256, ch: 256, draw: glowDraw(255, 220, 120), x: kx + 0.36, y: 2.28, z: kz + 0.05, w: 0.7, h: 0.7, glow: 0.5, additive: true, soft: true });
  // steam off the pots on the left line
  for (let j = 0; j < 4; j++) { const v = ((t * 0.5 + j / 4) % 1), sd = j % 4; out.fx.push({ key: `steam${sd}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd + 8, 0.25 * (1 - v)), x: kx - 3.0, y: 1.4 + 1.2 * v, z: kz - 0.4 + j * 1.0, w: 0.5 + 0.8 * v, h: 0.5 + 0.8 * v, soft: true }); }
};

// ---------------- 2: 1900, the street ----------------
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const z = SHOPFRONT_Z + 0.75, wv = t > T0(2) + 0.9;
  actor(out, cam, W(2, ANDRE(), "andre"), [-0.75, 0.14, z], t, wv ? { wave: q(Math.sin(t * 8), 10), expr: "grin" } : { expr: "smile", look: 1 });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [0.85, 0.14, z + 0.1], t, wv ? { prop: "tire", expr: "laugh", look: -1 } : { prop: "tire", expr: "smile" });
  // townsfolk crossing and walking the pavements
  const people: [number, Path][] = [
    [0, [[T0(2), -16, -5.2], [T0(2) + 6, -4, -5.2]]], [1, [[T0(2), 9, 5.0], [T0(2) + 6, -3, 5.0]]], [2, [[T0(2), -9, 2.4], [T0(2) + 6, 3, 1.8]]], [4, [[T0(2), 14, -5.3], [T0(2) + 6, 5, -5.3]]],
  ];
  people.forEach(([v, path], i) => walker(out, cam, W(20 + i, TOWN(v), "town" + v), path, t, path[0][2] < -4 || path[0][2] > 4 ? 0.14 : 0, () => ({ expr: "neutral" })));
  void STREET;
};

// ---------------- 3: in the shop ----------------
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP, tt = t - T0(3);
  walker(out, cam, W(2, ANDRE(), "andre"), [[T0(3), sx - 2.6, sz + 0.3], [T0(3) + 1.5, sx - 0.65, sz + 0.1], [T0(3) + 2.4, sx - 0.65, sz + 0.1]], t, 0, (_, mv) => ({ expr: mv ? "grin" : "smile", fo: { prop: "tire" } }));
  actor(out, cam, W(3, EDOUARD(), "edouard"), [sx + 0.45, 0, sz + BEHIND_Z], t, { gesture: "write", gk: q(Math.sin(t * 7), 8), expr: "smile", look: -1 });
  void tt;
};

// ---------------- 4: "Problem:" ----------------
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP, tt = t - T0(4), shrug = tt > 1.0;
  actor(out, cam, W(2, ANDRE(), "andre"), [sx - 0.42, 0, sz + BEHIND_Z], t, shrug ? { gesture: "shrug", expr: "nervous", look: 0 } : { expr: "neutral", look: 1, headTilt: 6 });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [sx + 0.45, 0, sz + BEHIND_Z - 0.05], t, shrug ? { gesture: "shrug", expr: "sad", look: 0 } : { expr: "neutral", look: -1, headTilt: -6 });
  if (tt > 0.5) out.fx.push({ key: "q?", cw: 128, ch: 140, draw: markDraw("?", "#ffd43b"), x: sx + 0.02, y: 2.05, z: sz + BEHIND_Z + 0.2, w: 0.26 * pop(t, T0(4) + 0.5), h: 0.28 * pop(t, T0(4) + 0.5) });
};

// ---------------- 5: the lonely car ----------------
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const x = loneX(t), z = SHOPFRONT_Z + 0.7, passed = x > 3;
  actor(out, cam, W(2, ANDRE(), "andre"), [-0.7, 0.14, z], t, passed ? { expr: "sad", headTilt: -8 } : { wave: q(Math.sin(t * 9), 10), expr: "grin", look: x < -0.5 ? -1 : 1 });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [0.8, 0.14, z + 0.1], t, passed ? { expr: "sad", gesture: "shrug" } : { prop: "tire", expr: "grin", look: x < 0.5 ? -1 : 1 });
  // the driver on the car's bench (moving with the car), the dust behind it
  out.places.push(person(cam, W(30, MOTORIST(0), "mot0"), x - 0.1, 0.35, 1.0, front, { mode: "sit", expr: "neutral", blink: lidAt(t, 30), look: 1, headTilt: q(4 * Math.sin(t * 20), 2) }, {}, 0.92));
  for (let j = 0; j < 4; j++) { const v = ((t * 1.3 + j / 4) % 1); out.fx.push({ key: `dust${j}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, j + 12, 0.3 * (1 - v)), x: x - 1.3 - 2.0 * v, y: 0.3 + 0.4 * v, z: 1.0, w: 0.6 + 1.0 * v, h: 0.5 + 0.8 * v, soft: true }); }
};

// ---------------- 6: nobody needs tyres ----------------
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP;
  actor(out, cam, W(2, ANDRE(), "andre"), [sx - 0.4, -0.12, sz + BEHIND_Z], t, { expr: "sad", headTilt: q(-10 + 2 * Math.sin(t * 0.9), 2), tilt: q(-4, 2), look: 0 });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [sx + 0.45, 0, sz + BEHIND_Z - 0.1], t, { expr: t % 3 < 1.6 ? "dazed" : "sad", gesture: "cross", headTilt: 8 });
  // a fly loops over the counter; a sigh puff
  const fa = t * 3.2; out.fx.push({ key: `fly${q((t * 30) % 2, 2)}`, cw: 64, ch: 64, draw: flyDraw(Math.round(t * 30) % 2), x: sx - 0.1 + 0.35 * Math.cos(fa), y: 1.75 + 0.15 * Math.sin(fa * 1.7), z: sz + COUNTER_Z + 0.2 + 0.2 * Math.sin(fa), w: 0.07, h: 0.07 });
  const sv = ((t - T0(6)) % 1.8) / 1.8; out.fx.push({ key: `sigh${q(sv, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, 9, 0.3 * (1 - sv)), x: sx - 0.35 + 0.2 * sv, y: 1.45 + 0.1 * sv, z: sz + BEHIND_Z + 0.4, w: 0.18 + 0.2 * sv, h: 0.12 + 0.12 * sv, soft: true });
};

// ---------------- 7: the idea ----------------
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP, up = t > BOOKUP_T;
  actor(out, cam, W(2, ANDRE(), "andre"), [sx - 0.38, 0, sz + BEHIND_Z], t, up ? { prop: "book", expr: "laugh", look: 0.3 } : { expr: t > BULB_T ? "shock" : "neutral", look: 0.5, headTilt: q(5 * Math.sin(t * 2), 2) });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [sx + 0.48, 0, sz + BEHIND_Z - 0.05], t, up ? { gesture: "up", gk: q(Math.sin(t * 10), 8), expr: "laugh" } : { expr: "neutral", look: -1 });
  const kb = pop(t, BULB_T, 0.25); if (kb > 0.01) out.fx.push({ key: "bulb", cw: 256, ch: 256, draw: bulbDraw, x: sx - 0.38, y: 1.92 + 0.03 * Math.sin(t * 6), z: sz + BEHIND_Z + 0.1, w: 0.38 * kb, h: 0.38 * kb, glow: 1.2 });
};

// ---------------- 8: the guide's pages ----------------
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  // the icons fan out along the camera's own right axis over the open book, so they stay evenly spaced on screen
  const [sx, , sz] = SHOP, bx = sx - 0.8, bz = sz - 0.85 + 0.1, r = cam.right;
  ICON_T.forEach((ti, k) => {
    const kk = pop(t, ti, 0.3); if (kk <= 0.01) return;
    const u = clamp01((t - ti) / 1.2), d = (k - 1.5) * 0.082 + 0.018;
    out.fx.push({ key: "icon" + k, cw: 256, ch: 256, draw: iconDraw(k), x: bx + r.x * d, y: COUNTER_Y + 0.07 + 0.06 * smooth(u) + 0.01 * Math.sin(t * 4 + k), z: bz + r.z * d, w: 0.074 * kk, h: 0.074 * kk });
  });
};

// ---------------- 9: handing out the books ----------------
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const z = -4.55, given = t > DRIVE_T - 0.6;
  actor(out, cam, W(2, ANDRE(), "andre"), [-1.2, 0.14, z], t, given ? { wave: q(Math.sin(t * 9), 10), expr: "laugh" } : { prop: "book", expr: "grin", look: 1 });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [4.0, 0.14, z - 0.1], t, given ? { gesture: "up", gk: q(Math.sin(t * 8), 8), expr: "laugh" } : { prop: "books", expr: "grin" });
  [0, 1].forEach((k) => {
    const p = carAway(k, t);
    out.places.push(person(cam, W(31 + k, MOTORIST(k + 1), "mot" + (k + 1)), p.x - 0.1, 0.35, p.z, front, { mode: "sit", expr: given ? "laugh" : "smile", blink: lidAt(t, 31 + k), prop: "book", headTilt: q(4 * Math.sin(t * 9 + k), 2) }, {}, 0.92));
    if (t > DRIVE_T + k * 0.45) for (let j = 0; j < 3; j++) { const v = ((t * 1.4 + j / 3) % 1); out.fx.push({ key: `dust${j}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (pp) => fxSmoke(pp, j + 12, 0.28 * (1 - v)), x: p.x - 1.3 - 1.5 * v, y: 0.3 + 0.4 * v, z: p.z, w: 0.6 + 0.8 * v, h: 0.5 + 0.7 * v, soft: true }); }
  });
};

// ---------------- 10: the tread wears on the road ----------------
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const x = roadCarX(t);
  out.places.push(person(cam, W(33, MOTORIST(3), "mot3"), x - 0.1, 0.35, ROAD_Z, front, { mode: "sit", expr: "grin", blink: lidAt(t, 33), headTilt: q(5 * Math.sin(t * 13), 2) }, {}, 0.92));
  for (let j = 0; j < 6; j++) { const v = ((t * 1.8 + j / 6) % 1); out.fx.push({ key: `dust${j % 4}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, (j % 4) + 12, 0.38 * (1 - v)), x: x - 0.9 - 2.2 * v, y: 0.15 + 0.5 * v, z: ROAD_Z + 0.75 + 0.2 * Math.sin(j), w: 0.4 + 1.1 * v, h: 0.3 + 0.8 * v, soft: true }); }
};

// ---------------- 11: a new tyre, ring ----------------
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP;
  actor(out, cam, W(3, EDOUARD(), "edouard"), [sx + 1.0, 0, sz + BEHIND_Z], t, t > RING_T - 0.3 ? { gesture: "row", gk: q(clamp01((t - RING_T + 0.3) / 0.3), 6), expr: "laugh" } : { expr: "grin", look: -1 });
  actor(out, cam, W(2, ANDRE(), "andre"), [sx - 0.05, 0, sz + BEHIND_Z + 0.05], t, { prop: "tire", expr: "grin", look: 1 });
  const kr = pop(t, RING_T, 0.2);
  if (kr > 0.01) {
    out.fx.push({ key: "ring", cw: 256, ch: 256, draw: ringDraw, x: sx + 1.15, y: COUNTER_Y + 0.5, z: sz + COUNTER_Z - 0.1, w: 0.5 * kr, h: 0.5 * kr, glow: 1.2 });
    for (let j = 0; j < 6; j++) { const u = clamp01((t - RING_T) / 0.9), a = -Math.PI / 2 + (j - 2.5) * 0.35; out.fx.push({ key: `coin${q(Math.cos(t * 12 + j), 6)}`, cw: 128, ch: 128, draw: coinDraw(q(Math.cos(t * 12 + j), 6)), x: sx + 1.15 + Math.cos(a) * -0.5 * u, y: COUNTER_Y + 0.35 + 0.6 * u - 0.9 * u * u, z: sz + COUNTER_Z + 0.05, w: 0.08, h: 0.08 }); }
  }
};

// ---------------- 12: 35,000 copies ----------------
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const z = SHOPFRONT_Z + 0.75;
  actor(out, cam, W(2, ANDRE(), "andre"), [0.25, 0.14, z - 0.1], t, { prop: "book", expr: "laugh", look: 1, wave: undefined });
  actor(out, cam, W(3, EDOUARD(), "edouard"), [1.35, 0.14, z - 0.15], t, { prop: "books", expr: "grin", look: 1 });
  // the queue on the pavement, stepping forward; one walks off with his book
  for (let k = 0; k < 7; k++) {
    const qx = 2.6 + k * 1.0 - 0.35 * smooth(((t - T0(12)) * 0.8 + k * 0.1) % 1);
    actor(out, cam, W(40 + k, TOWN(k + 1), "q" + k), [qx, 0.14, -5.1 + 0.15 * Math.sin(k)], t, { expr: k % 3 ? "smile" : "neutral", look: -1, prop: k === 0 ? "book" : null }, 0.97);
  }
  walker(out, cam, W(48, TOWN(3), "qwalk"), [[T0(12), 1.8, -4.4], [T0(12) + 4, 7.5, -2.0]], t, 0.14, () => ({ expr: "laugh", fo: { prop: "book" } }));
  // the count, and books flying off the pile
  if (t > COPY_T0 - 0.1) { const n = copiesAt(t); out.fx.push({ key: `n${Math.round(n / 250)}`, cw: 800, ch: 220, draw: bigNum(Math.round(n / 250) * 250 === 35000 ? "35,000" : (Math.round(n / 250) * 250).toLocaleString("en-US")), x: 1.6, y: 2.35 + 0.04 * Math.sin(t * 5), z: -4.9, w: 2.0, h: 0.55 }); }
  for (let j = 0; j < 5; j++) { const u = ((t * 0.9 + j / 5) % 1); out.fx.push({ key: `bk${q(u, 10)}`, cw: 128, ch: 128, draw: paperDraw(q(u, 10)), x: 0.8 + 3.2 * u, y: 1.2 + 0.9 * Math.sin(u * Math.PI), z: -5.3, w: 0.16, h: 0.16, rot: u * 6 + j }); }
};

// ---------------- 13: the secret inspector ----------------
const shot13 = (cam: CamInfo, t: number, out: Stage) => {
  const tt = t - SNEAK_T0, x = INN_X - 7 + 1.7 * Math.min(tt, 3.0) + 0.6, z = INN_FRONT_Z + 1.1, looking = Math.sin(tt * 4.5);
  actor(out, cam, W(50, INSPECTOR, "insp"), [x, 0.06 + bounce(t, 6) * 0.6, z], t, { mode: tt < 3.0 ? "stroll" : "stand", phase: q((tt * 1.1) % 1, 30), expr: looking > 0.6 ? "nervous" : "neutral", look: looking > 0 ? 1 : -1, headTilt: q(6 * looking, 2) });
  // diners on the terrace, a waiter with a napkin over his arm
  actor(out, cam, W(51, DINER(0), "din0"), [INN_X - 3.5, 0.44, INN_FRONT_Z + 3.0], t, { mode: "sit", expr: "smile", look: -1 }, 1, false);
  actor(out, cam, W(52, DINER(1), "din1"), [INN_X + 3.5, 0.44, INN_FRONT_Z + 3.0], t, { mode: "sit", expr: "laugh", look: 1 }, 1, false);
  actor(out, cam, W(53, WAITER, "waiter"), [INN_X + 1.8, 0.06, INN_FRONT_Z + 1.4], t, { expr: "neutral", look: -1 });
};

// ---------------- 14: the taste ----------------
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const [ix, , iz] = INN, wow = t > TASTE_T;
  actor(out, cam, W(50, INSPECTOR, "insp"), [ix, 0.4, iz - 0.62], t, { mode: "sit", prop: "spoon", expr: wow ? (t > TASTE_T + 0.7 ? "laugh" : "shock") : "neutral", look: 0 }, 1, false);
  if (wow) for (let k = 0; k < 3; k++) { const kk = pop(t, TASTE_T + k * 0.08, 0.2); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: ix - 0.3 + k * 0.3, y: 1.55 + 0.08 * k, z: iz - 0.4, w: 0.1 * kk, h: 0.1 * kk, glow: 1.5, additive: true }); }
  actor(out, cam, W(53, WAITER, "waiter"), [ix + 1.7, 0, iz - 1.9], t, { expr: "neutral", look: -1 });
  actor(out, cam, W(54, DINER(2), "din2"), [ix - 2.4, 0.4, iz - 2.85], t, { mode: "sit", expr: "smile" }, 1, false);
  actor(out, cam, W(55, DINER(3), "din3"), [ix + 2.4, 0.4, iz - 3.05], t, { mode: "sit", expr: "laugh" }, 1, false);
  for (let j = 0; j < 3; j++) { const v = ((t * 0.6 + j / 3) % 1); out.fx.push({ key: `steam${j}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, j + 8, 0.22 * (1 - v)), x: ix + 0.02 * j, y: 0.9 + 0.35 * v, z: iz + 0.08, w: 0.1 + 0.15 * v, h: 0.1 + 0.18 * v, soft: true }); }
};

// ---------------- 15: the notebook under the table ----------------
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  const [ix, , iz] = INN, k = clamp01((t - DRAW_T0) / (DRAW_T1 - DRAW_T0));
  actor(out, cam, W(50, INSPECTOR, "insp"), [ix, 0.4, iz - 0.62], t, { mode: "sit", gesture: "write", gk: q(Math.sin(t * 12), 8), expr: "grin", look: 0.6 }, 1, false);
  out.fx.push({ key: `nb${q(k, 24)}`, cw: 400, ch: 300, draw: notebookDraw(q(k, 24)), x: ix + 0.03, y: 0.72, z: iz + 0.45, w: 0.36, h: 0.27, rot: 0.05 });
};

// ---------------- 16: the star over the auberge ----------------
const STAR_POS: V3 = [INN_X, 4.95, INN_FRONT_Z + 0.4];
const starOver = (out: Stage, t: number, since: number) => {
  const k = pop(t, since, 0.45), rays = clamp01(1 - (t - since) / 1.2) * k;
  if (k <= 0.01) return;
  const s = 1.9 * k * (1 + 0.04 * Math.sin(t * 5));
  out.fx.push({ key: `bigStar${q(rays, 8)}`, cw: 512, ch: 512, draw: bigStarDraw(q(rays, 8)), x: STAR_POS[0], y: STAR_POS[1] + 0.06 * Math.sin(t * 2.4), z: STAR_POS[2], w: s, h: s, glow: 1.15 });
  out.fx.push({ key: "starGlow", cw: 256, ch: 256, draw: glowDraw(255, 220, 120), x: STAR_POS[0], y: STAR_POS[1], z: STAR_POS[2] - 0.05, w: 4.2 * k, h: 4.2 * k, glow: 0.6, additive: true, soft: true });
  for (let j = 0; j < 6; j++) { const ph = (t * 0.9 + j / 6) % 1, sv = Math.sin(ph * Math.PI); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: STAR_POS[0] + 1.6 * Math.cos(j * 1.05 + t * 0.4), y: STAR_POS[1] + 1.1 * Math.sin(j * 1.05 + t * 0.4), z: STAR_POS[2] + 0.1, w: 0.3 * sv, h: 0.3 * sv, glow: 1.6, additive: true }); }
};
const shot16 = (cam: CamInfo, t: number, out: Stage) => {
  starOver(out, t, STAR_T);
  const cheer = t > STAR_T + 0.2;
  actor(out, cam, W(51, DINER(0), "din0"), [INN_X - 3.5, 0.44, INN_FRONT_Z + 3.0], t, cheer ? { mode: "sit", gesture: "up", gk: q(Math.sin(t * 9), 8), expr: "laugh" } : { mode: "sit", expr: "smile" }, 1, false);
  actor(out, cam, W(52, DINER(1), "din1"), [INN_X + 3.5, 0.44, INN_FRONT_Z + 3.0], t, cheer ? { mode: "sit", gesture: "up", gk: q(Math.sin(t * 8 + 1), 8), expr: "laugh" } : { mode: "sit", expr: "smile" }, 1, false);
  actor(out, cam, W(53, WAITER, "waiter"), [INN_X + 1.4, 0.06, INN_FRONT_Z + 1.3], t, cheer ? { gesture: "up", gk: q(Math.sin(t * 10), 8), expr: "laugh" } : { expr: "neutral", look: 1 });
  actor(out, cam, W(56, TOWN(2), "chefOld"), [INN_X - 1.2, 0.06, INN_FRONT_Z + 1.0], t, cheer ? { wave: q(Math.sin(t * 9), 10), expr: "laugh" } : { expr: "smile" });
};

// ---------------- 17: the line of cars ----------------
const shot17 = (cam: CamInfo, t: number, out: Stage) => {
  starOver(out, t, STAR_T);
  for (let k = 0; k < 5; k++) { const x = queueX(k, t); out.places.push(person(cam, W(60 + k, MOTORIST(k), "qd" + k), x + 0.4, 0.6, -1.6, front, { mode: "sit", expr: k % 2 ? "grin" : "smile", blink: lidAt(t, 60 + k) }, {}, 0.95)); }
  walker(out, cam, W(66, DINER(1), "walkIn"), [[T0(17), INN_X - 4, -4.5], [T0(17) + 4, INN_X - 0.5, INN_FRONT_Z + 1.4]], t, 0.06, () => ({ expr: "laugh" }));
  walker(out, cam, W(67, DINER(3), "walkIn2"), [[T0(17), INN_X - 5.5, -4.6], [T0(17) + 4, INN_X - 1.6, INN_FRONT_Z + 1.6]], t, 0.06, () => ({ expr: "smile" }));
};

// ---------------- 18: the busy shop, 1926 ----------------
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const [sx, , sz] = SHOP;
  actor(out, cam, W(2, ANDRE(true), "andreOld"), [sx + 1.05, 0, sz + BEHIND_Z], t, t > RING2_T - 0.3 ? { gesture: "row", gk: q(clamp01((t - RING2_T + 0.3) / 0.3), 6), expr: "laugh" } : { expr: "grin" });
  actor(out, cam, W(3, EDOUARD(true), "edouardOld"), [sx - 0.6, 0, sz + BEHIND_Z], t, { prop: "tire", expr: "laugh", look: 1 });
  for (let k = 0; k < 4; k++) actor(out, cam, W(70 + k, MOTORIST(k), "cust" + k), [sx - 1.9 + k * 1.25, 0, sz - 0.05 + 0.3 * (k % 2)], t, { prop: k % 2 ? "tire" : "book", expr: k % 2 ? "grin" : "smile", look: k < 2 ? 1 : -1 }, 1);
  const kr = pop(t, RING2_T, 0.2);
  if (kr > 0.01) {
    out.fx.push({ key: "ring", cw: 256, ch: 256, draw: ringDraw, x: sx + 1.15, y: COUNTER_Y + 0.5, z: sz + COUNTER_Z - 0.1, w: 0.5 * kr, h: 0.5 * kr, glow: 1.2 });
    for (let j = 0; j < 8; j++) { const u = clamp01((t - RING2_T) / 0.9), a = (j - 3.5) * 0.3; out.fx.push({ key: `coin${q(Math.cos(t * 12 + j), 6)}`, cw: 128, ch: 128, draw: coinDraw(q(Math.cos(t * 12 + j), 6)), x: sx + 1.15 + a * u, y: COUNTER_Y + 0.35 + 0.7 * u - 1.0 * u * u, z: sz + COUNTER_Z + 0.05, w: 0.08, h: 0.08 }); }
  }
};

// ---------------- 19: today: a chef wins a star ----------------
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  const [kx, , kz] = KITCHEN, won = t > WIN_T + 0.35;
  actor(out, cam, W(1, CHEF, "chef"), [kx, 0, kz], t, won ? { prop: "star", expr: "laugh", headTilt: q(5 * Math.sin(t * 3), 2) } : { expr: "neutral", look: 0, gesture: t > WIN_T - 0.4 ? "up" : undefined, gk: 0 });
  actor(out, cam, W(4, COOK(0), "cook0"), [kx - 0.8, 0, kz - 0.35], t, won ? { gesture: "up", gk: q(Math.sin(t * 9), 8), expr: "laugh" } : { expr: "smile", look: 1 });
  actor(out, cam, W(5, COOK(1), "cook1"), [kx + 0.82, 0, kz - 0.3], t, won ? { gesture: "up", gk: q(Math.sin(t * 8 + 1), 8), expr: "laugh" } : { expr: "smile", look: -1 });
  if (!won) { const u = clamp01((t - WIN_T + 0.6) / 0.95); if (u > 0) out.fx.push({ key: "bigStar0", cw: 512, ch: 512, draw: bigStarDraw(0), x: kx + 0.3, y: 3.2 - 1.6 * smooth(u), z: kz + 0.05, w: 0.38, h: 0.38, rot: (1 - u) * 6, glow: 1.15 }); }
  if (won) for (let j = 0; j < 22; j++) { const u = clamp01((t - WIN_T - 0.35) / 2.0), x = kx - 1.6 + hh(j, 1) * 3.2, y = 3.0 - 2.6 * u * (0.7 + 0.6 * hh(j, 2)); if (y > 0.1) out.fx.push({ key: "conf" + (j % 5), cw: 64, ch: 50, draw: confettiDraw(j % 5), x, y, z: kz + 0.3 + hh(j, 3) * 0.8, w: 0.07, h: 0.055, rot: t * (4 + hh(j, 4) * 6) + j }); }
};

// ---------------- 20: the chef, his star, a tyre ----------------
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  const [kx, , kz] = KITCHEN, seen = t > ROLL_T + 0.1;
  actor(out, cam, W(1, CHEF, "chef"), [kx, 0, kz], t, { prop: "star", expr: seen ? (t > ROLL_T + 1.3 ? "laugh" : "shock") : "grin", look: seen && t < ROLL_T + 1.3 ? -1 : 0, headTilt: q(seen ? -6 : 4 * Math.sin(t * 2), 2) });
  if (seen) out.fx.push({ key: "excl2", cw: 128, ch: 140, draw: markDraw("!?", "#ff4a3a"), x: kx - 0.45, y: 1.95, z: kz + 0.2, w: 0.3 * pop(t, ROLL_T + 0.1), h: 0.33 * pop(t, ROLL_T + 0.1) });
  for (let k = 0; k < 3; k++) { const ph = (t * 1.3 + k / 3) % 1, s = Math.sin(ph * Math.PI); out.fx.push({ key: "sparkle", cw: 128, ch: 128, draw: sparkleDraw, x: kx + 0.42 + 0.25 * Math.cos(k * 2.1), y: 2.3 + 0.2 * Math.sin(k * 1.7), z: kz + 0.1, w: 0.1 * s, h: 0.1 * s, glow: 1.6, additive: true }); }
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const al = alias(id);
  setLight(SHOTS[al.id - 1].light);
  findSun(cam, SUN);
  SHOTS_FN[al.id - 1](cam, t, out);
  void FPS; void T1; void hh;
  return out;
};
export { FPS };
