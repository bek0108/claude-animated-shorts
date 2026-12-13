// Cast and effects of "The Man Who Walked Out", shot by shot. Vincenzo Peruggia (thin moustache, flat cap, the white
// work smock; at home in his waistcoat; in Florence in his brown suit), the guard asleep in his chair, the plumber who
// opens the door, the inspector, the queue of suspects, Picasso in his striped shirt, two officers in kepis, the
// Florentine dealer with his loupe, today's crowd with their phones. Effects: whistled notes, Zzz, the thought bubble,
// the glint on the case glass, sweat, the knock, the newspapers, the flipping calendar, the glow in the trunk, phone
// flashes.
import { Pen, Outfit, FrontOpts, SideOpts, SKINS, fxNote } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight, viewOf } from "./cards";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, Path, along,
  walkW, walkX, WALK_Z, GUARD, ML_X, ML_Y, ML_Z, V_WALL, V_STAIR, V_DOOR, STAIR, NEWS, OFFICE, APT, FLOR, MODERN, TRUNK, APT_DOOR,
  P5, P8, P12, P15plumber, P15vinc, P19a, P21a, P21b, Q17, P26, lumpAt, lidOpen, CASE_D,
} from "./story";

// ---------------- outfits ----------------
const SMOCK = "#f2efe6";
const VINC: Outfit = { jacket: SMOCK, dress: SMOCK, smock: true, pants: "#3a3a44", boots: "#3a2a20", hat: "flatcap", cap: "#4e4a44", moustache: "#2a1e16", skin: SKINS[1] };
const VINC_HOME: Outfit = { jacket: "#6a5a44", pants: "#45454e", boots: "#3a2a20", hat: "hair", hair: "#2a1e16", moustache: "#2a1e16", skin: SKINS[1] };
const VINC_SUIT: Outfit = { jacket: "#6a4a30", pants: "#4a3a2c", boots: "#2a1e16", hat: "flatcap", cap: "#3a3430", moustache: "#2a1e16", skin: SKINS[1], buttons: "#2a1e16" };
const GUARD_O: Outfit = { jacket: "#26304a", pants: "#26304a", boots: "#1a1a1e", hat: "kepi", cap: "#1e2640", moustache: "#b8b8b8", skin: SKINS[0], build: "stout", buttons: "#d8c060" };
const PLUMBER: Outfit = { jacket: "#3a5a8a", pants: "#2e3e5a", boots: "#3a2a1c", hat: "cap", cap: "#3a3a3e", moustache: "#6a4426", skin: SKINS[2] };
const POLICE: Outfit = { jacket: "#1e2640", pants: "#1e2640", boots: "#121216", hat: "kepi", cap: "#1a2036", moustache: "#2a1e16", skin: SKINS[0], buttons: "#d8c060", belt: "#121216" };
const POLICE2: Outfit = { ...POLICE, moustache: "#6a4426", skin: SKINS[2] };
const INSPECTOR: Outfit = { jacket: "#3a3a42", pants: "#2e2e34", boots: "#121216", hat: "bowler", moustache: "#3a2a1e", skin: SKINS[0] };
const PICASSO: Outfit = { jacket: "#f4f2ec", stripes: "#1e2a4a", pants: "#3a3a3a", boots: "#2a1e16", hat: "hair", hair: "#141414", skin: SKINS[2] };
const DEALER: Outfit = { jacket: "#2a2a32", pants: "#2a2a32", boots: "#121216", hat: "bald", moustache: "#d8d8d8", skin: SKINS[0], glasses: true, build: "stout" };
const SUSPECTS: Outfit[] = [
  { jacket: "#5a4a3a", pants: "#3a3a3a", boots: "#1e1e1e", hat: "tophat", moustache: "#2a2a2a", skin: SKINS[0] },
  { jacket: "#8a3a3a", dress: "#6a2a3a", pants: "#2a2a2a", boots: "#2a1e16", hat: "bonnet", skin: SKINS[1] },
  { jacket: "#4a5a3a", pants: "#3a3a2a", boots: "#3a2a1c", hat: "flatcap", cap: "#5a5040", skin: SKINS[2], moustache: "#3a2a1e" },
  { jacket: "#2a3a5a", pants: "#2a2a3a", boots: "#1e1e1e", hat: "bowler", skin: SKINS[3], beard: "#2a1e16" },
  { jacket: "#7a6a4a", pants: "#4a4a4a", boots: "#2a1e16", hat: "fedora", cap: "#4a3e30", skin: SKINS[0] },
  { jacket: "#3a2a4a", dress: "#2a4a6a", pants: "#2a2a2a", boots: "#2a1e16", hat: "bonnet", skin: SKINS[2] },
];
const TOURIST = (k: number): Outfit => {
  const jk = ["#e2453c", "#2a9aa8", "#f2c21b", "#7a4ab0", "#3a7a3a", "#f08a2c", "#2a4ae0", "#e8e4dc", "#d84a8a", "#4a4a52"][k % 10];
  const kid = k % 7 === 3;
  return { jacket: jk, pants: ["#3b5b9a", "#2a2a2e", "#8a7a6a", "#5a3a2a"][k % 4], boots: ["#f4f1ea", "#1e1e22", "#c8a070"][k % 3], hat: k % 3 === 0 ? "cap" : "hair", cap: ["#2a2a2e", "#e2453c", "#2a6ae0"][k % 3], hair: ["#1a1a1a", "#6a4426", "#c8a050", "#3a2a1e"][k % 4], skin: SKINS[k % 4], build: kid ? "kid" : k % 5 === 1 ? "stout" : "adult", glasses: k % 4 === 2 };
};
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const vincW = (lump: number) => W(1, { ...VINC, lump: q(lump, 8) }, `vinc${q(lump, 8)}`);
const vHome = W(2, VINC_HOME, "vhome"), vSuit = W(3, VINC_SUIT, "vsuit"), guard = W(4, GUARD_O, "guard"), plumber = W(5, PLUMBER, "plumber");
const cop = W(6, POLICE, "cop"), cop2 = W(7, POLICE2, "cop2"), insp = W(8, INSPECTOR, "insp"), picasso = W(9, PICASSO, "picasso"), dealer = W(10, DEALER, "dealer");
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; so?: SideOpts; stride?: number };
/** a walker: side-view planted steps while moving (a front stroll when coming at the lens), alive when standing */
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, live: (t: number, moving: boolean) => Live, scale = 1, yOf: (x: number) => number = () => 0) => {
  const a = along(path, t), L = live(t, a.moving), y = yOf(a.x);
  const stride = L.stride ?? 0.72, blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, a.x, a.z, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60), expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, a.x, y, a.z, v, { mode: "stroll", phase: ph, expr, blink, ...L.fo }, { mode: "march", phase: ph, expr, blink, stomp: 0.55, stride: stride * Math.max(0.35, v.fs), ...L.so }, scale));
  } else {
    const sway = 2.2 * Math.sin(t * 1.3 + who.i), look = L.fo?.look ?? q(Math.sin(t * 0.9 + who.i * 1.7), 4);
    out.places.push(person(cam, who, a.x, y, a.z, front, { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(sway, 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), look, ...L.fo }, {}, scale));
  }
  blob(out, a.x, y + 0.01, a.z, scale);
  return a;
};
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, mirror = false, scale = 1, shadow = true) => {
  const pl = person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale);
  if (mirror) pl.mirror = true;
  out.places.push(pl);
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
/** a seated card: hips on a seat about 0.45 m up */
const SIT_DY = 0.0;
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"]) => (t > a && t < b && Math.sin(t * 22) > 0 ? open : base);
const ahead = (cam: CamInfo, d: number, rx: number, uy: number): V3 => {
  const r = cam.right, fx = r.z, fz = -r.x, n = Math.hypot(fx, fz) || 1;
  return [cam.pos.x + (fx / n) * d + r.x * rx, cam.pos.y + uy, cam.pos.z + (fz / n) * d + r.z * rx];
};

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const noteDraw = (k: number) => (p: Pen) => fxNote(p, k, "#2a2a44");
const zDraw = (p: Pen) => { const g = p.g; g.font = `900 110px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.lineJoin = "round"; g.strokeStyle = "#ffffff"; g.strokeText("Z", 64, 64); g.fillStyle = "#3a4a8a"; g.fillText("Z", 64, 64); };
const dropDraw = (p: Pen) => { p.poly([[64, 10], [92, 70], [88, 96], [64, 112], [40, 96], [36, 70]], "#8fd0ff", 6); p.ell(56, 80, 8, 12, "rgba(255,255,255,0.8)", 0); };
const glintDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); };
const glowDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, "rgba(255,240,190,0.95)"); gr.addColorStop(0.35, "rgba(255,220,140,0.5)"); gr.addColorStop(1, "rgba(255,200,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const flashDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(230,240,255,0.7)"); gr.addColorStop(1, "rgba(200,220,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); for (const a of [0, Math.PI / 2]) { g.save(); g.translate(64, 64); g.rotate(a + 0.4); g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(-60, -2, 120, 4); g.restore(); } };
const knockDraw = (p: Pen) => {
  for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; p.stroke([[256 + Math.cos(a) * 70, 200 + Math.sin(a) * 70], [256 + Math.cos(a) * 140, 200 + Math.sin(a) * 140]], 12, "#141016"); }
  const g = p.g; g.font = `900 92px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 18; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText("KNOCK!", 256, 330); g.fillStyle = "#ffd43b"; g.fillText("KNOCK!", 256, 330);
};
const bangDraw = (p: Pen) => { const g = p.g; g.font = `900 150px ${MONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 24; g.lineJoin = "round"; g.strokeStyle = "#141016"; g.strokeText("?!", 128, 128); g.fillStyle = "#ff3a30"; g.fillText("?!", 128, 128); };
/** the thought bubble: a masked burglar with a swag bag; k > 0 strikes a red cross through him */
const bubbleDraw = (k: number) => (p: Pen) => {
  for (const [x, y, r] of [[60, 470, 16], [100, 420, 26]] as const) p.ell(x, y, r, r, "#ffffff", 6);
  const pts: [number, number][] = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, rr = 1 + 0.08 * Math.sin(i * 2.1); pts.push([270 + Math.cos(a) * 200 * rr, 210 + Math.sin(a) * 170 * rr]); }
  p.poly(pts, "#ffffff", 7);
  // the burglar: striped jumper, black eye mask, cap, a sack over the shoulder
  p.ell(270, 300, 54, 64, "#f4f2ec", 6); for (let y = 262; y < 360; y += 20) p.stroke([[222, y], [318, y]], 9, "#141016");
  p.ell(270, 300, 54, 64, null, 6);
  p.ell(270, 180, 50, 52, "#f0c8a0", 6); p.poly([[222, 170], [318, 170], [314, 194], [226, 194]], "#141016", 0);
  p.ell(252, 182, 9, 7, "#ffffff", 0); p.ell(290, 182, 9, 7, "#ffffff", 0);
  p.poly([[222, 150], [318, 150], [312, 118], [228, 118]], "#2a2a2e", 5);
  p.ell(360, 250, 50, 56, "#b8905a", 6); p.stroke([[330, 210], [300, 238]], 6);
  if (k > 0) { p.g.globalAlpha = Math.min(1, k); p.stroke([[160, 90], [160 + 230 * k, 90 + 250 * k]], 30, "#e8322a"); if (k > 0.5) p.stroke([[390, 90], [390 - 230 * (k - 0.5) * 2, 90 + 250 * (k - 0.5) * 2]], 30, "#e8322a"); p.g.globalAlpha = 1; }
};
/** a front page (600 x 800): masthead, a big headline, a picture, columns of type */
const paperDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "#efe8d4"; g.fillRect(0, 0, 600, 800); g.strokeStyle = "#2a2622"; g.lineWidth = 6; g.strokeRect(3, 3, 594, 794);
  const mast = ["LE PETIT MATIN", "THE DAILY COURIER", "IL CORRIERE"][k], head = ["LA JOCONDE VOLÉE !", "MONA LISA STOLEN!", "DOVE È LA GIOCONDA?"][k];
  g.fillStyle = "#1e1a16"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold 54px ${SERIF}`; g.fillText(mast, 300, 64); g.fillRect(30, 104, 540, 5); g.fillRect(30, 114, 540, 2);
  g.font = `900 ${k === 2 ? 54 : 62}px ${SERIF}`; g.fillText(head, 300, 170);
  // the picture: the empty wall with its four hooks (k 0), the painting (k 1), a question mark over a frame (k 2)
  g.fillStyle = "#cfc6ae"; g.fillRect(60, 220, 300, 340); g.strokeStyle = "#2a2622"; g.lineWidth = 4; g.strokeRect(60, 220, 300, 340);
  if (k === 0) { g.strokeStyle = "#6a6050"; g.setLineDash([12, 10]); g.strokeRect(130, 270, 160, 230); g.setLineDash([]); g.fillStyle = "#2a2622"; for (const [x, y] of [[150, 262], [270, 262], [150, 508], [270, 508]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }
  else if (k === 1) { g.fillStyle = "#6a6448"; g.fillRect(130, 260, 160, 250); g.fillStyle = "#2a2018"; g.beginPath(); g.ellipse(210, 470, 70, 60, 0, Math.PI, 0); g.fill(); g.fillStyle = "#c8a870"; g.beginPath(); g.ellipse(210, 345, 30, 40, 0, 0, 7); g.fill(); g.fillStyle = "#2a2018"; g.beginPath(); g.ellipse(210, 320, 34, 24, 0, Math.PI, 0); g.fill(); g.strokeStyle = "#a8803a"; g.lineWidth = 10; g.strokeRect(126, 256, 168, 258); }
  else { g.strokeStyle = "#a8803a"; g.lineWidth = 12; g.strokeRect(130, 260, 160, 250); g.font = `900 180px ${SERIF}`; g.fillStyle = "#2a2622"; g.fillText("?", 210, 390); }
  g.fillStyle = "rgba(40,36,30,0.55)"; for (let c = 0; c < 2; c++) for (let i = 0; i < (c ? 22 : 8); i++) { const x = c ? 30 : 380, w = c ? 540 : 190, y = c ? 590 + i * 9 : 230 + i * 40; if (c && y > 780) break; g.fillRect(x, y, w * (0.7 + 0.3 * ((i * 37) % 10) / 10), c ? 4 : 6); }
};
/** the wall calendar: a big year and a month, a torn top strip */
const calDraw = (year: number, month: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "#f4efe2"; g.fillRect(10, 10, 236, 300); g.strokeStyle = "#2a2622"; g.lineWidth = 5; g.strokeRect(10, 10, 236, 300);
  g.fillStyle = "#b83a2a"; g.fillRect(10, 10, 236, 60); g.fillStyle = "#2a2622"; g.beginPath(); g.arc(128, 18, 8, 0, 7); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.font = `bold 44px ${SERIF}`; g.fillText(String(year), 128, 42);
  g.fillStyle = "#2a2622"; g.font = `bold 30px ${SERIF}`; g.fillText(["JANV.", "FÉVR.", "MARS", "AVRIL", "MAI", "JUIN", "JUIL.", "AOÛT", "SEPT.", "OCT.", "NOV.", "DÉC."][month % 12], 128, 96);
  g.fillStyle = "rgba(42,38,34,0.7)"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(28 + c * 30, 130 + r * 34, 18, 14);
};
const pageDraw = (p: Pen) => { p.poly([[10, 10], [246, 10], [246, 200], [10, 310]], "#f4efe2", 5); };

// ---------------- the shots ----------------
/** Vincenzo walking out, side on, whistling (shots 1 and 28) */
const walkOut = (cam: CamInfo, t: number, out: Stage, id: number) => {
  const w = walkW(id, t), x = walkX(w), dist = Math.max(0, w + 10) * 1.0, ph = q((dist / (1.6 * 0.72)) % 1, 60);
  out.places.push(person(cam, vincW(1), x, 0, WALK_Z, { side: true, mirror: false }, {}, { mode: "march", phase: ph, expr: "whistle", blink: lidAt(t, 1), stomp: 0.5, stride: 0.72 }));
  blob(out, x, 0.01, WALK_Z);
  // whistled notes drifting up from his lips
  for (let j = 0; j < 3; j++) { const k = ((w * 0.7 + j / 3) % 1 + 1) % 1; out.fx.push({ key: "note" + (j % 2), cw: 256, ch: 256, draw: noteDraw(j % 2), x: x + 0.32 + 0.35 * k, y: 1.72 + 0.45 * k, z: WALK_Z + 0.05, w: 0.16 * Math.sin(Math.PI * k), h: 0.16 * Math.sin(Math.PI * k), rot: 0.3 * Math.sin(k * 6 + j) }); }
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => walkOut(cam, t, out, 1);
const shot28 = (cam: CamInfo, t: number, out: Stage) => walkOut(cam, t, out, 28);
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  const a0 = walkX(walkW(2, T0(2))), path: Path = [[T0(2), a0, WALK_Z], [T1(2) + 0.2, walkX(walkW(2, T1(2) + 0.2)), WALK_Z + 0.3]];
  walker(out, cam, vincW(1), path, t, () => ({ expr: "smile", fo: { look: 1, lift: 30, headTilt: q(-6 + 3 * Math.sin(t * 5), 2) } }));
  // the guard, asleep in his chair, head lolling; Zzz rising
  actor(out, cam, guard, [GUARD[0], SIT_DY, GUARD[2]], t, { mode: "sit", expr: "neutral", blink: 1, headTilt: q(14 + 4 * Math.sin(t * 1.6), 2), tilt: q(4, 2), gesture: "cross" }, false, 1, false);
  for (let j = 0; j < 3; j++) { const k = ((t * 0.6 + j / 3) % 1); out.fx.push({ key: "zz", cw: 128, ch: 128, draw: zDraw, x: GUARD[0] + 0.25 + 0.3 * k, y: 1.45 + 0.5 * k, z: GUARD[2] - 0.05, w: 0.12 + 0.08 * k, h: 0.12 + 0.08 * k, rot: -0.2 }); }
};
const V_WORK: V3 = [ML_X - 0.68, 0, ML_Z + 0.55];
const shot3 = (cam: CamInfo, t: number, out: Stage) => actor(out, cam, vincW(0), V_WORK, t, { prop: ["screwdriver", q(Math.sin(t * 9), 6)], expr: "stern", look: 1, headTilt: q(-6, 2) });
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(4);
  actor(out, cam, vincW(0), V_WORK, t, u < 0.5 ? { prop: ["screwdriver", 0], expr: "neutral", look: 1 } : { gesture: "shrug", expr: "grin", look: 0, headTilt: q(8 * Math.sin(t * 3), 2) });
  const k = pop(t, T0(4) + 0.05, 0.3), x = smooth((u - 0.45) / 0.35);
  if (k > 0.01) out.fx.push({ key: `bub${q(x, 10)}`, cw: 512, ch: 512, draw: bubbleDraw(q(x, 10)), x: V_WORK[0] + 0.3, y: 2.05, z: V_WORK[2] + 0.1, w: 0.62 * k, h: 0.62 * k });
};
const shot5 = (cam: CamInfo, t: number, out: Stage) => walker(out, cam, vincW(0), P5(), t, () => ({ expr: "smile", so: { carry: "briefcase" }, fo: { prop: "briefcase" } }));
const shot6 = (cam: CamInfo, t: number, out: Stage) => actor(out, cam, vincW(0), V_WORK, t, { expr: "smile", look: q(lin01(t, T0(6), T0(6) + 0.3), 4), headTilt: q(-4, 2), blink: 0 });
const lin01 = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const shot7 = (_cam: CamInfo, t: number, out: Stage) => {
  const u = (t - T0(7) - 0.5) / 1.1;
  if (u > 0 && u < 1) out.fx.push({ key: "glint", cw: 256, ch: 512, draw: glintDraw, x: ML_X - 0.6 + 1.2 * u, y: ML_Y, z: ML_Z + CASE_D + 0.02, w: 0.22, h: 1.3, rot: -0.5, additive: true, glow: 1.3 });
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(8);
  walker(out, cam, vincW(0), P8(), t, (tt, mv) => ({ expr: mv ? "nervous" : "nervous", fo: { look: mv ? 0 : q(Math.sin((tt - T0(8)) * 5), 4), headTilt: q(mv ? 0 : 10 * Math.sin((tt - T0(8)) * 5), 2) }, stride: 0.6 }));
  void u;
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(9);
  actor(out, cam, vincW(0), V_WALL, t, u < 0.55 ? { gesture: "up", gk: 0.2, expr: "nervous", look: -1 } : { prop: "hold", expr: u < 1.1 ? "shock" : "grin", look: 0, tilt: q(-3, 2) });
};
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(10);
  actor(out, cam, vincW(0), V_STAIR, t, { prop: "hold", expr: u < 1.2 ? "stern" : "smile", look: u < 0.8 ? 1 : 0, tilt: q(3 * Math.sin(u * 6), 2) });
};
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(11);
  actor(out, cam, vincW(lumpAt(11, t)), V_STAIR, t, u < 0.6 ? { prop: "hold", expr: "nervous", look: 0 } : { gesture: "pocket", gk: q(u * 2, 8), expr: "smile", look: q(Math.sin(u * 6), 4) });
};
const shot12 = (cam: CamInfo, t: number, out: Stage) => walker(out, cam, vincW(1), P12(), t, () => ({ expr: "smile" }));
const shot13 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(13), shake = u > 0.25 && u < 1.0;
  actor(out, cam, vincW(1), V_DOOR, t, { gesture: "point", gk: shake ? q(Math.sin(u * 40), 4) : 0, expr: u < 0.6 ? "stern" : "shock", look: 1, tilt: q(shake ? 3 * Math.sin(u * 40) : 0, 2) });
  if (shake) for (const s of [-1, 1]) out.fx.push({ key: "rattle", cw: 128, ch: 128, draw: (p: Pen) => { p.stroke([[30, 40], [60, 64]], 8); p.stroke([[30, 88], [60, 70]], 8); }, x: V_DOOR[0] + 0.32, y: 1.15 + s * 0.08, z: V_DOOR[2] + 0.62, w: 0.12, h: 0.12, rot: s > 0 ? 0 : Math.PI });
};
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(14);
  actor(out, cam, vincW(1), V_DOOR, t, { prop: ["screwdriver", q(Math.sin(u * 14), 6)], expr: "nervous", look: 1, headTilt: q(-4 + 2 * Math.sin(u * 3), 2) });
  for (let j = 0; j < 2; j++) { const k = ((u * 1.4 + j * 0.5) % 1); out.fx.push({ key: "drop", cw: 128, ch: 128, draw: dropDraw, x: V_DOOR[0] - 0.12 + j * 0.24, y: 1.72 - 0.35 * k, z: V_DOOR[2] + 0.3, w: 0.06 * (1 - k * 0.3), h: 0.08 * (1 - k * 0.3) }); }
};
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(15), [sx, , sz] = STAIR;
  if (u < 1.0) walker(out, cam, plumber, P15plumber(), t, () => ({ expr: "neutral" }));
  else actor(out, cam, plumber, [sx + 2.75, 0, sz + 0.85], t, u < 1.35 ? { gesture: "shrug", expr: "neutral", look: -1 } : u < 1.85 ? { gesture: "point", gk: 0, expr: "smile", look: 1 } : { gesture: "point", gk: 0, expr: "smile", look: -1 }, u >= 1.35);
  if (u < 1.85) actor(out, cam, vincW(1), V_DOOR, t, { expr: u < 1.0 ? "shock" : "nervous", look: -1, gesture: u < 1.0 ? "pocket" : undefined, gk: q(u * 3, 8) });
  else walker(out, cam, vincW(1), P15vinc(), t, () => ({ expr: "nervous" }));
};
const shot16 = (_cam: CamInfo, t: number, out: Stage) => {
  const [nx, ny, nz] = NEWS;
  for (let k = 0; k < 3; k++) {
    const t0 = T0(16) + 0.15 + k * 0.5, u = clamp01((t - t0) / 0.45); if (u <= 0) continue;
    const e = 1 - (1 - u) ** 3, rot = (1 - e) * 7 + [-0.12, 0.1, -0.04][k], s = 0.4 + 0.6 * e;
    out.fx.push({ key: "paper" + k, cw: 600, ch: 800, draw: paperDraw(k), x: nx + [-0.55, 0.55, 0.0][k], y: ny + [1.5, 0.15, -1.3][k], z: nz + k * 0.02, w: 1.75 * s, h: 2.33 * s, rot });
  }
};
const shot17 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 6; k++) { const p = Q17(k, t); actor(out, cam, W(20 + k, SUSPECTS[k], "sus" + k), p, t, { expr: (["nervous", "stern", "sad", "nervous", "stern", "smile"] as const)[k], look: 1, gesture: k === 0 ? "shrug" : undefined, tilt: q(2 * Math.sin(t * 3 + k), 2) }); }
  actor(out, cam, insp, [OFFICE[0] + 0.25, SIT_DY, OFFICE[2] - 0.85], t, { mode: "sit", gesture: "write", gk: q(Math.sin(t * 9), 6), expr: "stern", look: -1 }, false, 1, false);
};
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(18), tx = OFFICE[0] + 3.05, tz = OFFICE[2] - 0.35;
  actor(out, cam, picasso, [tx, SIT_DY, tz - 0.75], t, { mode: "sit", gesture: u > 0.3 ? "up" : undefined, gk: q(u * 2, 8), expr: u > 0.25 ? "shock" : "neutral", look: 0, headTilt: q(4 * Math.sin(u * 8), 2) }, false, 1, false);
  actor(out, cam, insp, [tx + 0.95, 0, tz + 0.15], t, { gesture: "point", gk: q(Math.sin(u * 5), 4), expr: "stern", look: 1 }, true);
  const k = pop(t, T0(18) + 0.3, 0.2); if (k > 0.01) out.fx.push({ key: "bang", cw: 256, ch: 256, draw: bangDraw, x: tx + 0.3, y: 1.55, z: tz - 0.6, w: 0.32 * k, h: 0.32 * k });
};
const V_APT: V3 = [APT[0] + 0.2, 0, APT[2] - 0.4], COP_A: V3 = [APT[0] - 0.9, 0, APT[2] + 0.3], COP_B: V3 = [APT[0] - 1.45, 0, APT[2] - 0.1];
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(19), knock = wt(5, "knocked") - T0(19);
  actor(out, cam, vHome, [APT[0] - 0.3, 0, APT[2] - 0.45], t, { expr: u < knock ? "smile" : u < knock + 0.9 ? "shock" : "nervous", look: -1, gesture: u > knock + 0.9 ? "pocket" : undefined, gk: q(u * 3, 8), tilt: q(u > knock && u < knock + 0.3 ? -6 : 0, 2) });
  for (let j = 0; j < 2; j++) { const k = pop(t, T0(19) + knock + j * 0.32, 0.12) * (1 - smooth((u - knock - j * 0.32 - 0.25) / 0.2)); if (k > 0.01) out.fx.push({ key: "knock", cw: 512, ch: 512, draw: knockDraw, x: APT_DOOR[0] + 0.5, y: 1.45 + j * 0.15, z: APT_DOOR[2] + 0.1 - j * 0.15, w: 0.75 * k, h: 0.75 * k }); }
  if (u > 1.5) { walker(out, cam, cop, P19a(), t, () => ({ expr: "stern" })); const p2: Path = [[T0(19) + 1.75, APT_DOOR[0] - 0.2, APT_DOOR[2]], [T0(19) + 2.3, COP_A[0], COP_A[2]]]; walker(out, cam, cop2, p2, t, () => ({ expr: "stern" })); }
};
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  const a = wt(5, "he"), b = wt(5, "alibi", 0, true);
  actor(out, cam, vHome, V_APT, t, { expr: talk(t, a, b, "smile", "grin"), gesture: "shrug", gk: 0.3, look: -1, headTilt: q(6 * Math.sin(t * 2.5), 2) });
  actor(out, cam, cop2, COP_A, t, { gesture: "write", gk: q(Math.sin(t * 8), 6), expr: "stern", look: 1 });
  actor(out, cam, cop, COP_B, t, { gesture: "cross", expr: "stern", look: 1, headTilt: q(-8 + 4 * Math.sin(t * 1.5), 2) });
};
const shot21 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(21);
  walker(out, cam, cop2, P21a(), t, () => ({ expr: "neutral" })); walker(out, cam, cop, P21b(), t, () => ({ expr: "neutral" }));
  const bed: V3 = [APT[0] + 1.42, SIT_DY + 0.05, APT[2] - 0.55];
  if (u < 1.35) actor(out, cam, vHome, [APT[0] + 0.9, 0, APT[2] - 0.5], t, { expr: u < 1.0 ? "smile" : "nervous", wave: u < 1.0 ? q(Math.sin(u * 10), 4) : undefined, look: -1 });
  else actor(out, cam, vHome, bed, t, { mode: "sit", expr: "relief_open", look: 0, headTilt: q(-10, 2), gesture: "up", gk: q((u - 1.35) * 1.5, 8) }, false, 1, false);
  if (u > 1.4) { const k = (u - 1.4) / 0.4; out.fx.push({ key: "drop", cw: 128, ch: 128, draw: dropDraw, x: bed[0] + 0.18, y: 1.55 - 0.1 * k, z: bed[2] + 0.1, w: 0.07, h: 0.09 }); }
};
const shot22 = (_cam: CamInfo, t: number, out: Stage) => {
  const k = lidOpen(22, t) / 0.75;
  if (k > 0.5) for (let j = 0; j < 3; j++) { const ph = ((t * 1.2 + j / 3) % 1); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: flashDraw, x: TRUNK[0] - 0.3 + j * 0.3, y: 0.42 + 0.1 * ph, z: TRUNK[2] + 0.1 - j * 0.08, w: 0.12 * Math.sin(Math.PI * ph), h: 0.12 * Math.sin(Math.PI * ph), additive: true, glow: 1.3 }); }
};
const shot23 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(23), n = Math.min(24, Math.floor(u * 11)), year = 1911 + Math.floor((7 + n) / 12), month = (7 + n) % 12;
  out.fx.push({ key: `cal${year}_${month}`, cw: 256, ch: 320, draw: calDraw(year, month), x: APT[0] - 0.95, y: 1.7, z: APT[2] - 1.77, w: 0.42, h: 0.52 });
  const fl = (u * 11) % 1; if (n < 24) out.fx.push({ key: "page", cw: 256, ch: 320, draw: pageDraw, x: APT[0] - 0.95 + 0.1 * fl, y: 1.75 + 0.25 * fl, z: APT[2] - 1.7, w: 0.42 * (1 - fl * 0.5), h: 0.52 * (1 - fl * 0.3), rot: -fl * 1.2 });
  actor(out, cam, vHome, [APT[0] - 0.2, 0, APT[2] - 0.7], t, { gesture: "cross", expr: "smile", look: q(Math.sin(u * 2.5) > 0 ? 1 : -0.4, 4), headTilt: q(5 * Math.sin(u * 2.5), 2) });
};
const V_FLOR: V3 = [FLOR[0] - 0.8, 0, FLOR[2] + 0.1], DEAL: V3 = [FLOR[0] + 0.8, 0, FLOR[2] - 1.12];
const shot24 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(24);
  actor(out, cam, vSuit, V_FLOR, t, { gesture: "point", gk: q(0.5 + 0.5 * Math.sin(u * 3), 4), expr: talk(t, wt(6, "he", 1), wt(6, "it", 2, true), "grin", "laugh"), look: 1 });
  actor(out, cam, dealer, DEAL, t, { prop: "loupe", expr: u < 1.8 ? "stern" : "shock", look: -1, tilt: q(-6 + 2 * Math.sin(u * 2), 2), headTilt: q(-8, 2) });
};
const shot25 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, dealer, DEAL, t, { gesture: "ear", prop: "receiver", expr: "smile", look: -1, headTilt: q(-6 + 2 * Math.sin(t * 4), 2) });
  actor(out, cam, vSuit, V_FLOR, t, { expr: "whistle", look: 1, gesture: "cross" });
};
const shot26 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(26);
  for (let k = 0; k < 2; k++) walker(out, cam, k ? cop2 : cop, P26(k), t, (_tt, mv) => ({ expr: "stern", fo: mv ? {} : { gesture: "point", gk: 0, look: 1 } }));
  actor(out, cam, vSuit, V_FLOR, t, { gesture: "up", gk: q(u * 3, 8), expr: "shock", look: -1, tilt: q(-5, 2) });
  actor(out, cam, dealer, DEAL, t, { gesture: "cross", expr: "smile", look: -1 });
  if (u < 0.6) for (let j = 0; j < 3; j++) out.fx.push({ key: "dust", cw: 256, ch: 256, draw: (p: Pen) => { for (let k = 0; k < 4; k++) p.ell(60 + k * 40, 130 + (k % 2) * 20, 40, 32, "rgba(200,190,170,0.85)", 4); }, x: FLOR[0] - 2.5, y: 0.3 + j * 0.7, z: FLOR[2] + 0.8 - j * 0.1, w: 0.4 + u, h: 0.3 + u * 0.6, soft: true });
};
/** today: the crowd in profile facing the painting, phones up; flashes popping */
const CROWD: V3[] = Array.from({ length: 12 }, (_, k) => [MODERN[0] - 2.4 + (k % 4) * 1.25 + hh(k, 1) * 0.3, 0, MODERN[2] - 2.1 + Math.floor(k / 4) * 1.0 + hh(k, 2) * 0.25] as V3);
const shot27 = (cam: CamInfo, t: number, out: Stage) => {
  CROWD.forEach((p, k) => {
    const tx = MODERN[0] - p[0], tz = MODERN[2] - 3.9 - p[2], tn = Math.hypot(tx, tz), v = viewOf(cam, p[0], p[2], tx / tn, tz / tn), o = TOURIST(k);
    out.places.push(person(cam, W(40 + k, o, "tour" + k), p[0], 0, p[2], { side: true, mirror: v.mirror }, {}, { mode: "stand", carry: "phone", expr: (["grin", "smile", "neutral", "grin"] as const)[k % 4], blink: lidAt(t, 40 + k) }, o.build === "kid" ? 1 : 1));
    blob(out, p[0], 0.01, p[2]);
    const fl = (t * 0.9 + hh(k, 5)) % 1; if (fl < 0.06) { const P = ahead(cam, 0, 0, 0); void P; out.fx.push({ key: "flash", cw: 128, ch: 128, draw: flashDraw, x: p[0] + (tx / tn) * 0.35, y: 1.62, z: p[2] + (tz / tn) * 0.35, w: 0.35, h: 0.35, additive: true, glow: 1.5 }); }
  });
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22, shot23, shot24, shot25, shot26, shot27, shot28];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void hh; void ML_Y; void glowDraw;
  return out;
};
export { FPS };
