// The whole place as one three.js scene, every set far from the others: the Mitsubishi drawing office in Nagasaki
// (window, desk, drafting table, wall clock), a Hiroshima street of wooden houses by the shipyard (whole, and after the
// bomb), the plane and the fireball, the mushroom clouds, an air-raid shelter, the countryside with the train, a
// hospital room, the Nagasaki office building and its valley, and a park decades later.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, tri } from "./build";
import { ctex, stoneHD, cloudHD, planksHD, grassHD, roofHD, facadeHD, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, add, OFFICE, WIN_C, WIN_W, WIN_H, BDESK, CLOCK, DRAFT, SHELTER, HOSP,
  HIRO, BLAST_H, FIELDS, NAGA, BLAST_N, PARK, winGlow, glassOn, ruined, fireball, cloudAt, planeAt, PLANE_T0, clockMin, trainX,
  SHATTER_T, CUT5B, CUT6B, CUT7B,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const boardsTex = (key: string, base: string, n = 8) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const c = new THREE.Color(base), w = 512 / n;
  for (let i = 0; i < n; i++) {
    const k = 0.88 + r() * 0.24; g.fillStyle = `rgb(${(c.r * 255 * k) | 0},${(c.g * 255 * k) | 0},${(c.b * 255 * k) | 0})`;
    g.fillRect(i * w + 2, 0, w - 2, 512);
    g.fillStyle = "rgba(30,15,10,0.5)"; g.fillRect(i * w, 0, 2.5, 512);
    for (let k2 = 0; k2 < 5; k2++) { g.strokeStyle = `rgba(50,25,15,${(0.08 + r() * 0.1).toFixed(2)})`; g.lineWidth = 1.5; g.beginPath(); const x = i * w + 6 + r() * (w - 12); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512); g.stroke(); }
  }
});
const plasterTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "90,70,50"},${(r() * 0.05).toFixed(3)})`; g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 30, 0, 7); g.fill(); }
});
const dirtTex = (key: string, base: string, spot: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${spot},${(0.05 + r() * 0.08).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 140, 20 + r() * 70, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,45,35" : "235,220,195"},${(0.12 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 3); }
});
const shojiTex = () => ctex("shoji", 256, 256, (g) => {
  g.fillStyle = "#f2ecd8"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#6a4a30"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
  g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); }
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * 51); g.lineTo(256, i * 51); g.stroke(); }
});
/** the view out of the office window: summer sky, green hills, the harbour with the shipyard's cranes */
const harbourTex = () => ctex("harbour", 1024, 700, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 380); sky.addColorStop(0, "#5f9ee2"); sky.addColorStop(1, "#cfe3f4");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 700);
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y, s] of [[180, 110, 1], [620, 70, 1.3], [880, 160, 0.8]]) for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 34 * s - 60 * s, y - Math.sin(k) * 16 * s, 46 * s, 26 * s, 0, 0, 7); g.fill(); }
  const hill = (col: string, base: number, amp: number, seed: number) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 700);
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, base - amp * (0.6 + 0.4 * Math.sin(x / 140 + seed) + 0.25 * Math.sin(x / 47 + seed * 2)));
    g.lineTo(1024, 700); g.closePath(); g.fill();
  };
  hill("#8db3a8", 360, 90, 1); hill("#5f9a6a", 420, 80, 3); hill("#4f8a54", 470, 50, 5);
  g.fillStyle = "#3d7fb0"; g.fillRect(0, 470, 1024, 120);
  g.fillStyle = "rgba(220,240,255,0.5)"; for (let i = 0; i < 40; i++) g.fillRect(r() * 1024, 480 + r() * 100, 20 + r() * 40, 2);
  // shipyard cranes and a hull on the slip
  g.strokeStyle = "#3a3f4a"; g.lineWidth = 5;
  for (const x of [600, 700, 790]) { g.beginPath(); g.moveTo(x, 520); g.lineTo(x, 330); g.lineTo(x + 90, 330); g.moveTo(x, 360); g.lineTo(x + 70, 330); g.stroke(); g.beginPath(); g.moveTo(x + 80, 330); g.lineTo(x + 80, 400); g.stroke(); }
  g.fillStyle = "#5a5f6a"; g.beginPath(); g.moveTo(560, 520); g.lineTo(860, 520); g.lineTo(830, 470); g.lineTo(590, 470); g.closePath(); g.fill();
  // roofs of the city at the bottom
  for (let i = 0; i < 26; i++) { const x = i * 42 - 10 + r() * 10, y = 600 + r() * 30; g.fillStyle = r() < 0.5 ? "#4f5562" : "#5d6370"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y - 18); g.lineTo(x + 44, y); g.closePath(); g.fill(); g.fillStyle = "#d9cfbd"; g.fillRect(x + 4, y, 36, 30); }
  g.fillStyle = "#3a3438"; g.fillRect(0, 640, 1024, 60);
});
/** a tanker's lines on the drafting board: white on blue */
const blueprintTex = () => ctex("blueprint", 512, 360, (g) => {
  g.fillStyle = "#2f5f9e"; g.fillRect(0, 0, 512, 360);
  g.strokeStyle = "rgba(230,240,255,0.25)"; g.lineWidth = 1; for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 360); g.stroke(); } for (let y = 0; y < 360; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = "#eaf2ff"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(40, 150); g.lineTo(470, 150); g.lineTo(450, 230); g.quadraticCurveTo(250, 250, 70, 230); g.closePath(); g.stroke();
  g.lineWidth = 2; for (let x = 110; x < 440; x += 40) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 238); g.stroke(); }
  g.strokeRect(70, 110, 60, 40); g.strokeRect(380, 120, 40, 30);
  g.beginPath(); g.moveTo(40, 300); g.lineTo(470, 300); g.stroke(); for (const x of [40, 470]) { g.beginPath(); g.moveTo(x, 292); g.lineTo(x, 308); g.stroke(); }
  g.strokeRect(380, 20, 110, 60); g.beginPath(); g.moveTo(380, 50); g.lineTo(490, 50); g.stroke();
});
const clockFaceTex = () => ctex("clockFace", 256, 256, (g) => {
  g.fillStyle = "#f7f1e1"; g.strokeStyle = "#2a2230"; g.lineWidth = 14;
  g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, big = i % 5 === 0; g.lineWidth = big ? 8 : 3; g.beginPath(); g.moveTo(128 + (big ? 78 : 88) * Math.cos(a), 128 + (big ? 78 : 88) * Math.sin(a)); g.lineTo(128 + 97 * Math.cos(a), 128 + 97 * Math.sin(a)); g.stroke(); }
});
const earthTex = () => ctex("earthWall", 512, 512, (g, r) => {
  g.fillStyle = "#6e5640"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,28,20" : "150,120,90"},${(0.1 + r() * 0.15).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 50, 6 + r() * 25, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(170,160,150,0.5)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 8, 3 + r() * 6, 0, 0, 7); g.fill(); }
});
const paddyTex = () => ctex("paddy", 1024, 1024, (g, r) => {
  g.fillStyle = "#7cbf52"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 24) { g.fillStyle = `rgba(${r() < 0.5 ? "60,140,50" : "150,210,100"},0.45)`; g.fillRect(0, y, 1024, 10); }
  g.fillStyle = "rgba(150,200,230,0.35)"; for (let i = 0; i < 30; i++) g.fillRect(r() * 1024, r() * 1024, 80 + r() * 200, 6);
  g.fillStyle = "#9a7a54"; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 0, 10, 1024);
});
const hullDark = "#2c2a30";

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(Bv), seg);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** hipped roof over [x0,x1] x [z0,z1] from eave height y, ridge height y + h, overhang o */
const hipRoof = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, h: number, o: number, m?: THREE.Matrix4) => {
  const zc = (z0 + z1) / 2, d = Math.min((z1 - z0) / 2, (x1 - x0) / 2 - 0.01);
  const ex0 = x0 - o, ex1 = x1 + o, ez0 = z0 - o, ez1 = z1 + o, r0 = V(x0 + d, y + h, zc), r1 = V(x1 - d, y + h, zc);
  const ru = (x1 - x0 + 2 * o) / 3, rv = Math.hypot((z1 - z0) / 2 + o, h) / 3;
  b.add(quad(V(ex0, y, ez1), V(ex1, y, ez1), r1, r0, ru, rv), mat, m);
  b.add(quad(V(ex1, y, ez0), V(ex0, y, ez0), r0, r1, ru, rv), mat, m);
  b.add(tri(V(ex0, y, ez0), V(ex0, y, ez1), r0), mat, m);
  b.add(tri(V(ex1, y, ez1), V(ex1, y, ez0), r1), mat, m);
  // soffits (seen from below)
  b.add(quad(V(ex0, y, ez1), V(ex0, y, ez0), V(ex1, y, ez0), V(ex1, y, ez1)), lam("soffit", () => ({ color: "#4a3a2e" })), m);
};
type JMats = { low: THREE.Material; up: THREE.Material; shoji: THREE.Material; roof: THREE.Material; post: THREE.Material };
let JM: JMats | null = null;
const jmats = (): JMats => JM ?? (JM = {
  low: lam("jLow", () => ({ map: boardsTex("jBoards", "#5d4130") })),
  up: lam("jUp", () => ({ map: plasterTex("jPlaster", "#e6dcc4") })),
  shoji: lam("jShoji", () => ({ map: shojiTex() })),
  roof: lam("jRoof", () => ({ map: roofHD("#525866", true), side: THREE.DoubleSide })),
  post: lam("jPost", () => ({ color: "#4a3426" })),
});
/** a Japanese wooden house, front toward local +z: board walls below, plaster above, sliding paper doors, tiled hip
 *  roof (two storeys when h > 4). `wreck` 0..1 knocks it down (tilts, sinks, breaks the walls) */
const jhouse = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, h: number, seed: number, wreck = 0) => {
  const M = jmats(), r = rng(seed * 17 + 3);
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const hw = w / 2, hd = d / 2;
  if (wreck > 0) {
    // stumps of the walls, a roof slab lying tilted on the rubble, beams and planks thrown about
    const hh2 = 0.4 + r() * 0.9;
    b.add(boxGeo(V(-hw, 0, -hd), V(hw, hh2, -hd + 0.15)), M.low, m);
    b.add(boxGeo(V(-hw, 0, -hd), V(-hw + 0.15, hh2 * 0.7, hd)), M.low, m);
    const tilt = new THREE.Matrix4().makeRotationZ((r() - 0.5) * 0.5).multiply(new THREE.Matrix4().makeRotationX(0.25 + r() * 0.25));
    const roofM = m.clone().multiply(new THREE.Matrix4().makeTranslation((r() - 0.5) * 1.2, 0.2, 0.5)).multiply(tilt);
    hipRoof(b, M.roof, -hw * 0.9, hw * 0.9, -hd * 0.8, hd * 0.8, 0.4, 0.9, 0.3, roofM);
    for (let k = 0; k < 7; k++) {
      const a: V3 = [(r() - 0.5) * w * 1.2, 0.05 + r() * 0.5, hd + r() * 2.2], L = 1.2 + r() * 2.4, ang = r() * Math.PI;
      b.add(rod(a, [a[0] + Math.cos(ang) * L, a[1] + r() * 0.6, a[2] + Math.sin(ang) * L * 0.5], 0.07 + r() * 0.05, 0.07, 5), M.post, m);
    }
    for (let k = 0; k < 6; k++) { const px = (r() - 0.5) * w, pz = hd + r() * 1.6; b.add(boxGeo(V(px, 0, pz), V(px + 0.3 + r() * 0.5, 0.12 + r() * 0.2, pz + 0.3 + r() * 0.4)), M.roof, m); }
    return;
  }
  const two = h > 4, h1 = two ? 2.6 : h;
  // ground floor: board walls, sliding doors across the front
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h1, -hd), V(hw, h1, -hd), w / 2, h1 / 2), M.low, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h1, hd), V(-hw, h1, -hd), d / 2, h1 / 2), M.low, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h1, -hd), V(hw, h1, hd), d / 2, h1 / 2), M.low, m);
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, 0.5, hd), V(-hw, 0.5, hd), w / 2, 0.25), M.low, m);
  const nd = Math.max(2, Math.round(w / 1.4));
  b.add(quad(V(-hw, 0.5, hd), V(hw, 0.5, hd), V(hw, 2.1, hd), V(-hw, 2.1, hd), nd, 1), M.shoji, m);
  b.add(quad(V(-hw, 2.1, hd), V(hw, 2.1, hd), V(hw, h1, hd), V(-hw, h1, hd), w / 2, 0.3), M.up, m);
  for (let i = 0; i <= nd; i++) b.add(boxGeo(V(-hw + (i * w) / nd - 0.06, 0, hd), V(-hw + (i * w) / nd + 0.06, h1, hd + 0.08)), M.post, m);
  b.add(boxGeo(V(-hw - 0.05, 2.08, hd), V(hw + 0.05, 2.2, hd + 0.1)), M.post, m);
  if (two) {
    // a skirt roof over the ground floor, then the upper storey set back, plaster with a lattice window
    hipRoof(b, M.roof, -hw, hw, -hd, hd, h1, 0.5, 0.55, m);
    const s = 0.5, y2 = h1 + 0.35, h2 = h - y2;
    b.add(quad(V(-hw + s, y2, hd - s), V(hw - s, y2, hd - s), V(hw - s, y2 + h2, hd - s), V(-hw + s, y2 + h2, hd - s), w / 3, h2 / 3), M.up, m);
    b.add(quad(V(hw - s, y2, -hd + s), V(-hw + s, y2, -hd + s), V(-hw + s, y2 + h2, -hd + s), V(hw - s, y2 + h2, -hd + s), w / 3, h2 / 3), M.up, m);
    b.add(quad(V(-hw + s, y2, -hd + s), V(-hw + s, y2, hd - s), V(-hw + s, y2 + h2, hd - s), V(-hw + s, y2 + h2, -hd + s), d / 3, h2 / 3), M.up, m);
    b.add(quad(V(hw - s, y2, hd - s), V(hw - s, y2, -hd + s), V(hw - s, y2 + h2, -hd + s), V(hw - s, y2 + h2, hd - s), d / 3, h2 / 3), M.up, m);
    const ww = Math.min(2.2, w * 0.4), wx = (r() - 0.5) * (w - ww - 1.4);
    b.add(quad(V(wx - ww / 2, y2 + 0.45, hd - s + 0.02), V(wx + ww / 2, y2 + 0.45, hd - s + 0.02), V(wx + ww / 2, y2 + 1.35, hd - s + 0.02), V(wx - ww / 2, y2 + 1.35, hd - s + 0.02), 2, 0.8), M.shoji, m);
    hipRoof(b, M.roof, -hw + s, hw - s, -hd + s, hd - s, h, 1.3, 0.65, m);
  } else hipRoof(b, M.roof, -hw, hw, -hd, hd, h, 1.2, 0.6, m);
};
/** a lumpy wooded hill (flattened, squashed spheres) */
const hill = (b: Batch, mat: THREE.Material, x: number, z: number, rx: number, ry: number, rz: number, seed: number) => {
  const r = rng(seed);
  b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, ry, rz).translate(x, -ry * 0.12, z), mat);
  for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx * (0.35 + r() * 0.2), ry * (0.75 + r() * 0.3), rz * 0.4).translate(x + (r() - 0.5) * rx, -ry * 0.1, z + (r() - 0.5) * rz * 0.6), mat);
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** room shell: floor, back + side walls, ceiling (open toward +z, where the cameras stand) */
const room = (b: Batch, ceil: Batch, c: V3, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material, top: THREE.Material, tile = 2, back = true) => {
  const [x, y, z] = c, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  b.add(quadUp(x0, x1, z0, z1 + 3, w / tile, (d + 3) / tile, y), floor);
  if (back) b.add(quad(V(x0, y, z0), V(x1, y, z0), V(x1, y + h, z0), V(x0, y + h, z0), w / tile, h / tile), wall);
  b.add(quad(V(x0, y, z1 + 3), V(x0, y, z0), V(x0, y + h, z0), V(x0, y + h, z1 + 3), (d + 3) / tile, h / tile), wall);
  b.add(quad(V(x1, y, z0), V(x1, y, z1 + 3), V(x1, y + h, z1 + 3), V(x1, y + h, z0), (d + 3) / tile, h / tile), wall);
  ceil.add(quad(V(x0, y + h, z0), V(x1, y + h, z0), V(x1, y + h, z1 + 3), V(x0, y + h, z1 + 3)), top);
};
/** the mushroom cloud: stem, rolling cap, skirt (unit size: cap centre at y = 1, radius ~0.42) */
const buildCloud = () => {
  const g = new THREE.Group(), r = rng(1945);
  const capM = lam("cloudCap", () => ({ color: "#e9ddd2" })), capS = lam("cloudCapShade", () => ({ color: "#c9b3a6" })), stemM = lam("cloudStem", () => ({ color: "#d8c8bc" }));
  const cap = new THREE.Group(), stem = new THREE.Group(), cb = new Batch(), sb = new Batch();
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, R = 0.3; cb.add(new THREE.SphereGeometry(0.15 + r() * 0.05, 14, 10).translate(R * Math.cos(a), (r() - 0.5) * 0.06, R * Math.sin(a)), k % 3 ? capM : capS); }
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + 0.3; cb.add(new THREE.SphereGeometry(0.16 + r() * 0.05, 14, 10).translate(0.15 * Math.cos(a), 0.12 + r() * 0.06, 0.15 * Math.sin(a)), capM); }
  cb.add(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 0.2, 0), capM);
  for (let k = 0; k < 9; k++) { const y = k / 9; sb.add(new THREE.SphereGeometry(0.08 + 0.03 * Math.sin(k * 2.1), 12, 8).scale(1, 1.4, 1).translate((r() - 0.5) * 0.03, y * 0.85, (r() - 0.5) * 0.03), stemM); }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; sb.add(new THREE.SphereGeometry(0.1 + r() * 0.05, 12, 8).translate(0.22 * Math.cos(a), 0.03, 0.22 * Math.sin(a)), capS); }
  cb.build(cap, false); sb.build(stem, false);
  cap.position.y = 1; g.add(stem, cap);
  for (const o of [cap, stem]) o.traverse((c) => { (c as THREE.Mesh).castShadow = false; });
  return { g, cap, stem };
};

/** per-shot sun (camera-relative az/el) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 150, el: 55 }, 2: { az: 150, el: 55 }, 3: { az: 120, el: 50 }, 4: { az: 120, el: 50 }, 5: { az: 140, el: 55 }, 6: { az: 30, el: 14 },
  7: { az: 120, el: 45 }, 8: { az: 130, el: 50 }, 9: { az: 150, el: 55 }, 10: { az: 140, el: 50 }, 11: { az: 150, el: 55 }, 12: { az: 140, el: 16 },
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private hiroWhole = new THREE.Group(); private hiroRuin = new THREE.Group();
  private officeDebris = new THREE.Group();
  private winView: THREE.Mesh; private winViewM: THREE.MeshBasicMaterial; private glass = new THREE.Group(); private glassBroken = new THREE.Group();
  private minHand: THREE.Mesh; private hourHand: THREE.Mesh;
  private plane = new THREE.Group(); private trail: THREE.Mesh;
  private ball: THREE.Mesh; private ballM: THREE.MeshBasicMaterial;
  private mush: { g: THREE.Group; cap: THREE.Group; stem: THREE.Group };
  private train = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    setSight([]);
    // ---- sky + clouds ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const names: LightName[] = ["day", "golden", "night", "fire"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), cb = new Batch();

    // ================= the Nagasaki drawing office =================
    const [ox, , oz] = OFFICE;
    const wallO = lam("officeWall", () => ({ map: plasterTex("officePlaster", "#dcd3bd") })), wain = lam("wainscot", () => ({ map: boardsTex("wainscot", "#7a5236", 6) }));
    const wood = lam("officeWood", () => ({ color: "#6e4428" })), woodL = lam("officeWoodL", () => ({ color: "#9a6a42" })), paper = lam("paperO", () => ({ color: "#f4efe0" }));
    const iron = lam("iron", () => ({ color: "#3a3a40" })), brass = lam("brass", () => ({ color: "#c9a24a" }));
    const ow = 9, od = 7, oh = 3.2, back = oz - od / 2;
    room(ob, cb, OFFICE, ow, od, oh, lam("officeFloor", () => ({ map: planksHD() })), wallO, new THREE.MeshBasicMaterial({ map: plasterTex("officeCeil", "#cfc6b0"), color: new THREE.Color(0.62, 0.6, 0.56) }), 2, false);
    // back wall with the window opening
    const [wx, wy] = WIN_C, wl = wx - WIN_W / 2, wr = wx + WIN_W / 2, wb = wy - WIN_H / 2, wt = wy + WIN_H / 2;
    for (const [x0, x1, y0, y1] of [[ox - ow / 2, wl, 0, oh], [wr, ox + ow / 2, 0, oh], [wl, wr, 0, wb], [wl, wr, wt, oh]] as const)
      ob.add(quad(V(x0, y0, back), V(x1, y0, back), V(x1, y1, back), V(x0, y1, back), (x1 - x0) / 2, (y1 - y0) / 2, x0 / 2, y0 / 2), wallO);
    // wainscot along the back and side walls
    for (const [x0, x1] of [[ox - ow / 2, wl], [wr, ox + ow / 2], [wl, wr]] as const) ob.add(boxGeo(V(x0, 0, back), V(x1, Math.min(0.9, wb), back + 0.04)), wain);
    for (const s of [-1, 1]) ob.add(boxGeo(V(ox + s * ow / 2 - (s > 0 ? 0.04 : 0), 0, back), V(ox + s * ow / 2 + (s < 0 ? 0.04 : 0), 0.9, oz + od / 2 + 3)), wain);
    // window: deep reveal, sill, frame and mullions (the glass + broken glass are separate groups)
    ob.add(boxGeo(V(wl - 0.1, wb - 0.1, back - 0.25), V(wr + 0.1, wb, back + 0.12)), woodL);
    for (const [x0, x1, y0, y1] of [[wl - 0.08, wl, wb, wt], [wr, wr + 0.08, wb, wt], [wl - 0.08, wr + 0.08, wt, wt + 0.08]] as const) ob.add(boxGeo(V(x0, y0, back - 0.25), V(x1, y1, back + 0.05)), wood);
    ob.add(quad(V(wl, wb, back - 0.25), V(wl, wb, back), V(wl, wt, back), V(wl, wt, back - 0.25)), wallO);
    ob.add(quad(V(wr, wb, back), V(wr, wb, back - 0.25), V(wr, wt, back - 0.25), V(wr, wt, back)), wallO);
    const gw = this.glass, gb = new Batch(), mull = lam("mullion", () => ({ color: "#5a3a24" }));
    for (let i = 1; i < 4; i++) gb.add(boxGeo(V(wl + (i * WIN_W) / 4 - 0.025, wb, back - 0.14), V(wl + (i * WIN_W) / 4 + 0.025, wt, back - 0.1)), mull);
    gb.add(boxGeo(V(wl, wy + 0.1 - 0.025, back - 0.14), V(wr, wy + 0.1 + 0.025, back - 0.1)), mull);
    gb.build(gw);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(WIN_W, WIN_H), new THREE.MeshBasicMaterial({ color: "#dff0ff", transparent: true, opacity: 0.12, depthWrite: false }));
    pane.position.set(wx, wy, back - 0.12); pane.layers.set(NOINK); gw.add(pane); R.add(gw);
    const bb = new Batch(); // the frame after the blast: two bent mullions, jagged glass teeth left in the frame
    bb.add(boxGeo(V(wl + WIN_W / 4 - 0.025, wb, back - 0.14), V(wl + WIN_W / 4 + 0.025, wy - 0.2, back - 0.1)), mull);
    bb.add(rod([wr - WIN_W / 4, wb, back - 0.12], [wr - WIN_W / 4 + 0.35, wy + 0.3, back + 0.2], 0.025), mull);
    const shard = lam("glassTooth", () => ({ color: "#cfe6f2" }));
    for (let i = 0; i < 9; i++) { const x = wl + 0.15 + i * 0.3; bb.add(tri(V(x, wb, back - 0.12), V(x + 0.22, wb, back - 0.12), V(x + 0.08, wb + 0.12 + hh(i, 2) * 0.25, back - 0.12)), shard); bb.add(tri(V(x + 0.22, wt, back - 0.12), V(x, wt, back - 0.12), V(x + 0.12, wt - 0.1 - hh(i, 5) * 0.2, back - 0.12)), shard); }
    bb.build(this.glassBroken); R.add(this.glassBroken);
    // the view: a painted harbour far behind the window (it flares to white)
    this.winViewM = new THREE.MeshBasicMaterial({ map: harbourTex(), fog: false, toneMapped: true });
    this.winView = new THREE.Mesh(new THREE.PlaneGeometry(14, 9.6), this.winViewM);
    this.winView.position.set(wx, wy + 0.4, back - 6); this.winView.layers.set(NOINK); R.add(this.winView);
    // the boss's desk: papers, a telephone, an ink stand, a lamp; his chair; a cabinet; a coat stand
    const [dx, , dz] = BDESK;
    ob.add(boxGeo(V(dx - 0.95, 0.74, dz - 0.45), V(dx + 0.95, 0.8, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx - 0.95, 0, dz - 0.42), V(dx - 0.5, 0.74, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx + 0.5, 0, dz - 0.42), V(dx + 0.95, 0.74, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx - 0.5, 0.35, dz + 0.4), V(dx + 0.5, 0.74, dz + 0.45)), wood);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) ob.add(boxGeo(V(dx + s * 0.72 - 0.08, 0.14 + k * 0.2, dz + 0.45), V(dx + s * 0.72 + 0.08, 0.17 + k * 0.2, dz + 0.47)), brass);
    ob.add(boxGeo(V(dx - 0.6, 0.8, dz - 0.15), V(dx - 0.1, 0.83, dz + 0.25)), paper);
    ob.add(boxGeo(V(dx + 0.05, 0.8, dz - 0.05), V(dx + 0.4, 0.82, dz + 0.3)), paper);
    ob.add(boxGeo(V(dx + 0.55, 0.8, dz - 0.3), V(dx + 0.8, 0.86, dz - 0.1)), lam("phone", () => ({ color: "#1e1c22" })));
    ob.add(rod([dx + 0.6, 0.9, dz - 0.2], [dx + 0.75, 0.9, dz - 0.2], 0.035), lam("phone", () => ({ color: "#1e1c22" })));
    ob.add(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 10).translate(dx - 0.75, 0.835, dz + 0.1), lam("inkwell", () => ({ color: "#20202a" })));
    ob.add(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 12).translate(dx - 0.75, 0.82, dz - 0.25), brass);
    ob.add(rod([dx - 0.75, 0.84, dz - 0.25], [dx - 0.7, 1.15, dz - 0.25], 0.015), brass);
    ob.add(new THREE.ConeGeometry(0.14, 0.14, 14, 1, true).translate(dx - 0.68, 1.18, dz - 0.25), lam("lampShadeG", () => ({ color: "#3f6a4a", side: THREE.DoubleSide })));
    ob.add(boxGeo(V(dx - 0.3, 0.45, dz - 1.0), V(dx + 0.3, 0.5, dz - 0.5)), wood); // chair seat
    ob.add(boxGeo(V(dx - 0.3, 0.5, dz - 1.02), V(dx + 0.3, 1.25, dz - 0.95)), wood); // chair back
    ob.add(boxGeo(V(ox - 4.4, 0, back + 0.02), V(ox - 3.5, 1.9, back + 0.55)), lam("cabinet", () => ({ color: "#5c6a5a" })));
    for (let k = 0; k < 4; k++) ob.add(boxGeo(V(ox - 4.3, 0.2 + k * 0.44, back + 0.55), V(ox - 3.6, 0.22 + k * 0.44, back + 0.57)), brass);
    ob.add(rod([ox - 2.9, 0, back + 0.4], [ox - 2.9, 1.85, back + 0.4], 0.03), wood);
    ob.add(new THREE.SphereGeometry(0.16, 10, 8).scale(1, 1.4, 0.7).translate(ox - 2.82, 1.62, back + 0.45), lam("hatStand", () => ({ color: "#4a4e3a" })));
    // shelves of rolled drawings on the back wall right of the window
    ob.add(boxGeo(V(wr + 0.6, 0, back + 0.02), V(ox + 4.4, 2.3, back + 0.45)), wood);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const y = 0.25 + k * 0.52, x = wr + 0.75 + i * 0.16; if (hh(i, k) < 0.2) continue; ob.add(rod([x, y, back + 0.47], [x + 0.02, y, back + 0.1], 0.06), lam(k % 2 ? "roll1" : "roll2", () => ({ color: k % 2 ? "#f0e8d6" : "#cfe0ec" }))); }
    // the drafting table: a tilted board with a tanker's lines
    const [fx2, , fz2] = DRAFT;
    for (const s of [-1, 1]) ob.add(rod([fx2 + s * 0.6, 0, fz2], [fx2 + s * 0.55, 0.95, fz2 + 0.1], 0.03), wood);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.95), lam("blueprint", () => ({ map: blueprintTex() })));
    board.position.set(fx2, 1.1, fz2 + 0.25); board.rotation.x = -0.9; board.castShadow = true; R.add(board);
    ob.add(boxGeo(V(fx2 - 0.72, 0.68, fz2 + 0.55), V(fx2 + 0.72, 0.72, fz2 + 0.62)), woodL);
    // the clock: face + two hands
    const clk = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), lam("clockFace", () => ({ map: clockFaceTex() })));
    clk.add(face);
    ob.add(new THREE.TorusGeometry(0.27, 0.035, 8, 32).translate(...CLOCK), wood);
    this.minHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.21, 0.008).translate(0, 0.085, 0.012), lam("hand", () => ({ color: "#1e1a22" })));
    this.hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.008).translate(0, 0.055, 0.02), lam("hand", () => ({ color: "#1e1a22" })));
    clk.add(this.minHand, this.hourHand);
    clk.add(new THREE.Mesh(new THREE.CircleGeometry(0.02, 12).translate(0, 0, 0.026), lam("hand", () => ({ color: "#1e1a22" }))));
    clk.position.set(...CLOCK); R.add(clk);
    // after the blast: a toppled chair, a fallen roll of drawings, papers, glass on the floor
    const db = new Batch();
    db.add(boxGeo(V(-0.3, 0, -0.3), V(0.3, 0.06, 0.3)).rotateZ(1.2).translate(ox + 1.7, 0.3, oz - 1.0), wood);
    for (let i = 0; i < 16; i++) db.add(boxGeo(V(-0.12, 0, -0.09), V(0.12, 0.005, 0.09)).rotateY(hh(i, 1) * 3).translate(ox - 1.5 + hh(i, 2) * 4, 0.005, oz - 2.6 + hh(i, 3) * 3.6), paper);
    for (let i = 0; i < 30; i++) db.add(tri(V(0, 0.01, 0), V(0.08, 0.01, 0.02), V(0.03, 0.01, 0.09)).rotateY(hh(i, 4) * 6).translate(wx - 1.6 + hh(i, 5) * 3.2, 0, back + 0.2 + hh(i, 6) * 2.5), shard);
    db.build(this.officeDebris); R.add(this.officeDebris);

    // ================= the air-raid shelter (night of 6 August) =================
    const earth = lam("earthWall", () => ({ map: earthTex() })), timber = lam("timber", () => ({ color: "#5a4030" }));
    room(ob, cb, SHELTER, 6.5, 5, 2.3, lam("shelterFloor", () => ({ map: dirtTex("shelterDirt", "#8e7254", "40,28,16") })), earth, new THREE.MeshBasicMaterial({ map: earthTex(), color: new THREE.Color(0.35, 0.3, 0.28) }), 2.5);
    const [sx, , sz] = SHELTER;
    for (const x of [-2.6, -0.9, 0.9, 2.6]) { ob.add(boxGeo(V(sx + x - 0.1, 0, sz - 2.5), V(sx + x + 0.1, 2.3, sz - 2.3)), timber); ob.add(boxGeo(V(sx + x - 0.1, 2.1, sz - 2.5), V(sx + x + 0.1, 2.3, sz + 2.5)), timber); }
    ob.add(boxGeo(V(sx - 3.2, 0, sz - 2.45), V(sx + 3.2, 0.35, sz - 1.7)), timber); // a bench along the back
    ob.add(quadUp(sx - 2.8, sx + 1.4, sz - 1.4, sz + 0.6, 2, 1, 0.01), lam("mat", () => ({ map: boardsTex("strawMat", "#b8a26a", 16) })));
    ob.add(rod([sx - 0.4, 2.3, sz - 0.6], [sx - 0.4, 1.95, sz - 0.6], 0.012), iron);
    ob.add(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10).translate(sx - 0.4, 1.84, sz - 0.6), lam("lanternPaper", () => ({ color: "#f2d48a" })));
    for (let i = 0; i < 5; i++) ob.add(new THREE.SphereGeometry(0.22 + hh(i, 8) * 0.15, 10, 8).scale(1.3, 0.8, 1).translate(sx + 2.0 + hh(i, 9) * 1, 0.15, sz - 1.9 + i * 0.25), lam("sacks", () => ({ color: "#8a7a5a" })));

    // ================= the hospital room (8 August) =================
    const [hx, , hz] = HOSP;
    room(ob, cb, HOSP, 6.5, 5.2, 2.9, lam("hospFloor", () => ({ map: boardsTex("hospFloor", "#a08a6a", 10) })), lam("hospWall", () => ({ map: plasterTex("hospPlaster", "#dfe8dc") })), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.66, 0.68, 0.64) }), 2);
    ob.add(boxGeo(V(hx - 3.25, 0, hz - 2.6), V(hx + 3.25, 1.0, hz - 2.56)), lam("hospWain", () => ({ color: "#8fae9a" })));
    ob.add(boxGeo(V(hx - 3.0, 0, hz - 2.5), V(hx - 1.1, 0.6, hz - 1.5)), lam("bedFrame", () => ({ color: "#d8d8d2" })));
    ob.add(boxGeo(V(hx - 3.0, 0.6, hz - 2.5), V(hx - 1.1, 0.72, hz - 1.5)), lam("sheet", () => ({ color: "#f6f4ee" })));
    ob.add(boxGeo(V(hx - 3.0, 0.6, hz - 2.55), V(hx - 2.9, 1.3, hz - 1.45)), lam("bedFrame", () => ({ color: "#d8d8d2" })));
    ob.add(boxGeo(V(hx + 1.6, 0, hz - 2.55), V(hx + 2.6, 1.7, hz - 2.0)), lam("medCab", () => ({ color: "#e8ecea" })));
    for (let i = 0; i < 5; i++) ob.add(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 8).translate(hx + 1.75 + i * 0.18, 1.79, hz - 2.25), lam(i % 2 ? "bottleB" : "bottleA", () => ({ color: i % 2 ? "#7a4a2a" : "#3a6a8a" })));
    ob.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16).translate(hx, 0.5, hz - 0.6), lam("stool", () => ({ color: "#6e4428" })));
    for (let k = 0; k < 3; k++) { const a = k * 2.1; ob.add(rod([hx + 0.15 * Math.cos(a), 0.5, hz - 0.6 + 0.15 * Math.sin(a)], [hx + 0.22 * Math.cos(a), 0, hz - 0.6 + 0.22 * Math.sin(a)], 0.02), iron); }
    ob.add(boxGeo(V(hx + 0.8, 0.75, hz - 1.4), V(hx + 1.5, 0.79, hz - 0.9)), lam("tray", () => ({ color: "#c9ccd0" })));
    for (const s of [-1, 1]) ob.add(rod([hx + 1.15 + s * 0.3, 0, hz - 1.15], [hx + 1.15 + s * 0.3, 0.75, hz - 1.15], 0.02), iron);
    for (let i = 0; i < 3; i++) ob.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12).rotateZ(Math.PI / 2).translate(hx + 0.95 + i * 0.18, 0.84, hz - 1.15), lam("roll", () => ({ color: "#f8f6f0" })));
    const hwin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), glowMat(1.5, 1.6, 1.7)); hwin.position.set(hx - 0.2, 1.7, hz - 2.57); hwin.layers.set(NOINK); R.add(hwin);
    for (const [x0, x1, y0, y1] of [[-0.98, -0.92, 1.05, 2.35], [0.52, 0.58, 1.05, 2.35], [-0.98, 0.58, 1.0, 1.06], [-0.98, 0.58, 2.34, 2.4], [-0.24, -0.16, 1.05, 2.35]] as const) ob.add(boxGeo(V(hx + x0, y0, hz - 2.6), V(hx + x1, y1, hz - 2.52)), lam("hospWin", () => ({ color: "#f2f2ee" })));
    // folding screen
    for (let k = 0; k < 3; k++) ob.add(boxGeo(V(hx + 2.3 + k * 0.02, 0, hz - 1.3 + k * 0.55), V(hx + 2.34 + k * 0.02, 1.7, hz - 0.8 + k * 0.55)), lam("screen", () => ({ color: "#efe9da" })));

    // ================= Hiroshima: the street by the shipyard =================
    const gb2 = new Batch();
    gb2.add(quadUp(-400, 400, -400, 400, 200, 200, 0), lam("hiroDirt", () => ({ map: dirtTex("hiroDirt", "#b49a78", "120,95,70") })));
    const hb = new Batch(), rb = new Batch();
    for (const side of [-1, 1]) {
      let x = -95 + side * 1.7, i = 0;
      while (x < 95) {
        const w = 5.2 + hh(i, side + 3) * 2.6, d = 6, h = hh(i, side + 7) < 0.45 ? 5.6 : 3.0, z = side * 7.4;
        jhouse(hb, x + w / 2, z, side < 0 ? 0 : Math.PI, w, d, h, i * 7 + side + 11);
        jhouse(rb, x + w / 2, z, side < 0 ? 0 : Math.PI, w, d, h, i * 7 + side + 11, 1);
        x += w + 0.35 + hh(i, side + 9) * 0.8; i++;
      }
    }
    // telephone poles + wires (whole) / leaning, wires down (ruined)
    const poleM = lam("pole", () => ({ color: "#5a4636" })), wire = lam("wire", () => ({ color: "#2a2a2e" }));
    for (let x = -90; x <= 90; x += 13) {
      hb.add(rod([x, 0, -4.4], [x, 7.5, -4.4], 0.13, 0.11, 8), poleM); hb.add(boxGeo(V(x - 0.8, 6.9, -4.47), V(x + 0.8, 7.0, -4.33)), poleM);
      if (x + 13 <= 90) for (const dz of [-0.7, 0.7]) hb.add(rod([x + dz, 6.95, -4.4], [x + 13 + dz, 6.95, -4.4], 0.015, 0.015, 4), wire);
      const lean = (hh(x, 4) - 0.5) * 0.8;
      rb.add(rod([x, 0, -4.4], [x + Math.sin(lean) * 7.5, Math.cos(lean) * 7.5 * 0.92, -4.4 + 1.5 * hh(x, 5)], 0.13, 0.11, 8), poleM);
    }
    // the shipyard beyond the roofs (toward +x / -z): cranes and a hull on the slip
    for (const [cx, cz] of [[42, -46], [58, -52], [74, -44]] as const) {
      hb.add(rod([cx, 0, cz], [cx, 26, cz], 0.5, 0.4, 6), iron); hb.add(rod([cx - 4, 26, cz], [cx + 16, 26, cz], 0.35, 0.3, 6), iron);
      hb.add(rod([cx, 20, cz], [cx + 12, 26, cz], 0.2), iron); hb.add(rod([cx + 14, 26, cz], [cx + 14, 15, cz], 0.05), iron);
    }
    hb.add(boxGeo(V(40, 0, -62), V(86, 9, -54)), lam("hullOnSlip", () => ({ color: "#5a5f6a" })));
    hb.add(boxGeo(V(40, 9, -62), V(86, 10, -54)), lam("hullBand", () => ({ color: "#b8463a" })));
    // hills ringing the delta (they stay after the blast)
    const hillM = lam("hillGreen", () => ({ color: "#5e8f62" })), hillB = lam("hillBlue", () => ({ color: "#7e9fb0" }));
    for (let k = 0; k < 8; k++) hill(gb2, k % 2 ? hillM : hillB, -260 + k * 80, -330 - (k % 3) * 40, 70 + hh(k, 1) * 50, 40 + hh(k, 2) * 30, 50, k + 3);
    for (let k = 0; k < 4; k++) hill(gb2, hillB, -300 + k * 200, 340, 90, 50, 50, k + 30);
    hb.build(this.hiroWhole); rb.build(this.hiroRuin); R.add(this.hiroWhole, this.hiroRuin);
    // the plane (B-29 silhouette) and its contrail; the fireball
    const pm = new THREE.MeshBasicMaterial({ color: "#c9ced8", fog: false });
    const pb = new Batch();
    pb.add(new THREE.CylinderGeometry(1.4, 1.0, 30, 10).rotateZ(Math.PI / 2), pm);
    pb.add(new THREE.SphereGeometry(1.4, 10, 8).scale(1.6, 1, 1).translate(15, 0, 0), pm);
    pb.add(boxGeo(V(-2.5, -0.2, -21.5), V(2.5, 0.2, 21.5)).translate(2, 0, 0), pm);
    pb.add(boxGeo(V(-14.5, -0.15, -7), V(-11.5, 0.15, 7)), pm);
    pb.add(boxGeo(V(-14.5, 0, -0.2), V(-11, 7, 0.2)), pm);
    for (const z of [-13, -6, 6, 13]) pb.add(new THREE.CylinderGeometry(0.7, 0.7, 3, 8).rotateZ(Math.PI / 2).translate(3.5, -0.4, z), pm);
    pb.build(this.plane, false); this.plane.traverse((c) => c.layers.set(NOINK)); R.add(this.plane);
    this.trail = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, fog: false, depthWrite: false }));
    this.trail.layers.set(NOINK); R.add(this.trail);
    this.ballM = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.5, 4.5), fog: false, toneMapped: true });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.ballM); this.ball.layers.set(NOINK); R.add(this.ball);
    this.mush = buildCloud(); R.add(this.mush.g);

    // ================= the countryside and the train (7 August) =================
    const [fx, , fz] = FIELDS;
    gb2.add(quadUp(fx - 400, fx + 400, fz - 400, fz + 400, 100, 100, 0), lam("fieldGrass", () => ({ map: grassHD(), color: "#c2d0a8" })));
    const pad = lam("paddy", () => ({ map: paddyTex() }));
    for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) { const x0 = fx + i * 26, z0 = fz + s * (2.4 + (i % 3 === 0 ? 0 : 1.5)); gb2.add(quadUp(x0, x0 + 24, s < 0 ? z0 - 30 : z0, s < 0 ? z0 : z0 + 30, 1, 1, 0.02), pad); }
    gb2.add(boxGeo(V(fx - 400, 0, fz - 1.6), V(fx + 400, 0.25, fz + 1.6)), lam("ballast", () => ({ map: dirtTex("ballast", "#8a847a", "60,55,50") })));
    for (const s of [-1, 1]) gb2.add(boxGeo(V(fx - 400, 0.25, fz + s * 0.72 - 0.04), V(fx + 400, 0.4, fz + s * 0.72 + 0.04)), lam("rail", () => ({ color: "#6a6a72" })));
    for (let x = fx - 300; x < fx + 300; x += 0.9) gb2.add(boxGeo(V(x - 0.12, 0.2, fz - 1.1), V(x + 0.12, 0.28, fz + 1.1)), lam("sleeper", () => ({ color: "#4a3a2e" })));
    for (let x = fx - 300; x < fx + 300; x += 30) gb2.add(rod([x, 0, fz - 3.2], [x, 6.5, fz - 3.2], 0.11, 0.09, 6), poleM);
    // a fence of posts on the near side that the camera races past (the train's speed)
    for (let x = fx - 300; x < fx + 300; x += 9) { gb2.add(rod([x, 0, fz + 6.5], [x, 1.6, fz + 6.5], 0.09, 0.08, 6), poleM); }
    for (const y of [0.7, 1.35]) gb2.add(boxGeo(V(fx - 300, y, fz + 6.47), V(fx + 300, y + 0.08, fz + 6.53)), poleM);
    for (let k = 0; k < 9; k++) hill(gb2, k % 2 ? hillM : lam("hillDark", () => ({ color: "#4f7f55" })), fx - 320 + k * 80, fz - 120 - (k % 3) * 30, 50 + hh(k, 11) * 40, 22 + hh(k, 12) * 26, 30, k + 50);
    for (let k = 0; k < 30; k++) { const x = fx - 200 + hh(k, 13) * 400, z = fz - 40 - hh(k, 14) * 40; gb2.add(new THREE.SphereGeometry(2 + hh(k, 15) * 1.5, 10, 8).scale(1, 1.2, 1).translate(x, 2.6, z), hillM); gb2.add(rod([x, 0, z], [x, 2, z], 0.25), poleM); }
    for (let k = 0; k < 4; k++) jhouse(gb2, fx - 60 + k * 37, fz - 22 - (k % 2) * 6, 0, 6, 5, 3, 200 + k);
    // the train: locomotive + three carriages (the second is his), windows open onto a dark, crowded inside
    const tb = new Batch(), black = lam("loco", () => ({ color: "#26242a" })), red = lam("locoRed", () => ({ color: "#8a2a24" }));
    const carM = lam("carriage", () => ({ color: "#6a3e2a" })), carIn = lam("carriageIn", () => ({ color: "#2a1e1a" })), roofC = lam("carRoof", () => ({ color: "#3a3a40" }));
    tb.add(new THREE.CylinderGeometry(1.0, 1.0, 6.2, 18).rotateZ(Math.PI / 2).translate(3.0, 2.2, 0), black);
    tb.add(new THREE.CylinderGeometry(1.02, 1.02, 0.15, 18).rotateZ(Math.PI / 2).translate(6.1, 2.2, 0), lam("locoRim", () => ({ color: "#8a8a92" })));
    tb.add(rod([5.2, 3.1, 0], [5.2, 4.0, 0], 0.32, 0.4, 12), black);
    tb.add(new THREE.SphereGeometry(0.45, 12, 8).translate(2.8, 3.25, 0), black);
    tb.add(boxGeo(V(-1.2, 1.0, -1.35), V(0.4, 3.9, 1.35)), black);
    tb.add(boxGeo(V(-1.4, 3.9, -1.5), V(0.6, 4.05, 1.5)), roofC);
    tb.add(boxGeo(V(-1.25, 2.4, -1.36), V(-0.3, 3.3, -1.34)).translate(0, 0, 2.7), lam("cabWin", () => ({ color: "#f2d48a" })));
    tb.add(boxGeo(V(-1.2, 0.85, -1.2), V(6.3, 1.2, 1.2)), red);
    for (const x of [0.6, 2.3, 4.0]) for (const s of [-1, 1]) tb.add(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 16).rotateX(Math.PI / 2).translate(x, 0.85, s * 1.0), red);
    tb.add(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 12).rotateX(Math.PI / 2).translate(5.6, 0.55, 1.0), red); tb.add(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 12).rotateX(Math.PI / 2).translate(5.6, 0.55, -1.0), red);
    tb.add(new THREE.ConeGeometry(1.1, 0.9, 4).rotateZ(-Math.PI / 2).translate(6.6, 0.75, 0), black);
    tb.add(boxGeo(V(-6.0, 0.9, -1.2), V(-1.6, 2.4, 1.2)), black); // tender
    for (let c = 0; c < 3; c++) {
      const x1 = -6.6 - c * 12.6, x0 = x1 - 12, y0 = 1.0, y1 = 3.4;
      tb.add(boxGeo(V(x0, 0.75, -1.4), V(x1, y0, 1.4)), black);
      for (const s of [-1, 1]) {
        const z = s * 1.4;
        tb.add(boxGeo(V(x0, y0, z - 0.04), V(x1, y0 + 0.95, z + 0.04)), carM);          // below the windows
        tb.add(boxGeo(V(x0, y0 + 1.75, z - 0.04), V(x1, y1, z + 0.04)), carM);          // above
        for (let k = 0; k <= 8; k++) { const x = x0 + 0.3 + k * (11.4 / 8); tb.add(boxGeo(V(x - 0.18, y0 + 0.95, z - 0.04), V(x + 0.18, y0 + 1.75, z + 0.04)), carM); }
        tb.add(boxGeo(V(x0 + 0.2, y0 + 0.9, z - 0.06), V(x1 - 0.2, y0 + 0.97, z + 0.06)), lam("carTrim", () => ({ color: "#c9a24a" })));
      }
      for (const x of [x0, x1]) tb.add(boxGeo(V(x - 0.04, y0, -1.4), V(x + 0.04, y1, 1.4)), carM);
      tb.add(boxGeo(V(x0 + 0.1, y0, -1.3), V(x1 - 0.1, y0 + 0.02, 1.3)), carIn);
      tb.add(boxGeo(V(x0 + 0.1, y0, -0.15), V(x1 - 0.1, y1 - 0.05, 0.15)), carIn);   // dark centre partition: reads as a full, dim carriage
      tb.add(new THREE.CylinderGeometry(1.55, 1.55, 12.2, 16, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.32, 1).translate((x0 + x1) / 2, y1, 0), roofC);
      for (const x of [x0 + 1.8, x1 - 1.8]) for (const s of [-1, 1]) tb.add(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12).rotateX(Math.PI / 2).translate(x, 0.55, s * 1.0), black);
    }
    tb.build(this.train); R.add(this.train);

    // ================= Nagasaki: the office building, the valley =================
    const [nx, , nz] = NAGA;
    gb2.add(quadUp(nx - 500, nx + 500, nz - 600, nz + 300, 250, 225, 0), lam("nagaDirt", () => ({ map: dirtTex("nagaDirt", "#b8a486", "120,100,80") })));
    gb2.add(quadUp(nx - 12, nx + 12, nz - 7, nz + 8, 12, 7.5, 0.02), lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cfc6b6", "#c4bba9", "#d6cebf", "#bdb3a2"], "#9a907f") })));
    const front = lam("mhiFront", () => ({ map: facadeHD("mhiFront", 18, 8.2, { wall: "#c8643f", shutter: "#4a5a6a", door: true, brick: true }) }));
    const sideF = lam("mhiSide", () => ({ map: facadeHD("mhiSide", 8, 8.2, { wall: "#c8643f", shutter: "#4a5a6a", brick: true }) }));
    const B0 = nz - 16, B1 = nz - 7;
    gb2.add(quad(V(nx - 9, 0, B1), V(nx + 9, 0, B1), V(nx + 9, 8.2, B1), V(nx - 9, 8.2, B1)), front);
    gb2.add(quad(V(nx - 9, 0, B0), V(nx - 9, 0, B1), V(nx - 9, 8.2, B1), V(nx - 9, 8.2, B0)), sideF);
    gb2.add(quad(V(nx + 9, 0, B1), V(nx + 9, 0, B0), V(nx + 9, 8.2, B0), V(nx + 9, 8.2, B1)), sideF);
    gb2.add(boxGeo(V(nx - 9.3, 8.2, B0 - 0.3), V(nx + 9.3, 8.8, B1 + 0.3)), lam("cornice", () => ({ color: "#efe3c8" })));
    gb2.add(boxGeo(V(nx - 9, 8.8, B0), V(nx + 9, 9.0, B1)), lam("flatRoof", () => ({ color: "#6a6a70" })));
    for (let k = 0; k < 3; k++) gb2.add(boxGeo(V(nx - 1.6 - k * 0.3, 0, B1), V(nx + 1.6 + k * 0.3, 0.6 - k * 0.2, B1 + 0.5 + k * 0.4)), lam("steps", () => ({ map: stoneHD("copeHD") })));
    gb2.add(boxGeo(V(nx - 1.9, 3.0, B1), V(nx + 1.9, 3.2, B1 + 1.2)), lam("cornice", () => ({ color: "#efe3c8" })));
    for (const s of [-1, 1]) gb2.add(rod([nx + s * 1.7, 0.6, B1 + 1.0], [nx + s * 1.7, 3.0, B1 + 1.0], 0.12), lam("cornice", () => ({ color: "#efe3c8" })));
    // the street: a few houses either side, poles
    for (let k = 0; k < 4; k++) { jhouse(gb2, nx - 16 - k * 7.5, nz - 11, 0, 6.5, 6, k % 2 ? 5.6 : 3, 300 + k); jhouse(gb2, nx + 16 + k * 7.5, nz - 11, 0, 6.5, 6, k % 2 ? 3 : 5.6, 310 + k); }
    for (let x = -40; x <= 40; x += 14) gb2.add(rod([nx + x, 0, nz - 5.6], [nx + x, 7, nz - 5.6], 0.12, 0.1, 6), poleM);
    // the valley: rows of roofs to the far end where the bomb bursts, hills on both sides and behind
    let n = 0;
    for (let z = nz - 40; z > nz - 470; z -= 13) for (let x = nx - 170; x < nx + 170; x += 11) {
      if (Math.abs(x - nx) < 30 && z > nz - 60) continue;
      if (hh(n++, 21) < 0.18) continue;
      jhouse(gb2, x + (hh(n, 22) - 0.5) * 3, z + (hh(n, 26) - 0.5) * 3, (hh(n, 23) < 0.5 ? 0 : Math.PI) + (hh(n, 27) < 0.3 ? Math.PI / 2 : 0) + (hh(n, 28) - 0.5) * 0.3, 6 + hh(n, 24) * 3, 5.5, hh(n, 25) < 0.3 ? 5.6 : 3, 400 + n);
    }
    for (let k = 0; k < 7; k++) { hill(gb2, k % 2 ? hillM : lam("hillDark", () => ({ color: "#4f7f55" })), nx - 175 - hh(k, 31) * 40, nz - 80 - k * 70, 70, 70 + hh(k, 32) * 50, 60, k + 70); hill(gb2, k % 2 ? lam("hillDark", () => ({ color: "#4f7f55" })) : hillM, nx + 175 + hh(k, 33) * 40, nz - 80 - k * 70, 70, 60 + hh(k, 34) * 50, 60, k + 80); }
    for (let k = 0; k < 5; k++) hill(gb2, hillB, nx - 300 + k * 150, nz - 600, 110, 90 + hh(k, 35) * 50, 60, k + 90);
    gb2.add(quadUp(nx + 90, nx + 240, nz - 300, nz - 120, 1, 1, 0.04), lam("bay", () => ({ color: "#3d7fb0" })));

    // ================= a park, decades later =================
    const [px, , pz] = PARK;
    gb2.add(quadUp(px - 300, px + 300, pz - 300, pz + 300, 150, 150, 0), lam("parkGrass", () => ({ map: grassHD() })));
    gb2.add(quadUp(px - 60, px + 60, pz - 1.2, pz + 2.2, 30, 1.7, 0.02), lam("gravel", () => ({ map: dirtTex("gravel", "#d8c8a8", "150,130,100") })));
    const trunk = lam("trunk", () => ({ color: "#5a4030" })), blossom = lam("blossom", () => ({ color: "#ffe3ec" })), blossomD = lam("blossomD", () => ({ color: "#f8c8d8" }));
    for (let k = 0; k < 16; k++) {
      const x = px - 40 + k * 5.6 + hh(k, 41) * 2, z = pz + (k % 2 ? -5.5 - hh(k, 42) * 4 : -10.5 - hh(k, 43) * 3);
      gb2.add(rod([x, 0, z], [x + 0.3, 2.4, z], 0.22, 0.16, 8), trunk);
      for (let j = 0; j < 6; j++) gb2.add(new THREE.SphereGeometry(1.0 + hh(k * 7 + j, 44) * 0.6, 12, 8).translate(x + (hh(k * 7 + j, 45) - 0.5) * 2.6, 3.1 + hh(k * 7 + j, 46) * 1.1, z + (hh(k * 7 + j, 47) - 0.5) * 2.2), j % 3 ? blossom : blossomD);
    }
    for (const x of [-6, 7]) { gb2.add(boxGeo(V(px + x - 0.9, 0.42, pz - 2.3), V(px + x + 0.9, 0.48, pz - 1.8)), lam("bench", () => ({ color: "#8a5a34" }))); gb2.add(boxGeo(V(px + x - 0.9, 0.48, pz - 2.35), V(px + x + 0.9, 0.85, pz - 2.29)), lam("bench", () => ({ color: "#8a5a34" }))); for (const s of [-1, 1]) gb2.add(boxGeo(V(px + x + s * 0.8 - 0.04, 0, pz - 2.3), V(px + x + s * 0.8 + 0.04, 0.42, pz - 1.8)), iron); }
    for (let k = 0; k < 6; k++) hill(gb2, k % 2 ? hillM : hillB, px - 250 + k * 100, pz - 260, 80, 40 + hh(k, 48) * 30, 50, k + 100);

    ob.build(R); gb2.build(R);
    const cg = new THREE.Group(); cb.build(cg, false); R.add(cg);
    void hullDark; void FPS;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), ck = id * 100000 + sa;
    let v = this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = sa; f < sb; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ov = id === 6 && sa >= CUT6B ? { az: 150, el: 62 } : id === 7 && sa >= CUT7B ? { az: 150, el: 60 } : null; // indoor segments of outdoor shots
    const az = THREE.MathUtils.degToRad(ov?.az ?? s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ov?.el ?? s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(ck, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 110);
    if (!indoor) Rr = Math.max(Rr, 30);
    if (dist > 60) Rr = 90;
    this.sun.position.copy(focus).addScaledVector(sunDir, 260); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 600; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = indoor ? 60 : Math.max(L.fogNear, dist * 0.6); this.fog.far = indoor ? 400 : Math.max(L.fogFar, dist * 1.8);
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / 12) * Math.PI * 2 + 0.3, d = 820 + (i % 3) * 60, w = 190 + (i % 4) * 50;
      m.position.set(cam.position.x + Math.cos(a) * d, 110 + (i % 4) * 40, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !indoor;
    }

    // ---- the office: window view (flares white), glass, clock, debris ----
    const g = winGlow(id, t);
    this.winViewM.color.setScalar(g);
    const intact = glassOn(id, t);
    this.glass.visible = intact; this.glassBroken.visible = !intact;
    this.officeDebris.visible = id === 11 && t > SHATTER_T + 0.2;
    const mins = clockMin(t), ang = -(mins / 60) * Math.PI * 2;
    this.minHand.rotation.z = ang; this.hourHand.rotation.z = -((11 + mins / 60) / 12) * Math.PI * 2;
    // ---- Hiroshima: whole or ruined; the plane; the fireball; the cloud ----
    const ru = ruined(id);
    this.hiroWhole.visible = !ru; this.hiroRuin.visible = ru;
    const pOn = id === 5 && f < CUT5B;
    this.plane.visible = pOn; this.trail.visible = pOn;
    if (pOn) {
      const p = planeAt(t); this.plane.position.set(...p);
      const L2 = Math.max(0.1, 34 * (t - PLANE_T0 + 0.8));
      this.trail.position.set(p[0] - 14, p[1], p[2]); this.trail.scale.set(L2, 0.9, 0.9);
    }
    const fb = fireball(id, t);
    this.ball.visible = !!fb && fb.r > 0.1;
    if (fb) {
      const c0 = id === 5 ? BLAST_H : BLAST_N;
      this.ball.position.set(c0[0], c0[1] + 6 * (1 - fb.k), c0[2]); this.ball.scale.setScalar(fb.r);
      this.ballM.color.setRGB(1 + 7 * fb.k, 0.9 + 6 * fb.k, 0.6 + 4 * fb.k * fb.k);
    }
    const cl = cloudAt(id, t);
    this.mush.g.visible = !!cl;
    if (cl) {
      const H0 = 150 * cl.s, k = cl.k;
      this.mush.g.position.set(cl.c[0], 0, cl.c[2]);
      this.mush.cap.position.y = (0.25 + 0.75 * k) * 1.0; this.mush.cap.scale.setScalar(0.45 + 0.55 * k); this.mush.cap.rotation.y = t * 0.15;
      this.mush.stem.scale.set(0.6 + 0.4 * k, (0.25 + 0.75 * k), 0.6 + 0.4 * k);
      this.mush.g.scale.setScalar(H0);
    }
    // ---- the train ----
    this.train.visible = id === 7;
    this.train.position.set(trainX(t), 0, FIELDS[2]);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      e2.glow(p.glow ?? null, !!p.additive);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    void clamp01; void smooth; void add; void HIRO; void OFFICE;
    return focus;
  }
}
export { clamp01, hh };
