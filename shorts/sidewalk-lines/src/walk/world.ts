// The whole place as one three.js scene, every set far from the others.
// A suburban street running along x: asphalt with a kerb, a grass strip with trees and a hydrant, the sidewalk of old
// 1.5 m concrete panels with grooves between them, lawns, hedges and mailboxes, a row of houses each side. Site A
// (x 0..9): wooden forms on a gravel base, the pour, the wet slab, the cured slab, the crack. Site B (x -40.5..-33):
// next week's fresh slab with its joints being cut. Props: the wheelbarrow, cement bags, cones, the boss's pickup.
// The studio (LAB): a soft backdrop and the cutaway block of the slab, plain or grooved, on its gravel and soil.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, V3, clamp01, segAt, hh, alias, T0, T1, Y_S, SW, PANEL, A_X0, A_L, B_X0, B_L, B_JOINTS, LAB, TRUCK, siteAt, labAt, isLab, pourFront } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const grassTex = () => rep(ctex("lawnGrass", 512, 512, (g, r) => {
  g.fillStyle = "#62a040"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "44,96,32" : "150,206,96"},0.35)`; g.lineWidth = 1.5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 5 - r() * 5); g.stroke(); }
}));
const asphaltTex = () => rep(ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#4a4c52"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) { const c = 50 + Math.floor(r() * 60); g.fillStyle = `rgba(${c},${c},${c + 4},0.6)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(30,30,34,0.5)"; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
}));
/** concrete: base colour, speckle of sand and stone; `stain` adds old weathering */
const concreteTex = (key: string, base: string, stain: boolean, sp = 0.35) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const c = r() < 0.5 ? "255,255,250" : "70,66,60"; g.fillStyle = `rgba(${c},${(sp * (0.2 + r() * 0.5)).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 1.6, 1.6); }
  if (stain) for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(90,84,70,${(0.03 + r() * 0.04).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 20 + r() * 50, r() * 3, 0, 7); g.fill(); }
  // broom finish: faint lines across
  for (let y = 0; y < 512; y += 6) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "60,56,50"},0.05)`; g.fillRect(0, y, 512, 2); }
}));
/** the cut face of the slab in the cutaway: cement paste with stones (aggregate) */
const sectionTex = () => rep(ctex("sectionCut", 1024, 256, (g, r) => {
  g.fillStyle = "#b8b4aa"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 4000; i++) { const c = r() < 0.5 ? "240,238,230" : "110,104,96"; g.fillStyle = `rgba(${c},0.3)`; g.fillRect(r() * 1024, r() * 256, 2, 2); }
  for (let i = 0; i < 160; i++) { const x = r() * 1024, y = r() * 256, rr = 6 + r() * 14, c = 120 + Math.floor(r() * 70); g.fillStyle = `rgb(${c},${c - 6},${c - 14})`; g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283, q = rr * (0.7 + r() * 0.4); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8); } g.fill(); g.strokeStyle = "rgba(60,56,50,0.5)"; g.lineWidth = 1.5; g.stroke(); }
}));
const gravelTex = () => rep(ctex("gravelBase", 512, 512, (g, r) => {
  g.fillStyle = "#9a948a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const c = 110 + Math.floor(r() * 110); g.fillStyle = `rgb(${c},${c - 4},${c - 12})`; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 3.5, 0, 7); g.fill(); }
}));
const soilTex = () => rep(ctex("soilCut", 512, 256, (g, r) => {
  g.fillStyle = "#7a5a3e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,116,84" : "60,40,26"},0.4)`; g.fillRect(r() * 512, r() * 256, 3, 2); }
}));
const plankTex = () => rep(ctex("formPlank", 256, 64, (g, r) => {
  g.fillStyle = "#c89a5e"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(120,80,40,${(0.2 + r() * 0.25).toFixed(2)})`; g.lineWidth = 1 + r() * 1.5; const y = r() * 64; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 4, 170, y - 4, 256, y + 2); g.stroke(); }
  g.fillStyle = "rgba(90,60,30,0.6)"; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(30 + r() * 200, 20 + r() * 24, 6, 3, 0, 0, 7); g.fill(); }
}));
const sidingTex = (key: string, base: string) => rep(ctex(key, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, y + 13, 256, 3); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y, 256, 2); }
}));
const shingleRoofTex = (key: string, base: string) => rep(ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(20,18,16,0.35)"; g.fillRect(0, y + 13, 256, 3); for (let x = -((y / 16) % 2) * 12; x < 256; x += 24) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,240" : "30,26,22"},0.1)`; g.fillRect(x + 1, y, 22, 13); g.fillStyle = "rgba(20,18,16,0.3)"; g.fillRect(x, y, 1.5, 13); } }
}));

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
const hill = (b: Batch, m: THREE.Material, x: number, z: number, r: number, h: number, seed: number) => {
  const g = new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) { const y = pos.getY(k); pos.setY(k, (y / r) * h * (1 + 0.15 * Math.sin(pos.getX(k) * 0.3 + seed) * (y / r))); }
  g.computeVertexNormals(); b.add(g.translate(x, 0, z), m);
};


/** a one- or two-storey suburban house: painted siding, a shingled gable roof, white-trimmed windows, a front door
 *  and a little porch step; its front faces local +z */
const house = (b: Batch, x: number, z: number, w: number, d: number, h: number, yaw: number, k: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const cols = ["#f2e6b8", "#bcd4e6", "#f4f2ec", "#c8d8b8", "#e8c8b0", "#d8d0e8"];
  const wall = lam("siding" + (k % 6), () => ({ map: sidingTex("siding" + (k % 6), cols[k % 6]) }));
  b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 2.5), wall, m);
  const roofG = new THREE.BufferGeometry(), rh = 0.42 * d;
  const P = [-w / 2 - 0.4, h, -d / 2 - 0.4, w / 2 + 0.4, h, -d / 2 - 0.4, w / 2 + 0.4, h + rh, 0, -w / 2 - 0.4, h, -d / 2 - 0.4, w / 2 + 0.4, h + rh, 0, -w / 2 - 0.4, h + rh, 0,
    -w / 2 - 0.4, h, d / 2 + 0.4, -w / 2 - 0.4, h + rh, 0, w / 2 + 0.4, h + rh, 0, -w / 2 - 0.4, h, d / 2 + 0.4, w / 2 + 0.4, h + rh, 0, w / 2 + 0.4, h, d / 2 + 0.4];
  roofG.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); roofG.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w, 0, w, 2, 0, 0, w, 2, 0, 2, 0, 0, 0, 2, w, 2, 0, 0, w, 2, w, 0].map((v) => v * 0.5), 2)); roofG.computeVertexNormals();
  const rc = ["#5a5e66", "#7a4a3a", "#4a4a50"][k % 3];
  b.add(roofG, lam("roofSh" + (k % 3), () => ({ map: shingleRoofTex("roofSh" + (k % 3), rc), side: THREE.DoubleSide })), m);
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([s * w / 2, h, -d / 2, s * w / 2, h, d / 2, s * w / 2, h + rh, 0], 3)); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.6], 2)); b.add(g, wall, m); }
  const glass = lam("houseGlass", () => ({ color: "#5a7088" })), trim = lam("trimWhite", () => ({ color: "#fbfaf6" })), doorM = lam("door" + (k % 3), () => ({ color: ["#a83a32", "#2a4a6a", "#3a5a3a"][k % 3] }));
  const n = Math.max(2, Math.floor(w / 2.4));
  for (let i = 0; i < n; i++) for (const yy of h > 4 ? [0.9, 3.4] : [0.9]) {
    const wx = -w / 2 + (i + 0.5) * (w / n);
    if (yy === 0.9 && i === Math.floor(n / 2)) {
      b.add(boxGeo(V(wx - 0.55, 0, d / 2), V(wx + 0.55, 2.2, d / 2 + 0.04)), trim, m); b.add(boxGeo(V(wx - 0.45, 0, d / 2), V(wx + 0.45, 2.1, d / 2 + 0.07)), doorM, m);
      b.add(boxGeo(V(wx - 0.9, 0, d / 2), V(wx + 0.9, 0.18, d / 2 + 0.9)), lam("porchStep", () => ({ color: "#c8c2b6" })), m); continue;
    }
    b.add(boxGeo(V(wx - 0.62, yy - 0.08, d / 2), V(wx + 0.62, yy + 1.38, d / 2 + 0.04)), trim, m);
    b.add(boxGeo(V(wx - 0.52, yy, d / 2), V(wx + 0.52, yy + 1.3, d / 2 + 0.06)), glass, m);
    b.add(boxGeo(V(wx - 0.03, yy, d / 2), V(wx + 0.03, yy + 1.3, d / 2 + 0.08)), trim, m);
  }
};
/** a deciduous street tree: trunk and a few overlapping round crowns */
const tree = (b: Batch, x: number, z: number, s: number, k: number) => {
  b.add(rod([x, 0, z], [x + 0.05, 2.4 * s, z], 0.16 * s, 0.1 * s), lam("treeTrunk", () => ({ color: "#6a4a32" })));
  for (let j = 0; j < 4; j++) b.add(new THREE.IcosahedronGeometry((1.2 + 0.3 * (j % 2)) * s, 1).translate(x + (j - 1.5) * 0.7 * s, (3.1 + (j % 2) * 0.6) * s, z + ((j % 3) - 1) * 0.5 * s), lam("crown" + ((k + j) % 2), () => ({ color: (k + j) % 2 ? "#5a9a3a" : "#78b448" })));
};
/** the old sidewalk between x0 and x1: 1.5 m panels with a groove between them (a narrow dark gap) */
const oldPanels = (b: Batch, m: THREE.Material, gm: THREE.Material, x0: number, x1: number, z0 = 0) => {
  for (let x = x0; x < x1 - 1e-6; x += PANEL) {
    const xb = Math.min(x1, x + PANEL);
    b.add(boxGeo(V(x + 0.011, 0, z0), V(xb - 0.011, Y_S, z0 + SW), 1.5), m);
    b.add(boxGeo(V(x - 0.012, 0, z0), V(x + 0.012, Y_S - 0.028, z0 + SW)), gm);
  }
};
/** the wheelbarrow, built round its wheel axle (origin on the ground under the axle), the tray behind it toward +x */
const wheelbarrow = () => {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  const paint = lam("barrowGreen", () => ({ color: "#2f8a4a" })), steel = lam("barrowSteel", () => ({ color: "#5a5e66" })), tyre = lam("tyre", () => ({ color: "#1e1e22" }));
  const s = new THREE.Shape([new THREE.Vector2(0.12, 0.3), new THREE.Vector2(0.62, 0.3), new THREE.Vector2(0.86, 0.64), new THREE.Vector2(-0.22, 0.64)]);
  add(new THREE.ExtrudeGeometry(s, { depth: 0.64, bevelEnabled: false }).translate(0, 0, -0.32), paint);
  // the load of grey concrete heaped in the tray
  const heap = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.0, 0.22, 0.6).translate(0.32, 0.63, 0);
  g.userData.heap = add(heap, lam("wetConcrete", () => ({ map: concreteTex("wetConcrete", "#8c8a86", false, 0.15) })));
  add(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 20).rotateX(Math.PI / 2).translate(0, 0.19, 0), tyre);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12).rotateX(Math.PI / 2).translate(0, 0.19, 0), steel);
  for (const z of [-0.2, 0.2]) {
    add(rod([0, 0.19, z * 0.6], [1.5, 0.6, z * 1.4], 0.022), steel);
    add(rod([1.32, 0.56, z * 1.35], [1.55, 0.62, z * 1.42], 0.035), tyre);
    add(rod([0.62, 0.32, z * 1.0], [0.68, 0.0, z * 1.1], 0.02), steel);
  }
  return g;
};
/** the boss's pickup (white, no badges), its front toward -x, wheels on the ground at y 0 */
const pickup = () => {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  const body = lam("truckWhite", () => ({ color: "#eef0f2" })), glass = lam("truckGlass", () => ({ color: "#3a4a5c" })), black = lam("tyre", () => ({ color: "#1e1e22" })), grey = lam("truckGrey", () => ({ color: "#8a9098" }));
  add(boxGeo(V(-2.7, 0.45, -0.95), V(2.7, 1.1, 0.95)), body);
  add(boxGeo(V(-1.35, 1.1, -0.9), V(0.55, 1.85, 0.9)), body);
  add(boxGeo(V(-1.3, 1.18, -0.92), V(0.5, 1.75, 0.92)), glass);
  add(boxGeo(V(-1.38, 1.18, -0.85), V(-1.32, 1.75, 0.85)), glass);
  for (const z of [-0.95, 0.95]) add(boxGeo(V(0.6, 1.1, z - 0.05), V(2.7, 1.45, z + 0.05)), body);
  add(boxGeo(V(2.65, 1.1, -0.95), V(2.72, 1.45, 0.95)), body);
  add(boxGeo(V(-2.78, 0.4, -0.95), V(-2.68, 0.62, 0.95)), grey); add(boxGeo(V(2.68, 0.4, -0.95), V(2.78, 0.62, 0.95)), grey);
  for (const z of [-0.7, 0.7]) add(boxGeo(V(-2.72, 0.8, z - 0.18), V(-2.69, 0.98, z + 0.18)), lam("headlamp", () => ({ color: "#fff6d8" })));
  for (const x of [-1.75, 1.75]) for (const z of [-0.92, 0.92]) { add(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 22).rotateX(Math.PI / 2).translate(x, 0.4, z), black); add(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 14).rotateX(Math.PI / 2).translate(x, 0.4, z), grey); }
  return g;
};
/** an orange traffic cone */
const cone = (b: Batch, x: number, z: number) => {
  b.add(boxGeo(V(x - 0.2, 0, z - 0.2), V(x + 0.2, 0.04, z + 0.2)), lam("coneOrange", () => ({ color: "#f46a1e" })));
  b.add(new THREE.ConeGeometry(0.15, 0.62, 18).translate(x, 0.35, z), lam("coneOrange", () => ({ color: "#f46a1e" })));
  b.add(new THREE.CylinderGeometry(0.085, 0.11, 0.12, 18, 1, true).translate(x, 0.36, z), lam("coneBand", () => ({ color: "#f8f8f4" })));
};
/** the sun per shot: degrees from the camera's forward axis (0 = backlight, 180 = behind the camera), and elevation */
const SUN_AZ: Record<number, number> = {};
const SUN_EL: Record<number, number> = {};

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
  private clouds: THREE.Mesh[] = [];
  // site A
  private formsA = new THREE.Group(); private gravelA = new THREE.Group(); private pourA: THREE.Mesh; private frontA: THREE.Mesh;
  private wetA = new THREE.Group(); private curedA = new THREE.Group();
  // site B
  private oldB = new THREE.Group(); private freshB = new THREE.Group(); private groovesB: THREE.Mesh[] = [];
  // props
  private barrow: THREE.Group; private stream: THREE.Mesh;
  private tools: { pole: THREE.Mesh; float: THREE.Mesh; groover: THREE.Group }[] = [];
  // the studio
  private labPlain = new THREE.Group(); private labGroove = new THREE.Group(); private labMat: THREE.MeshLambertMaterial;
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
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), nb = new Batch();
    const add = (gr: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; gr.add(me); return me; };
    const oldC = lam("oldConcrete", () => ({ map: concreteTex("oldConcrete", "#c2bdb0", true) })), grooveM = lam("grooveDark", () => ({ color: "#5a5650" }));
    const wetC = lam("wetConcrete", () => ({ map: concreteTex("wetConcrete", "#8c8a86", false, 0.15) })), curedC = lam("curedConcrete", () => ({ map: concreteTex("curedConcrete", "#cdc9be", false, 0.3) }));
    const plank = lam("formPlank", () => ({ map: plankTex() })), stakeM = lam("stake", () => ({ color: "#a87a44" })), gravelM = lam("gravelBase", () => ({ map: gravelTex() }));

    // ================= the street =================
    {
      const grass = lam("lawnGrass", () => ({ map: grassTex() }));
      tiles(nb, grass, -90, 60, -60, 2.25, 6, 0.25);
      tiles(nb, grass, -90, 60, 12.75, 70, 6, 0.25);
      tiles(nb, lam("asphalt", () => ({ map: asphaltTex() })), -90, 60, 2.4, 12.6, 6, 0.2, -0.12);
      // kerbs both sides, the centre line (dashed yellow)
      const kerb = lam("kerb", () => ({ map: concreteTex("kerbC", "#d2cec4", false, 0.25) }));
      nb.add(boxGeo(V(-90, -0.12, 2.25), V(60, 0.04, 2.4), 2), kerb); nb.add(boxGeo(V(-90, -0.12, 12.6), V(60, 0.04, 12.75), 2), kerb);
      for (let x = -88; x < 58; x += 6) nb.add(boxGeo(V(x, -0.118, 7.42), V(x + 3, -0.114, 7.58)), lam("roadLine", () => ({ color: "#f0c430" })));
      // the old sidewalk (sites A and B are cut out of it), and the one across the street
      oldPanels(nb, oldC, grooveM, -90, B_X0); oldPanels(nb, oldC, grooveM, B_X0 + B_L, A_X0); oldPanels(nb, oldC, grooveM, A_X0 + A_L, 60);
      oldPanels(nb, oldC, grooveM, -90, 60, 14.0);
      // houses both sides, hedges, mailboxes, yard trees; street trees, a hydrant, lamp posts
      for (let k = 0; k < 12; k++) { const x = -84 + k * 13 + hh(k, 1) * 2; house(ob, x, k === 7 ? -21 : -14, 10 + hh(k, 2) * 2, 8, k === 7 ? 3.0 : hh(k, 3) < 0.4 ? 5.6 : 3.1, 0, k); }
      for (let k = 0; k < 12; k++) { const x = -80 + k * 13 + hh(k, 5) * 2; house(ob, x, 26, 10 + hh(k, 6) * 2, 8, hh(k, 7) < 0.5 ? 5.6 : 3.1, Math.PI, k + 3); }
      const hedge = lam("hedge", () => ({ color: "#4a8a3a" }));
      for (let k = 0; k < 12; k++) { const x = -84 + k * 13; if (hh(k, 8) < 0.6) nb.add(boxGeo(V(x - 5.5, 0, -6.2), V(x - 1.6, 0.85, -5.6)), hedge); }
      const post = lam("mailPost", () => ({ color: "#f2f0ea" })), box = lam("mailBox", () => ({ color: "#3a3e48" }));
      for (let k = 0; k < 12; k++) { const x = -84 + k * 13 + 3.2; if (k === 4) continue; if (x > B_X0 - 1 && x < B_X0 + B_L + 1) continue; if (x > A_X0 - 1 && x < A_X0 + A_L + 1) continue; ob.add(boxGeo(V(x - 0.05, 0, -0.45), V(x + 0.05, 1.0, -0.35)), post); ob.add(boxGeo(V(x - 0.12, 1.0, -0.62), V(x + 0.12, 1.2, -0.18)), box); }
      for (const [x, z, s] of [[-79, -8, 1.3], [-60, -9, 1.2], [-47, -7.5, 1.4], [-21, -8, 1.3], [-2, -8.5, 1.2], [16, -7.5, 1.35], [34, -8, 1.3], [-66, 20, 1.3], [-36, 21, 1.2], [-9, 20, 1.4], [8, 21, 1.2], [28, 20, 1.3]] as const) tree(ob, x, z, s, Math.round(x));
      for (const x of [-52, -44, -19, -8.2, 21, 31, 41]) tree(ob, x, 1.88, 1.0, Math.round(x));
      for (const x of [-60, -30, 0, 30]) tree(ob, x + 7, 13.4, 1.0, Math.round(x));
      ob.add(new THREE.CylinderGeometry(0.13, 0.15, 0.55, 14).translate(-5.4, 0.27, 1.9), lam("hydrant", () => ({ color: "#d8322a" })));
      ob.add(new THREE.SphereGeometry(0.13, 12, 8).translate(-5.4, 0.55, 1.9), lam("hydrant", () => ({ color: "#d8322a" })));
      for (const x of [-12, 26]) { ob.add(rod([x, 0, 2.0], [x, 5.4, 2.0], 0.07), lam("lampPole", () => ({ color: "#4a4e56" }))); ob.add(rod([x, 5.4, 2.0], [x, 5.5, 3.2], 0.05), lam("lampPole", () => ({ color: "#4a4e56" }))); ob.add(boxGeo(V(x - 0.18, 5.3, 3.0), V(x + 0.18, 5.45, 3.5)), lam("lampHead", () => ({ color: "#dcdcd4" }))); }
      for (let k = 0; k < 14; k++) hill(nb, lam("farField", () => ({ color: "#7aa05a" })), -110 + k * 15, -90 - hh(k, 2) * 20, 18 + hh(k, 3) * 10, 5 + hh(k, 4) * 5, k);
      for (let k = 0; k < 14; k++) hill(nb, lam("farField", () => ({ color: "#7aa05a" })), -110 + k * 15, 100 + hh(k, 5) * 20, 18 + hh(k, 6) * 10, 5 + hh(k, 7) * 5, k + 20);
      // site props: cones at both ends, cement bags and a bucket on the lawn
      cone(ob, A_X0 + 0.45, 2.1); cone(ob, A_X0 + A_L + 2.9, 2.1); cone(ob, B_X0 - 0.6, 2.05); cone(ob, B_X0 + B_L + 1.6, 2.05);
      const bag = lam("cementBag", () => ({ color: "#e6dcc4" })), bagBand = lam("bagBand", () => ({ color: "#8a8478" }));
      for (const [x0, z0] of [[A_X0 + A_L + 0.9, -1.0], [B_X0 - 1.4, -1.0]] as const) for (let k = 0; k < 4; k++) { const x = x0 + (k % 2) * 0.62, y = Math.floor(k / 2) * 0.14, z = z0 + (k === 3 ? 0.08 : 0); ob.add(boxGeo(V(x - 0.3, y, z - 0.22), V(x + 0.3, y + 0.14, z + 0.22)), bag); ob.add(boxGeo(V(x - 0.08, y, z - 0.225), V(x + 0.08, y + 0.141, z + 0.225)), bagBand); }
      ob.add(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 18).translate(A_X0 + A_L + 0.5, 0.18, -0.55), lam("bucket", () => ({ color: "#f2c21b" })));
      ob.add(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 18).translate(B_X0 - 0.5, 0.18, -0.55), lam("bucket", () => ({ color: "#f2c21b" })));
      // the boss's pickup at the kerb
      const pk = pickup(); pk.position.set(TRUCK[0], -0.12, TRUCK[2]); R.add(pk);
    }

    // ================= site A: forms, gravel, the pour =================
    {
      const formsAt = (g: THREE.Group, x0: number, L: number) => {
        for (const [z0, z1] of [[-0.045, 0], [SW, SW + 0.045]]) add(g, boxGeo(V(x0 - 0.02, 0, z0), V(x0 + L + 0.02, 0.14, z1), 1.0), plank);
        for (let x = x0 + 0.4; x < x0 + L; x += 1.2) for (const z of [-0.09, SW + 0.09]) add(g, boxGeo(V(x - 0.025, 0, z - 0.025), V(x + 0.025, 0.24, z + 0.025)), stakeM);
      };
      formsAt(this.formsA, A_X0, A_L);
      add(this.gravelA, boxGeo(V(A_X0, 0, 0), V(A_X0 + A_L, 0.02, SW), 1.5), gravelM);
      this.pourA = new THREE.Mesh(boxGeo(V(0, 0, 0), V(1, Y_S - 0.004, SW), 0), wetC); this.pourA.castShadow = this.pourA.receiveShadow = true;
      // the wet front of the pour: a rounded lip across the slab
      this.frontA = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, SW - 0.02, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.95, 1).translate(0, 0, SW / 2), wetC);
      this.frontA.castShadow = this.frontA.receiveShadow = true;
      add(this.wetA, boxGeo(V(A_X0, 0, 0), V(A_X0 + A_L, Y_S - 0.004, SW), 1.5), wetC);
      add(this.curedA, boxGeo(V(A_X0 + 0.006, 0, 0), V(A_X0 + A_L - 0.006, Y_S, SW), 1.5), curedC);
      for (const g of [this.formsA, this.gravelA, this.wetA, this.curedA]) R.add(g);
      R.add(this.pourA, this.frontA);
      // site B: old panels (before), or forms + gravel + the fresh slab and its joints being cut
      const ob2 = new Batch(); oldPanels(ob2, oldC, grooveM, B_X0, B_X0 + B_L); ob2.build(this.oldB); R.add(this.oldB);
      formsAt(this.freshB, B_X0, B_L);
      add(this.freshB, boxGeo(V(B_X0, 0, 0), V(B_X0 + B_L, Y_S - 0.004, SW), 1.5), wetC);
      for (const x of B_JOINTS) { const m = add(this.freshB, boxGeo(V(-0.013, Y_S - 0.03, -SW + 0.02), V(0.013, Y_S + 0.0015, -0.02)), lam("grooveFresh", () => ({ color: "#4e4c48" }))); m.position.set(x, 0, SW); this.groovesB.push(m); }
      R.add(this.freshB);
      // the wheelbarrow and the concrete pouring from it
      this.barrow = wheelbarrow(); R.add(this.barrow);
      // the long tools (bull float / walking groover): a pole and a head, posed each frame from Stage.tools
      for (let k = 0; k < 2; k++) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 10).translate(0, 0.5, 0), lam("toolAlu", () => ({ color: "#c4c8d0" }))); pole.castShadow = true;
        const float = new THREE.Mesh(boxGeo(V(-0.6, 0, -0.11), V(0.6, 0.018, 0.11)), lam("toolMag", () => ({ color: "#9aa2ae" }))); float.castShadow = true;
        const groover = new THREE.Group();
        const gs = new THREE.Mesh(boxGeo(V(-0.07, 0, -0.16), V(0.07, 0.03, 0.16)), lam("toolSteel", () => ({ color: "#7a828e" }))); gs.castShadow = true; groover.add(gs);
        groover.add(new THREE.Mesh(boxGeo(V(-0.01, -0.02, -0.12), V(0.01, 0.0, 0.12)), lam("toolSteel", () => ({ color: "#7a828e" }))));
        R.add(pole, float, groover); this.tools.push({ pole, float, groover });
      }
      this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 12).translate(0, 0.5, 0), wetC); this.stream.castShadow = true; R.add(this.stream);
    }

    // ================= the studio: the cutaway of the slab =================
    {
      const [lx, , lz] = LAB;
      nb.add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(lx, 0, lz), lam("labFloor", () => ({ color: "#9aa8c0" })));
      nb.add(new THREE.PlaneGeometry(40, 16).translate(lx, 8, lz - 4.5), lam("labWall", () => ({ color: "#8494b4" })));
      const st = sectionTex(); st.repeat.set(0.25, 0.33);
      this.labMat = lam("labConcrete", () => ({ map: st })) as THREE.MeshLambertMaterial;
      const cutC = lam("labConcreteG", () => ({ map: sectionTex() }));
      // the plain slab: a block 2.4 long, 0.4 thick (drawn thick to read), 0.9 deep
      add(this.labPlain, boxGeo(V(-0.6, 0.95, -0.45), V(0.6, 1.35, 0.45), 0), this.labMat);
      this.labPlain.position.set(lx, 0, lz);
      // the grooved slab: the same block with a V groove a quarter of the way down, across the top at the middle
      const sh2 = new THREE.Shape([new THREE.Vector2(-0.6, 0.95), new THREE.Vector2(0.6, 0.95), new THREE.Vector2(0.6, 1.35), new THREE.Vector2(0.07, 1.35), new THREE.Vector2(0.012, 1.25), new THREE.Vector2(-0.012, 1.25), new THREE.Vector2(-0.07, 1.35), new THREE.Vector2(-0.6, 1.35)]);
      const eg = new THREE.ExtrudeGeometry(sh2, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.45);
      const uv = eg.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + 0.6) / 1.2, (uv.getY(k) - 0.95) / 0.4);
      add(this.labGroove, eg, cutC);
      this.labGroove.position.set(lx, 0, lz);
      // under both: the gravel base and the soil
      const gb = lam("labGravel", () => { const t = gravelTex().clone(); t.repeat.set(1, 0.3); t.needsUpdate = true; return { map: t }; });
      const sl = lam("labSoil", () => ({ map: soilTex() }));
      nb.add(boxGeo(V(lx - 0.6, 0.7, lz - 0.45), V(lx + 0.6, 0.95, lz + 0.45), 0), gb);
      nb.add(boxGeo(V(lx - 0.6, 0.25, lz - 0.45), V(lx + 0.6, 0.7, lz + 0.45), 0), sl);
      R.add(this.labPlain, this.labGroove);
    }
    ob.build(R); nb.build(R, false);
    void T1; void FPS; void T0; void clamp01;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    // the last shot lands on the opening frame: light it like shot 1 so the loop matches
    if (id === SHOTS.length) { id = 1; f0 = 0; }
    const [sa, sb] = segAt(id, f0), ck = id * 100000 + sa;
    let v = this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = Math.max(sa, -200); f < Math.min(sb, sa + 400); f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_AZ[id] ?? 135), el = THREE.MathUtils.degToRad(Math.max(L.el, SUN_EL[id] ?? 50));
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
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], an = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * 0.004, d = 1500 + (i % 3) * 250, w = 900 + (i % 4) * 300;
      m.position.set(cam.position.x + Math.cos(an) * d, 420 + (i % 4) * 110, cam.position.z + Math.sin(an) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    untone(L.fog, this.fog.color);
    this.fog.near = s.light === "night" ? 30 : 60; this.fog.far = s.light === "night" ? 220 : 420;
    scene.fog = this.fog; scene.background = null;

    // ---- the sites in this shot ----
    const S = siteAt(id, t), lab = isLab(id);
    this.formsA.visible = S.a === "forms" || S.a === "pour" || S.a === "wet";
    this.gravelA.visible = S.a === "forms" || S.a === "pour";
    const fill = S.a === "pour" ? S.fill : 0;
    this.pourA.visible = this.frontA.visible = fill > 0;
    this.pourA.position.set(A_X0, 0, 0); this.pourA.scale.set(A_L * fill, 1, 1);
    this.frontA.position.set(pourFront(fill), Y_S - 0.1, 0);
    this.wetA.visible = S.a === "wet"; this.curedA.visible = S.a === "cured";
    this.oldB.visible = S.b === "old"; this.freshB.visible = S.b === "fresh";
    this.groovesB.forEach((m, i) => { const k = clamp01(S.grooves - i); m.visible = k > 0.001; m.scale.set(1, 1, Math.max(0.001, k)); });
    // the wheelbarrow: tipped at the pour front in shot 3, else parked on the grass strip past site A (it is off-site next week)
    const pour = id === 3, tip = pour ? 0.62 : 0;
    if (pour) this.barrow.position.set(pourFront(fill) + 0.42, 0, SW / 2); else this.barrow.position.set(A_X0 + A_L + 2.1, 0, 1.92);
    this.barrow.rotation.set(0, 0, tip); this.barrow.visible = id <= 23;
    (this.barrow.userData.heap as THREE.Mesh).visible = pour;
    this.stream.visible = pour;
    if (pour) {
      const lipX = -0.24, lipY = 0.62 - 0.19, c2 = Math.cos(tip), s2 = Math.sin(tip);
      const ax = this.barrow.position.x + lipX * c2 - lipY * s2, ay = 0.19 + lipX * s2 + lipY * c2;
      const bx = pourFront(fill) + 0.05, by = Y_S - 0.02, len = Math.hypot(ax - bx, ay - by);
      this.stream.position.set(bx, by, SW / 2); this.stream.scale.set(1, len, 1);
      this.stream.quaternion.setFromUnitVectors(V(0, 1, 0), V(ax - bx, ay - by, 0).normalize());
    }
    // the studio block
    const LS = labAt(id, t);
    this.labPlain.visible = lab && !LS.groove; this.labGroove.visible = lab && LS.groove;
    this.labPlain.scale.set(LS.sx, 1, 1);
    const hot = Math.max(0, LS.heat), cold = Math.max(0, -LS.heat), wet = 1 - 0.32 * LS.wet;
    this.labMat.color.setRGB(wet * (1 + 0.35 * hot - 0.22 * cold), wet * (1 - 0.1 * hot - 0.04 * cold), wet * (1 - 0.32 * hot + 0.3 * cold));
    this.clouds.forEach((m) => (m.visible = !lab));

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
    this.tools.forEach((tl, i) => {
      const tp = st.tools?.[i];
      tl.pole.visible = !!tp; tl.float.visible = tp?.kind === "float"; tl.groover.visible = tp?.kind === "groover";
      if (!tp) return;
      const A = V(...tp.a), Bv = V(...tp.b), d = A.clone().sub(Bv), len = d.length();
      tl.pole.position.copy(Bv); tl.pole.scale.set(1, len + 0.18, 1); tl.pole.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      const yaw = Math.atan2(d.x, d.z);
      tl.float.position.copy(Bv); tl.float.rotation.set(0, yaw, 0);
      tl.groover.position.copy(Bv); tl.groover.rotation.set(0, yaw, 0);
    });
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
