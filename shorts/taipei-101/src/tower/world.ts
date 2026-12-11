// The whole place as one three.js scene, every set far from the others.
// Outdoors: Taipei (a dense grid of towers and blocks, streets, the river, the green mountains round the basin) and
// Taipei 101 at the origin: the tapering base, eight flared bamboo-like segments of blue-green glass with their notched
// corners and the ruyi medallions, the top and the spire. Built as a chain of pivots so the whole tower can bend.
// Inside it at 344-372 m: the damper atrium: the 660-tonne golden ball on eight cables, the hydraulic dampers under it,
// the visitors' walkway ring, the steel frame overhead, the windows all round.
// Elsewhere: an office floor in the storm, a blueprint studio for the cutaway diagram.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V, lam, Kit, setSight, quad } from "./build";
import { ctex, cloudHD, stoneHD, planksHD, roofHD, facadeHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, alias, BALL_Y, BALL_R, WALK_Y, ATRIUM_HW, segHW, OFFICE, DIAG,
  swayAt, ballAt, hangAt, T0,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const tileTex = (key: string, a: string, b: string, grout: string, n = 8, checker = false) => ctex(key, 512, 512, (g, r) => {
  const s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = checker ? ((i + j) % 2 ? a : b) : (r() < 0.5 ? a : b); g.fillRect(i * s, j * s, s, s);
    g.fillStyle = `rgba(255,255,255,${(r() * 0.06).toFixed(3)})`; g.fillRect(i * s + 3, j * s + 3, s * 0.5, s * 0.3);
  }
  g.strokeStyle = grout; g.lineWidth = 3; for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(512, k * s); g.stroke(); }
});
/** white metro tiles (bevelled), 4 x 16 per tile */
const metroTex = () => ctex("metro", 512, 512, (g, r) => {
  g.fillStyle = "#cfd3d6"; g.fillRect(0, 0, 512, 512);
  const w = 128, h = 32;
  for (let y = 0, row = 0; y < 512; y += h, row++) for (let x = -(row % 2) * w / 2; x < 512; x += w) {
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#e9ecef");
    g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    g.fillStyle = `rgba(255,255,255,${(0.3 + r() * 0.3).toFixed(2)})`; g.fillRect(x + 8, y + 5, w * 0.4, 3);
  }
});
const steelTex = () => ctex("steel", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "#c9ced4"); gr.addColorStop(0.5, "#e6e9ec"); gr.addColorStop(1, "#c2c7ce");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,126,134"},${(0.05 + r() * 0.08).toFixed(3)})`; g.fillRect(0, r() * 512, 512, 1); }
});
const panelTex = (key: string, base: string, mould: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = mould; g.lineWidth = 8;
  for (let x = 0; x < 512; x += 256) for (let y = 0; y < 512; y += 256) g.strokeRect(x + 26, y + 26, 204, 204);
  g.fillStyle = "rgba(0,0,0,0.08)"; for (let x = 0; x < 512; x += 256) g.fillRect(x, 0, 6, 512);
});
const plasterTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,240" : "150,130,110"},${(0.04 + r() * 0.06).toFixed(3)})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 12 + r() * 40, r() * 3, 0, 7); g.fill(); }
});
const gravelTex = () => ctex("gravelRoad", 1024, 512, (g, r) => {
  g.fillStyle = "#b8a684"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,104,80" : "220,206,176"},${(0.2 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 1024, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  for (const y of [150, 360]) { g.fillStyle = "rgba(110,94,70,0.35)"; g.fillRect(0, y, 1024, 46); }
  g.fillStyle = "rgba(100,140,60,0.5)"; g.fillRect(0, 240, 1024, 30);
});
const fieldTex = () => ctex("field", 1024, 1024, (g, r) => {
  g.fillStyle = "#79a948"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,190,80" : "70,120,50"},${(0.1 + r() * 0.15).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 30 + r() * 80, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,100,35" : "170,200,110"},${(0.2 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
});
const clothTex = () => ctex("tablecloth", 256, 256, (g) => {
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(200,40,46,0.35)"; g.lineWidth = 3; for (let k = 16; k < 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
});
const signTex = (key: string, txt: string, sub: string, bg: string, fg: string) => ctex(key, 1024, 160, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(12, 12, 1000, 136);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 84px Georgia, serif"; g.fillText(txt, 512, sub ? 70 : 82);
  if (sub) { g.font = "italic 34px Georgia, serif"; g.fillText(sub, 512, 128); }
});
const awningTex = (a: string, b: string) => ctex("awning" + a + b, 256, 256, (g) => {
  for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? a : b; g.fillRect(x, 0, 32, 256); }
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 220, 256, 36);
});
/** the guidebook's page: a column of entries with little pictograms and a road map sketch */
const pageTex = (k: number) => ctex("page" + k, 512, 700, (g, r) => {
  g.fillStyle = "#f6efdc"; g.fillRect(0, 0, 512, 700);
  g.fillStyle = "#a22"; g.font = "bold 40px Georgia, serif"; g.textAlign = "left"; g.fillText(["PARIS", "LYON", "TOURS", "DIJON"][k % 4], 40, 70);
  g.strokeStyle = "#a22"; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 86); g.lineTo(472, 86); g.stroke();
  for (let i = 0; i < 9; i++) {
    const y = 130 + i * 56;
    g.fillStyle = "#2a2420"; g.beginPath(); g.arc(56, y - 8, 9, 0, 7); g.fill();
    for (let w = 0; w < 5; w++) { g.fillStyle = `rgba(40,34,30,${(0.55 + r() * 0.3).toFixed(2)})`; g.fillRect(80 + w * 74, y - 16, 40 + r() * 26, 10); }
    g.fillRect(80, y + 2, 200 + r() * 160, 8);
  }
});

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, Math.max(1e-3, A.distanceTo(Bv)), seg, 1, true);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const wallZ = (x0: number, x1: number, y0: number, y1: number, z: number, u: number, v: number, flip = false) =>
  flip ? quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z), u, v) : quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), u, v);
const wallX = (z0: number, z1: number, y0: number, y1: number, x: number, u: number, v: number, flip = false) =>
  flip ? quad(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), u, v) : quad(V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1), u, v);
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** a stack of n tyres lying flat (one lathe: a bulge per tyre), centred at x,z from y0 up; radius R, tyre height h */
const tyreStack = (n: number, R = 0.34, h = 0.23, seg = 18) => {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let k = 0; k < n; k++) for (let j = 0; j <= 6; j++) { const a = (j / 6) * Math.PI; pts.push(new THREE.Vector2(R * (0.86 + 0.14 * Math.sin(a)), k * h + (j / 6) * h)); }
  pts.push(new THREE.Vector2(R * 0.5, n * h)); pts.push(new THREE.Vector2(0.001, n * h - 0.02));
  return new THREE.LatheGeometry(pts, seg);
};
const stackMat = () => lam("stackRubber", () => ({ map: (() => { const t = ctex("stackGroove", 64, 256, (g) => { g.fillStyle = "#2c2c31"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 16) { g.fillStyle = "#18181b"; g.fillRect(0, y + 6, 64, 4); } }); return t; })() }));

/** the open guidebook (pages in the xz plane), spine along z; returns the flipping page pivot */
const openBook = (R: THREE.Object3D, c: V3) => {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.32), lam("bookRed", () => ({ color: "#b8252c" }))); cover.position.y = 0.01; g.add(cover);
  for (const s of [-1, 1]) {
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.018, 0.3), lam("pageEdge", () => ({ color: "#efe6cf" }))); pg.position.set(s * 0.11, 0.028, 0); pg.rotation.z = -s * 0.04; g.add(pg);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.205, 0.285).rotateX(-Math.PI / 2), lam("pageFace" + (s + 1), () => ({ map: pageTex(s + 1) }))); face.position.set(s * 0.11, 0.0385 + 0.004 * s * -0.5, 0); face.rotation.z = -s * 0.04; g.add(face);
  }
  const pivot = new THREE.Group(); pivot.position.set(0, 0.04, 0); g.add(pivot);
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.205, 0.285).rotateX(-Math.PI / 2).translate(0.105, 0.001, 0), new THREE.MeshLambertMaterial({ map: pageTex(3), side: THREE.DoubleSide }));
  pivot.add(leaf);
  g.position.set(...c); R.add(g);
  return pivot;
};

/** shell-torn dirt and rubble (one 6 m tile) */
const rubbleTex = () => ctex("rubble", 1024, 1024, (g, r) => {
  g.fillStyle = "#8a7258"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,44,32" : "170,150,120"},${(0.08 + r() * 0.12).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 120, 20 + r() * 80, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { const s = 2 + r() * 7; g.fillStyle = `rgba(${r() < 0.5 ? "70,58,46" : "190,176,150"},${(0.35 + r() * 0.4).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(50,40,30,0.4)"; g.lineWidth = 2; g.beginPath(); const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); }
});
/** the cliff's layered limestone (horizontal strata, cracks) */
const strataTex = () => ctex("strata", 1024, 1024, (g, r) => {
  for (let y = 0; y < 1024; y += 16 + Math.floor(r() * 30)) { const v = 150 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 18},${v - 40})`; g.fillRect(0, y, 1024, 60); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(60,48,36,${(0.3 + r() * 0.4).toFixed(2)})`; g.lineWidth = 2 + r() * 3; g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 50; y += 10 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "80,66,50" : "220,206,180"},${(0.15 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 3, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(90,110,60,0.35)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 30, 6 + r() * 14, 0, 0, 7); g.fill(); }
});
const campDirtTex = () => ctex("campDirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#b59a72"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,100,72" : "210,192,160"},${(0.2 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 2 + r() * 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(110,140,70,0.25)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 60, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
});
const sidingTex = () => ctex("siding", 512, 512, (g, r) => {
  g.fillStyle = "#c8b88e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(90,74,50,0.45)"; g.fillRect(0, y + 28, 512, 4); g.fillStyle = `rgba(255,250,230,${(0.08 + r() * 0.08).toFixed(2)})`; g.fillRect(0, y + 2, 512, 6); }
});
const lawnTex = () => ctex("lawn", 1024, 1024, (g, r) => {
  g.fillStyle = "#6aa04a"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = (x / 128) % 2 ? "rgba(255,255,220,0.06)" : "rgba(20,40,10,0.06)"; g.fillRect(x, 0, 128, 1024); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "50,90,30" : "150,190,90"},${(0.2 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
});
/** a 48-star flag (1945): 13 stripes, a blue canton with rows of stars */
const flagTex = () => ctex("usFlag48", 760, 400, (g) => {
  for (let k = 0; k < 13; k++) { g.fillStyle = k % 2 ? "#f8f6f0" : "#b22234"; g.fillRect(0, (k * 400) / 13, 760, 400 / 13 + 1); }
  g.fillStyle = "#3c3b6e"; g.fillRect(0, 0, 304, (7 * 400) / 13);
  g.fillStyle = "#f8f6f0"; for (let r2 = 0; r2 < 6; r2++) for (let c = 0; c < 8; c++) { const x = 20 + c * 36, y = 18 + r2 * 34; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 4 : 10; g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
});

const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 120, el: 35 }, 3: { az: 130, el: 40 }, 4: { az: 120, el: 30 }, 20: { az: 60, el: 12 }, 22: { az: 130, el: 30 } };
/** blue-green tinted curtain-wall glass with mullions: a 4.2 m floor x 3 m bay per tile repeat */
const curtainTex = (key: string, tint: string, lit: string) => ctex(key, 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, lit); gr.addColorStop(0.55, tint); gr.addColorStop(1, lit);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${(0.08 + r() * 0.1).toFixed(2)})`; g.beginPath(); const x = r() * 512; g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 140, 512); g.lineTo(x - 200, 512); g.fill(); }
  g.fillStyle = "#2a3a3a"; for (let x = 0; x <= 512; x += 128) g.fillRect(x - 5, 0, 10, 512);
  g.fillStyle = "#3a4a48"; for (let y = 0; y <= 512; y += 128) g.fillRect(0, y - 9, 512, 18);
  g.fillStyle = "rgba(255,240,200,0.12)"; for (let k = 0; k < 6; k++) g.fillRect(Math.floor(r() * 4) * 128 + 10, Math.floor(r() * 4) * 128 + 12, 108, 104);
});
/** city blocks: storeys of windows (some lit), a cornice band */
const blockTex = (key: string, wall: string) => ctex(key, 256, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 512);
  for (let y = 8; y < 512; y += 32) for (let x = 8; x < 256; x += 32) { g.fillStyle = r() < 0.18 ? "#ffe6a8" : r() < 0.5 ? "#4a6a8a" : "#34506e"; g.fillRect(x, y, 20, 20); }
});
/** the inside of the atrium walls: tall windows full of sky (bright, unlit) and the steel frame between */
const atriumWinTex = (key: string, top: string, bot: string, storm = false) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#3a4048"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(x + 10, 30, 108, 452);
    for (let k = 0; k < 3; k++) { g.fillStyle = storm ? "rgba(90,110,170,0.45)" : "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(x + 20 + r() * 90, (storm ? 80 : 300) + r() * 160, 20 + r() * 30, 8 + r() * 10, 0, 0, 7); g.fill(); }
    if (storm) { g.strokeStyle = "rgba(190,210,255,0.35)"; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const sx = x + 12 + r() * 100, sy = 34 + r() * 400; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 10, sy + 40); g.stroke(); } } }
  g.fillStyle = "#2a2e34"; g.fillRect(0, 250, 512, 12);
});
const carpetTex = () => ctex("officeCarpet", 512, 512, (g, r) => { g.fillStyle = "#5a6a7a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,50,60" : "120,130,140"},0.3)`; g.fillRect(r() * 512, r() * 512, 2, 2); } g.strokeStyle = "rgba(30,40,50,0.3)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } });
const blueprintTex = () => ctex("blueprint", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 450, 80, 512, 512, 760); gr.addColorStop(0, "#2d5fa8"); gr.addColorStop(1, "#0f2350"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(170,210,255,0.16)"; g.lineWidth = 2; for (let k = 0; k <= 1024; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
  g.strokeStyle = "rgba(170,210,255,0.3)"; g.lineWidth = 3; for (let k = 0; k <= 1024; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
});
/** a frustum box (square section) from y0 (half-width a) to y1 (half-width b), UVs tiled at tx x ty per side */
const frustum = (y0: number, y1: number, a: number, b: number, tx: number, ty: number) => {
  const g = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [];
  const corners = (h: number, y: number) => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]];
  const lo = corners(a, y0), hi = corners(b, y1);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; P.push(...lo[k], ...lo[n], ...hi[n], ...lo[k], ...hi[n], ...hi[k]); U.push(0, 0, tx, 0, tx, ty, 0, 0, tx, ty, 0, ty); }
  P.push(...hi[0], ...hi[1], ...hi[2], ...hi[0], ...hi[2], ...hi[3]); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  return g;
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
  private bend: THREE.Group[] = []; private ball!: THREE.Group; private cables: THREE.Mesh[] = []; private dampers: THREE.Mesh[] = []; private winM!: THREE.MeshBasicMaterial;
  private rain: THREE.Group = new THREE.Group(); private spireTip!: THREE.Mesh; private atriumWalls: THREE.Mesh[] = []; private holders: THREE.Group[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    setSight([]);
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const names: LightName[] = ["day", "golden", "night", "fire", "winter", "inside", "storm"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), gb = new Batch();
    void planksHD; void stoneHD;
    const wood = lam("woodDark", () => ({ color: "#6a4228" })), woodL = lam("woodLight", () => ({ color: "#a8743f" })), white = lam("paintWhite", () => ({ color: "#f2efe6" }));
    const brass = lam("brassW", () => ({ color: "#d4a54a" })), copper = lam("copper", () => ({ color: "#c8743c" })), steel = lam("steelK", () => ({ map: steelTex() }));

    // ================= Taipei: the city round the tower, the mountains =================
    {
      gb.add(quadUp(-6000, 6000, -6000, 6000, 600, 600, -0.05), lam("cityGround", () => ({ map: ctex("cityGround", 256, 256, (g, r) => { g.fillStyle = "#6a7a6a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,110,80" : "140,150,140"},0.4)`; g.fillRect(r() * 256, r() * 256, 4, 4); } g.fillStyle = "#4a4e54"; g.fillRect(0, 120, 256, 16); g.fillRect(120, 0, 16, 256); }) })));
      const walls = ["#c8c4bc", "#b8c0c8", "#d8d0c0", "#a8b0b8", "#c0b8b0", "#9aa4ae"];
      for (let i = -24; i <= 24; i++) for (let j = -24; j <= 24; j++) {
        const x = i * 42 + (hh(i * 31 + j, 1) - 0.5) * 10, z = j * 42 + (hh(i * 7 + j, 2) - 0.5) * 10, d = Math.hypot(x, z);
        if (d < 110 || hh(i * 13 + j, 3) < 0.15) continue;
        if (Math.abs(z - 600) < 70 && x > -1200) continue; // the river
        const w = 14 + hh(i + j * 5, 4) * 18, dd = 14 + hh(i * 3 + j, 5) * 18, h = 12 + Math.pow(hh(i * 11 + j * 3, 6), 2.2) * (d < 600 ? 120 : 60);
        const m = lam("blk" + ((i + j + 50) % 6), () => ({ map: (() => { const t = blockTex("blk" + ((i + j + 50) % 6), walls[(i + j + 50) % 6]); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() }));
        const geo = boxGeo(V(x - w / 2, 0, z - dd / 2), V(x + w / 2, h, z + dd / 2));
        const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 12, uv.getY(k) * h / 24);
        gb.add(geo, m);
      }
      gb.add(quadUp(-2500, 2500, 540, 660, 20, 1, 0.1), lam("river", () => ({ color: "#3a7aa8" })));
      for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2, r2 = 3600 + hh(k, 1) * 900; gb.add(new THREE.SphereGeometry(1, 20, 10).scale(700 + hh(k, 2) * 600, 380 + hh(k, 3) * 420, 500).translate(Math.cos(a) * r2, -60, Math.sin(a) * r2), lam("mountain", () => ({ color: "#4f8a4a" }))); }
      gb.add(new THREE.SphereGeometry(1, 20, 10).scale(260, 180, 200).translate(380, -20, -700), lam("mountain", () => ({ color: "#4f8a4a" }))); // Elephant Mountain-like ridge behind
    }

    // ================= Taipei 101 (a pivot chain so the tower can bend) =================
    {
      const glass = lam("t101glass", () => ({ map: (() => { const t = curtainTex("t101glass", "#2f7a72", "#8ad0c6"); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() }));
      const glassD = lam("t101glassD", () => ({ map: (() => { const t = curtainTex("t101glassD", "#24585a", "#5fa49c"); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })() }));
      const trim = lam("t101trim", () => ({ color: "#c8d2d0" })), gold = lam("ruyiGold", () => ({ color: "#d8b04a" }));
      let parent: THREE.Object3D = R, base = 0;
      const level = (y0: number, y1: number, build: (b: Batch, y0: number, y1: number) => void) => {
        const g = new THREE.Group(); g.position.y = y0 - base; base = y0; parent.add(g); parent = g; this.bend.push(g);
        const b = new Batch(); build(b, y0, y1); const holder = new THREE.Group(); holder.position.y = -y0; b.build(holder); g.add(holder); this.holders.push(holder);
      };
      // the podium mall at the foot, the base trunk
      level(0, 100, (b) => {
        b.add(boxGeo(V(-75, 0, -60), V(75, 28, 70)), lam("podium", () => ({ map: (() => { const t = curtainTex("podium", "#3a6a78", "#8ab4c0"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 2); return t; })() })));
        b.add(frustum(0, 100, 33, 26, 4, 7), glass);
        for (const s2 of [-1, 1]) for (const ax of ["x", "z"]) b.add(new THREE.TorusGeometry(7, 1.1, 10, 32).rotateY(ax === "x" ? Math.PI / 2 : 0).translate(ax === "x" ? s2 * 26.6 : 0, 96, ax === "z" ? s2 * 26.6 : 0), gold);
      });
      // eight flared segments (8 floors each): glass, a ledge at each segment's foot, notched corner fins
      for (let k = 0; k < 8; k++) {
        const y0 = 100 + k * 33, y1 = y0 + 33;
        level(y0, y1, (b) => {
          b.add(frustum(y0, y1, 22.5, 26.5, 3, 2.5), k % 2 ? glass : glassD);
          b.add(frustum(y0 - 0.6, y0 + 0.9, 27, 23, 1, 1), trim);
          for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(boxGeo(V(-1.2, y0, -1.2), V(1.2, y1, 1.2)).translate(sx * 24.2, 0, sz * 24.2), trim);
          if (k === 7) for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const g2 = new THREE.TorusGeometry(2.4, 0.5, 8, 20); g2.rotateY(sx ? Math.PI / 2 : 0).translate(sx * 26.4, y1 - 3, sz * 26.4); b.add(g2, gold); }
        });
      }
      level(364, 448, (b) => {
        b.add(frustum(364, 420, 18, 15, 2.5, 4), glassD); b.add(frustum(363.4, 365, 27, 18, 1, 1), trim);
        b.add(frustum(420, 448, 12, 9, 2, 2), glass); b.add(frustum(419.4, 421, 16, 12, 1, 1), trim);
      });
      level(448, 508, (b) => {
        b.add(new THREE.CylinderGeometry(1.2, 3.2, 60, 16).translate(0, 478, 0), lam("spire", () => ({ color: "#d8dce0" })));
        for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(3.6 - k * 0.4, 3.6 - k * 0.4, 1.2, 16).translate(0, 452 + k * 8, 0), trim);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), glowMat(2.5, 0.6, 0.5)); tip.position.y = 508; tip.layers.set(NOINK); R.add(tip); this.spireTip = tip;
      });
    }

    // ================= the damper atrium (inside the tower at 344-372 m) =================
    {
      const steel = lam("atriumSteel", () => ({ color: "#6a7280" })), dark = lam("atriumDark", () => ({ color: "#3a4048" }));
      const wM = new THREE.MeshBasicMaterial({ map: atriumWinTex("atrWin", "#4a8ee0", "#cfe6ff"), side: THREE.FrontSide }); this.winM = wM;
      const yb = WALK_Y - 6, yt = BALL_Y + 18, H = ATRIUM_HW;
      // the inside faces of the walls (windows), the floor below, the ceiling frame
      const wallIn = (pts: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 4, 0, 4, 2, 0, 0, 4, 2, 0, 2], 2)); return g; };
      for (const [ax, sg] of [["z", -1], ["z", 1], ["x", -1], ["x", 1]] as const) {
        const c = sg * H;
        const pts = ax === "z" ? (sg < 0 ? [-H, yb, c, H, yb, c, H, yt, c, -H, yb, c, H, yt, c, -H, yt, c] : [H, yb, c, -H, yb, c, -H, yt, c, H, yb, c, -H, yt, c, H, yt, c])
          : (sg < 0 ? [c, yb, H, c, yb, -H, c, yt, -H, c, yb, H, c, yt, -H, c, yt, H] : [c, yb, -H, c, yb, H, c, yt, H, c, yb, -H, c, yt, H, c, yt, -H]);
        const m = new THREE.Mesh(wallIn(pts), wM); m.layers.set(NOINK); R.add(m); this.atriumWalls.push(m);
      }
      ob.add(quadUp(-H, H, -H, H, 8, 8, yb), lam("atrFloor", () => ({ color: "#5a5e66" })));
      // the ceiling over the frame (dark, with light panels) so the sky never shows through the beams
      { const cl = new THREE.Mesh(new THREE.PlaneGeometry(2 * H, 2 * H).rotateX(Math.PI / 2).translate(0, yt + 0.05, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.22, 0.26) })); cl.layers.set(NOINK); R.add(cl);
        for (const lx of [-12, -6, 0, 6, 12]) for (const lz of [-12, -6, 0, 6, 12]) { if (Math.abs(lx) < 4 && Math.abs(lz) < 4) continue; const lp = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6).rotateX(Math.PI / 2), glowMat(1.6, 1.5, 1.3)); lp.position.set(lx, yt, lz); lp.layers.set(NOINK); R.add(lp); } }
      // the walkway ring with its glass balustrade and steel rail
      const ring = new THREE.RingGeometry(6.5, 14, 48).rotateX(-Math.PI / 2).translate(0, WALK_Y, 0); ob.add(ring, lam("walk", () => ({ color: "#c8c0b0" })));
      for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; ob.add(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6).translate(Math.cos(a) * 6.6, WALK_Y + 0.52, Math.sin(a) * 6.6), steel); }
      ob.add(new THREE.TorusGeometry(6.6, 0.05, 6, 64).rotateX(Math.PI / 2).translate(0, WALK_Y + 1.05, 0), lam("railGold", () => ({ color: "#d8b04a" })));
      // the overhead steel frame: a square grid of deep beams, the cable anchors
      for (const v of [-9, -3, 3, 9]) { ob.add(boxGeo(V(-H, yt - 2, v - 0.4), V(H, yt - 0.8, v + 0.4)), steel); ob.add(boxGeo(V(v - 0.4, yt - 2, -H), V(v + 0.4, yt - 0.8, H)), steel); }
      for (const [x, z] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) ob.add(boxGeo(V(x - 0.9, yt - 3.2, z - 0.9), V(x + 0.9, yt - 2, z + 0.9)), dark);
      // columns at the atrium's corners, a lower ring of the damper anchors
      for (const [x, z] of [[-H + 1, -H + 1], [H - 1, -H + 1], [H - 1, H - 1], [-H + 1, H - 1]]) ob.add(boxGeo(V(x - 1, yb, z - 1), V(x + 1, yt, z + 1)), steel);
      ob.add(new THREE.TorusGeometry(4.6, 0.35, 8, 40).rotateX(Math.PI / 2).translate(0, yb + 1.2, 0), dark);
      // the ball (a group so it can swing): 41 stacked plates read as bands, a gold finish
      this.ball = new THREE.Group(); this.ball.position.set(0, BALL_Y, 0); R.add(this.ball);
      const bb = new Batch();
      const sph = new THREE.SphereGeometry(BALL_R, 64, 48);
      bb.add(sph, lam("ballGold", () => ({ emissive: "#5a3a06", map: ctex("ballGold2", 512, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#fff2a8"); gr.addColorStop(0.25, "#ffd23c"); gr.addColorStop(0.6, "#e8a81c"); gr.addColorStop(1, "#9a6410"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.fillStyle = "rgba(110,60,0,0.22)"; for (let y = 0; y < 512; y += 25) g.fillRect(0, y, 512, 2); g.fillStyle = "rgba(255,255,235,0.55)"; g.fillRect(0, 118, 512, 8); }) })));
      bb.add(new THREE.CylinderGeometry(BALL_R * 0.55, BALL_R * 0.55, 0.5, 32).translate(0, BALL_R * 0.92, 0), lam("ballCap", () => ({ color: "#b88a2a" })));
      bb.add(new THREE.CylinderGeometry(BALL_R * 0.5, BALL_R * 0.5, 0.5, 32).translate(0, -BALL_R * 0.92, 0), lam("ballCap", () => ({ color: "#b88a2a" })));
      bb.build(this.ball);
      for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8).translate(0, -0.5, 0), lam("cable", () => ({ color: "#2a2e34" }))); R.add(m); this.cables.push(m); }
      for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1, 10).translate(0, -0.5, 0), lam("damper", () => ({ color: "#8a929c" }))); R.add(m); this.dampers.push(m); }
    }

    // ================= the office floor in the storm =================
    {
      const [ox, , oz] = OFFICE;
      ob.add(quadUp(ox - 12, ox + 12, oz - 6, oz + 12, 6, 4.5, 0), lam("officeCarpet", () => ({ map: carpetTex() })));
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 18).rotateX(Math.PI / 2).translate(ox, 3.0, oz + 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.48, 0.46) })); R.add(ceil);
      for (let x = -10; x <= 10; x += 2.5) for (let z = -3; z <= 9; z += 3) { const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4).rotateX(Math.PI / 2), glowMat(1.8, 1.8, 1.7)); lp.position.set(ox + x, 2.99, oz + z); lp.layers.set(NOINK); R.add(lp); }
      // the curtain wall behind (mullions; the storm through it), desks with monitors, chairs, a plant, papers
      for (let x = -12; x <= 12; x += 1.5) ob.add(boxGeo(V(ox + x - 0.06, 0, oz - 6.05), V(ox + x + 0.06, 3, oz - 5.95)), lam("mullion", () => ({ color: "#3a4048" })));
      ob.add(boxGeo(V(ox - 12, 0, oz - 6.1), V(ox + 12, 0.5, oz - 5.9)), lam("sill", () => ({ color: "#b8bcc2" })));
      const desk = lam("desk", () => ({ color: "#e8e4dc" })), mon = lam("monitor", () => ({ color: "#1e2228" }));
      for (const [x, z] of [[-1.6, -0.6], [1.6, -0.6], [-1.6, 1.6], [1.6, 1.6], [-4.8, -0.6], [4.8, -0.6]] as const) {
        ob.add(boxGeo(V(ox + x - 1.2, 0.72, oz + z - 0.55), V(ox + x + 1.2, 0.76, oz + z + 0.55)), desk);
        for (const lx of [-1.1, 1.1]) ob.add(boxGeo(V(ox + x + lx - 0.04, 0, oz + z - 0.5), V(ox + x + lx + 0.04, 0.72, oz + z + 0.5)), lam("deskLeg", () => ({ color: "#8a8e94" })));
        ob.add(boxGeo(V(ox + x - 0.45, 0.82, oz + z - 0.45), V(ox + x + 0.45, 1.36, oz + z - 0.42)), mon);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.46), glowMat(0.5, 0.9, 1.4)); scr.position.set(ox + x, 1.09, oz + z - 0.475); scr.rotation.y = Math.PI; scr.layers.set(NOINK); R.add(scr);
        ob.add(boxGeo(V(ox + x - 0.06, 0.76, oz + z - 0.5), V(ox + x + 0.06, 0.82, oz + z - 0.4)), mon);
        ob.add(boxGeo(V(ox + x - 0.25, 0.76, oz + z - 0.15), V(ox + x + 0.25, 0.78, oz + z + 0.05)), lam("keyboard", () => ({ color: "#3a3e44" })));
      }
      ob.add(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 14).translate(ox - 7, 0.25, oz - 4.6), lam("pot", () => ({ color: "#c8b48a" })));
      ob.add(new THREE.SphereGeometry(0.6, 12, 10).scale(1, 1.4, 1).translate(ox - 7, 1.2, oz - 4.6), lam("plant", () => ({ color: "#3f8a44" })));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: ctex("officeStorm", 1024, 512, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#14205a"); gr.addColorStop(0.7, "#3a58a8"); gr.addColorStop(1, "#22305e"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,80,150" : "30,40,90"},0.6)`; g.beginPath(); g.ellipse(r() * 1024, 80 + r() * 200, 60 + r() * 120, 20 + r() * 40, 0, 0, 7); g.fill(); }
        for (let i = 0; i < 70; i++) { const x = r() * 1024, w = 20 + r() * 40, h = 30 + r() * 120; g.fillStyle = "#1a2448"; g.fillRect(x, 512 - h, w, h); for (let k = 0; k < 10; k++) { g.fillStyle = r() < 0.4 ? "#ffd88a" : "#2a3a6a"; g.fillRect(x + 4 + r() * (w - 8), 512 - h + r() * h, 3, 3); } } }), fog: false }));
      back.position.set(ox, 2, oz - 18); back.layers.set(NOINK); R.add(back);
    }

    // ================= the blueprint studio (the cutaway diagram) =================
    {
      const [dx, , dz] = DIAG;
      const bp = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: blueprintTex(), fog: false })); bp.position.set(dx, DIAG[1], dz - 3); bp.layers.set(NOINK); R.add(bp);
    }

    // rain: a crowd of streaks that rides with the camera in the storm shots
    for (let k = 0; k < 160; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.85, 1.0), transparent: true, opacity: 0.45, depthWrite: false, fog: false })); m.position.set((hh(k, 1) - 0.5) * 40, (hh(k, 2) - 0.5) * 30, -4 - hh(k, 3) * 30); m.rotation.z = 0.35; m.layers.set(NOINK); this.rain.add(m); }
    R.add(this.rain);

    ob.build(R); gb.build(R);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), ck = id * 100000 + sa;
    let v = this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = Math.max(sa, -200); f < Math.min(sb, sa + 400); f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    void s;
    this.sunCache.set(ck, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id0: number, f0: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const al = alias(id0), id = al.id, f = f0 + al.df;
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id0, f0);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.12; cam.far = 12000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 110);
    if (!indoor) Rr = Math.max(Rr, 30);
    if (!indoor && c.pos[1] < 200 && dist > 150) Rr = 260;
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
    // aerial haze over the city: far for the wide shots, blue in the storm
    this.fog.near = indoor ? 80 : s.light === "storm" ? 200 : 600; this.fog.far = indoor ? 500 : s.light === "storm" ? 2600 : 6500;
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * (s.light === "storm" ? 0.03 : 0.004), d = 2600 + (i % 3) * 300, w = 1400 + (i % 4) * 400;
      m.position.set(Math.cos(a) * d, 700 + (i % 4) * 160, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !indoor;
    }

    // ---- the tower bends (each level tilts a little more), the ball swings, its cables and dampers follow ----
    const sw = swayAt(id, t), th = Math.atan2(sw, 508) * 2 / Math.max(1, this.bend.length);
    this.bend.forEach((g, i) => { g.rotation.z = -th * (i / this.bend.length) * 1.4; });
    const bx = ballAt(id, t), hy = id === 9 ? hangAt(t) : 0;
    this.ball.position.set(bx, BALL_Y + hy, 0); this.ball.rotation.z = -bx * 0.05;
    const top = BALL_Y + 18 - 3.2;
    [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([ax, az], k) => {
      for (let j = 0; j < 2; j++) { const c = this.cables[k * 2 + j], A = V(ax + (j ? 0.6 : -0.6) * Math.sign(ax), top, az), Bp = V(bx + Math.sign(ax) * 1.4 + (j ? 0.25 : -0.25), BALL_Y + hy + 1.6, Math.sign(az) * 1.4);
        const d = Bp.clone().sub(A); c.position.copy(A); c.scale.set(1, d.length(), 1); c.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); }
    });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, d = this.dampers[k], A = V(bx + Math.cos(a) * 1.6, BALL_Y + hy - 2.2, Math.sin(a) * 1.6), Bp = V(Math.cos(a) * 4.6, WALK_Y - 6 + 1.2, Math.sin(a) * 4.6);
      const dd = Bp.clone().sub(A); d.position.copy(A); d.scale.set(1, dd.length(), 1); d.quaternion.setFromUnitVectors(V(0, -1, 0), dd.normalize()); d.visible = hy < 0.5; }
    this.cables.forEach((c) => (c.visible = true));
    // ---- inside the damper floors the facade segment around the camera goes (the fly-in passes through its glass) ----
    const inTower = Math.hypot(c.pos[0], c.pos[2]) < 28 && c.pos[1] > 331 && c.pos[1] < 364;
    this.holders.forEach((h, i) => (h.visible = !(inTower && i === 8)));
    // ---- the atrium's windows: daylight, or the typhoon outside (shots 16-19) ----
    const typhoon = id >= 16 && id <= 19;
    const winTex = typhoon ? atriumWinTex("atrWinStorm2", "#14205a", "#3a52a0", true) : atriumWinTex("atrWin", "#4a8ee0", "#cfe6ff");
    this.winM.map = winTex; this.atriumWalls.forEach((m) => { const mm = m.material as THREE.MeshBasicMaterial; if (mm.map !== winTex) { mm.map = winTex; mm.needsUpdate = true; } });
    // ---- rain rides with the camera in the storm ----
    this.rain.visible = s.light === "storm" && c.pos[0] < 2500 && !(c.pos[1] > 340 && Math.hypot(c.pos[0], c.pos[2]) < ATRIUM_HW);
    if (this.rain.visible) { this.rain.position.copy(cam.position); this.rain.quaternion.copy(cam.quaternion); this.rain.children.forEach((m, k) => { m.position.y = (((hh(k, 2) * 30 - t * 26) % 30) + 45) % 30 - 15; }); }
    void segHW; void T0; void smooth;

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
    return focus;
  }
}
export { clamp01, hh };
