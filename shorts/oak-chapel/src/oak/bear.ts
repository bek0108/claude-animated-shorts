// Wojtek: a Syrian brown bear drawn in the cast's card style (600 x 1000 design space, soles at y 975), thick-thin
// ink rings, a soft light crescent. Front view (standing upright: poses stand / salute / carry / wrestle / wave / up /
// sit / copy, a stroll bob) and a side view (upright walk, or on all fours). The cub is the same drawing, rounder,
// with a bigger head (cub = true). Fur tufts break the outline; a pale muzzle and belly; small dark eyes.
import { Pen, Blob, blobPts, thickAngle, INK, mul, shade } from "./toon";

type P2 = [number, number];
export type BearPose = "stand" | "salute" | "carry" | "wrestle" | "wave" | "up" | "sit" | "copy" | "hug";
export type BearFace = "neutral" | "happy" | "curious" | "proud" | "shock" | "sleepy";
export type BearOpts = { pose?: BearPose; face?: BearFace; gk?: number; phase?: number; walk?: boolean; tilt?: number; headTilt?: number; look?: number;
  blink?: number; light?: number; cub?: boolean; stripe?: boolean; crate?: boolean };

const FUR = "#7a4e2a", FUR_SH = "#4e3018", BELLY = "#b68656", MUZZLE = "#d2aa7a", PAW = "#4a2c16", NOSE = "#1e1416";
const rad = (d: number) => (d * Math.PI) / 180;
const rot = (pts: P2[], a: number, cx: number, cy: number): P2[] => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const blob = (a: number, b: number, nTop: number, nBot: number, egg: number, seed: number, noise = 0.012): Blob => ({ a, b, nTop, nBot, egg, asym: 0, rot: 0, noise, seed });

/** a furry limb: a fat round-capped band with an ink rim, a darker paw with three claw nicks */
const limb = (p: Pen, a: P2, e: P2, h: P2, w: number, ow: number, col = FUR) => {
  const g = p.g; g.lineCap = "round"; g.lineJoin = "round";
  const pts: P2[] = [a, e, h];
  p.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * ow; g.stroke();
  p.path(pts, false); g.strokeStyle = col; g.lineWidth = w; g.stroke();
};
const paw = (p: Pen, x: number, y: number, r: number, ow: number, ang = 0) => {
  p.ell(x, y, r, r * 0.9, PAW, ow * 0.8);
  for (const k of [-1, 0, 1]) { const a = ang + k * 0.45; p.stroke([[x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55], [x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05]], ow * 0.45, "#d8cdb8"); }
};
/** tufts: little ink-and-fur notches along a contour, to break the clean outline */
const tufts = (p: Pen, pts: P2[], n: number, sz: number, ow: number, seed: number, from = 0, to = 1) => {
  const N = pts.length;
  let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / N; cy += y / N; }
  for (let k = 0; k < n; k++) {
    const i = Math.floor(N * (from + (to - from) * ((k + 0.5) / n + 0.03 * Math.sin(seed + k * 7.1)))) % N, [x, y] = pts[i];
    const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l, tx = -ny, ty = nx;
    p.poly([[x - tx * sz, y - ty * sz], [x + nx * sz * 1.1 + tx * sz * 0.3, y + ny * sz * 1.1 + ty * sz * 0.3], [x + tx * sz * 0.6, y + ty * sz * 0.6]], FUR, 0);
    p.stroke([[x - tx * sz * 0.9, y - ty * sz * 0.9], [x + nx * sz * 1.1 + tx * sz * 0.3, y + ny * sz * 1.1 + ty * sz * 0.3], [x + tx * sz * 0.7, y + ty * sz * 0.7]], ow * 0.7);
  }
};
const face = (p: Pen, hx: number, hy: number, R: number, f: BearFace, blink: number, look: number, ow: number, cub: boolean) => {
  const ex = R * (cub ? 0.36 : 0.34), ey = hy - R * (cub ? 0.08 : 0.12), lx = look * R * 0.06;
  // muzzle and nose
  p.ell(hx, hy + R * 0.32, R * 0.42, R * 0.32, MUZZLE, ow * 0.7);
  p.ell(hx, hy + R * 0.18, R * 0.16, R * 0.11, NOSE, 0);
  p.ell(hx - R * 0.05, hy + R * 0.15, R * 0.05, R * 0.03, "rgba(255,255,255,0.6)", 0);
  p.stroke([[hx, hy + R * 0.28], [hx, hy + R * 0.38]], ow * 0.6);
  // mouth
  if (f === "happy" || f === "proud") p.poly([[hx - R * 0.2, hy + R * 0.4], [hx, hy + R * 0.5], [hx + R * 0.2, hy + R * 0.4], [hx, hy + R * 0.58]], "#7a2a2a", ow * 0.6);
  else if (f === "shock") p.ell(hx, hy + R * 0.48, R * 0.09, R * 0.11, "#5a1e1e", ow * 0.6);
  else p.arc(hx, hy + R * 0.33, R * 0.17, R * 0.1, 20, 160, ow * 0.6);
  // eyes
  const closed = blink >= 1 || f === "proud" || f === "sleepy";
  for (const s of [-1, 1]) {
    const x = hx + s * ex + lx;
    if (closed) p.arc(x, ey + R * 0.03, R * 0.08, R * 0.06, f === "sleepy" ? 20 : 200, f === "sleepy" ? 160 : 340, ow * 0.7);
    else if (f === "happy") p.arc(x, ey + R * 0.04, R * 0.08, R * 0.07, 200, 340, ow * 0.75);
    else if (f === "shock") { p.ell(x, ey, R * 0.11, R * 0.13, "#ffffff", ow * 0.6); p.dot(x + lx * 0.5, ey, R * 0.05); }
    else { p.dot(x, ey, R * (cub ? 0.075 : 0.065)); p.dot(x - R * 0.02, ey - R * 0.025, R * 0.022, "#ffffff"); }
    if (f === "curious") p.arc(x, ey - R * 0.17, R * 0.1, R * 0.05, 200, 340, ow * 0.6);
  }
};

/** the bear standing upright, facing us */
export const bearFront = (p: Pen, o: BearOpts) => {
  const { pose = "stand", face: f = "neutral", gk = 0, phase = 0, walk = false, tilt = 0, headTilt = 0, look = 0, blink = 0, light = rad(-120), cub = false } = o;
  const thick = thickAngle(light), ow = cub ? 9 : 10;
  const two = Math.PI * 2, step = walk ? Math.sin(two * phase) : 0, bob = walk ? Math.abs(Math.cos(two * phase)) * 10 : 0;
  const sole = 975, sit = pose === "sit";
  // proportions: adult a tall pear; cub a round ball with a big head
  const bodyA = cub ? 165 : 175, bodyB = cub ? 190 : 265, bodyCy = sit ? 720 : cub ? 735 : 640, headR = cub ? 150 : 108;
  const hipY = bodyCy + bodyB * 0.7;
  // ---- legs ----
  if (sit) {
    for (const s of [-1, 1]) { limb(p, [300 + s * 70, hipY - 20], [300 + s * 110, hipY + 40], [300 + s * 130, hipY + 70], 78, ow); paw(p, 300 + s * 135, hipY + 78, 40, ow, Math.PI / 2); }
  } else {
    for (const s of [-1, 1]) {
      const up = walk ? Math.max(0, s * step) * 28 : 0, fx = 300 + s * (cub ? 70 : 88), fy = sole - 30 - up;
      limb(p, [300 + s * (cub ? 60 : 72), hipY - 10 + bob * 0.4], [fx, (hipY + fy) / 2], [fx, fy], cub ? 74 : 86, ow);
      p.ell(fx + s * 6, fy + 16, cub ? 46 : 54, cub ? 24 : 26, PAW, ow * 0.8);
    }
  }
  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  // ---- arms behind the body (hanging / walking) ----
  const sh = (s: number): P2 => [300 + s * bodyA * 0.78, bodyCy - bodyB * 0.62 + bob];
  type Arm = { e: P2; h: P2; front: boolean; pawAng?: number };
  const arms: Arm[] = [];
  for (const s of [-1, 1]) {
    const S = sh(s);
    let e: P2, h: P2, front = false;
    if (pose === "salute" && s > 0) { const k = Math.max(0, Math.min(1, gk)); e = [S[0] + 120 * k + 30, S[1] + 60 - 150 * k]; h = [300 + headR * (0.98 + 0.3 * (1 - k)), bodyCy - bodyB - headR * (1.12 - 1.3 * (1 - k))]; front = true; }
    else if (pose === "carry" || pose === "hug") { e = [S[0] + s * 40, S[1] + 140]; h = [300 + s * 70, S[1] + 165]; front = true; }
    else if (pose === "wrestle") { const w = 18 * Math.sin(two * gk + (s > 0 ? 0 : 1.6)); e = [S[0] + s * 90, S[1] + 10 + w]; h = [S[0] + s * 150, S[1] - 90 + w]; front = true; }
    else if (pose === "up") { const w = 14 * Math.sin(two * gk + (s > 0 ? 0 : 1.9)); e = [S[0] + s * 60, S[1] - 110]; h = [S[0] + s * 80 + w, S[1] - 230]; }
    else if (pose === "wave" && s > 0) { const w = 26 * Math.sin(two * gk); e = [S[0] + 90, S[1] - 60]; h = [S[0] + 110 + w, S[1] - 190]; }
    else if (pose === "copy" && s > 0) { const k = Math.max(0, Math.min(1, gk)); e = [S[0] + 100, S[1] - 20 * k]; h = [S[0] + 190, S[1] - 120 * k + 40]; front = true; }
    else if (sit) { e = [S[0] + s * 40, S[1] + 120]; h = [S[0] + s * 30, S[1] + 210]; }
    else { const sw = walk ? s * step * 30 : 0; e = [S[0] + s * 34, S[1] + 140]; h = [S[0] + s * 30 + sw, S[1] + 250]; }
    arms.push({ e, h, front });
  }
  const drawArm = (s: number, a: Arm) => { const S = sh(s); limb(p, S, a.e, a.h, cub ? 62 : 70, ow); paw(p, a.h[0], a.h[1], cub ? 32 : 37, ow, Math.atan2(a.h[1] - a.e[1], a.h[0] - a.e[0])); };
  arms.forEach((a, i) => { if (!a.front) drawArm(i ? 1 : -1, a); });
  // ---- body: fur, the pale belly, tufts ----
  const body = blobPts(300, bodyCy + bob, blob(bodyA, bodyB, 2.3, 2.1, cub ? 0.05 : 0.2, 7));
  p.shadedFill(body, FUR, FUR_SH, light, bodyA, 0.5);
  p.clip(body, () => { p.ell(300, bodyCy + bob + bodyB * 0.18, bodyA * 0.58, bodyB * 0.66, BELLY, 0); for (let k = 0; k < 7; k++) p.arc(300 + (k - 3) * 22, bodyCy + bob + 40 + (k % 2) * 30, 10, 6, 200, 340, 3, mul(BELLY, [0.8, 0.75, 0.7])); });
  if (o.stripe) { const S = sh(-1); p.poly([[S[0] - 40, S[1] + 70], [S[0] + 10, S[1] + 56], [S[0] + 12, S[1] + 74], [S[0] - 38, S[1] + 88]], "#f2f0e8", 3); p.poly([[S[0] - 38, S[1] + 96], [S[0] + 12, S[1] + 82], [S[0] + 14, S[1] + 100], [S[0] - 36, S[1] + 114]], "#f2f0e8", 3); }
  p.inkRing(body, ow * 1.1, thick);
  tufts(p, body, 9, cub ? 10 : 13, ow, 3, 0.05, 0.45);
  // ---- head: round, two round ears, the muzzle ----
  const hx = 300 + (headTilt ? 4 : 0), hy = bodyCy - bodyB - headR * 0.62 + bob;
  const ha = rad(headTilt);
  const prevRot = p.rot;
  p.rot = ha ? [ha + (prevRot ? prevRot[0] : 0), hx, hy] : prevRot;
  for (const s of [-1, 1]) { const ex = hx + s * headR * 0.74, ey = hy - headR * 0.72; p.ell(ex, ey, headR * 0.3, headR * 0.3, FUR, ow * 0.9); p.ell(ex, ey + 3, headR * 0.15, headR * 0.15, "#c4865a", 0); }
  const head = blobPts(hx, hy, blob(headR * 1.02, headR * 0.92, 2.0, 2.2, -0.08, 11));
  p.shadedFill(head, FUR, FUR_SH, light, headR, 0.45);
  p.inkRing(head, ow, thick);
  tufts(p, head, 5, cub ? 9 : 10, ow, 9, 0.1, 0.4);
  face(p, hx, hy, headR, f, blink, look, ow, cub);
  p.rot = prevRot;
  // ---- arms in front: salute, carry (with the ammunition crate), hug ----
  if (pose === "carry" && o.crate !== false) {
    const cy = sh(1)[1] + 150, cw = 150, ch = 95;
    p.poly([[300 - cw, cy - ch], [300 + cw, cy - ch], [300 + cw, cy + ch * 0.6], [300 - cw, cy + ch * 0.6]], "#8a6a3a", ow * 0.9);
    for (const y of [cy - ch * 0.35, cy + ch * 0.15]) p.stroke([[300 - cw + 8, y], [300 + cw - 8, y]], 3, "#5a4222");
    p.poly([[300 - cw, cy - ch], [300 + cw, cy - ch], [300 + cw - 14, cy - ch - 22], [300 - cw + 14, cy - ch - 22]], "#a8844a", ow * 0.8);
    for (const s of [-1, 1]) p.poly([[300 + s * cw * 0.55 - 18, cy - ch * 0.55], [300 + s * cw * 0.55 + 18, cy - ch * 0.55], [300 + s * cw * 0.55 + 18, cy - ch * 0.2], [300 + s * cw * 0.55 - 18, cy - ch * 0.2]], "#4a5a3a", 3);
  }
  arms.forEach((a, i) => { if (a.front) drawArm(i ? 1 : -1, a); });
  p.rot = null;
};

/** the bear in profile, facing +x: upright walking (the gangway), or on all fours */
export const bearSide = (p: Pen, o: BearOpts & { fours?: boolean }) => {
  const { face: f = "neutral", phase = 0, blink = 0, light = rad(-120), cub = false, fours = false } = o;
  const thick = thickAngle(light), ow = 10, two = Math.PI * 2, sole = 975;
  const s1 = Math.sin(two * phase), s2 = Math.sin(two * phase + Math.PI);
  if (fours) {
    const bx = 300, by = 760, A = 230, Bv = 120;
    for (const [dx, s, far] of [[-150, s2, true], [130, s1, true], [-130, s1, false], [150, s2, false]] as const) {
      const up = Math.max(0, s) * 22, fx = bx + dx + s * 26;
      limb(p, [bx + dx * 0.8, by + 40], [fx, by + 130], [fx, sole - 28 - up], 70, ow, far ? FUR_SH : FUR);
      p.ell(fx + 14, sole - 14 - up, 44, 20, PAW, ow * 0.8);
    }
    const body = blobPts(bx, by, blob(A, Bv, 2.0, 2.2, 0, 5));
    p.shadedFill(body, FUR, FUR_SH, light, A, 0.45); p.inkRing(body, ow * 1.1, thick); tufts(p, body, 8, 13, ow, 4, 0.55, 0.95);
    // the shoulder hump and the head with its long snout
    const hx = bx + A * 0.95, hy = by - 60;
    p.ell(hx - 20, hy - 70, 46, 30, FUR, ow * 0.9); p.ell(hx - 20, hy - 72, 22, 14, "#c4865a", 0);
    const head = blobPts(hx, hy, blob(100, 86, 2.0, 2.2, 0, 13));
    p.shadedFill(head, FUR, FUR_SH, light, 100, 0.45); p.inkRing(head, ow, thick);
    p.ell(hx + 92, hy + 18, 54, 38, MUZZLE, ow * 0.7); p.ell(hx + 140, hy + 8, 16, 12, NOSE, 0);
    if (blink >= 1 || f === "proud") p.arc(hx + 30, hy - 18, 10, 6, 200, 340, ow * 0.7); else p.dot(hx + 32, hy - 16, 8);
    if (f === "happy" || f === "proud") p.arc(hx + 100, hy + 40, 30, 12, 20, 140, ow * 0.6);
    return;
  }
  // upright in profile: a tall bean leaning forward a little, arms swinging, legs stepping
  const bodyCy = 640, A = 150, Bv = 260, hipY = bodyCy + Bv * 0.7;
  for (const [s, far] of [[s2, true], [s1, false]] as const) {
    const fx = 300 + s * 60, up = Math.max(0, -s) * 26;
    limb(p, [300, hipY - 10], [300 + s * 34, (hipY + sole) / 2], [fx, sole - 30 - up], 84, ow, far ? FUR_SH : FUR);
    p.ell(fx + 22, sole - 14 - up, 56, 24, PAW, ow * 0.8);
  }
  const S: P2 = [310, bodyCy - Bv * 0.6];
  limb(p, S, [S[0] - s1 * 40, S[1] + 140], [S[0] - s1 * 70 + 20, S[1] + 240], 64, ow, FUR_SH); paw(p, S[0] - s1 * 70 + 20, S[1] + 240, 34, ow, Math.PI / 2);
  const body = rot(blobPts(300, bodyCy, blob(A, Bv, 2.3, 2.1, 0.15, 6)), rad(4), 300, hipY);
  p.shadedFill(body, FUR, FUR_SH, light, A, 0.5); p.inkRing(body, ow * 1.1, thick); tufts(p, body, 8, 13, ow, 2, 0.55, 0.95);
  if (o.stripe) p.poly([[260, 520], [320, 500], [322, 520], [262, 540]], "#f2f0e8", 3);
  limb(p, S, [S[0] + s1 * 40, S[1] + 140], [S[0] + s1 * 70 + 20, S[1] + 240], 66, ow); paw(p, S[0] + s1 * 70 + 20, S[1] + 240, 36, ow, Math.PI / 2);
  const hx = 330, hy = bodyCy - Bv - 60;
  p.ell(hx - 40, hy - 76, 32, 32, FUR, ow * 0.9); p.ell(hx - 40, hy - 74, 15, 15, "#c4865a", 0);
  const head = blobPts(hx, hy, blob(100, 92, 2.0, 2.2, 0, 12));
  p.shadedFill(head, FUR, FUR_SH, light, 100, 0.45); p.inkRing(head, ow, thick); tufts(p, head, 4, 10, ow, 8, 0.55, 0.85);
  p.ell(hx + 92, hy + 26, 56, 40, MUZZLE, ow * 0.7); p.ell(hx + 142, hy + 14, 17, 13, NOSE, 0);
  if (blink >= 1 || f === "proud") p.arc(hx + 34, hy - 14, 11, 7, 200, 340, ow * 0.7); else { p.dot(hx + 36, hy - 12, 8.5); p.dot(hx + 34, hy - 15, 2.6, "#ffffff"); }
  if (f === "happy" || f === "proud") p.arc(hx + 104, hy + 46, 30, 12, 20, 140, ow * 0.6);
  void shade;
};
