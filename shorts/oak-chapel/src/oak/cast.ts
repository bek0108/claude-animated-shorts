// Cast and effects of "Private Wojtek", shot by shot. Polish soldiers in khaki drill (side caps in the camp and in
// Iran, steel helmets at Monte Cassino), the boy with the cub, the British embarkation officer, an old veteran at the
// zoo, and Wojtek himself (bear.ts) from a tiny cub to a two-metre bear. Effects: dust, a heart, smoke columns and
// gun flashes far off, sparkles, the enlistment paper with its paw print and stamp, the company badge.
import { Pen, Outfit, FrontOpts, SideOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight, viewOf, bearPlace } from "./cards";
import type { BearOpts } from "./bear";
import {
  FPS, V3, smooth, clamp01, hh, T0, T1, SHOTS, wt, Path, along, mix3,
  LINE_X0, LINE_DX, LINE_N, BEAR_X, panW, IRAN, ROAD, PORT, CASSINO, BADGE, ZOO, RAMP_Z, STACK, LORRY,
  truckX, growAt, rampAt, BEAR19,
} from "./story";

// ---------------- outfits ----------------
const KHAKI = "#b09a62";
const soldier = (k: number, helmet = false): Outfit => ({
  jacket: KHAKI, pants: k % 3 === 1 ? "#a08a56" : KHAKI, boots: "#4a3a28", hat: helmet ? "helmet" : "cap", cap: helmet ? "#6a6a44" : "#7a6a42",
  moustache: k % 3 === 0 ? ["#3a2a1e", "#6a4426", "#1e1e1e"][k % 3] : undefined, skin: SKINS[k % 4], buttons: "#6a5a34",
});
const OFFICER: Outfit = { jacket: "#7a6a42", pants: "#7a6a42", boots: "#2a1e16", hat: "cap", cap: "#5a4a30", moustache: "#8a6a4a", skin: SKINS[0], belt: "#5a3a22", buttons: "#c8a040" };
const BOY: Outfit = { jacket: "#c8a878", pants: "#6a5a4a", boots: "#5a4030", hat: "cap", cap: "#3a5a6a", skin: SKINS[3], build: "kid" };
const VET: Outfit = { jacket: "#3a3e4a", pants: "#3a3a40", boots: "#1e1e1e", hat: "flatcap", cap: "#4a4a5a", moustache: "#d8d8d8", skin: SKINS[0], medal: true };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const sol = (k: number, helmet = false) => W(10 + k, soldier(k, helmet), `sol${k}${helmet ? "h" : ""}`);
const officer = W(4, OFFICER, "officer"), boy = W(5, BOY, "boy"), vet = W(6, VET, "vet");
const front = { side: false, mirror: false };
const BEAR_SC = 1.15;

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; so?: SideOpts; stride?: number };
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, live: (t: number, moving: boolean) => Live, yOf: (x: number) => number = () => 0, scale = 1) => {
  const a = along(path, t), L = live(t, a.moving), y = yOf(a.x);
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
/** Wojtek: a front card (or a side card when walking across), a ground blob */
const bear = (out: Stage, cam: CamInfo, p: V3, t: number, bo: BearOpts, scale = BEAR_SC, shadow = true, side = false, mirror = false, fours = false) => {
  out.places.push(bearPlace(cam, p[0], p[1], p[2], side, mirror, { blink: lidAt(t, 3), headTilt: q(3 * Math.sin(t * 1.1), 2), ...bo, fours }, scale));
  if (shadow) blob(out, p[0], p[1] + 0.01, p[2], scale * 1.3);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const talk = (t: number, a: number, b: number, base: FrontOpts["expr"], open: FrontOpts["expr"]) => (t > a && t < b && Math.sin(t * 22) > 0 ? open : base);

// ---------------- effect drawings ----------------
const MONT = "Montserrat, Arial Black, sans-serif";
const dustDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 5; k++) { const x = 50 + hh(sd, k) * 150, y = 90 + hh(sd, k + 5) * 70, r = 28 + hh(sd, k + 9) * 30; p.ell(x, y, r, r * 0.8, "rgba(196,166,116,0.6)", 0); } };
const heartDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#e8323e"; g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(10, 70, 14, 20, 46, 20); g.bezierCurveTo(58, 20, 64, 32, 64, 40); g.bezierCurveTo(64, 32, 70, 20, 82, 20); g.bezierCurveTo(114, 20, 118, 70, 64, 112); g.fill(); g.lineWidth = 8; g.strokeStyle = "#241726"; g.stroke(); };
const sparkleDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#ffffff"; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, r = k % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); };
const smokeDraw = (sd: number) => (p: Pen) => { for (let k = 0; k < 7; k++) { const y = 460 - k * 62, x = 128 + 26 * Math.sin(k * 1.3 + sd), r = 40 + k * 9; p.ell(x, y, r, r * 0.8, `rgba(${110 + k * 12},${108 + k * 12},${104 + k * 12},0.8)`, 0); } };
const flashDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.3, "rgba(255,190,90,0.85)"); gr.addColorStop(1, "rgba(255,140,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); };
/** the enlistment paper: a typed form, a paw print signature, the round stamp (k: 0 none .. 1 stamped) */
const formDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.fillStyle = "#f2ecdc"; g.fillRect(0, 0, 400, 520); g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(4, 4, 392, 512);
  g.fillStyle = "#2a2622"; g.font = `900 30px ${MONT}`; g.textAlign = "center"; g.fillText("ENLISTMENT", 200, 56);
  g.fillStyle = "rgba(42,38,34,0.55)"; for (let i = 0; i < 8; i++) g.fillRect(40, 96 + i * 30, 320 * (0.5 + 0.5 * ((i * 37) % 10) / 10), 7);
  g.font = `800 26px ${MONT}`; g.textAlign = "left"; g.fillStyle = "#2a2622"; g.fillText("NAME: WOJTEK", 40, 380); g.fillText("RANK: PRIVATE", 40, 416);
  g.fillStyle = "#4a2c16"; g.beginPath(); g.ellipse(300, 466, 26, 22, 0, 0, 7); g.fill(); for (const [x, y] of [[268, 432], [288, 422], [312, 422], [332, 432]]) { g.beginPath(); g.ellipse(x, y, 9, 11, 0, 0, 7); g.fill(); }
  if (k > 0) { g.globalAlpha = Math.min(1, k); g.strokeStyle = "#c8283a"; g.lineWidth = 10; g.beginPath(); g.arc(140, 466, 52, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(140, 466, 38, 0, 7); g.stroke(); g.fillStyle = "#c8283a"; g.font = `900 22px ${MONT}`; g.textAlign = "center"; g.fillText("OK", 140, 474); g.globalAlpha = 1; }
};
/** the company badge (our own drawing): a bear on its hind legs carrying an artillery shell, in a round border */
const badgeDraw = (k: number) => (p: Pen) => {
  const g = p.g;
  g.save(); g.translate(400, 400); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); g.translate(-400, -400);
  g.fillStyle = "#c8a040"; g.beginPath(); g.arc(400, 400, 330, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = "#241726"; g.stroke();
  g.fillStyle = "#3a5a3a"; g.beginPath(); g.arc(400, 400, 280, 0, 7); g.fill(); g.lineWidth = 10; g.stroke();
  // the bear in profile, walking upright to the left, an artillery shell hugged in both arms
  const ink = "#241726", fur = "#6a4426", furL = "#8a5a32", lw = 10;
  const blobE = (x: number, y: number, rx: number, ry: number, r: number, fill: string) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); };
  // legs (far, near) and feet
  blobE(470, 590, 40, 62, 0.15, "#5a381e"); blobE(455, 650, 46, 20, 0, "#3a2414");
  blobE(395, 595, 44, 66, -0.2, fur); blobE(372, 656, 50, 21, 0, "#3a2414");
  // body, a little hunched, a short tail
  blobE(520, 500, 22, 18, 0, fur);
  blobE(440, 460, 122, 165, -0.18, fur);
  g.save(); g.beginPath(); g.ellipse(440, 460, 122, 165, -0.18, 0, 7); g.clip(); g.fillStyle = furL; g.beginPath(); g.ellipse(360, 480, 60, 130, -0.18, 0, 7); g.fill(); g.restore();
  // head: ear, round skull, a long muzzle pointing left, nose, eye
  blobE(372, 212, 24, 24, 0, fur); blobE(345, 262, 72, 64, 0, fur); blobE(282, 290, 50, 32, -0.12, "#c89a64");
  g.fillStyle = ink; g.beginPath(); g.ellipse(240, 282, 14, 11, 0, 0, 7); g.fill(); g.beginPath(); g.arc(330, 248, 8, 0, 7); g.fill();
  g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.arc(275, 300, 22, 0.3, 1.6); g.stroke();
  // the shell, upright and leaning back against the chest
  g.save(); g.translate(330, 450); g.rotate(-0.28);
  g.fillStyle = "#d8b048"; g.fillRect(-34, -120, 68, 230); g.lineWidth = lw; g.strokeStyle = ink; g.strokeRect(-34, -120, 68, 230);
  g.fillStyle = "#8a8a7a"; g.beginPath(); g.moveTo(-34, -120); g.quadraticCurveTo(0, -215, 34, -120); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#a8783a"; g.fillRect(-34, -20, 68, 18); g.strokeRect(-34, -20, 68, 18);
  g.fillStyle = "#b8903a"; g.fillRect(-38, 100, 76, 18); g.strokeRect(-38, 100, 76, 18);
  g.restore();
  // both arms wrapped round the shell, paws over it
  for (const [y0, y1] of [[360, 420], [420, 500]] as const) { g.lineCap = "round"; g.strokeStyle = ink; g.lineWidth = 54; g.beginPath(); g.moveTo(430, y0); g.lineTo(325, y1); g.stroke(); g.strokeStyle = fur; g.lineWidth = 36; g.stroke(); g.fillStyle = "#3a2414"; g.beginPath(); g.arc(318, y1 + 2, 22, 0, 7); g.fill(); }
  g.restore();
};

// ---------------- the shots ----------------
/** the line-up (shots 1, 23): soldiers at attention, the bear at the end saluting */
const lineUp = (cam: CamInfo, t: number, out: Stage, id: number) => {
  const w = panW(id, t);
  for (let k = 0; k < LINE_N; k++) {
    const x = LINE_X0 + k * LINE_DX + 0.05 * Math.sin(k * 2.3), z = 0.05 * Math.sin(k * 1.7);
    if (Math.abs(x - cam.pos.x) > 6) continue;
    const last = k === LINE_N - 1;
    actor(out, cam, sol(k), [x, 0, z], t, { expr: last && w > 4.4 ? "nervous" : (["stern", "neutral", "stern"] as const)[k % 3], look: last && w > 4.4 ? 1 : 0, headTilt: q(last && w > 4.4 ? 6 : 1.5 * Math.sin(t * 1.3 + k), 2), tilt: q(0.8 * Math.sin(t * 1.1 + k * 0.9), 2) });
  }
  bear(out, cam, [BEAR_X, 0, 0.05], t, { pose: "salute", gk: q(0.94 + 0.06 * Math.sin(t * 2.2), 20), face: "proud", tilt: q(1.5 * Math.sin(t * 1.4), 2) });
};
const shot1 = (cam: CamInfo, t: number, out: Stage) => lineUp(cam, t, out, 1);
const shot23 = (cam: CamInfo, t: number, out: Stage) => lineUp(cam, t, out, 23);
const shot2 = (cam: CamInfo, t: number, out: Stage) => {
  for (let k = 0; k < 7; k++) {
    const a = T0(2) - 5.2 - k * 0.75, path: Path = [[a, IRAN[0] - 8, IRAN[2] + 0.9 + (k % 2) * 0.5], [a + 12, IRAN[0] + 7, IRAN[2] + 0.9 + (k % 2) * 0.5]];
    walker(out, cam, sol(k), path, t, () => ({ expr: k % 2 ? "neutral" : "stern", stride: 0.75 }));
  }
};
const CUB_SC = 0.34;
const BOY_P: V3 = [IRAN[0] - 0.05, 0, IRAN[2] + 0.2], SOL_P: V3 = [IRAN[0] + 0.85, 0, IRAN[2] + 0.3];
/** the cub held at someone's chest (slightly toward the camera) */
const cubAt = (p: V3, y: number): V3 => [p[0], y, p[2] + 0.12];
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(3), lift = 0.12 * smooth(u / 0.5);
  actor(out, cam, boy, BOY_P, t, { prop: "hold", expr: "grin", look: 0, headTilt: q(6 * Math.sin(t * 3), 2) });
  bear(out, cam, cubAt(BOY_P, 0.3 + lift + 0.02 * Math.sin(t * 6)), t, { cub: true, pose: "hug", face: "curious", look: q(Math.sin(t * 2), 4), headTilt: q(10 * Math.sin(t * 2.5), 2) }, CUB_SC, false);
  actor(out, cam, sol(1), SOL_P, t, { expr: "smile", look: -1 });
};
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(4), k = smooth((u - 0.7) / 0.5);
  actor(out, cam, boy, BOY_P, t, u < 0.7 ? { prop: "hold", expr: "smile", look: 1 } : { prop: "tins", expr: "grin", look: 1 });
  actor(out, cam, sol(1), SOL_P, t, u < 0.7 ? { prop: "tins", expr: "smile", look: -1 } : { prop: "hold", expr: "grin", look: -1 }, true);
  const c = mix3(cubAt(BOY_P, 0.32), cubAt(SOL_P, 0.6), k);
  bear(out, cam, [c[0], c[1] + 0.1 * Math.sin(Math.PI * k), c[2]], t, { cub: true, pose: "hug", face: k > 0.9 ? "happy" : "curious", look: q(1 - 2 * k, 4) }, CUB_SC, false);
};
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(5);
  actor(out, cam, sol(1), SOL_P, t, { prop: "hold", expr: "smile_closed", look: -1, headTilt: q(-10 + 3 * Math.sin(t * 2), 2) }, true);
  bear(out, cam, cubAt(SOL_P, 0.6), t, { cub: true, pose: "hug", face: u > 0.4 ? "sleepy" : "happy", headTilt: q(-14 + 4 * Math.sin(t * 1.5), 2) }, CUB_SC, false);
  const k = pop(t, T0(5) + 0.3, 0.3); if (k > 0.01) out.fx.push({ key: "heart", cw: 128, ch: 128, draw: heartDraw, x: SOL_P[0] - 0.32, y: 1.25 + 0.06 * Math.sin(t * 3), z: SOL_P[2] + 0.3, w: 0.14 * k, h: 0.14 * k });
};
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const s = growAt(t), u = t - T0(6);
  bear(out, cam, [12.0, 0, 0.4], t, { pose: u > 1.4 ? "wave" : "stand", gk: q(u * 2, 8), face: "happy", cub: s < 0.6 }, s);
  actor(out, cam, sol(2), [11.05, 0, 0.75], t, { expr: u > 0.8 ? "laugh" : "grin", look: 1, gesture: u > 0.9 ? "up" : undefined, gk: q(u * 2, 8) });
  actor(out, cam, sol(5), [12.95, 0, 0.8], t, { expr: u > 0.8 ? "shock" : "smile", look: -1 }, true);
  for (let j = 0; j < 3; j++) { const ph = ((u * 1.2 + j / 3) % 1); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: 12.0 - 0.6 + j * 0.6, y: 0.6 + s * 1.2 + 0.2 * ph, z: 0.6, w: 0.14 * Math.sin(Math.PI * ph), h: 0.14 * Math.sin(Math.PI * ph), additive: true, glow: 1.4 }); }
};
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(7), sway = 0.12 * Math.sin(u * 5);
  bear(out, cam, [15.75 + sway, 0, 0.5], t, { pose: "wrestle", gk: q(u * 1.8, 12), face: "happy", tilt: q(6 * Math.sin(u * 5), 2) });
  actor(out, cam, sol(3), [16.4 + sway, 0, 0.6], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(u * 9), 6), expr: "laugh", tilt: q(-8 + 6 * Math.sin(u * 5 + 1), 2), headTilt: q(10 * Math.sin(u * 7), 2) }, true);
  actor(out, cam, sol(6), [14.6, 0, -0.6], t, { gesture: "up", gk: q(u * 2, 8), expr: "laugh" });
  actor(out, cam, sol(7), [17.4, 0, -0.5], t, { gesture: "up", gk: q(u * 2 + 0.4, 8), expr: "grin" }, true);
  for (let j = 0; j < 3; j++) { const ph = ((u * 1.4 + j / 3) % 1); out.fx.push({ key: "dust" + j, cw: 256, ch: 256, draw: dustDraw(j), x: 15.6 + j * 0.45, y: 0.15 + 0.2 * ph, z: 0.9, w: 0.5 + 0.4 * ph, h: 0.35 + 0.3 * ph, soft: true }); }
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const x = truckX(t), b = 0.04 * Math.abs(Math.sin(t * 17));
  bear(out, cam, [x + 1.2, 0.72 + b, ROAD[2] - 0.42], t, { pose: "sit", face: "happy", headTilt: q(8 * Math.sin(t * 3), 2), look: -1 }, 0.92, false);
  actor(out, cam, sol(4), [x + 1.2, 0.95 + b, ROAD[2] + 0.42], t, { mode: "sit", gesture: "row", gk: q(0.5 + 0.2 * Math.sin(t * 4), 6), expr: "grin", look: -1 }, false, 1, false);
  for (let j = 0; j < 4; j++) { const ph = ((t * 1.5 + j / 4) % 1); out.fx.push({ key: "dust" + (j % 3), cw: 256, ch: 256, draw: dustDraw(j % 3), x: x - 2.8 - ph * 2.2, y: 0.4 + ph * 0.6, z: ROAD[2] + 0.2 - 0.3 * j, w: 0.8 + ph * 1.4, h: 0.6 + ph, soft: true }); }
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(9);
  actor(out, cam, sol(5), [19.45, 0, 0.35], t, { gesture: "up", gk: q(u * 1.2, 10), expr: "stern", look: 0, tilt: q(6 * Math.sin(u * 7.5), 2) });
  bear(out, cam, [20.55, 0, 0.4], t, { pose: "up", gk: q((u - 0.25) * 1.2, 10), face: "curious", tilt: q(6 * Math.sin((u - 0.25) * 7.5), 2), look: -1 });
};
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(10), ks = smooth((u - 0.1) / 0.3), kb = smooth((u - 0.7) / 0.35);
  actor(out, cam, sol(5), [19.6, 0, 0.35], t, { gesture: "salute", gk: q(ks, 10), expr: "stern", look: 0 });
  bear(out, cam, [20.6, 0, 0.4], t, { pose: kb > 0.01 ? "salute" : "stand", gk: q(kb, 10), face: kb > 0.9 ? "proud" : "curious", look: kb > 0.5 ? 0 : -1 });
};
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const [px, , pz] = PORT;
  for (let k = 0; k < 6; k++) {
    const a = T0(11) - 4.2 - k * 0.65, path: Path = [[a, px - 9, pz + 1.6 + (k % 2) * 0.5], [a + 7, px - 0.9 - k * 0.85, pz + 0.6 + (k % 2) * 0.4]];
    if (k === 3) { const al = along(path, t); bear(out, cam, [al.x, 0, al.z], t, { face: "happy", phase: q((al.dist / 1.4) % 1, 30) }, BEAR_SC, true, al.moving, false); continue; }
    walker(out, cam, sol(k), path, t, () => ({ expr: "neutral" }));
  }
};
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const [px, , pz] = PORT, u = t - T0(12);
  actor(out, cam, officer, [px - 0.5, 0, pz - 0.2], t, { gesture: "point", gk: q(Math.sin(u * 6), 4), expr: talk(t, wt(4, "no"), wt(4, "ship", 0, true), "stern", "shock"), look: 1 });
  actor(out, cam, sol(1), [px - 1.3, 0, pz + 0.75], t, { expr: "nervous", look: 1 });
  bear(out, cam, [px - 1.95, 0, pz + 0.45], t, { pose: "stand", face: u > 0.5 ? "shock" : "curious", look: 1 });
};
const shot13 = (cam: CamInfo, t: number, out: Stage) => {
  const [px, , pz] = PORT, x0 = px - 3.5;
  for (let k = 0; k < 3; k++) actor(out, cam, sol(k + 1), [x0 - 0.42 + k * 0.42, 0, pz + 0.1 + (k === 1 ? -0.15 : 0)], t, { expr: talk(t, T0(13) + k * 0.3, T0(13) + k * 0.3 + 0.6, "nervous", "grin"), look: k === 0 ? 1 : k === 2 ? -1 : 0, tilt: q(k === 0 ? 8 : k === 2 ? -8 : 0, 2), headTilt: q(k === 0 ? 10 : k === 2 ? -10 : 4 * Math.sin(t * 5), 2) }, k === 2);
  bear(out, cam, [x0, 0, pz - 0.55], t, { pose: "stand", face: "curious", headTilt: q(14 + 4 * Math.sin(t * 3), 2), look: 0 });
};
const shot14 = (cam: CamInfo, t: number, out: Stage) => {
  const [px, , pz] = PORT, u = t - T0(14), stampT = 0.55, k = smooth((u - stampT) / 0.12);
  actor(out, cam, officer, [px - 0.5, 0, pz - 0.85], t, { prop: ["stamp", u < stampT ? clamp01((stampT - u) / 0.4) * 0 + (u < stampT - 0.2 ? 0 : (u - stampT + 0.2) / 0.2) : 1], expr: u > stampT ? "neutral" : "stern", look: 0 });
  bear(out, cam, [px - 1.45, 0, pz + 0.2], t, { pose: u > stampT + 0.2 ? "salute" : "stand", gk: q(smooth((u - stampT - 0.2) / 0.3), 10), face: u > stampT ? "proud" : "curious", look: 1 });
  actor(out, cam, sol(2), [px + 0.45, 0, pz + 0.3], t, { expr: u > stampT ? "grin" : "nervous", look: -1 }, true);
  out.fx.push({ key: `form${q(k, 6)}`, cw: 400, ch: 520, draw: formDraw(q(k, 6)), x: px - 0.52, y: 0.78, z: pz - 0.22, w: 0.32, h: 0.42, flat: true, rot: 0.05 });
};
const shot15 = (cam: CamInfo, t: number, out: Stage) => {
  const r = rampAt(t);
  bear(out, cam, [r.x, r.y, RAMP_Z], t, { face: "proud", phase: q(((r.x - PORT[0]) / 1.3) % 1, 30), stripe: false }, BEAR_SC, true, true, false);
  for (let k = 0; k < 2; k++) { const rr = rampAt(t - 0.55 - k * 0.5); const v = { side: true, mirror: false }, ph = q(((rr.x - PORT[0]) / 1.15) % 1, 60); out.places.push(person(cam, sol(k + 2), rr.x, rr.y, RAMP_Z + 0.05, v, {}, { mode: "march", phase: ph, expr: "grin", blink: lidAt(t, 12 + k), stomp: 0.5, stride: 0.72 })); }
  actor(out, cam, officer, [PORT[0] - 0.5, 0, PORT[2] - 0.2], t, { gesture: "cross", expr: "stern", look: 1 });
};
const farFx = (out: Stage, t: number) => {
  // smoke columns and flashes around the far monastery; the field gun's muzzle flash
  for (let j = 0; j < 4; j++) out.fx.push({ key: "smoke" + j, cw: 256, ch: 512, draw: smokeDraw(j), x: CASSINO[0] - 16 + j * 9, y: 40 + 8 + j * 2 + 1.5 * Math.sin(t * 0.5 + j), z: CASSINO[2] - 80, w: 9 + j, h: 18 + 2 * j, soft: true });
  for (let j = 0; j < 3; j++) { const ph = (t * 0.7 + j * 0.37) % 1; if (ph < 0.08) out.fx.push({ key: "flash", cw: 128, ch: 128, draw: flashDraw, x: CASSINO[0] - 12 + j * 9, y: 38 + j * 3, z: CASSINO[2] - 79, w: 6, h: 6, additive: true, glow: 1.6 }); }
  const g = (t * 0.5) % 1; if (g < 0.05) out.fx.push({ key: "flash", cw: 128, ch: 128, draw: flashDraw, x: CASSINO[0] + 10.8, y: 2.0, z: CASSINO[2] - 5.3, w: 1.6, h: 1.6, additive: true, glow: 1.6 });
};
/** the chain of men passing crates from the stack to the truck */
const chain = (out: Stage, cam: CamInfo, t: number, stop: number, skip = -1) => {
  for (let k = 0; k < 5; k++) {
    if (k === skip) continue;
    const x = STACK[0] + 1.3 + k * 0.95, z = STACK[2] + 0.35 + (k % 2) * 0.25, ph = (t * 1.6 + k * 0.5) % 1, st = t > stop;
    actor(out, cam, sol(k, true), [x, 0, z], t, st ? { prop: "crate", expr: "shock", look: -1 } : ph < 0.5 ? { prop: "crate", expr: "stern", look: 1, tilt: q(-6 * Math.sin(Math.PI * ph * 2), 2) } : { gesture: "row", gk: q((ph - 0.5) * 2, 6), expr: "stern", look: -1 }, k % 2 === 1);
  }
};
const shot16 = (cam: CamInfo, t: number, out: Stage) => { farFx(out, t); chain(out, cam, t, 999); };
const shot17 = (cam: CamInfo, t: number, out: Stage) => { farFx(out, t); chain(out, cam, t, 999); };
const shot18 = (cam: CamInfo, t: number, out: Stage) => {
  farFx(out, t); chain(out, cam, t, 999);
  bear(out, cam, [CASSINO[0] - 0.6, 0, CASSINO[2] + 0.9], t, { pose: "stand", face: "curious", headTilt: q(16 + 5 * Math.sin(t * 2), 2), look: q(Math.sin(t * 1.6), 4) });
};
const shot19 = (cam: CamInfo, t: number, out: Stage) => {
  farFx(out, t);
  const b = BEAR19(t), u = t - T0(19);
  chain(out, cam, t, T0(19) + 1.2);
  bear(out, cam, b.p, t, { pose: b.carry ? "carry" : "stand", face: b.carry ? "proud" : "curious", walk: b.walk, phase: q((u * 1.5) % 1, 24) });
};
const shot20 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(20), on = u > 0.9;
  actor(out, cam, officer, [23.55, 0, 0.45], t, { gesture: u < 0.9 ? "point" : "salute", gk: q(u < 0.9 ? 0.5 + 0.5 * Math.sin(u * 8) : smooth((u - 1.0) / 0.3), 10), expr: on ? "smile" : "stern", look: 1 });
  bear(out, cam, [24.45, 0, 0.35], t, { pose: on ? "salute" : "stand", gk: q(smooth((u - 1.1) / 0.3), 10), face: on ? "proud" : "happy", stripe: on });
  actor(out, cam, sol(2), [25.4, 0, -0.4], t, { gesture: on ? "up" : undefined, gk: q(u * 2, 8), expr: on ? "laugh" : "smile", look: -1 }, true);
  if (on) for (let j = 0; j < 3; j++) { const ph = ((u * 1.3 + j / 3) % 1); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: 24.0 + j * 0.35, y: 1.3 + 0.4 * ph, z: 0.6, w: 0.13 * Math.sin(Math.PI * ph), h: 0.13 * Math.sin(Math.PI * ph), additive: true, glow: 1.4 }); }
};
const shot21 = (_cam: CamInfo, t: number, out: Stage) => {
  const [bx, by, bz] = BADGE, k = smooth((t - T0(21) - 0.05) / 0.5);
  out.fx.push({ key: `badge${q(k, 12)}`, cw: 800, ch: 800, draw: badgeDraw(q(k, 12)), x: bx, y: by, z: bz, w: 4.4, h: 4.4 });
  for (let j = 0; j < 3; j++) { const ph = ((t * 0.9 + j / 3) % 1); out.fx.push({ key: "spark", cw: 128, ch: 128, draw: sparkleDraw, x: bx - 2 + j * 2, y: by + 1.5 - j, z: bz + 0.2, w: 0.7 * Math.sin(Math.PI * ph), h: 0.7 * Math.sin(Math.PI * ph), additive: true, glow: 1.5 }); }
};
const shot22 = (cam: CamInfo, t: number, out: Stage) => {
  const u = t - T0(22), ks = smooth((u - 1.2) / 0.4);
  actor(out, cam, vet, [ZOO[0] + 0.75, 0, ZOO[2] + 1.75], t, { wave: q(Math.sin(u * 8), 4), expr: u > 1.4 ? "laugh" : "smile", look: -1, tilt: q(3, 2) }, false, 0.97);
  bear(out, cam, [ZOO[0] - 0.4, 0, ZOO[2] - 0.9], t, { pose: ks > 0.01 ? "salute" : "stand", gk: q(ks, 10), face: ks > 0.5 ? "proud" : "curious", look: 1 });
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13, shot14, shot15, shot16, shot17, shot18, shot19, shot20, shot21, shot22, shot23];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight(SHOTS[id - 1].light);
  findSun(cam, SUN);
  const fn = SHOTS_FN[id - 1] as (c: CamInfo, t: number, o: Stage, id: number) => void;
  fn(cam, t, out, id);
  void FPS; void T1; void LORRY;
  return out;
};
export { FPS };
