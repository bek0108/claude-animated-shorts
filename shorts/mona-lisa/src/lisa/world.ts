// The whole place as one three.js scene, every set far from the others.
// The gallery: a long hall along x, a herringbone parquet floor, deep red walls hung two high with gilt-framed paintings
// between cream pilasters, a barrel vault with a long skylight, velvet benches, the guard's chair; the Mona Lisa in its
// glass case on the north wall (flanked by two big canvases), the workers' side door just west of it, the tall exit
// doors at the east end. The service stairwell (stone flight, iron rail, the locked door at the bottom). The newspaper
// table. The police interview room (the inspector's desk, Picasso's table under a hanging lamp). Vincenzo's room in
// Paris (iron bed, table, wall calendar, the trunk). The dealer's office in Florence (desk, telephone, books, the city
// through the window). The modern room (the painting behind its glass box, the curved rail).
// Moving pieces: the panel, its gilt frame and its glass case; the stairwell door; the room door; the Florence door;
// the trunk lid.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, clamp01, segAt, hh, alias, T0, T1,
  GAL_Z, GAL_H, ML_X, ML_Y, ML_Z, SIDE_DOOR_X, PAN_W, PAN_H, FR_W, FR_H, CASE_W, CASE_H, CASE_D, GUARD,
  STAIR, NEWS, OFFICE, APT, FLOR, MODERN, DOOR_X, TRUNK, APT_DOOR,
  paintAt, caseAt, frameAt, panelFade, doorAt, lidOpen, aptDoorAt, florDoorAt, Pose,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** the Mona Lisa, simplified: the half-length woman in dark dress and veil, hands folded, before a hazy blue-green
 *  landscape of winding paths and crags; old yellowed varnish and a fine craquelure (512 x 744 = 53 x 77 cm) */
const monaTex = () => ctex("monaLisa", 512, 744, (g, r) => {
  const W = 512, H = 744;
  // the landscape: pale green-blue sky at the top, hazy crags, a winding road and river, warm earth lower down
  const sky = g.createLinearGradient(0, 0, 0, H * 0.55); sky.addColorStop(0, "#b8c49a"); sky.addColorStop(0.5, "#8ea486"); sky.addColorStop(1, "#6e8466"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = "#7c9078"; for (const side of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + side * 120, H * 0.5); for (let k = 0; k <= 10; k++) g.lineTo(W / 2 + side * (130 + k * 14), H * (0.2 + 0.03 * Math.sin(k * 1.7)) + k * 6); g.lineTo(W / 2 + side * 300, H * 0.55); g.closePath(); g.fill(); }
  g.fillStyle = "#5e7056"; for (const side of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + side * 140, H * 0.56); g.quadraticCurveTo(W / 2 + side * 220, H * 0.34, W / 2 + side * 290, H * 0.42); g.lineTo(W / 2 + side * 290, H * 0.6); g.closePath(); g.fill(); }
  g.strokeStyle = "#b8a070"; g.lineWidth = 7; g.beginPath(); g.moveTo(40, H * 0.52); g.bezierCurveTo(90, H * 0.47, 60, H * 0.43, 110, H * 0.4); g.stroke();
  g.strokeStyle = "#9cb0a0"; g.lineWidth = 6; g.beginPath(); g.moveTo(W - 30, H * 0.36); g.bezierCurveTo(W - 90, H * 0.4, W - 50, H * 0.46, W - 110, H * 0.5); g.stroke();
  // the figure: dark dress and shoulders filling the lower two thirds
  g.fillStyle = "#3a2c1c"; g.beginPath(); g.moveTo(40, H); g.bezierCurveTo(40, H * 0.62, 140, H * 0.5, W / 2, H * 0.47); g.bezierCurveTo(W - 140, H * 0.5, W - 40, H * 0.62, W - 30, H); g.closePath(); g.fill();
  // neckline and chest
  g.fillStyle = "#d8b878"; g.beginPath(); g.moveTo(W / 2 - 82, H * 0.5); g.quadraticCurveTo(W / 2, H * 0.6, W / 2 + 86, H * 0.5); g.lineTo(W / 2 + 70, H * 0.47); g.lineTo(W / 2 - 66, H * 0.47); g.closePath(); g.fill();
  g.strokeStyle = "#6a4a22"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 82, H * 0.5); g.quadraticCurveTo(W / 2, H * 0.6, W / 2 + 86, H * 0.5); g.stroke();
  // pleats of the bodice
  g.strokeStyle = "rgba(120,90,50,0.6)"; g.lineWidth = 2; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(W / 2 + k * 16, H * 0.6); g.lineTo(W / 2 + k * 18, H * 0.7); g.stroke(); }
  // the sleeve (warm ochre) and the folded hands, lower right
  g.fillStyle = "#8a6a34"; g.beginPath(); g.ellipse(W * 0.38, H * 0.86, 150, 62, -0.12, 0, 7); g.fill();
  g.fillStyle = "#e2c48a"; g.beginPath(); g.ellipse(W * 0.6, H * 0.84, 70, 34, -0.15, 0, 7); g.fill(); g.beginPath(); g.ellipse(W * 0.5, H * 0.87, 60, 28, 0.2, 0, 7); g.fill();
  g.strokeStyle = "rgba(120,80,40,0.7)"; g.lineWidth = 2.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(W * 0.56 + k * 14, H * 0.82); g.lineTo(W * 0.6 + k * 14, H * 0.86); g.stroke(); }
  // the neck and face: a soft oval, the gentle smile, no eyebrows
  g.fillStyle = "#d4b072"; g.fillRect(W / 2 - 28, H * 0.37, 56, H * 0.1);
  const fc = g.createRadialGradient(W / 2 - 10, H * 0.27, 10, W / 2, H * 0.29, 110); fc.addColorStop(0, "#f0d698"); fc.addColorStop(1, "#c8a062"); g.fillStyle = fc;
  g.beginPath(); g.ellipse(W / 2, H * 0.29, 74, 96, 0, 0, 7); g.fill();
  // the hair and the dark veil falling to the shoulders
  g.fillStyle = "#2a1e14"; g.beginPath(); g.moveTo(W / 2 - 74, H * 0.24); g.bezierCurveTo(W / 2 - 80, H * 0.12, W / 2 + 80, H * 0.12, W / 2 + 74, H * 0.24);
  g.bezierCurveTo(W / 2 + 96, H * 0.34, W / 2 + 120, H * 0.44, W / 2 + 128, H * 0.5); g.lineTo(W / 2 + 92, H * 0.5); g.bezierCurveTo(W / 2 + 80, H * 0.4, W / 2 + 70, H * 0.3, W / 2 + 64, H * 0.22);
  g.bezierCurveTo(W / 2 + 40, H * 0.17, W / 2 - 40, H * 0.17, W / 2 - 64, H * 0.22); g.bezierCurveTo(W / 2 - 70, H * 0.3, W / 2 - 80, H * 0.4, W / 2 - 92, H * 0.5); g.lineTo(W / 2 - 128, H * 0.5); g.bezierCurveTo(W / 2 - 120, H * 0.44, W / 2 - 96, H * 0.34, W / 2 - 74, H * 0.24); g.fill();
  g.fillStyle = "rgba(30,24,18,0.35)"; g.beginPath(); g.ellipse(W / 2, H * 0.2, 80, 30, 0, Math.PI, 0); g.fill();
  // eyes looking at us, the nose, the famous smile
  g.fillStyle = "#4a3420"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 26, H * 0.272, 11, 5.5, 0, 0, 7); g.fill(); }
  g.fillStyle = "#1e140c"; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * 26 + 2, H * 0.272, 4, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(110,70,40,0.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + 2, H * 0.28); g.quadraticCurveTo(W / 2 + 8, H * 0.31, W / 2 - 2, H * 0.318); g.stroke();
  g.strokeStyle = "#7a4630"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(W / 2 - 24, H * 0.343); g.quadraticCurveTo(W / 2, H * 0.352, W / 2 + 26, H * 0.34); g.stroke();
  g.strokeStyle = "rgba(122,70,48,0.6)"; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * 24, H * 0.342); g.lineTo(W / 2 + s * 30, H * 0.336); g.stroke(); }
  // yellow varnish, darkened edges, craquelure
  g.fillStyle = "rgba(160,120,30,0.16)"; g.fillRect(0, 0, W, H);
  const vg = g.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(40,26,10,0.5)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(50,36,16,0.14)"; g.lineWidth = 1; for (let i = 0; i < 260; i++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
});
/** other paintings in the gallery: landscapes, portraits, seascapes, still lifes, crowded scenes (no real works) */
const artTex = (k: number) => ctex("art" + k, 256, 256, (g, r) => {
  const pal = [["#6a7a5a", "#a89a6a", "#3a4a3a"], ["#3a2a22", "#c89a6a", "#6a3a2a"], ["#4a6a8a", "#c8d0c0", "#2a3a4a"], ["#5a3a2a", "#d8a85a", "#2a1a14"], ["#6a5a3a", "#b88a5a", "#3a2a1a"], ["#2a3a5a", "#d8c8a0", "#8a2a22"], ["#7a6a4a", "#e8d8a8", "#4a5a3a"], ["#4a2a3a", "#c8a0a0", "#2a1a2a"]][k % 8];
  const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, pal[1]); bg.addColorStop(1, pal[0]); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  const kind = k % 4;
  if (kind === 0) { // landscape: hills, trees
    g.fillStyle = pal[2]; g.beginPath(); g.moveTo(0, 170); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 150 + 30 * Math.sin(x * 0.03 + k)); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
    for (let i = 0; i < 4; i++) { const x = 30 + r() * 200; g.fillStyle = "#2a3a22"; g.beginPath(); g.ellipse(x, 120 + r() * 30, 18, 34, 0, 0, 7); g.fill(); }
  } else if (kind === 1) { // portrait
    g.fillStyle = "#1e1612"; g.fillRect(0, 0, 256, 256); g.fillStyle = pal[2]; g.beginPath(); g.ellipse(128, 260, 110, 110, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#d8b088"; g.beginPath(); g.ellipse(128, 110, 40, 52, 0, 0, 7); g.fill(); g.fillStyle = "#3a2618"; g.beginPath(); g.ellipse(128, 76, 44, 28, 0, Math.PI, 0); g.fill();
  } else if (kind === 2) { // seascape: a ship under a big sky
    g.fillStyle = pal[2]; g.fillRect(0, 170, 256, 86); g.fillStyle = "#e8e0c8"; g.beginPath(); g.moveTo(110, 168); g.lineTo(150, 168); g.lineTo(140, 180); g.lineTo(118, 180); g.fill();
    g.strokeStyle = "#3a2a1a"; g.lineWidth = 3; g.beginPath(); g.moveTo(130, 168); g.lineTo(130, 110); g.stroke(); g.fillStyle = "#f0ead8"; g.beginPath(); g.moveTo(132, 112); g.lineTo(158, 160); g.lineTo(132, 160); g.fill();
  } else { // a crowded scene: figures in robes
    for (let i = 0; i < 6; i++) { const x = 30 + i * 38 + r() * 10, c = ["#8a2a22", "#2a4a7a", "#c8a050", "#3a5a3a"][i % 4]; g.fillStyle = c; g.beginPath(); g.ellipse(x, 200, 18, 50, 0, 0, 7); g.fill(); g.fillStyle = "#d8b088"; g.beginPath(); g.arc(x, 140, 12, 0, 7); g.fill(); }
  }
  g.fillStyle = "rgba(140,100,30,0.18)"; g.fillRect(0, 0, 256, 256);
  const vg = g.createRadialGradient(128, 128, 60, 128, 128, 190); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(30,20,10,0.45)"); g.fillStyle = vg; g.fillRect(0, 0, 256, 256);
});
const parquetTex = () => rep(ctex("parquet", 512, 512, (g, r) => {
  g.fillStyle = "#4a3020"; g.fillRect(0, 0, 512, 512);
  // herringbone: planks 128 x 32 at +-45 deg
  g.save(); g.translate(256, 256); g.rotate(Math.PI / 4);
  for (let y = -400; y < 400; y += 64) for (let x = -400; x < 400; x += 64) {
    const c = 78 + Math.floor(r() * 16);
    g.fillStyle = `rgb(${c + 20},${Math.floor(c * 0.66)},${Math.floor(c * 0.36)})`; g.fillRect(x + 1, y + 1, 62, 30);
    g.fillStyle = `rgb(${c + 10},${Math.floor(c * 0.62)},${Math.floor(c * 0.34)})`; g.fillRect(x + 33, y + 33, 30, 62 - 32 + 30);
  }
  g.restore();
  g.fillStyle = "rgba(255,230,190,0.06)"; for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 512, 60, 2);
}));
const damaskTex = () => rep(ctex("damask", 256, 256, (g) => {
  g.fillStyle = "#5e2628"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(50,10,14,0.22)";
  for (const [cx, cy] of [[64, 64], [192, 192], [192, 64], [64, 192]] as const) {
    g.beginPath(); g.ellipse(cx, cy, 20, 36, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 22, cy + 8, 12, 22, s * 0.6, 0, 7); g.fill(); }
  }
}));
const stoneTex = (key: string, base: string) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = -((y / 64) % 2) * 64; x < 512; x += 128) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,240" : "120,110,96"},${(0.08 + r() * 0.1).toFixed(2)})`; g.fillRect(x + 3, y + 3, 122, 58); }
  g.strokeStyle = "rgba(110,100,88,0.6)"; g.lineWidth = 3; for (let y = 0; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let y = 0; y < 512; y += 64) for (let x = -((y / 64) % 2) * 64; x < 512; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,80,70" : "250,245,235"},0.12)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}));
const plankTex = (key: string, base: string) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = `rgba(${r() < 0.5 ? "255,230,200" : "40,24,12"},${(0.05 + r() * 0.08).toFixed(2)})`; g.fillRect(0, y, 512, 62); g.fillStyle = "rgba(40,24,12,0.5)"; g.fillRect(0, y + 62, 512, 2); g.fillRect((r() * 512) | 0, y, 2, 64); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(60,36,18,0.18)"; g.lineWidth = 1; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); g.stroke(); }
}));
const wallpaperTex = () => rep(ctex("wallpaper", 256, 256, (g, r) => {
  g.fillStyle = "#c8b48a"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(150,120,80,0.25)"; g.fillRect(x, 0, 10, 256); }
  for (let y = 16; y < 256; y += 64) for (let x = 16; x < 256; x += 64) { g.fillStyle = "rgba(140,70,60,0.35)"; g.beginPath(); g.arc(x + ((y / 64) % 2) * 32, y, 7, 0, 7); g.fill(); g.fillStyle = "rgba(80,110,60,0.35)"; g.beginPath(); g.ellipse(x + ((y / 64) % 2) * 32 + 9, y + 6, 6, 3, 0.6, 0, 7); g.fill(); }
  g.fillStyle = "rgba(110,90,60,0.12)"; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 30 + r() * 40, 20 + r() * 30, 0, 0, 7); g.fill(); }
}));
/** Florence through the window: terracotta roofs, the great dome, a bell tower, hills */
const florenceTex = () => ctex("florenceView", 512, 512, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#8ec0e8"); sky.addColorStop(1, "#e8e0c8"); g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#8aa07a"; g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(200, 240, 512, 290); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
  // the dome: a ribbed terracotta dome on a drum, white ribs, a lantern
  g.fillStyle = "#e8e0d0"; g.fillRect(170, 280, 150, 60);
  g.fillStyle = "#c8643a"; g.beginPath(); g.moveTo(170, 282); g.quadraticCurveTo(180, 170, 245, 150); g.quadraticCurveTo(310, 170, 320, 282); g.closePath(); g.fill();
  g.strokeStyle = "#f4f0e8"; g.lineWidth = 5; for (const x of [200, 245, 290]) { g.beginPath(); g.moveTo(x, 282); g.quadraticCurveTo(x + (245 - x) * 0.6, 200, 245, 152); g.stroke(); }
  g.fillStyle = "#f4f0e8"; g.fillRect(237, 120, 16, 32); g.beginPath(); g.moveTo(233, 122); g.lineTo(245, 100); g.lineTo(257, 122); g.fill();
  // the bell tower
  g.fillStyle = "#ece4d4"; g.fillRect(360, 170, 40, 180); g.fillStyle = "#c86a5a"; for (let y = 190; y < 340; y += 40) g.fillRect(366, y, 28, 10);
  // the roofs in front
  for (let i = 0; i < 18; i++) { const x = (i * 34 + r() * 20) % 540 - 20, y = 330 + r() * 60, w = 50 + r() * 40; g.fillStyle = ["#e8dcc4", "#d8c8a8", "#f0e4cc"][i % 3]; g.fillRect(x, y, w, 120); g.fillStyle = ["#b8543a", "#c8643a", "#a84a30"][i % 3]; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + w / 2, y - 22); g.lineTo(x + w + 6, y); g.fill(); g.fillStyle = "#4a3a2a"; for (let k = 0; k < 2; k++) g.fillRect(x + 10 + k * 22, y + 20, 8, 14); }
});
const parisTex = () => ctex("parisView", 256, 256, (g, r) => {
  const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, "#9ab8d8"); sky.addColorStop(1, "#dcd4c4"); g.fillStyle = sky; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { const x = i * 34 - 10 + r() * 10, y = 110 + r() * 40; g.fillStyle = "#d8ccb4"; g.fillRect(x, y, 34, 160); g.fillStyle = "#5a6a7a"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 22); g.lineTo(x + 28, y - 22); g.lineTo(x + 34, y); g.fill(); g.fillStyle = "#c86a4a"; g.fillRect(x + 22, y - 34, 6, 14); g.fillStyle = "#3a4a5a"; for (let k = 0; k < 3; k++) g.fillRect(x + 6 + (k % 2) * 14, y + 14 + k * 30, 8, 14); }
});
const deskTex = () => ctex("newsDesk", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a3a22"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "30,18,8" : "120,80,46"},0.25)`; g.lineWidth = 1 + r() * 3; const y = r() * 1024; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(340, y + 20 * (r() - 0.5), 680, y + 20 * (r() - 0.5), 1024, y); g.stroke(); }
  const vg = g.createRadialGradient(512, 512, 200, 512, 512, 760); vg.addColorStop(0, "rgba(255,210,150,0.1)"); vg.addColorStop(1, "rgba(0,0,0,0.6)"); g.fillStyle = vg; g.fillRect(0, 0, 1024, 1024);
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
/** floor tiles (UVs in world metres x uvPerM) */
const tiles = (b: Batch, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, tile: number, uvPerM: number, y = 0) => {
  for (let x = x0; x < x1 - 1e-6; x += tile) for (let z = z0; z < z1 - 1e-6; z += tile) {
    const xa = x, xb = Math.min(x + tile, x1), za = z, zb = Math.min(z + tile, z1), g = quadUp(xa, xb, za, zb, 1, 1, y);
    const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) * uvPerM, pos.getZ(k) * uvPerM);
    b.add(g, m);
  }
};
/** a wall panel facing +z (n = 1) or -z (n = -1) at z, x0..x1, y0..y1, UVs per metre */
const wallZ = (x0: number, x1: number, y0: number, y1: number, z: number, n: 1 | -1, uvPerM: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (n < 0) g.rotateY(Math.PI); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) * uvPerM * n, pos.getY(k) * uvPerM);
  return g;
};
/** a wall panel facing +x (n = 1) or -x (n = -1) at x, z0..z1, y0..y1 */
const wallX = (z0: number, z1: number, y0: number, y1: number, x: number, n: 1 | -1, uvPerM: number) => {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0); g.rotateY(n > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, -pos.getZ(k) * uvPerM * n, pos.getY(k) * uvPerM);
  return g;
};
/** a picture frame: four bars round a w x h opening, depth d, in the xy plane facing +z, centred on the origin */
const frameGeo = (w: number, h: number, bar: number, d: number) => {
  const parts = [boxGeo(V(-w / 2 - bar, h / 2, 0), V(w / 2 + bar, h / 2 + bar, d)), boxGeo(V(-w / 2 - bar, -h / 2 - bar, 0), V(w / 2 + bar, -h / 2, d)),
    boxGeo(V(-w / 2 - bar, -h / 2, 0), V(-w / 2, h / 2, d)), boxGeo(V(w / 2, -h / 2, 0), V(w / 2 + bar, h / 2, d))];
  const g = new THREE.BufferGeometry(); const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const p of parts) { const q = p.index ? p.toNonIndexed() : p; pos.push(...(q.attributes.position.array as Float32Array)); nor.push(...(q.attributes.normal.array as Float32Array)); uv.push(...(q.attributes.uv.array as Float32Array)); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
const ceil = (x0: number, x1: number, z0: number, z1: number, y: number) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) => g.rotateY(ry).translate(x, y, z);

// ---------------- the world ----------------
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
  private panel = new THREE.Group(); private panelMat!: THREE.MeshBasicMaterial;
  private frame = new THREE.Group(); private glassCase = new THREE.Group();
  private sDoor = new THREE.Group(); private aDoor = new THREE.Group(); private fDoor = new THREE.Group(); private lid = new THREE.Group();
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
    const names: LightName[] = ["day", "golden", "night", "fire", "winter", "inside", "storm", "summer"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    // ob: props that cast shadows; nb: walls, ceilings and floors (no shadow casting, so the rooms stay lit)
    const ob = new Batch(), nb = new Batch();
    const gold = lam("gilt", () => ({ color: "#c89a3a" })), goldDk = lam("giltDark", () => ({ color: "#9a7024" }));
    const cream = lam("pilaster", () => ({ color: "#e8dcc4" })), wood = lam("darkWood", () => ({ color: "#5a3a22" })), woodL = lam("lightWood", () => ({ color: "#8a5a34" }));
    const velvet = lam("velvet", () => ({ color: "#6a1e22" })), iron = lam("iron", () => ({ color: "#2e2e34" })), brass = lam("brass", () => ({ color: "#d0a040" }));
    const glass = lam("caseGlass", () => ({ color: "#d8ecf0", transparent: true, opacity: 0.16, depthWrite: false }));
    const canvas = (k: number) => lam("art" + (k % 8), () => ({ map: artTex(k % 8) }));

    // ================= the gallery =================
    {
      const Z = GAL_Z, H = GAL_H, X0 = -30, X1 = 30;
      tiles(nb, lam("parquet", () => ({ map: parquetTex() })), X0, X1, -Z, Z, 2, 0.5);
      const dam = lam("damask", () => ({ map: damaskTex() }));
      // walls: the damask up to the cornice, a dado of dark wood, a cream frieze
      for (const s of [-1, 1] as const) {
        nb.add(wallZ(X0, X1, 0.9, H - 0.9, s * Z, (-s) as 1 | -1, 1), dam);
        nb.add(wallZ(X0, X1, 0, 0.9, s * Z - s * 0.06, (-s) as 1 | -1, 1), wood);
        nb.add(boxGeo(V(X0, 0.86, s > 0 ? Z - 0.1 : -Z), V(X1, 0.94, s > 0 ? Z : -Z + 0.1)), woodL);
        nb.add(wallZ(X0, X1, H - 0.9, H, s * Z, (-s) as 1 | -1, 1), cream);
        nb.add(boxGeo(V(X0, H - 0.95, s > 0 ? Z - 0.22 : -Z), V(X1, H - 0.8, s > 0 ? Z : -Z + 0.22)), lam("cornice", () => ({ color: "#f0e6d0" })));
        // pilasters every 6 m (none across the Mona Lisa's bay or the side door)
        for (let x = -27; x <= 27; x += 6) { nb.add(boxGeo(V(x - 0.32, 0, s > 0 ? Z - 0.16 : -Z), V(x + 0.32, H - 0.95, s > 0 ? Z : -Z + 0.16)), cream); nb.add(boxGeo(V(x - 0.4, H - 1.3, s > 0 ? Z - 0.2 : -Z), V(x + 0.4, H - 0.95, s > 0 ? Z : -Z + 0.2)), lam("capital", () => ({ color: "#d8c8a4" }))); }
      }
      // the barrel vault and its long skylight
      const vault = new THREE.CylinderGeometry(Z, Z, X1 - X0, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, H, 0);
      nb.add(vault, lam("vault", () => ({ color: "#efe4cc", side: THREE.BackSide })));
      for (const x of [X0, X1]) nb.add(wallX(-Z, Z, 0, H + Z, x, (x < 0 ? 1 : -1) as 1 | -1, 1), lam("endWall", () => ({ color: "#e4d6bc" })));
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 1.6).rotateX(Math.PI / 2).translate(0, H + Z - 0.05, 0), glowMat(1.5, 1.48, 1.38)); sky.layers.set(NOINK); R.add(sky);
      // the exit at the east end: tall double doors, open a crack of daylight
      nb.add(wallX(-1.2, 1.2, 0, 3.6, X1 - 0.02, -1, 1), wood);
      ob.add(boxGeo(V(X1 - 0.12, 3.6, -1.4), V(X1, 3.85, 1.4)), gold);
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 3.4).rotateY(-Math.PI / 2).translate(X1 - 0.03, 1.75, 0), glowMat(2.2, 2.0, 1.6)); crack.layers.set(NOINK); R.add(crack);
      // the salon hang: two rows of gilt-framed canvases between the pilasters
      let k = 0;
      for (const s of [-1, 1] as const) for (let bay = -30; bay < 30; bay += 6) {
        const cx = bay + 3;
        if (s < 0 && Math.abs(cx - ML_X) < 3.1) continue;
        if (s < 0 && Math.abs(cx - SIDE_DOOR_X) < 3.1) continue;
        const rows: [number, number, number, number][] = [[cx - 1.2 + hh(k, 1) * 0.3, 2.1, 1.4 + hh(k, 2) * 0.6, 1.0 + hh(k, 3) * 0.6], [cx + 1.25, 2.0, 1.0 + hh(k, 4) * 0.6, 1.3 + hh(k, 5) * 0.5], [cx, 3.9 + hh(k, 6) * 0.3, 2.6 + hh(k, 7) * 0.6, 1.5 + hh(k, 8) * 0.6]];
        for (const [x, y, w, h] of rows) {
          const z = s * Z - s * 0.06;
          const fg = frameGeo(w, h, 0.1, 0.07); if (s > 0) fg.rotateY(Math.PI); fg.translate(x, y, z); ob.add(fg, k % 3 ? gold : goldDk);
          const cv = new THREE.PlaneGeometry(w, h); if (s > 0) cv.rotateY(Math.PI); cv.translate(x, y, z - s * 0.01); nb.add(cv, canvas(k)); k++;
        }
      }
      // the Mona Lisa's bay: the two big canvases either side, the hooks (shots 8-9 the empty wall shows them)
      for (const dx of [-2.1, 2.1]) { const w = 1.8, h = 2.4, x = ML_X + dx, y = 2.1, z = -Z + 0.06; const fg = frameGeo(w, h, 0.13, 0.08); fg.translate(x, y, z); ob.add(fg, gold); nb.add(new THREE.PlaneGeometry(w, h).translate(x, y, z + 0.01), canvas(dx < 0 ? 3 : 5)); }
      for (const dx of [-0.25, 0.25]) ob.add(boxGeo(V(ML_X + dx - 0.02, ML_Y + CASE_H / 2 + 0.02, -Z + 0.02), V(ML_X + dx + 0.02, ML_Y + CASE_H / 2 + 0.08, -Z + 0.08)), brass);
      // the workers' side door: a plain panelled door in a cream architrave, ajar, dark beyond
      { const x = SIDE_DOOR_X, z = -Z + 0.02; nb.add(new THREE.PlaneGeometry(1.1, 2.3).translate(x, 1.15, z), lam("doorDark", () => ({ color: "#1e1814" })));
        ob.add(boxGeo(V(x - 0.7, 0, z), V(x - 0.55, 2.5, z + 0.08)), cream); ob.add(boxGeo(V(x + 0.55, 0, z), V(x + 0.7, 2.5, z + 0.08)), cream); ob.add(boxGeo(V(x - 0.7, 2.35, z), V(x + 0.7, 2.5, z + 0.08)), cream);
        ob.add(place(boxGeo(V(0, 0, -0.03), V(1.05, 2.28, 0.03)), x - 0.55, 0.01, z + 0.05, -1.1), woodL); }
      // velvet benches down the middle (off the walk line), the guard's chair by the south wall
      for (const x of [-20, -4, 4, 24]) { ob.add(boxGeo(V(x - 1.0, 0.3, -2.0), V(x + 1.0, 0.48, -1.4)), velvet); for (const [dx, dz] of [[-0.9, -1.9], [0.9, -1.9], [-0.9, -1.5], [0.9, -1.5]]) ob.add(rod([x + dx, 0, dz], [x + dx, 0.3, dz], 0.03), gold); }
      { const [gx, , gz] = GUARD; ob.add(boxGeo(V(gx - 0.25, 0.44, gz - 0.2), V(gx + 0.25, 0.5, gz + 0.25)), wood); ob.add(boxGeo(V(gx - 0.25, 0.5, gz + 0.2), V(gx + 0.25, 1.1, gz + 0.26)), wood); for (const [dx, dz] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.22], [0.22, 0.22]]) ob.add(rod([gx + dx, 0, gz + dz], [gx + dx, 0.44, gz + dz], 0.022), wood); }
    }

    // ================= the painting: panel, gilt frame, glass case =================
    {
      this.panelMat = new THREE.MeshBasicMaterial({ map: monaTex(), transparent: true, fog: false });
      const pan = new THREE.Mesh(new THREE.PlaneGeometry(PAN_W, PAN_H), this.panelMat); pan.position.z = 0.012; this.panel.add(pan);
      const back = new THREE.Mesh(new THREE.BoxGeometry(PAN_W, PAN_H, 0.02), lam("poplar", () => ({ color: "#a88a5a" }))); back.castShadow = true; this.panel.add(back);
      const fr = new THREE.Mesh(frameGeo(PAN_W - 0.02, PAN_H - 0.02, (FR_W - PAN_W) / 2, 0.05), gold); fr.castShadow = true; fr.position.z = -0.01; this.frame.add(fr);
      const inner = new THREE.Mesh(frameGeo(PAN_W - 0.02, PAN_H - 0.02, 0.025, 0.055), goldDk); inner.position.z = -0.008; this.frame.add(inner);
      const cw = CASE_W, ch = CASE_H, cd = CASE_D;
      const box = new THREE.Mesh(frameGeo(cw - 0.08, ch - 0.08, 0.04, cd), lam("caseWood", () => ({ color: "#4a2e1a" }))); box.position.z = -0.04; box.castShadow = true; this.glassCase.add(box);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.06, ch - 0.06), glass); gl.position.z = cd - 0.045; this.glassCase.add(gl);
      R.add(this.panel, this.frame, this.glassCase);
    }

    // ================= the service stairwell =================
    {
      const [sx, , sz] = STAIR, st = lam("stairStone", () => ({ map: stoneTex("stairStone", "#c8bca4") })), flag = lam("flagstone", () => ({ map: stoneTex("flagstone", "#a89c88") }));
      tiles(nb, flag, sx - 6, sx + DOOR_X, sz - 1.5, sz + 2.5, 2, 0.5);
      nb.add(wallZ(sx - 6, sx + DOOR_X, 0, 5, sz - 1.5, 1, 0.5), st);
      nb.add(wallX(sz - 1.5, sz + 2.5, 0, 5, sx + DOOR_X, -1, 0.5), st);
      nb.add(wallX(sz - 1.5, sz + 2.5, 0, 5, sx - 6, 1, 0.5), st); nb.add(ceil(sx - 6, sx + DOOR_X, sz - 1.5, sz + 2.5, 5), st);
      // the flight: 12 stone steps up to the west, an iron rail on the open side; the landing at the top
      const n = 12, run = 2.6 / n, rise = 2.4 / n;
      for (let i = 0; i < n; i++) { const x1 = sx - 1.0 - i * run; ob.add(boxGeo(V(x1 - run, 0, sz - 1.45), V(x1, rise * (i + 1), sz + 0.25)), lam("steps", () => ({ map: stoneTex("steps", "#d4c8b0") }))); }
      ob.add(boxGeo(V(sx - 6, 0, sz - 1.45), V(sx - 3.6, 2.4, sz + 0.25)), lam("steps", () => ({ map: stoneTex("steps", "#d4c8b0") })));
      for (let i = 0; i <= n; i += 2) { const x = sx - 1.05 - i * run; ob.add(rod([x, rise * i, sz + 0.22], [x, rise * i + 0.95, sz + 0.22], 0.015), iron); }
      ob.add(rod([sx - 1.0, 0.95, sz + 0.22], [sx - 3.6, 3.35, sz + 0.22], 0.025), iron);
      // a wall lamp (a bare bulb on a bracket)
      ob.add(rod([sx + 0.4, 2.9, sz - 1.5], [sx + 0.4, 2.9, sz - 1.25], 0.02), iron);
      { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat(2.6, 2.2, 1.4)); b.position.set(sx + 0.4, 2.82, sz - 1.25); b.layers.set(NOINK); R.add(b); }
      // the door: architrave, the door leaf (hinged on its south edge), panels, the brass knob and its rose
      const dw = 0.9, dh = 2.15, X = sx + DOOR_X;
      ob.add(boxGeo(V(X - 0.08, 0, sz - dw / 2 - 0.12), V(X, dh + 0.12, sz - dw / 2)), wood); ob.add(boxGeo(V(X - 0.08, 0, sz + dw / 2), V(X, dh + 0.12, sz + dw / 2 + 0.12)), wood); ob.add(boxGeo(V(X - 0.08, dh, sz - dw / 2), V(X, dh + 0.12, sz + dw / 2)), wood);
      const outside = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh).rotateY(-Math.PI / 2).translate(X + 0.01, dh / 2, sz), glowMat(2.4, 2.25, 1.9)); outside.layers.set(NOINK); R.add(outside);
      const leaf = new THREE.Group(), dl = lam("doorLeaf", () => ({ color: "#6a4428" }));
      leaf.add(new THREE.Mesh(boxGeo(V(-0.045, 0, -dw), V(0, dh, 0)), dl));
      for (const [y0, y1] of [[0.15, 0.95], [1.1, 2.0]]) for (const [z0, z1] of [[-dw + 0.1, -dw / 2 - 0.04], [-dw / 2 + 0.04, -0.1]]) leaf.add(new THREE.Mesh(boxGeo(V(-0.06, y0, z0), V(-0.044, y1, z1)), lam("doorPanel", () => ({ color: "#5a3820" }))));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), brass); knob.position.set(-0.09, 1.08, -dw + 0.15); leaf.add(knob);
      leaf.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16).rotateZ(Math.PI / 2).translate(-0.052, 1.08, -dw + 0.15), brass));
      leaf.add(new THREE.Mesh(boxGeo(V(-0.05, 0.98, -dw + 0.12), V(-0.044, 1.0, -dw + 0.18)), iron)); // the keyhole plate
      leaf.children.forEach((c) => { (c as THREE.Mesh).castShadow = true; (c as THREE.Mesh).receiveShadow = true; });
      this.sDoor.position.set(X - 0.01, 0, sz + dw / 2); this.sDoor.add(leaf); R.add(this.sDoor);
    }

    // ================= the newspaper table =================
    { const [nx, ny, nz] = NEWS; const bp = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: deskTex(), fog: false })); bp.position.set(nx, ny, nz - 3); bp.layers.set(NOINK); R.add(bp); }

    // ================= the police interview room =================
    {
      const [ox, , oz] = OFFICE, wall = lam("officeWall", () => ({ color: "#8a9a86" })), dado = lam("officeDado", () => ({ color: "#5a4a3a" }));
      tiles(nb, lam("officeFloor", () => ({ map: plankTex("officeFloor", "#7a5a3a") })), ox - 7, ox + 6, oz - 2.2, oz + 4, 2, 0.5);
      nb.add(wallZ(ox - 7, ox + 6, 1.0, 3.6, oz - 2.2, 1, 1), wall); nb.add(wallZ(ox - 7, ox + 6, 0, 1.0, oz - 2.18, 1, 1), dado);
      nb.add(wallX(oz - 2.2, oz + 4, 0, 3.6, ox + 6, -1, 1), wall); nb.add(ceil(ox - 7, ox + 6, oz - 2.2, oz + 4, 3.6), lam("ceilWhite", () => ({ color: "#ece4d4" }))); nb.add(wallX(oz - 2.2, oz + 4, 0, 3.6, ox - 7, 1, 1), wall);
      // a frosted glass door in the back wall, a wanted-style notice board (blank cards), a clock
      ob.add(boxGeo(V(ox - 4.6, 0, oz - 2.2), V(ox - 3.6, 2.2, oz - 2.12)), wood); ob.add(boxGeo(V(ox - 4.5, 1.2, oz - 2.13), V(ox - 3.7, 2.05, oz - 2.1)), lam("frosted", () => ({ color: "#d8dcd4" })));
      ob.add(boxGeo(V(ox - 2.6, 1.3, oz - 2.2), V(ox - 1.2, 2.2, oz - 2.15)), lam("cork", () => ({ color: "#b8905a" })));
      for (let i = 0; i < 5; i++) ob.add(boxGeo(V(ox - 2.5 + i * 0.26, 1.45 + (i % 2) * 0.3, oz - 2.15), V(ox - 2.3 + i * 0.26, 1.72 + (i % 2) * 0.3, oz - 2.13)), lam("notice", () => ({ color: "#f0ead8" })));
      // the inspector's desk (the queue comes to it), a pile of files, an ink stand
      ob.add(boxGeo(V(ox - 0.4, 0.72, oz - 0.5), V(ox + 0.9, 0.78, oz + 0.3)), wood); for (const [dx, dz] of [[-0.35, -0.45], [0.85, -0.45], [-0.35, 0.25], [0.85, 0.25]]) ob.add(boxGeo(V(ox + dx - 0.03, 0, oz + dz - 0.03), V(ox + dx + 0.03, 0.72, oz + dz + 0.03)), wood);
      for (let i = 0; i < 6; i++) ob.add(boxGeo(V(ox + 0.4, 0.78 + i * 0.035, oz - 0.3), V(ox + 0.75, 0.81 + i * 0.035, oz + 0.05)), lam(i % 2 ? "fileA" : "fileB", () => ({ color: i % 2 ? "#c8b48a" : "#b89a6a" })));
      ob.add(boxGeo(V(ox + 0.2, 0.58, oz - 1.0), V(ox + 0.6, 0.62, oz - 0.6)), wood);
      // Picasso's table and two chairs, a green-shaded lamp hanging over it
      const tx = ox + 3.05, tz = oz - 0.35;
      ob.add(boxGeo(V(tx - 0.6, 0.72, tz - 0.4), V(tx + 0.6, 0.78, tz + 0.4)), woodL); for (const [dx, dz] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) ob.add(boxGeo(V(tx + dx - 0.03, 0, tz + dz - 0.03), V(tx + dx + 0.03, 0.72, tz + dz + 0.03)), woodL);
      ob.add(boxGeo(V(tx - 0.22, 0.43, tz - 0.95), V(tx + 0.22, 0.47, tz - 0.55)), wood); ob.add(boxGeo(V(tx - 0.22, 0.47, tz - 0.97), V(tx + 0.22, 0.95, tz - 0.93)), wood);
      ob.add(rod([tx, 3.6, tz], [tx, 1.75, tz], 0.008), iron);
      ob.add(new THREE.ConeGeometry(0.22, 0.16, 20, 1, true).translate(tx, 1.68, tz), lam("lampShade", () => ({ color: "#2a5a3a", side: THREE.DoubleSide })));
      { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowMat(2.6, 2.3, 1.6)); b.position.set(tx, 1.6, tz); b.layers.set(NOINK); R.add(b); }
      ob.add(boxGeo(V(tx - 0.25, 0.78, tz - 0.05), V(tx + 0.05, 0.8, tz + 0.2)), lam("notice", () => ({ color: "#f0ead8" })));
    }

    // ================= Vincenzo's room =================
    {
      const [ax, , az] = APT, pap = lam("wallpaper", () => ({ map: wallpaperTex() }));
      tiles(nb, lam("aptFloor", () => ({ map: plankTex("aptFloor", "#8a6440") })), ax - 2.2, ax + 2.4, az - 1.8, az + 3.5, 2, 0.6);
      nb.add(wallZ(ax - 2.2, ax + 2.4, 0, 3.1, az - 1.8, 1, 1), pap);
      nb.add(wallX(az - 1.8, az + 3.5, 0, 3.1, ax - 2.2, 1, 1), pap); nb.add(wallX(az - 1.8, az + 3.5, 0, 3.1, ax + 2.4, -1, 1), pap);
      nb.add(wallZ(ax - 2.2, ax + 2.4, 0, 0.14, az - 1.78, 1, 1), wood);
      nb.add(ceil(ax - 2.2, ax + 2.4, az - 1.8, az + 3.5, 3.1), lam("ceilWhite", () => ({ color: "#ece4d4" })));
      // the window (Paris roofs), its frame and cross bars
      const wx = ax - 0.15, wy = 1.75;
      const view = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1).translate(wx, wy, az - 1.79), new THREE.MeshBasicMaterial({ map: parisTex(), fog: false })); view.layers.set(NOINK); R.add(view);
      for (const [a, b] of [[[-0.5, -0.6], [0.5, -0.55]], [[-0.5, 0.55], [0.5, 0.6]], [[-0.5, -0.6], [-0.45, 0.6]], [[0.45, -0.6], [0.5, 0.6]], [[-0.02, -0.6], [0.02, 0.6]], [[-0.5, -0.02], [0.5, 0.02]]] as const) ob.add(boxGeo(V(wx + a[0], wy + a[1], az - 1.8), V(wx + b[0], wy + b[1], az - 1.74)), lam("windowWhite", () => ({ color: "#f0ece0" })));
      // the iron bed against the east wall, a grey blanket, a pillow
      const bx0 = ax + 1.25, bx1 = ax + 2.35, bz0 = az - 1.75, bz1 = az + 0.25;
      ob.add(boxGeo(V(bx0, 0.32, bz0), V(bx1, 0.5, bz1)), lam("blanket", () => ({ color: "#7a7a8a" }))); ob.add(boxGeo(V(bx0 + 0.1, 0.5, bz0 + 0.05), V(bx1 - 0.1, 0.62, bz0 + 0.45)), lam("pillow", () => ({ color: "#f0ece4" })));
      for (const x of [bx0, bx1]) for (const z of [bz0, bz1]) ob.add(rod([x, 0, z], [x, z === bz0 ? 1.05 : 0.75, z], 0.02), iron);
      for (const [z, h] of [[bz0, 1.0], [bz1, 0.7]] as const) { ob.add(rod([bx0, h, z], [bx1, h, z], 0.02), iron); for (let k = 1; k < 5; k++) ob.add(rod([bx0 + k * (bx1 - bx0) / 5, 0.5, z], [bx0 + k * (bx1 - bx0) / 5, h, z], 0.012), iron); }
      // the table and chair (back left), a jug, a loaf, a candle
      const tx = ax - 1.25, tz = az - 1.05;
      ob.add(boxGeo(V(tx - 0.5, 0.72, tz - 0.4), V(tx + 0.5, 0.76, tz + 0.4)), woodL); for (const [dx, dz] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]]) ob.add(boxGeo(V(tx + dx - 0.03, 0, tz + dz - 0.03), V(tx + dx + 0.03, 0.72, tz + dz + 0.03)), woodL);
      ob.add(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 14).translate(tx - 0.25, 0.86, tz - 0.15), lam("jug", () => ({ color: "#d8d0c0" })));
      ob.add(new THREE.CapsuleGeometry(0.06, 0.16, 4, 10).rotateZ(Math.PI / 2).translate(tx + 0.15, 0.82, tz - 0.1), lam("bread", () => ({ color: "#c8904a" })));
      ob.add(boxGeo(V(tx - 0.2, 0.44, tz + 0.5), V(tx + 0.2, 0.48, tz + 0.9)), woodL); ob.add(boxGeo(V(tx - 0.2, 0.48, tz + 0.9), V(tx + 0.2, 0.95, tz + 0.94)), woodL);
      // the trunk: brown leather, brass corners and bands, the lid hinged at the back
      const [kx, , kz] = TRUNK, kw = 0.95, kd = 0.64, kh = 0.42, leather = lam("trunk", () => ({ color: "#6a3e22" }));
      const th = 0.03;
      ob.add(boxGeo(V(kx - kw / 2, 0, kz - kd / 2), V(kx + kw / 2, 0.05, kz + kd / 2)), leather);
      ob.add(boxGeo(V(kx - kw / 2, 0, kz + kd / 2 - th), V(kx + kw / 2, kh, kz + kd / 2)), leather); ob.add(boxGeo(V(kx - kw / 2, 0, kz - kd / 2), V(kx + kw / 2, kh, kz - kd / 2 + th)), leather);
      ob.add(boxGeo(V(kx - kw / 2, 0, kz - kd / 2), V(kx - kw / 2 + th, kh, kz + kd / 2)), leather); ob.add(boxGeo(V(kx + kw / 2 - th, 0, kz - kd / 2), V(kx + kw / 2, kh, kz + kd / 2)), leather);
      for (const dx of [-0.3, 0.3]) ob.add(boxGeo(V(kx + dx - 0.03, 0, kz + kd / 2), V(kx + dx + 0.03, kh, kz + kd / 2 + 0.01)), brass);
      ob.add(boxGeo(V(kx - kw / 2 + th, 0.05, kz - kd / 2 + th), V(kx + kw / 2 - th, 0.3, kz + kd / 2 - th)), lam("trunkIn", () => ({ color: "#8a3a2a" })));
      const lid = new THREE.Group(), lidM = new THREE.Mesh(boxGeo(V(-kw / 2, 0, 0), V(kw / 2, 0.1, kd)), leather); lid.add(lidM);
      for (const dx of [-0.3, 0.3]) lid.add(new THREE.Mesh(boxGeo(V(dx - 0.03, -0.005, kd), V(dx + 0.03, 0.105, kd + 0.01)), brass));
      lid.add(new THREE.Mesh(boxGeo(V(-0.05, -0.06, kd), V(0.05, 0.02, kd + 0.015)), brass));
      lid.children.forEach((c) => { (c as THREE.Mesh).castShadow = true; });
      this.lid.position.set(kx, kh, kz - kd / 2); this.lid.add(lid); R.add(this.lid);
      // the door in the west wall (opens inward), the landing beyond
      const [dx0, , dz0] = APT_DOOR, dw = 0.85;
      ob.add(boxGeo(V(dx0, 0, dz0 - dw / 2 - 0.1), V(dx0 + 0.06, 2.2, dz0 - dw / 2)), wood); ob.add(boxGeo(V(dx0, 0, dz0 + dw / 2), V(dx0 + 0.06, 2.2, dz0 + dw / 2 + 0.1)), wood); ob.add(boxGeo(V(dx0, 2.1, dz0 - dw / 2), V(dx0 + 0.06, 2.2, dz0 + dw / 2)), wood);
      const beyond = new THREE.Mesh(new THREE.PlaneGeometry(dw, 2.1).rotateY(Math.PI / 2).translate(dx0 - 0.01, 1.05, dz0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.38, 0.32, 0.26), fog: false })); beyond.layers.set(NOINK); R.add(beyond);
      const leaf = new THREE.Group(); leaf.add(new THREE.Mesh(boxGeo(V(0, 0, 0), V(0.04, 2.08, dw)), lam("aptDoor", () => ({ color: "#7a5434" }))));
      const kb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), brass); kb.position.set(0.07, 1.0, dw - 0.1); leaf.add(kb);
      leaf.children.forEach((c) => { (c as THREE.Mesh).castShadow = true; });
      this.aDoor.position.set(dx0 + 0.02, 0, dz0 - dw / 2); this.aDoor.add(leaf); R.add(this.aDoor);
      // a bare bulb
      ob.add(rod([ax, 3.1, az - 0.3], [ax, 2.55, az - 0.3], 0.008), iron);
      { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowMat(2.4, 2.1, 1.4)); b.position.set(ax, 2.5, az - 0.3); b.layers.set(NOINK); R.add(b); }
    }

    // ================= the dealer's office in Florence =================
    {
      const [fx, , fz] = FLOR, ochre = lam("florWall", () => ({ color: "#d8b07a" }));
      tiles(nb, lam("terracottaFloor", () => ({ map: stoneTex("terracottaFloor", "#b8704a") })), fx - 2.8, fx + 2.8, fz - 1.6, fz + 3.5, 2, 0.8);
      nb.add(wallZ(fx - 2.8, fx + 2.8, 0, 3.4, fz - 1.6, 1, 1), ochre); nb.add(wallX(fz - 1.6, fz + 3.5, 0, 3.4, fx - 2.8, 1, 1), ochre); nb.add(wallX(fz - 1.6, fz + 3.5, 0, 3.4, fx + 2.8, -1, 1), ochre);
      nb.add(ceil(fx - 2.8, fx + 2.8, fz - 1.6, fz + 3.5, 3.4), lam("ceilWhite", () => ({ color: "#ece4d4" })));
      // the window onto the city (east of the desk)
      const wx = fx + 1.7, wy = 1.75;
      const view = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5).translate(wx, wy, fz - 1.59), new THREE.MeshBasicMaterial({ map: florenceTex(), fog: false })); view.layers.set(NOINK); R.add(view);
      for (const [a, b] of [[[-0.6, -0.8], [0.6, -0.74]], [[-0.6, 0.74], [0.6, 0.8]], [[-0.6, -0.8], [-0.54, 0.8]], [[0.54, -0.8], [0.6, 0.8]], [[-0.03, -0.8], [0.03, 0.8]]] as const) ob.add(boxGeo(V(wx + a[0], wy + a[1], fz - 1.6), V(wx + b[0], wy + b[1], fz - 1.54)), lam("shutter", () => ({ color: "#4a5a3a" })));
      // bookshelves along the back wall
      ob.add(boxGeo(V(fx - 2.4, 0, fz - 1.6), V(fx + 0.4, 2.6, fz - 1.3)), wood);
      for (let s = 0; s < 5; s++) for (let i = 0; i < 26; i++) { const x = fx - 2.35 + i * 0.105, y = 0.15 + s * 0.5, h = 0.3 + hh(i + s * 30, 1) * 0.12; ob.add(boxGeo(V(x, y, fz - 1.3 - 0.01), V(x + 0.09, y + h, fz - 1.28)), lam("book" + ((i + s) % 5), () => ({ color: ["#7a2a22", "#2a4a3a", "#8a6a2a", "#3a3a5a", "#5a3a22"][(i + s) % 5] }))); }
      // the desk, the easel on it, the candlestick telephone, papers, the loupe
      const dx0 = fx - 0.7, dx1 = fx + 1.0, dz0 = fz - 0.95, dz1 = fz - 0.25;
      ob.add(boxGeo(V(dx0, 0.74, dz0), V(dx1, 0.8, dz1)), wood); ob.add(boxGeo(V(dx0 + 0.05, 0, dz0 + 0.05), V(dx0 + 0.45, 0.74, dz1 - 0.05)), wood); ob.add(boxGeo(V(dx1 - 0.45, 0, dz0 + 0.05), V(dx1 - 0.05, 0.74, dz1 - 0.05)), wood);
      ob.add(rod([fx + 0.05, 0.8, fz - 0.78], [fx + 0.05, 1.78, fz - 0.7], 0.015), woodL); for (const s of [-1, 1]) ob.add(rod([fx + 0.05 + s * 0.22, 0.8, fz - 0.45], [fx + 0.05, 1.7, fz - 0.66], 0.015), woodL);
      ob.add(boxGeo(V(fx - 0.25, 0.92, fz - 0.6), V(fx + 0.35, 0.95, fz - 0.52)), woodL);
      const px = fx + 0.72, pz = fz - 0.55;
      ob.add(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 16).translate(px, 0.815, pz), iron); ob.add(rod([px, 0.83, pz], [px, 1.08, pz], 0.014), iron);
      ob.add(new THREE.CylinderGeometry(0.03, 0.02, 0.05, 12).rotateX(Math.PI / 2).translate(px, 1.1, pz + 0.03), iron);
      ob.add(boxGeo(V(dx0 + 0.1, 0.8, dz0 + 0.15), V(dx0 + 0.45, 0.81, dz0 + 0.45)), lam("notice", () => ({ color: "#f0ead8" })));
      // the door in the west wall (bursts open in shot 26)
      const dz = fz + 0.4, dw = 0.9;
      ob.add(boxGeo(V(fx - 2.8, 0, dz - dw / 2 - 0.1), V(fx - 2.74, 2.3, dz - dw / 2)), wood); ob.add(boxGeo(V(fx - 2.8, 0, dz + dw / 2), V(fx - 2.74, 2.3, dz + dw / 2 + 0.1)), wood); ob.add(boxGeo(V(fx - 2.8, 2.2, dz - dw / 2), V(fx - 2.74, 2.3, dz + dw / 2)), wood);
      const beyond = new THREE.Mesh(new THREE.PlaneGeometry(dw, 2.2).rotateY(Math.PI / 2).translate(fx - 2.81, 1.1, dz), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.42, 0.32), fog: false })); beyond.layers.set(NOINK); R.add(beyond);
      const leaf = new THREE.Group(); leaf.add(new THREE.Mesh(boxGeo(V(0, 0, 0), V(0.05, 2.18, dw)), lam("florDoor", () => ({ color: "#5a3a22" }))));
      leaf.children.forEach((c) => { (c as THREE.Mesh).castShadow = true; });
      this.fDoor.position.set(fx - 2.76, 0, dz - dw / 2); this.fDoor.add(leaf); R.add(this.fDoor);
    }

    // ================= the modern room =================
    {
      const [mx, , mz] = MODERN;
      tiles(nb, lam("parquet", () => ({ map: parquetTex() })), mx - 9, mx + 9, mz - 5, mz + 6, 2, 0.5);
      nb.add(wallZ(mx - 9, mx + 9, 0, 6, mz - 5, 1, 1), lam("modernWall", () => ({ color: "#c8c0b0" })));
      nb.add(wallX(mz - 5, mz + 6, 0, 6, mx - 9, 1, 1), lam("modernWall", () => ({ color: "#c8c0b0" }))); nb.add(wallX(mz - 5, mz + 6, 0, 6, mx + 9, -1, 1), lam("modernWall", () => ({ color: "#c8c0b0" })));
      // the freestanding dark wall, the glass box, the curved wooden rail on its posts
      ob.add(boxGeo(V(mx - 2.6, 0, mz - 4.05), V(mx + 2.6, 4.2, mz - 3.9)), lam("featureWall", () => ({ color: "#2e3a4c" })));
      ob.add(boxGeo(V(mx - 0.75, 0.95, mz - 3.9), V(mx + 0.75, 1.02, mz - 3.6)), lam("caseBase", () => ({ color: "#3a3e44" })));
      const gb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.3), glass); gb.position.set(mx, 1.02 + 0.675, mz - 3.75); R.add(gb);
      const rail = lam("rail", () => ({ color: "#a87a4a" }));
      for (let i = 0; i < 24; i++) { const a0 = -1.0 + (i / 24) * 2.0, a1 = -1.0 + ((i + 1) / 24) * 2.0, r = 3.2; ob.add(rod([mx + Math.sin(a0) * r, 0.95, mz - 4.6 + Math.cos(a0) * r * 0.55], [mx + Math.sin(a1) * r, 0.95, mz - 4.6 + Math.cos(a1) * r * 0.55], 0.05), rail); }
      for (let i = 0; i <= 8; i++) { const a = -1.0 + (i / 8) * 2.0, r = 3.2; ob.add(rod([mx + Math.sin(a) * r, 0, mz - 4.6 + Math.cos(a) * r * 0.55], [mx + Math.sin(a) * r, 0.95, mz - 4.6 + Math.cos(a) * r * 0.55], 0.03), rail); }
      // other paintings on the side walls
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = mz - 3 + i * 2.6, w = 1.6, h = 1.2; const fg = frameGeo(w, h, 0.1, 0.07); fg.rotateY(s < 0 ? Math.PI / 2 : -Math.PI / 2); fg.translate(mx + s * 8.95, 2.0, z); ob.add(fg, gold); const cv = new THREE.PlaneGeometry(w, h); cv.rotateY(s < 0 ? Math.PI / 2 : -Math.PI / 2); cv.translate(mx + s * 8.93, 2.0, z); nb.add(cv, canvas(i + (s > 0 ? 3 : 0))); }
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(18, 11).rotateX(Math.PI / 2).translate(mx, 6, mz + 0.5), glowMat(1.2, 1.2, 1.15)); sky.layers.set(NOINK); R.add(sky);
    }

    ob.build(R); nb.build(R, false);
    void T1; void FPS; void TRUNK;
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
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    void s;
    this.sunCache.set(ck, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private pose(g: THREE.Object3D, p: Pose) { g.visible = p.on; g.position.set(...p.pos); g.rotation.set(0, p.yaw, 0); g.rotateX(p.tilt); g.rotateZ(p.roll); }

  update(id0: number, f0: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const al = alias(id0), id = al.id, f = f0 + al.df;
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id0, f0);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 12000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 4, 5, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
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
    this.fog.near = 40; this.fog.far = 260;
    scene.fog = this.fog; scene.background = null;

    // ---- moving pieces ----
    this.pose(this.panel, paintAt(id, t)); this.panelMat.opacity = panelFade(id, t);
    (this.panel.children[1] as THREE.Mesh).visible = panelFade(id, t) > 0.6;
    this.pose(this.frame, frameAt(id, t)); this.pose(this.glassCase, caseAt(id, t));
    this.sDoor.rotation.y = doorAt(id, t);
    this.aDoor.rotation.y = aptDoorAt(id, t);
    this.fDoor.rotation.y = florDoorAt(id, t);
    this.lid.rotation.x = -lidOpen(id, t);
    void clamp01; void ML_X; void ML_Y; void ML_Z; void FR_W; void FR_H;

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
