// The whole place as one three.js scene, every set far from the others.
// The line: a single standard-gauge track running along x through open country: the ballast bed (a crown of crushed
// grey stone with sloping shoulders), wooden ties every 0.6 m sunk in it, steel rails on tie plates with spikes,
// telegraph poles, fields, hedges, hills. Near the crew the bed is real 3D stones (sharp, broken, each one different);
// the rock pile beside the line, more piles and crews down the line, a tool shed. The rails near the camera bend (the
// summer push). A diesel locomotive with covered hoppers runs the line.
// Elsewhere: the cutaway (the line's near end cut open: tie, rails, packed sharp stones, subballast, soil) and the
// three test beds of the payoff (round pebbles, a concrete slab, sharp ballast).
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V, lam, Kit, setSight, quad } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, alias, T0, T1,
  CUT_DEEP, RAIL_Z, BED_Y, BED_TOP_HW, BED_HW, TIE_Y, RAIL_Y, TIE_DX, TIE_HL, PILE, PILE_R, PILE_H, CUT, BEDS,
  heatAt, kinkAt, trainX, slideAt, crackAt,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
/** crushed ballast seen from a few metres: packed angular grey stones, dark gaps (one tile = 1 m) */
const ballastTex = () => { const t = ctex("ballast", 1024, 1024, (g, r) => {
  g.fillStyle = "#56585d"; g.fillRect(0, 0, 1024, 1024);
  const cols = ["#8d9096", "#a2a5aa", "#7a7d83", "#9a958c", "#b4b6ba", "#6f7278"];
  for (let i = 0; i < 4200; i++) {
    const cx = r() * 1024, cy = r() * 1024, R = 9 + r() * 13, n = 5 + Math.floor(r() * 3), a0 = r() * 6.3;
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath();
    for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.283, rr = R * (0.6 + r() * 0.5); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.85; k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.moveTo(cx - R * 0.5, cy - R * 0.3); g.lineTo(cx + R * 0.2, cy - R * 0.55); g.lineTo(cx, cy); g.closePath(); g.fill();
  }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** weathered creosoted tie wood: dark brown grain, checks */
const tieTex = () => ctex("tieWood", 512, 128, (g, r) => {
  g.fillStyle = "#4a3324"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "30,20,14" : "110,84,62"},${(0.25 + r() * 0.3).toFixed(2)})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 128; g.moveTo(0, y); for (let x = 0; x <= 512; x += 64) g.lineTo(x, y + (r() - 0.5) * 6); g.stroke(); }
  for (let i = 0; i < 8; i++) { g.strokeStyle = "rgba(20,12,8,0.7)"; g.lineWidth = 2; g.beginPath(); const x = r() * 512, y = r() * 128; g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 8); g.stroke(); }
});
/** the same field burnt dry in July */
const dryTex = () => { const t = ctex("fieldDry", 1024, 1024, (g, r) => {
  g.fillStyle = "#b8a660"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "214,196,120" : "140,130,70"},${(0.12 + r() * 0.15).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 30 + r() * 80, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,110,56" : "226,210,140"},${(0.2 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const fieldTex = () => { const t = ctex("field", 1024, 1024, (g, r) => {
  g.fillStyle = "#74a04c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "160,196,92" : "80,126,56"},${(0.1 + r() * 0.15).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 30 + r() * 80, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "62,104,38" : "178,206,118"},${(0.2 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** the cut face of the ground: subballast band, brown subgrade with strata, pebbles and roots */
const soilTex = () => ctex("soilFace", 1024, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#7a5a3c"); gr.addColorStop(0.5, "#634630"); gr.addColorStop(1, "#4a3424");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let y = 40; y < 1024; y += 60 + r() * 80) { g.fillStyle = `rgba(${r() < 0.5 ? "40,26,16" : "150,116,80"},0.18)`; g.fillRect(0, y, 1024, 10 + r() * 24); }
  for (let i = 0; i < 900; i++) { const s = 2 + r() * 7; g.fillStyle = `rgba(${r() < 0.5 ? "60,44,30" : "170,150,120"},${(0.35 + r() * 0.4).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = "rgba(40,28,18,0.55)"; g.lineWidth = 2 + r() * 2; g.beginPath(); let x = r() * 1024, y = r() * 200; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
});
const subTex = () => { const t = ctex("subballast", 512, 256, (g, r) => {
  g.fillStyle = "#a89478"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,104,84" : "210,196,170"},${(0.3 + r() * 0.4).toFixed(2)})`; g.fillRect(r() * 512, r() * 256, 1.5 + r() * 3, 1.5 + r() * 2.5); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#9c9a95"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,118,112" : "220,218,212"},${(0.15 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(90,88,84,0.25)"; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 4, 0, 7); g.fill(); }
});
const dirtTex = () => { const t = ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#9c8466"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "110,92,70" : "196,178,150"},${(0.2 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 2, 2 + r() * 2); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const shedTex = () => ctex("shedBoards", 512, 512, (g, r) => {
  g.fillStyle = "#8a3a2a"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(40,16,10,0.5)"; g.fillRect(x, 0, 3, 512); g.fillStyle = `rgba(255,220,200,${(0.04 + r() * 0.06).toFixed(2)})`; g.fillRect(x + 5, 0, 8, 512); }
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
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** the ballast bed from x0 to x1: crown at BED_Y (|z| < BED_TOP_HW), shoulders down to the ground at |z| = BED_HW
 *  (UVs in metres) */
const bedGeo = (x0: number, x1: number, y0 = 0) => {
  const g = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [];
  const zs = [-BED_HW, -BED_TOP_HW, BED_TOP_HW, BED_HW], ys = [y0, BED_Y, BED_Y, y0];
  for (let k = 0; k < 3; k++) {
    const za = zs[k], zb = zs[k + 1], ya = ys[k], yb = ys[k + 1];
    P.push(x0, ya, za, x0, yb, zb, x1, yb, zb, x0, ya, za, x1, yb, zb, x1, ya, za);
    U.push(0, za, 0, zb, x1 - x0, zb, 0, za, x1 - x0, zb, x1 - x0, za);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  return g;
};
/** the bed's surface height at z (crown, shoulders) */
const bedY = (z: number) => { const a = Math.abs(z); return a < BED_TOP_HW ? BED_Y : a < BED_HW ? BED_Y * (1 - (a - BED_TOP_HW) / (BED_HW - BED_TOP_HW)) : 0; };
/** one rail's cross-section (flat-bottom: foot, web, head), as a list of boxes (z offsets from the rail centre) */
const RAIL_PARTS: [number, number, number, number][] = [[-0.075, 0.075, 0, 0.018], [-0.0095, 0.0095, 0.018, 0.13], [-0.036, 0.036, 0.13, 0.172]];
const RAIL_BASE = RAIL_Y - 0.172;
/** a rail profile extruded along x from x0 to x1 in n segments (positions get the kink offset in update) */
const railGeo = (x0: number, x1: number, n: number, zc: number) => {
  const g = new THREE.BufferGeometry(), P: number[] = [];
  for (const [za, zb, ya, yb] of RAIL_PARTS) {
    const y0 = RAIL_BASE + ya, y1 = RAIL_BASE + yb, z0 = zc + za, z1 = zc + zb;
    for (let i = 0; i < n; i++) {
      const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n;
      // top, two sides, bottom
      P.push(xa, y1, z0, xa, y1, z1, xb, y1, z1, xa, y1, z0, xb, y1, z1, xb, y1, z0);
      P.push(xa, y0, z1, xb, y0, z1, xb, y1, z1, xa, y0, z1, xb, y1, z1, xa, y1, z1);
      P.push(xa, y0, z0, xa, y1, z0, xb, y1, z0, xa, y0, z0, xb, y1, z0, xb, y0, z0);
    }
    // the cut ends
    for (const [xe, s] of [[x0, -1], [x1, 1]] as const) { if (s > 0) P.push(xe, y0, z0, xe, y1, z0, xe, y1, z1, xe, y0, z0, xe, y1, z1, xe, y0, z1); else P.push(xe, y0, z0, xe, y0, z1, xe, y1, z1, xe, y0, z0, xe, y1, z1, xe, y1, z0); }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  return g;
};
/** sharp broken stone variants: an icosahedron with its corners pushed in and out, squashed, flat faces */
const STONES: THREE.BufferGeometry[] = [];
const stoneVariants = () => {
  if (STONES.length) return STONES;
  for (let s = 0; s < 28; s++) {
    let g: THREE.BufferGeometry = s % 3 === 2 ? new THREE.DodecahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0);
    g.deleteAttribute("normal"); g.deleteAttribute("uv");
    g = mergeVertices(g);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const f = 0.62 + hh(s * 31 + k, 3) * 0.6; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); }
    // a broken face: flatten one side
    const cut = 0.45 + hh(s, 5) * 0.3, ax = s % 3;
    for (let k = 0; k < p.count; k++) { const v = [p.getX(k), p.getY(k), p.getZ(k)]; if (v[ax] > cut) { v[ax] = cut; p.setXYZ(k, v[0], v[1], v[2]); } }
    g = g.toNonIndexed(); g.computeVertexNormals();
    g.scale(1, 0.62 + hh(s, 7) * 0.25, 0.8 + hh(s, 8) * 0.3);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    STONES.push(g);
  }
  return STONES;
};
const STONE_COLS = ["#8f9298", "#a6a9ae", "#787b81", "#9c978e", "#b6b8bc", "#6c6f75"];
const stoneMat = (k: number) => lam("stone" + k, () => ({ color: STONE_COLS[k % STONE_COLS.length] }));
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();
/** add one stone (variant from seed i) of radius r at x,y,z, randomly turned */
const addStone = (b: Batch, i: number, x: number, y: number, z: number, r: number) => {
  const vs = stoneVariants();
  e4.set(hh(i, 11) * 6.3, hh(i, 12) * 6.3, hh(i, 13) * 6.3); q4.setFromEuler(e4);
  m4.compose(V(x, y, z), q4, V(r, r, r));
  b.add(vs[Math.floor(hh(i, 14) * vs.length) % vs.length], stoneMat(Math.floor(hh(i, 15) * 6)), m4);
};

// ---------------- the train ----------------
/** a diesel road locomotive (cab at the front, long hood behind) and covered hoppers; nose at local x = 0, running +x */
const buildTrain = (g: THREE.Group) => {
  const b = new Batch();
  const body = lam("locoBlue", () => ({ color: "#1f3a6a" })), stripe = lam("locoYellow", () => ({ color: "#f2c21b" })), dark = lam("locoDark", () => ({ color: "#2a2c30" }));
  const grey = lam("hopperGrey", () => ({ color: "#a9adb2" })), win = lam("locoWin", () => ({ color: "#1a2430" })), rail = lam("handrail", () => ({ color: "#e8e8e8" }));
  const wheel = lam("wheelSteel", () => ({ color: "#3a3c40" }));
  const truck = (xc: number) => {
    b.add(boxGeo(V(xc - 2.0, 0.55, -1.15), V(xc + 2.0, 1.05, 1.15)), dark);
    for (const dx of [-1.6, 0, 1.6]) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 18).rotateX(Math.PI / 2).translate(xc + dx, RAIL_Y + 0.5, s * (RAIL_Z - 0.02)), wheel);
  };
  // the locomotive: 21 m
  const L0 = -21;
  b.add(boxGeo(V(L0, 1.05, -1.55), V(0, 1.45, 1.55)), dark);                       // the frame / walkway
  b.add(boxGeo(V(L0 + 0.4, 1.45, -1.25), V(-5.2, 3.9, 1.25)), body);              // the long hood
  b.add(boxGeo(V(L0 + 0.4, 3.0, -1.27), V(-5.2, 3.25, 1.27)), stripe);
  b.add(boxGeo(V(-5.2, 1.45, -1.5), V(-1.6, 4.5, 1.5)), body);                     // the cab
  b.add(boxGeo(V(-5.25, 4.45, -1.55), V(-1.55, 4.65, 1.55)), dark);                // its roof
  b.add(boxGeo(V(-1.6, 1.45, -1.2), V(-0.1, 3.3, 1.2)), body);                     // the short hood (nose)
  b.add(boxGeo(V(-1.62, 2.4, -1.22), V(-0.08, 2.7, 1.22)), stripe);
  b.add(boxGeo(V(-0.12, 1.0, -1.55), V(0.05, 1.45, 1.55)), stripe);               // the pilot (plough) edge
  b.add(boxGeo(V(-1.58, 3.55, -1.3), V(-1.5, 4.25, 1.3)), win);                    // windscreen
  for (const s of [-1, 1]) b.add(boxGeo(V(-4.6, 3.5, s * 1.5 - 0.02), V(-2.2, 4.2, s * 1.5 + 0.02)), win); // side windows
  b.add(boxGeo(V(-17, 0.6, -1.0), V(-9, 1.05, 1.0)), dark);                         // fuel tank
  for (const s of [-1, 1]) { b.add(rod([L0, 2.4, s * 1.5], [-5.2, 2.4, s * 1.5], 0.035), rail); for (let x = L0; x < -5; x += 2.6) b.add(rod([x, 1.45, s * 1.5], [x, 2.4, s * 1.5], 0.03), rail); }
  b.add(boxGeo(V(-14, 3.9, -0.5), V(-11, 4.25, 0.5)), dark);                       // the exhaust stack housing
  truck(-3.6); truck(-17.4);
  // covered hoppers: 15.5 m each, 0.8 m gaps
  for (let k = 0; k < 7; k++) {
    const x1 = L0 - 0.8 - k * 16.3, x0 = x1 - 15.5;
    b.add(boxGeo(V(x0, 1.0, -0.4), V(x1, 1.3, 0.4)), dark);
    b.add(boxGeo(V(x0 + 0.3, 1.3, -1.5), V(x1 - 0.3, 4.1, 1.5)), grey);
    b.add(boxGeo(V(x0 + 0.6, 4.1, -0.5), V(x1 - 0.6, 4.3, 0.5)), lam("hopperHatch", () => ({ color: "#8a8e94" })));
    for (let j = 0; j < 3; j++) { const xc = x0 + 2.5 + j * 5.2; b.add(new THREE.ConeGeometry(1.4, 1.2, 4).rotateY(Math.PI / 4).rotateX(Math.PI).translate(xc, 0.75, 0), grey); }
    for (let r = 0; r < 8; r++) for (const s of [-1, 1]) b.add(boxGeo(V(x0 + 0.5 + r * 1.95, 1.3, s * 1.5 - 0.03), V(x0 + 0.62 + r * 1.95, 4.1, s * 1.5 + 0.03)), lam("hopperRib", () => ({ color: "#949aa0" })));
    for (const xc of [x0 + 2.0, x1 - 2.0]) { b.add(boxGeo(V(xc - 1.3, 0.55, -1.1), V(xc + 1.3, 1.0, 1.1)), dark); for (const dx of [-0.9, 0.9]) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 16).rotateX(Math.PI / 2).translate(xc + dx, RAIL_Y + 0.46, s * (RAIL_Z - 0.02)), wheel); }
  }
  b.build(g);
  // the headlights and ditch lights
  for (const [y, z, r] of [[3.95, 0, 0.16], [1.5, 0.9, 0.12], [1.5, -0.9, 0.12]] as const) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 16).rotateY(Math.PI / 2), glowMat(4, 3.8, 3.2)); m.position.set(y > 3 ? -1.49 : 0.06, y, z); m.layers.set(NOINK); g.add(m); }
};

// ---------------- the world ----------------
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 3: { az: 140, el: 40 }, 16: { az: 120, el: 45 }, 18: { az: 120, el: 45 }, 20: { az: 120, el: 50 }, 21: { az: 120, el: 50 }, 22: { az: 120, el: 50 } };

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
  private rain: THREE.Group = new THREE.Group();
  private train = new THREE.Group();
  private kinkRails: { mesh: THREE.Mesh; base: Float32Array }[] = [];
  private railHot!: THREE.MeshLambertMaterial;
  private grassMat!: THREE.MeshLambertMaterial;
  private slideTie = new THREE.Group(); private pebbles: { m: THREE.Mesh; p: THREE.Vector3; s: number }[] = [];
  private slabL = new THREE.Group(); private slabR = new THREE.Group();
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
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), gb = new Batch(), sb = new Batch();
    const tieM = lam("tie", () => ({ map: tieTex() })), steel = lam("railSteel", () => ({ color: "#6e6a66" })), plate = lam("tiePlate", () => ({ color: "#4a4846" }));
    const bedM = lam("ballastBed", () => ({ map: ballastTex() }));
    this.grassMat = lam("field", () => ({ map: fieldTex() }));
    this.railHot = lam("railNear", () => ({ color: "#6e6a66", emissive: "#000000" }));
    const head = lam("railHead", () => ({ color: "#c8ccd0" }));

    /** a run of track from x0 to x1 (bed, ties, plates, static rails) */
    const track = (b: Batch, x0: number, x1: number, rails = true, plates = true) => {
      b.add(bedGeo(x0, x1), bedM);
      for (let x = Math.ceil(x0 / TIE_DX) * TIE_DX; x <= x1; x += TIE_DX) {
        b.add(boxGeo(V(x - 0.125, TIE_Y - 0.18, -TIE_HL), V(x + 0.125, TIE_Y, TIE_HL)), tieM);
        if (plates) for (const s of [-1, 1]) {
          b.add(boxGeo(V(x - 0.095, TIE_Y, s * RAIL_Z - 0.17), V(x + 0.095, TIE_Y + 0.018, s * RAIL_Z + 0.17)), plate);
          for (const dz of [-0.11, 0.11]) b.add(boxGeo(V(x - 0.012, TIE_Y + 0.018, s * RAIL_Z + dz - 0.012), V(x + 0.012, TIE_Y + 0.05, s * RAIL_Z + dz + 0.012)), plate);
        }
      }
      if (rails) for (const s of [-1, 1]) { b.add(railGeo(x0, x1, 1, s * RAIL_Z), steel); b.add(boxGeo(V(x0, RAIL_Y - 0.004, s * RAIL_Z - 0.03), V(x1, RAIL_Y + 0.002, s * RAIL_Z + 0.03)), head); }
    };

    // ================= the country and the line =================
    {
      gb.add(quadUp(-3000, 3000, -3000, 3000, 600, 600, -0.07), this.grassMat);
      // the line: far parts with plain rails, the crew's stretch with bendable near rails
      track(gb, -2400, -24, true, false); track(gb, 10, 2400, true, false);
      track(ob, -24, 10, false, true);
      for (const s of [-1, 1]) {
        const g = railGeo(-24, 10, 136, s * RAIL_Z);
        const mesh = new THREE.Mesh(g, this.railHot); mesh.castShadow = true; mesh.receiveShadow = true; R.add(mesh);
        this.kinkRails.push({ mesh, base: Float32Array.from(g.attributes.position.array as Float32Array) });
        const hg = new THREE.BoxGeometry(34, 0.006, 0.06, 136, 1, 1).translate(-7, RAIL_Y - 0.001, s * RAIL_Z);
        const hm = new THREE.Mesh(hg, head); R.add(hm);
        this.kinkRails.push({ mesh: hm, base: Float32Array.from(hg.attributes.position.array as Float32Array) });
      }
      // a dirt service track on the far side, cess paths
      // (tiled in 40 m pieces: one 4.8 km triangle pair loses depth precision and flickers under the grass)
      for (let x = -2400; x < 2400; x += 40) {
        gb.add(quadUp(x, x + 40, -6.2, -4.2, 40, 1, 0.02), lam("cess", () => ({ map: dirtTex() })));
        gb.add(quadUp(x, x + 40, 3.0, 6.5, 40, 2, 0.02), lam("cess", () => ({ map: dirtTex() })));
      }
      // telegraph poles and wires along the far side
      const pole = lam("pole", () => ({ color: "#6a4a32" })), wire = lam("wire", () => ({ color: "#2a2a2a" }));
      for (let x = -1600; x <= 1600; x += 42) {
        gb.add(rod([x, 0, -8], [x, 8.5, -8], 0.13, 0.11), pole);
        gb.add(boxGeo(V(x - 0.08, 7.9, -9.1), V(x + 0.08, 8.05, -6.9)), pole);
        for (const dz of [-0.9, -0.3, 0.3, 0.9]) gb.add(rod([x, 8.1, -8 + dz], [x + 42, 8.1, -8 + dz], 0.012), wire);
      }
      // hedgerows, trees, hills
      const leaf = [lam("leaf0", () => ({ color: "#4f8a3a" })), lam("leaf1", () => ({ color: "#6a9e44" })), lam("leaf2", () => ({ color: "#3f7a36" }))];
      for (let k = 0; k < 220; k++) {
        const x = (hh(k, 1) - 0.5) * 2400, side = hh(k, 2) < 0.5 ? -1 : 1, z = side * (26 + hh(k, 3) * 160), s2 = 3 + hh(k, 4) * 4;
        gb.add(rod([x, 0, z], [x, s2 * 0.8, z], 0.25, 0.18), pole);
        gb.add(new THREE.IcosahedronGeometry(s2, 1).scale(1, 0.85, 1).translate(x, s2 * 1.3, z), leaf[k % 3]);
      }
      for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, r2 = 1600 + hh(k, 1) * 700; gb.add(new THREE.SphereGeometry(1, 20, 10).scale(420 + hh(k, 2) * 400, 90 + hh(k, 3) * 160, 300).translate(Math.cos(a) * r2, -30, Math.sin(a) * r2), lam("hill" + (k % 2), () => ({ color: k % 2 ? "#6f9a5a" : "#5d8a55" }))); }
      // the rock pile and its real stones, more piles and crews down the line
      const pileG = new THREE.ConeGeometry(2.7, 2.1, 40, 8).translate(0, 1.05, 0);
      { const p = pileG.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y > 0.05 && y < 2.05) { const f = 1 + (hh(k, 2) - 0.5) * 0.12; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); p.setY(k, y + (hh(k, 4) - 0.5) * 0.08); } } pileG.computeVertexNormals(); }
      const pileUV = pileG.attributes.uv; for (let k = 0; k < pileUV.count; k++) pileUV.setXY(k, pileUV.getX(k) * 6, pileUV.getY(k) * 3);
      const pileM = lam("pileStone", () => ({ map: ballastTex() }));
      ob.add(pileG.clone().scale(PILE_R / 2.7, PILE_H / 2.1, PILE_R / 2.7).translate(PILE[0], 0, PILE[2]), pileM);
      for (let i = 0; i < 4200; i++) {
        // the faces toward the crew (+x, -z) dense; the back sparse
        const a = hh(i, 21) * Math.PI * 2, h = Math.pow(hh(i, 22), 0.85) * (PILE_H - 0.1), rr = PILE_R * (1 - h / PILE_H) + 0.02;
        if ((Math.cos(a) < -0.2 || Math.sin(a) > 0.5) && hh(i, 23) < 0.85) continue;
        addStone(sb, i + 90000, PILE[0] + Math.cos(a) * rr, h + 0.02, PILE[2] + Math.sin(a) * rr, 0.04 + hh(i, 24) * 0.035);
      }
      for (let k = 1; k < 30; k++) { const x = k * 16 + 6 + hh(k, 5) * 4; ob.add(pileG.clone().scale(0.8 + hh(k, 6) * 0.4, 0.8 + hh(k, 7) * 0.3, 0.8).translate(x, 0, 4.6 + hh(k, 8) * 1.5), pileM); }
      for (let k = 1; k < 8; k++) { const x = -k * 44 - hh(k, 9) * 10; ob.add(pileG.clone().scale(0.9, 0.9, 0.9).translate(x, 0, 4.8), pileM); }
      // the 3D stones of the bed near the crew: the near side (+z) dense, the far side lighter; none inside the ties
      const onTie = (x: number) => { const d = ((x % TIE_DX) + TIE_DX) % TIE_DX; return d < 0.14 || d > TIE_DX - 0.14; };
      for (let i = 0; i < 16000; i++) {
        const x = -13 + hh(i, 1) * 17, z = (hh(i, 2) < 0.8 ? 1 : -1) * hh(i, 3) * BED_HW;
        const r = 0.022 + hh(i, 4) * 0.022;
        if (Math.abs(z) < TIE_HL + 0.05 && onTie(x)) continue;
        if (Math.abs(Math.abs(z) - RAIL_Z) < 0.1 && Math.abs(z) < TIE_HL) continue;
        addStone(sb, i, x, bedY(z) + r * 0.25 - 0.005, z, r);
      }
      // the macro patch (shot 8): three packed layers
      for (let i = 0; i < 2400; i++) { const x = -8.6 + hh(i, 31) * 1.4, z = 1.45 + hh(i, 32) * 0.9; const r = 0.022 + hh(i, 34) * 0.02; if (onTie(x) && Math.abs(z) < TIE_HL + 0.05) continue; addStone(sb, i + 50000, x, bedY(z) - 0.01 + hh(i, 33) * 0.02, z, r); }
      // the tool shed and a wheelbarrow by the pile
      const roofM = lam("shedRoof", () => ({ color: "#4a4e56" }));
      ob.add(boxGeo(V(-15, 0, 9.5), V(-11.5, 2.5, 12.5)), lam("shed", () => ({ map: shedTex() })));
      ob.add(new THREE.CylinderGeometry(0.01, 2.6, 1.0, 4, 1).rotateY(Math.PI / 4).scale(1.0, 1, 0.9).translate(-13.25, 3.0, 11), roofM);
      ob.add(boxGeo(V(-12.1, 1.0 - 1.0, 9.48), V(-11.2, 1.9, 9.52)), lam("shedDoor", () => ({ color: "#5a2a1c" })));
      const barrow = lam("barrow", () => ({ color: "#3a7a4a" }));
      ob.add(new THREE.CylinderGeometry(0.42, 0.28, 0.35, 4).rotateY(Math.PI / 4).scale(1.5, 1, 1).translate(3.2, 0.62, 8.4), barrow);
      ob.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16).rotateX(Math.PI / 2).translate(2.35, 0.2, 8.4), lam("tyreBlack", () => ({ color: "#1e1e20" })));
      for (const s of [-1, 1]) ob.add(rod([3.6, 0.45, 8.4 + s * 0.2], [4.4, 0.6, 8.4 + s * 0.26], 0.025), lam("barrowHandle", () => ({ color: "#a8743f" })));
      // a spare shovel stuck in the pile
      ob.add(rod([PILE[0] + 2.6, 0.9, PILE[2] - 1.6], [PILE[0] + 2.8, 2.1, PILE[2] - 1.5], 0.022), lam("shovelHandle", () => ({ color: "#b07a40" })));
    }

    // ================= the train =================
    buildTrain(this.train); R.add(this.train); this.train.position.set(-5000, 0, 0);

    // ================= the cutaway: the line's near end cut open at x = CUT =================
    {
      const [cx] = CUT;
      // the earth under the line, cut flat: subballast band and soil face; the ground and the line running away behind
      // the soil face: everything under the subballast, and the ground on both sides of the bed
      const soilM = lam("soilFace", () => ({ map: soilTex() })), sub0 = CUT_DEEP - 0.32;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(40, 8).rotateY(Math.PI / 2).translate(cx, sub0 - 4, 0), soilM);
      face.receiveShadow = true; R.add(face);
      for (const sg of [-1, 1]) { const w = 20 - (BED_HW + 0.3), strip = new THREE.Mesh(new THREE.PlaneGeometry(w, -sub0).rotateY(Math.PI / 2).translate(cx, sub0 / 2, sg * (BED_HW + 0.3 + w / 2)), soilM); strip.receiveShadow = true; R.add(strip); }
      ob.add(boxGeo(V(cx - 400, -8, -20), V(cx - 0.02, -0.05, 20)), lam("soilBlock", () => ({ color: "#5e4430" })));
      gb.add(quadUp(cx - 1400, cx, -1400, 1400, 280, 280, -0.02), this.grassMat);
      // the subballast (a trapezoid of tan gravel) cut face and the bed above it
      const subM = lam("subballast", () => ({ map: subTex() }));
      const tz = 3.4, bz = 4.0;
      ob.add(quad(V(cx, CUT_DEEP - 0.32, bz), V(cx, CUT_DEEP - 0.32, -bz), V(cx, CUT_DEEP, -tz), V(cx, CUT_DEEP, tz), 4, 1), subM);
      ob.add(bedGeo(cx - 1400, cx - 0.2), bedM);
      for (let x = cx - 0.125 - 0.0; x > cx - 1400; x -= TIE_DX) ob.add(boxGeo(V(x - 0.125, TIE_Y - 0.18, -TIE_HL), V(x + 0.125, TIE_Y, TIE_HL)), tieM);
      for (const s of [-1, 1]) {
        ob.add(railGeo(cx - 1400, cx, 4, s * RAIL_Z), steel);
        ob.add(boxGeo(V(cx - 1400, RAIL_Y - 0.004, s * RAIL_Z - 0.03), V(cx, RAIL_Y + 0.002, s * RAIL_Z + 0.03)), head);
        ob.add(boxGeo(V(cx - 0.22, TIE_Y, s * RAIL_Z - 0.17), V(cx - 0.03, TIE_Y + 0.018, s * RAIL_Z + 0.17)), plate);
      }
      // the bed's own cut face: the dark gaps between the packed stones
      ob.add(quad(V(cx - 0.18, CUT_DEEP, BED_HW + 0.3), V(cx - 0.18, CUT_DEEP, -BED_HW - 0.3), V(cx - 0.18, BED_Y, -BED_TOP_HW), V(cx - 0.18, BED_Y, BED_TOP_HW), 1, 1), lam("gapDark", () => ({ color: "#2a2826" })));
      ob.add(quad(V(cx - 0.17, CUT_DEEP, BED_HW + 0.3), V(cx - 0.17, CUT_DEEP, BED_HW), V(cx - 0.17, 0, BED_HW), V(cx - 0.17, 0, BED_HW + 0.3), 1, 1), lam("gapDark", () => ({ color: "#2a2826" })));
      // the packed stones in the cut slab (two layers), crown and shoulders, around the tie
      let i = 0;
      for (let y = CUT_DEEP + 0.03; y < BED_Y + 0.02; y += 0.075) for (let z = -BED_HW - 0.3; z <= BED_HW + 0.3; z += 0.085) for (const lay of [0, 1]) {
        const zz = z + (Math.floor(y / 0.075) % 2) * 0.042 + (hh(i, 41) - 0.5) * 0.025, yy = y + (hh(i, 42) - 0.5) * 0.02;
        i++;
        if (yy > (yy < 0 ? 0.02 : 0) + bedY(zz) + 0.01 && !(yy < 0 && Math.abs(zz) < BED_HW + 0.3)) continue;
        if (Math.abs(zz) < TIE_HL + 0.03 && yy > TIE_Y - 0.21 && lay === 0) continue;
        addStone(sb, i + 70000, cx - 0.045 - lay * 0.1, yy, zz, 0.046 + hh(i, 43) * 0.014);
      }
    }

    // ================= the three test beds of the payoff =================
    {
      const dirt = lam("bedDirt", () => ({ map: dirtTex() }));
      for (const [bx, , bz] of BEDS) gb.add(quadUp(bx - 6, bx + 6, bz - 6, bz + 6, 6, 6, -0.01), dirt);
      gb.add(quadUp(CUT[0] + 150, BEDS[2][0] + 400, -400, 400, 80, 80, -0.03), this.grassMat);
      const short = (b: Batch, bx: number, y0: number, ties: boolean) => {
        if (ties) for (const dx of [-0.6, 0, 0.6]) b.add(boxGeo(V(bx + dx - 0.125, y0 - 0.18, -TIE_HL), V(bx + dx + 0.125, y0, TIE_HL)), tieM);
        for (const s of [-1, 1]) { b.add(railGeo(bx - 1.1, bx + 1.1, 1, s * RAIL_Z).translate(0, y0 - TIE_Y, 0), steel); b.add(boxGeo(V(bx - 1.1, y0 + RAIL_Y - TIE_Y - 0.004, s * RAIL_Z - 0.03), V(bx + 1.1, y0 + RAIL_Y - TIE_Y + 0.002, s * RAIL_Z + 0.03)), head); }
      };
      // (a) round river pebbles: a smooth bed; the middle tie slides, the pebbles at its end roll away
      {
        const [bx] = BEDS[0];
        const peb = [lam("peb0", () => ({ color: "#b8a68a" })), lam("peb1", () => ({ color: "#9a8e7e" })), lam("peb2", () => ({ color: "#c8bca8" })), lam("peb3", () => ({ color: "#8a8276" }))];
        const pg = new THREE.SphereGeometry(1, 12, 8);
        const tb = new Batch();
        for (const dx of [-0.6, 0.6]) tb.add(boxGeo(V(bx + dx - 0.125, TIE_Y - 0.18, -TIE_HL), V(bx + dx + 0.125, TIE_Y, TIE_HL)), tieM);
        tb.build(R);
        const mid = new Batch(); mid.add(boxGeo(V(-0.125, TIE_Y - 0.18, -TIE_HL), V(0.125, TIE_Y, TIE_HL)), tieM);
        for (const s of [-1, 1]) { mid.add(railGeo(-1.1, 1.1, 1, s * RAIL_Z), steel); mid.add(boxGeo(V(-1.1, RAIL_Y - 0.004, s * RAIL_Z - 0.03), V(1.1, RAIL_Y + 0.002, s * RAIL_Z + 0.03)), head); }
        mid.build(this.slideTie); this.slideTie.position.set(bx, 0, 0); R.add(this.slideTie);
        let k = 0;
        for (let x = -1.3; x <= 1.3; x += 0.1) for (let z = -2.0; z <= 2.0; z += 0.1) {
          k++; const zz = z + (hh(k, 2) - 0.5) * 0.04, xx = x + (hh(k, 1) - 0.5) * 0.04, r = 0.045 + hh(k, 3) * 0.015, y = Math.max(0.03, bedY(zz * 1.45) * 0.9) + r * 0.3;
          const near = Math.abs(xx) < 0.4 && zz > 0.9;
          const m = new THREE.Mesh(pg, peb[k % 4]); m.scale.set(r * 1.25, r * 0.85, r); m.position.set(bx + xx, y, zz); m.castShadow = true; m.receiveShadow = true;
          if (near) { R.add(m); this.pebbles.push({ m, p: m.position.clone(), s: hh(k, 9) }); }
          else { m.updateMatrix(); const g2 = pg.clone().applyMatrix4(m.matrix); g2.deleteAttribute("uv"); g2.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g2.attributes.position.count * 2), 2)); tb.add(g2, peb[k % 4]); }
        }
        tb.build(R);
      }
      // (b) concrete: the ties on a slab that cracks in two
      {
        const [bx] = BEDS[1];
        const conc = lam("concrete", () => ({ map: concreteTex(), color: "#a8a8a8" }));
        short(ob, bx, TIE_Y, true);
        const half = (g: THREE.Group, s: number) => { const b = new Batch(); b.add(boxGeo(V(s < 0 ? -1.3 : 0.3, -0.02, -2.0), V(s < 0 ? 0.3 : 1.3, TIE_Y - 0.18, 2.0)), conc); b.build(g); };
        half(this.slabL, -1); half(this.slabR, 1); this.slabL.position.set(bx, 0, 0); this.slabR.position.set(bx, 0, 0); R.add(this.slabL, this.slabR);
      }
      // (c) sharp ballast, packed
      {
        const [bx] = BEDS[2];
        short(ob, bx, TIE_Y, true);
        ob.add(bedGeo(bx - 1.4, bx + 1.4, 0), bedM);
        for (let i = 0; i < 3200; i++) {
          const x = bx - 1.4 + hh(i, 51) * 2.8, z = (hh(i, 52) - 0.5) * 2 * BED_HW, r = 0.025 + hh(i, 53) * 0.022;
          const d = (((x - bx + 0.6) % 0.6) + 0.6) % 0.6;
          if (Math.abs(z) < TIE_HL + 0.05 && (d < 0.14 || d > 0.46)) continue;
          addStone(sb, i + 80000, x, bedY(z) + r * 0.2 - 0.005, z, r);
        }
      }
    }

    // rain: a crowd of streaks that rides with the camera in the storm shots
    for (let k = 0; k < 220; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.78, 0.86, 1.0), transparent: true, opacity: 0.45, depthWrite: false, fog: false })); m.position.set((hh(k, 1) - 0.5) * 26, (hh(k, 2) - 0.5) * 30, -2 - hh(k, 3) * 24); m.rotation.z = 0.25; m.layers.set(NOINK); this.rain.add(m); }
    R.add(this.rain);

    ob.build(R); gb.build(R); { const g0 = new THREE.Group(); sb.build(g0); g0.traverse((o) => o.layers.set(NOINK)); R.add(g0); }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), timeLapse = id === 4, ck = id * 100000 + sa;
    let v = timeLapse ? undefined : this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = Math.max(sa, -200); f < Math.min(sb, sa + 400); f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    let azd = SUN_SHOT[id]?.az ?? L.az, eld = SUN_SHOT[id]?.el ?? L.el;
    if (timeLapse) { const u = ((f0 / FPS - T0(4)) / (T1(4) - T0(4)) * 3) % 1; azd = -70 + 140 * u; eld = 12 + 50 * Math.sin(Math.PI * u); }
    const az = THREE.MathUtils.degToRad(azd), el = THREE.MathUtils.degToRad(eld);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    void s;
    if (!timeLapse) this.sunCache.set(ck, v);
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
    let Rr = THREE.MathUtils.clamp(dist * 1.2 + 4, 4, 120);
    if (id === 3) Rr = 120;
    if (id === 12 || id === 14 || id === 17) Rr = 60;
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
    this.fog.near = s.light === "storm" ? 30 : s.light === "summer" ? 60 : 120; this.fog.far = s.light === "storm" ? 600 : s.light === "summer" ? 1400 : 2600;
    scene.fog = this.fog; scene.background = null;
    // clouds ride round the camera; they race in the time-lapses
    const rate = id === 4 ? 0.9 : id === 11 ? 0.35 : s.light === "storm" ? 0.03 : 0.004;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * rate, d = 1500 + (i % 3) * 250, w = 900 + (i % 4) * 300;
      m.position.set(cam.position.x + Math.cos(a) * d, 420 + (i % 4) * 110 - (s.light === "storm" ? 160 : 0), cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !(s.light === "summer" && i % 3 !== 0);
    }
    // the grass: fresh in spring, bleached in summer, dark in the storm
    const gmap = s.light === "summer" ? dryTex() : fieldTex();
    if (this.grassMat.map !== gmap) { this.grassMat.map = gmap; this.grassMat.needsUpdate = true; }

    // ---- the near rails: the summer push (both rails bulge sideways round x = -5), the heat glow ----
    const kink = kinkAt(id, t), heat = heatAt(id, t);
    for (const { mesh, base } of this.kinkRails) {
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute, arr = p.array as Float32Array;
      for (let k = 0; k < p.count; k++) { const x = base[k * 3]; arr[k * 3 + 2] = base[k * 3 + 2] + kink * Math.exp(-(((x + 5) / 3.2) ** 2)); }
      p.needsUpdate = true; mesh.geometry.computeBoundingSphere();
    }
    this.railHot.emissive.setRGB(0.26 * heat * heat, 0.05 * heat * heat, 0.0);
    // ---- the train ----
    const tx = trainX(id, t);
    this.train.visible = tx > -4000; this.train.position.set(tx, 0, 0);
    // ---- the test beds ----
    const sl = id === 20 ? slideAt(t) : 0;
    this.slideTie.position.z = sl;
    for (const pb of this.pebbles) {
      const u = clamp01(sl / 0.28), d = u * (0.35 + pb.s * 0.9);
      pb.m.position.set(pb.p.x + (pb.s - 0.5) * 0.3 * u, Math.max(0.03, pb.p.y - d * 0.18), pb.p.z + d);
      pb.m.rotation.x = d / 0.05;
    }
    const ck2 = id === 21 ? crackAt(t) : 0;
    this.slabL.rotation.z = 0.035 * ck2; this.slabR.rotation.z = -0.035 * ck2;
    this.slabL.position.y = -0.03 * ck2; this.slabR.position.y = -0.03 * ck2;
    // ---- rain rides with the camera in the storm ----
    this.rain.visible = s.light === "storm";
    if (this.rain.visible) { this.rain.position.copy(cam.position); this.rain.quaternion.copy(cam.quaternion); this.rain.children.forEach((m, k) => { m.position.y = (((hh(k, 2) * 30 - t * 24) % 30) + 45) % 30 - 15; }); }
    void smooth; void glowMat;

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
