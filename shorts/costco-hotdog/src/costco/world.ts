// The whole place as one three.js scene, every set far from the others. Indoors (x >= 3000): the warehouse food court,
// a demo aisle with four pedestals, an aisle with the money chain, the head office, the hot dog plant. Outdoors: the
// new plant going up, the mountain of hot dogs, the warehouse entrance at opening time.
// Realism: polished concrete with saw-cut joints, open-web steel joists, high-bay lights, round ducts, steel columns,
// blue uprights + orange beams of pallet racking stacked with shrink-wrapped cartons, big carts; stainless food-court
// counter with registers, menu boards, steamer, soda fountain, condiment pumps and the onion crank; red tables.
// Brand care: no logo or brand lettering anywhere (generic cartons, generic "MEMBER" card).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad } from "./build";
import { ctex, cloudHD, grassHD, rep, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, add, alias, FOOD, COUNTER_Z, EXHIBIT, PED_X, CHAIN, CHAIN_X, OFFICE, DESK,
  FACT, FEXT, MOUNT, ENTR, BUILT_T, pileK, POUR_T,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
/** polished warehouse concrete, one 6 m bay per tile: mottling, trowel swirls, the saw-cut joints along two edges */
const concreteTex = () => ctex("concrete6", 1024, 1024, (g, r) => {
  g.fillStyle = "#b9b8b2"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,118,112" : "220,218,210"},${(0.04 + r() * 0.06).toFixed(3)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 160, 30 + r() * 120, r() * 3, 0, 7); g.fill(); }
  g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(240,238,230,${(0.05 + r() * 0.06).toFixed(3)})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 60 + r() * 140, r() * 6, r() * 6 + 1.5); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,88,84,${(0.1 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5 + r() * 2, 1.5 + r() * 2); }
  g.fillStyle = "rgba(60,58,56,0.75)"; g.fillRect(0, 0, 1024, 4); g.fillRect(0, 0, 4, 1024);
});
/** a corrugated-panel warehouse wall (light grey, vertical ribs), 4 m wide per tile */
const ribWallTex = (key: string, base: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, 0, 6, 512); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 8, 0, 4, 512); }
});
/** a shipping carton, generic: kraft brown, tape, a printed colour band and a white panel with a simple pictogram */
const CART_COLS = ["#2f6fb5", "#c8302a", "#2f8a4a", "#e0a020", "#6a3a9a", "#1f9aa8"];
const cartonTex = (k: number) => ctex("carton" + k, 256, 256, (g, r) => {
  g.fillStyle = ["#c79a62", "#bf9058", "#cfa46c"][k % 3]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,80,40,${(r() * 0.08).toFixed(3)})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  const c = CART_COLS[k % CART_COLS.length];
  g.fillStyle = c; g.fillRect(0, 160, 256, 40);
  g.fillStyle = "#f4f1ea"; g.fillRect(40, 50, 176, 96); g.strokeStyle = c; g.lineWidth = 4; g.strokeRect(40, 50, 176, 96);
  g.fillStyle = c; [() => { g.beginPath(); g.arc(128, 98, 30, 0, 7); g.fill(); }, () => g.fillRect(98, 72, 60, 52), () => { g.beginPath(); g.moveTo(128, 66); g.lineTo(162, 128); g.lineTo(94, 128); g.fill(); }][k % 3]();
  g.fillStyle = "rgba(230,220,190,0.6)"; g.fillRect(118, 0, 20, 256);
  g.fillStyle = "rgba(40,40,40,0.8)"; for (let i = 0; i < 9; i++) g.fillRect(60 + i * 5 + (i % 3), 212, 2 + (i % 2) * 2, 28);
});
/** the food court menu board: red panels, white Anton lettering, prices (the combo price large) */
const menuTex = () => ctex("menuBoard", 2048, 512, (g) => {
  g.fillStyle = "#c4161c"; g.fillRect(0, 0, 2048, 512);
  const panels: [string, string][] = [["HOT DOG", "& SODA"], ["PIZZA", "SLICE"], ["CHICKEN", "BAKE"], ["SODA", "20 OZ"]];
  const prices = ["$1.50", "$1.99", "$3.99", "$0.69"];
  panels.forEach(([a, b], i) => {
    const x0 = i * 512;
    g.fillStyle = i === 0 ? "#a80f14" : "#c4161c"; g.fillRect(x0 + 6, 6, 500, 500);
    g.strokeStyle = "#f4f1ea"; g.lineWidth = 6; g.strokeRect(x0 + 14, 14, 484, 484);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = "bold 84px Anton, Impact, sans-serif"; g.fillText(a, x0 + 256, 120); g.font = "bold 60px Anton, Impact, sans-serif"; g.fillText(b, x0 + 256, 196);
    g.fillStyle = "#ffe14a"; g.font = `bold ${i === 0 ? 170 : 130}px Anton, Impact, sans-serif`; g.fillText(prices[i], x0 + 256, i === 0 ? 410 : 390);
  });
});
const bannerTex = () => ctex("foodCourtSign", 1024, 160, (g) => {
  g.fillStyle = "#f6f4ef"; g.fillRect(0, 0, 1024, 160); g.fillStyle = "#c4161c"; g.fillRect(0, 128, 1024, 32);
  g.fillStyle = "#c4161c"; g.textAlign = "center"; g.font = "bold 104px Anton, Impact, sans-serif"; g.fillText("FOOD COURT", 512, 108);
});
/** small round-cornered order screen (white text on dark) */
const screenTex = () => ctex("posScreen", 256, 160, (g) => {
  g.fillStyle = "#1a2230"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#3a6ea8"; g.fillRect(0, 0, 256, 34);
  g.fillStyle = "#e8eef6"; g.font = "bold 22px Arial"; g.fillText("ORDER", 12, 25);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(230,238,246,0.75)"; g.fillRect(14, 50 + i * 24, 140, 10); g.fillRect(190, 50 + i * 24, 50, 10); }
});
/** the generic membership card: dark blue, a white band with "MEMBER", a chip, a little photo, a magnetic stripe hint */
export const memberTex = () => ctex("memberCard", 1024, 640, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 1024, 640); gr.addColorStop(0, "#2a62b8"); gr.addColorStop(1, "#16407e"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "rgba(255,255,255,0.06)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(r() * 1024, r() * 640, 30 + r() * 90, 0, 7); g.fill(); }
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 170, 1024, 110);
  g.fillStyle = "#16407e"; g.font = "bold 100px Anton, Impact, sans-serif"; g.textAlign = "left"; g.fillText("MEMBER", 60, 262);
  g.fillStyle = "#d9b44a"; g.beginPath(); g.roundRect(70, 340, 130, 100, 14); g.fill(); g.strokeStyle = "#8a6a1a"; g.lineWidth = 4; g.stroke();
  for (const y of [370, 390, 410]) { g.beginPath(); g.moveTo(70, y); g.lineTo(200, y); g.stroke(); }
  g.fillStyle = "#e8eef6"; g.fillRect(760, 320, 190, 230); g.fillStyle = "#f0d8c4"; g.beginPath(); g.arc(855, 410, 52, 0, 7); g.fill(); g.fillStyle = "#3a5a8a"; g.fillRect(800, 470, 110, 80);
  g.fillStyle = "rgba(255,255,255,0.85)"; g.font = "bold 46px monospace"; g.fillText("1985 0150 2026", 70, 530);
  g.fillStyle = "#e8eef6"; g.font = "bold 30px Arial"; g.fillText("MEMBER SINCE 1985", 70, 590);
});
const tileTex = () => ctex("whiteTile", 512, 512, (g, r) => {
  g.fillStyle = "#d8dcdc"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = 0.96 + r() * 0.05; g.fillStyle = `rgb(${(244 * k) | 0},${(246 * k) | 0},${(244 * k) | 0})`; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); }
});
const asphaltTex = () => ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#55565a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "30,30,32" : "150,150,150"},${(0.15 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = `rgba(20,20,22,${(0.2 + r() * 0.2).toFixed(2)})`; g.lineWidth = 2; g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
});
const carpetTex = () => ctex("officeCarpet", 512, 512, (g, r) => {
  g.fillStyle = "#6a6e78"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "50,52,60" : "140,144,152"},${(0.2 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const blindsTex = () => ctex("blinds", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#bcd8ee"); gr.addColorStop(1, "#e8f2f8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(235,232,224,0.85)"; g.fillRect(0, y, 256, 10); g.fillStyle = "rgba(160,150,140,0.5)"; g.fillRect(0, y + 10, 256, 1.5); }
});
const chartTex = () => ctex("wallChart", 512, 384, (g) => {
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 512, 384); g.strokeStyle = "#2a2a30"; g.lineWidth = 4; g.beginPath(); g.moveTo(50, 30); g.lineTo(50, 330); g.lineTo(480, 330); g.stroke();
  const h = [60, 90, 110, 150, 175, 220, 250]; h.forEach((v, i) => { g.fillStyle = "#2f6fb5"; g.fillRect(70 + i * 58, 330 - v, 40, v); });
  g.fillStyle = "#2a2a30"; g.font = "bold 26px Arial"; g.fillText("MEMBERS", 70, 30);
});
const steelTex = () => ctex("brushedSteel", 256, 256, (g, r) => {
  g.fillStyle = "#c9ced3"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,126,134"},${(r() * 0.2).toFixed(2)})`; g.fillRect(0, r() * 256, 256, 1); }
});

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, Math.max(1e-3, A.distanceTo(Bv)), seg, 1, true);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const bar = (a: V3, b: V3, w: number, d = w) => {
  const A = V(...a), Bv = V(...b), L = Math.max(1e-3, A.distanceTo(Bv)), g = new THREE.BoxGeometry(w, L, d);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** a wall quad facing +z (or -z with flip) */
const wallZ = (x0: number, x1: number, y0: number, y1: number, z: number, u: number, v: number, flip = false) =>
  flip ? quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z), u, v) : quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), u, v);
const wallX = (z0: number, z1: number, y0: number, y1: number, x: number, u: number, v: number, flip = false) =>
  flip ? quad(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), u, v) : quad(V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1), u, v);
const planeTex = (w: number, h: number, mat: THREE.Material, pos: V3, rotY = 0, R?: THREE.Object3D) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.y = rotY; R?.add(m); return m;
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });

// ---------------- props ----------------
const M = {
  blue: () => lam("rackBlue", () => ({ color: "#2c5a9a" })), orange: () => lam("rackOrange", () => ({ color: "#e2741c" })),
  pallet: () => lam("palletWood", () => ({ color: "#b89060" })), wrap: () => lam("shrinkWrap", () => ({ color: "#e6eaee" })),
  steel: () => lam("steel", () => ({ map: steelTex() })), steelDark: () => lam("steelDark", () => ({ color: "#7c838c" })),
  red: () => lam("courtRed", () => ({ color: "#c4161c" })), white: () => lam("plainWhite", () => ({ color: "#f2f1ec" })),
  black: () => lam("plainBlack", () => ({ color: "#26262a" })), yellow: () => lam("safetyYellow", () => ({ color: "#f2c21b" })),
  bun: () => lam("bun", () => ({ color: "#e3a65c" })), bunIn: () => lam("bunInside", () => ({ color: "#f2d59a" })),
  sausage: () => lam("sausage", () => ({ color: "#b04a32" })), mustard: () => lam("mustard", () => ({ color: "#f2c21b" })),
  carton: (k: number) => lam("carton" + k, () => ({ map: cartonTex(k) })),
};
/** a hot dog: sausage in a split bun with a zigzag of mustard, lying along x, centred at (0,0,0) bottom of the bun */
const hotdogGeo = (b: Batch, m: THREE.Matrix4, s = 1) => {
  const S = new THREE.Matrix4().makeScale(s, s, s), MM = m.clone().multiply(S);
  const bun = new THREE.CapsuleGeometry(0.032, 0.15, 6, 12).rotateZ(Math.PI / 2).scale(1, 0.75, 1.15);
  b.add(bun.clone().translate(0, 0.024, -0.012), M.bun(), MM); b.add(bun.clone().translate(0, 0.024, 0.012), M.bun(), MM);
  b.add(new THREE.CapsuleGeometry(0.021, 0.19, 6, 12).rotateZ(Math.PI / 2).translate(0, 0.048, 0), M.sausage(), MM);
  const pts: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) pts.push(V(-0.085 + k * 0.0106, 0.069, (k % 2 ? -1 : 1) * 0.009));
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0045, 6), M.mustard(), MM);
};
/** a 20 oz soda cup: white, red band, lid, red straw */
const cupGeo = (b: Batch, m: THREE.Matrix4, s = 1) => {
  const MM = m.clone().multiply(new THREE.Matrix4().makeScale(s, s, s));
  b.add(new THREE.CylinderGeometry(0.046, 0.034, 0.17, 18).translate(0, 0.085, 0), M.white(), MM);
  b.add(new THREE.CylinderGeometry(0.0435, 0.0405, 0.05, 18, 1, true).scale(1.012, 1, 1.012).translate(0, 0.105, 0), M.red(), MM);
  b.add(new THREE.CylinderGeometry(0.049, 0.049, 0.012, 18).translate(0, 0.176, 0), lam("lid", () => ({ color: "#e4e2dc" })), MM);
  b.add(rod([0.012, 0.17, 0], [0.02, 0.26, 0], 0.004), M.red(), MM);
};
/** a burger: bottom bun, patty, cheese, lettuce, tomato, sesame top */
const burgerGeo = (b: Batch, m: THREE.Matrix4, s = 1) => {
  const MM = m.clone().multiply(new THREE.Matrix4().makeScale(s, s, s));
  b.add(new THREE.CylinderGeometry(0.06, 0.056, 0.022, 20).translate(0, 0.011, 0), M.bun(), MM);
  b.add(new THREE.CylinderGeometry(0.062, 0.062, 0.022, 20).translate(0, 0.033, 0), lam("patty", () => ({ color: "#5a3222" })), MM);
  b.add(new THREE.BoxGeometry(0.11, 0.005, 0.11).rotateY(Math.PI / 4).translate(0, 0.046, 0), lam("cheese", () => ({ color: "#f2b630" })), MM);
  b.add(new THREE.CylinderGeometry(0.068, 0.066, 0.008, 14).translate(0, 0.052, 0), lam("lettuce", () => ({ color: "#6ab04a" })), MM);
  b.add(new THREE.CylinderGeometry(0.052, 0.052, 0.009, 16).translate(0, 0.06, 0), lam("tomato", () => ({ color: "#d8382a" })), MM);
  b.add(new THREE.SphereGeometry(0.062, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, 0.064, 0), M.bun(), MM);
  for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(0.004, 5, 3).scale(1.6, 0.6, 1).translate(Math.cos(k * 2.4) * 0.03 * (k % 2 ? 1 : 0.5), 0.1, Math.sin(k * 2.4) * 0.03 * (k % 2 ? 1 : 0.5)), lam("sesame", () => ({ color: "#f6ead0" })), MM);
};
/** a gas pump (display model): body, screen, nozzle on its hook, hose */
const gasPumpGeo = (b: Batch, m: THREE.Matrix4, s = 1) => {
  const MM = m.clone().multiply(new THREE.Matrix4().makeScale(s, s, s));
  b.add(boxGeo(V(-0.09, 0, -0.06), V(0.09, 0.36, 0.06)), M.white(), MM);
  b.add(boxGeo(V(-0.092, 0.24, -0.062), V(0.092, 0.36, 0.062)), M.red(), MM);
  b.add(boxGeo(V(-0.06, 0.26, 0.061), V(0.06, 0.33, 0.064)), lam("pumpScreen", () => ({ color: "#1a2a1e" })), MM);
  b.add(boxGeo(V(0.092, 0.12, -0.02), V(0.11, 0.2, 0.02)), M.black(), MM);
  b.add(rod([0.1, 0.14, 0.02], [0.14, 0.04, 0.06], 0.008), M.black(), MM);
  b.add(rod([0.14, 0.04, 0.06], [0.1, 0.0, 0.03], 0.008), M.black(), MM);
  b.add(boxGeo(V(-0.1, 0, -0.07), V(0.1, 0.02, 0.07)), M.steelDark(), MM);
};
/** a soda bottle (20 oz, generic: red label, no logo) */
const sodaGeo = (b: Batch, m: THREE.Matrix4, s = 1) => {
  const MM = m.clone().multiply(new THREE.Matrix4().makeScale(s, s, s));
  b.add(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.15], [0.026, 0.19], [0.014, 0.215], [0.014, 0.235], [0, 0.235]].map(([x, y]) => new THREE.Vector2(x, y)), 18), lam("sodaGlass", () => ({ color: "#3a2018" })), MM);
  b.add(new THREE.CylinderGeometry(0.0365, 0.0365, 0.07, 18, 1, true).translate(0, 0.08, 0), M.red(), MM);
  b.add(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 12).translate(0, 0.24, 0), M.red(), MM);
};
/** pallet racking along x: blue uprights every 2.7 m, orange beams at each level, wood pallets of shrink-wrapped cartons */
const racking = (b: Batch, x0: number, x1: number, z: number, depth: number, face: 1 | -1, seed: number, levels = [0.15, 2.3, 4.45, 6.6]) => {
  const n = Math.round((x1 - x0) / 2.7), zf = z, zb = z - face * depth;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * 2.7;
    for (const zz of [zf, zb]) b.add(boxGeo(V(x - 0.05, 0, zz - 0.04), V(x + 0.05, 8.6, zz + 0.04)), M.blue());
    for (let y = 0.6; y < 8.6; y += 0.9) b.add(bar([x, y, zf], [x, y + 0.9, zb], 0.035), M.blue());
  }
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * 2.7, xb = xa + 2.7;
    levels.forEach((y, li) => {
      if (li > 0) for (const zz of [zf, zb]) b.add(boxGeo(V(xa, y - 0.12, zz - 0.045), V(xb, y, zz + 0.045)), M.orange());
      for (let p = 0; p < 2; p++) {
        const k = Math.floor(hh(seed + i * 7 + li * 3 + p, 1) * 6), cx = xa + 0.68 + p * 1.34, cz = (zf + zb) / 2, hgt = li === 0 ? 1.6 : 1.55 + hh(seed + i + li + p, 2) * 0.35;
        if (hh(seed + i * 13 + li * 5 + p, 3) < 0.08) continue;
        b.add(boxGeo(V(cx - 0.6, y, cz - depth / 2 + 0.05), V(cx + 0.6, y + 0.14, cz + depth / 2 - 0.05)), M.pallet());
        const rows = Math.max(1, Math.round(hgt / 0.42)), bh = hgt / rows;
        for (let r2 = 0; r2 < rows; r2++) for (let c = 0; c < 3; c++) {
          const w = 0.38, x = cx - 0.4 + c * 0.4 + (hh(seed + i + r2 + c, 4) - 0.5) * 0.02;
          b.add(boxGeo(V(x - w / 2, y + 0.14 + r2 * bh, cz - depth / 2 + 0.08), V(x + w / 2, y + 0.14 + (r2 + 1) * bh - 0.01, cz + depth / 2 - 0.08)), M.carton(k));
        }
      }
    });
  }
};
/** the warehouse shell round a set: concrete floor, ribbed walls, open-web joists, a white roof deck, high-bay lights, ducts, columns */
const warehouse = (b: Batch, R: THREE.Object3D, c: V3, w: number, d: number, h = 9.5, back = true) => {
  const [x, , z] = c, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const fl = lam("concreteFloor", () => ({ map: concreteTex() }));
  b.add(quadUp(x0, x1, z0, z1, w / 6, d / 6, 0), fl);
  const wall = lam("ribWall", () => ({ map: ribWallTex("ribWall", "#d9dbd8") }));
  if (back) b.add(wallZ(x0, x1, 0, h, z0, w / 4, h / 4), wall);
  b.add(wallX(z0, z1, 0, h, x0, d / 4, h / 4, true), wall); b.add(wallX(z0, z1, 0, h, x1, d / 4, h / 4), wall);
  b.add(wallZ(x0, x1, 0, 1.2, z0 + 0.02, w / 2, 1), lam("wallBand", () => ({ color: "#9aa0a6" })));
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, h, z), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.78, 0.79, 0.8) })); R.add(deck);
  for (let xx = x0 + 1.5; xx < x1; xx += 3) {
    b.add(boxGeo(V(xx - 0.06, h - 0.1, z0), V(xx + 0.06, h - 0.02, z1)), M.steelDark()); b.add(boxGeo(V(xx - 0.06, h - 1.0, z0), V(xx + 0.06, h - 0.92, z1)), M.steelDark());
    for (let zz = z0; zz < z1 - 0.9; zz += 0.9) b.add(bar([xx, h - 0.95, zz], [xx, h - 0.05, zz + 0.9], 0.03), M.steelDark());
  }
  const lightM = glowMat(1.7, 1.7, 1.6);
  for (let xx = x0 + 3; xx < x1; xx += 6) for (let zz = z0 + 3; zz < z1; zz += 6) {
    b.add(rod([xx, h - 1, zz], [xx, h - 1.9, zz], 0.008), M.black());
    b.add(new THREE.CylinderGeometry(0.22, 0.32, 0.35, 16, 1, true).translate(xx, h - 2.05, zz), M.steelDark());
    const lm = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16).rotateX(Math.PI / 2).translate(xx, h - 2.2, zz), lightM); lm.layers.set(NOINK); R.add(lm);
  }
  for (const zz of [z0 + d * 0.3, z0 + d * 0.7]) b.add(new THREE.CylinderGeometry(0.45, 0.45, w, 20, 1, true).rotateZ(Math.PI / 2).translate(x, h - 1.4, zz), lam("duct", () => ({ color: "#b8bec4" })));
};
/** a big warehouse cart: wire basket on a frame, red handle, four casters */
const cartGeo = (b: Batch, x: number, z: number, yaw: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z), st = M.steelDark(), P = (a: V3, c: V3, r = 0.008) => b.add(rod(a, c, r, r, 5), st, m);
  const L = 0.5, W = 0.33, y0 = 0.42, y1 = 0.78;
  for (const yy of [y0, y1]) { P([-L, yy, -W], [L, yy, -W]); P([-L, yy, W], [L, yy, W]); P([-L, yy, -W], [-L, yy, W]); P([L, yy, -W], [L, yy, W]); }
  for (let k = 0; k <= 10; k++) { const xx = -L + (2 * L * k) / 10; P([xx, y0, -W], [xx, y1, -W], 0.005); P([xx, y0, W], [xx, y1, W], 0.005); P([xx, y0, -W], [xx, y0, W], 0.005); }
  for (let k = 0; k <= 6; k++) { const zz = -W + (2 * W * k) / 6; P([-L, y0, zz], [-L, y1, zz], 0.005); P([L, y0, zz], [L, y1, zz], 0.005); }
  P([-L, 0.12, -W + 0.04], [L, 0.12, -W + 0.04], 0.012); P([-L, 0.12, W - 0.04], [L, 0.12, W - 0.04], 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P([sx * (L - 0.05), 0.12, sz * (W - 0.04)], [sx * (L - 0.05), 0.06, sz * (W - 0.04)], 0.01); b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2).translate(sx * (L - 0.05), 0.05, sz * (W - 0.04)), M.black(), m); }
  P([L, y0, -W], [L, y1, -W], 0.012); P([L, y0, W], [L, y1, W], 0.012);
  P([L + 0.12, 0.98, -W], [L + 0.12, 0.98, W], 0.02); b.add(rod([L + 0.12, 0.98, -W + 0.05], [L + 0.12, 0.98, W - 0.05], 0.028), M.red(), m);
  P([L, y1, -W], [L + 0.12, 0.98, -W], 0.012); P([L, y1, W], [L + 0.12, 0.98, W], 0.012);
};
/** a food-court table: red round top on a pedestal, four attached red swivel seats */
const tableGeo = (b: Batch, x: number, z: number) => {
  b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 28).translate(x, 0.76, z), M.red());
  b.add(new THREE.CylinderGeometry(0.47, 0.47, 0.012, 28, 1, true).translate(x, 0.76, z), M.black());
  b.add(rod([x, 0, z], [x, 0.74, z], 0.045), M.steelDark()); b.add(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 20).translate(x, 0.015, z), M.steelDark());
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, sx = x + Math.cos(a) * 0.72, sz = z + Math.sin(a) * 0.72; b.add(bar([x, 0.3, z], [sx, 0.3, sz], 0.04), M.steelDark()); b.add(rod([sx, 0.3, sz], [sx, 0.44, sz], 0.025), M.steelDark()); b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18).translate(sx, 0.47, sz), M.red()); }
};
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 150, el: 60 }, 2: { az: 150, el: 60 }, 3: { az: 150, el: 60 }, 4: { az: 150, el: 60 }, 5: { az: 145, el: 40 }, 6: { az: 145, el: 40 },
  7: { az: 150, el: 62 }, 8: { az: 150, el: 60 }, 9: { az: 150, el: 60 }, 10: { az: 135, el: 45 }, 11: { az: 130, el: 45 }, 12: { az: 120, el: 14 },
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
  private plant = new THREE.Group();
  private pileBun!: THREE.InstancedMesh; private pileDog!: THREE.InstancedMesh; private pileN = 0;
  private vaultCash = new THREE.Group();
  private sausages: THREE.Group[] = [];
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const names: LightName[] = ["day", "golden", "night", "fire", "winter"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), gb = new Batch();

    // ================= the food court =================
    {
      const [fx, , fz] = FOOD;
      warehouse(ob, R, [fx, 0, fz + 3], 26, 18, 9.5);
      const bz = fz - 3.2 - 0.0; // the food court's own back wall (a block wall under the soffit)
      ob.add(wallZ(fx - 5, fx + 5, 0, 3.9, bz, 5, 2), lam("courtWall", () => ({ color: "#eceae4" })));
      ob.add(boxGeo(V(fx - 5.2, 3.9, bz), V(fx + 5.2, 4.6, bz + 1.0)), M.white());           // soffit
      const ban = planeTex(4.8, 0.75, lam("foodCourtSign", () => ({ map: bannerTex() })), [fx, 4.25, bz + 1.01], 0, R); void ban;
      planeTex(5.6, 1.4, lam("menuBoard", () => ({ map: menuTex() })), [fx, 3.12, bz + 0.03], 0, R);
      ob.add(boxGeo(V(fx - 2.86, 2.38, bz), V(fx + 2.86, 3.86, bz + 0.02)), M.black());
      // the counter: stainless, red kick panel, registers with screens, the steamer and the soda fountain
      const cz0 = COUNTER_Z - 0.3, cz1 = COUNTER_Z + 0.3;
      ob.add(boxGeo(V(fx - 3.4, 0.1, cz0), V(fx + 3.4, 1.0, cz1)), M.steel());
      ob.add(boxGeo(V(fx - 3.42, 0, cz1 - 0.02), V(fx + 3.42, 0.12, cz1 + 0.01)), M.red());
      ob.add(boxGeo(V(fx - 3.45, 1.0, cz0 - 0.03), V(fx + 3.45, 1.05, cz1 + 0.05)), M.steelDark());
      for (let k = 0; k < 3; k++) {
        const x = fx - 2.2 + k * 1.5;
        ob.add(boxGeo(V(x - 0.18, 1.05, COUNTER_Z - 0.05), V(x + 0.18, 1.13, COUNTER_Z + 0.2)), M.black());
        ob.add(boxGeo(V(x - 0.17, 1.13, COUNTER_Z), V(x + 0.17, 1.4, COUNTER_Z + 0.04)).rotateX(-0.25), M.black());
        planeTex(0.3, 0.22, lam("posScreen", () => ({ map: screenTex() })), [x, 1.27, COUNTER_Z + 0.075], 0, R).rotation.x = -0.25;
      }
      // hot dog steamer behind the counter: a stainless box with a glass window and two rows of hot dogs inside
      ob.add(boxGeo(V(fx + 0.6, 1.05, cz0 - 0.55), V(fx + 1.6, 1.55, cz0 - 0.05)), M.steel());
      ob.add(boxGeo(V(fx + 0.65, 1.12, cz0 - 0.06), V(fx + 1.55, 1.48, cz0 - 0.04)), lam("steamGlass", () => ({ color: "#bfe0e8" })));
      for (let k = 0; k < 6; k++) hotdogGeo(ob, new THREE.Matrix4().makeRotationY(Math.PI / 2 * 0).setPosition(fx + 0.75 + (k % 3) * 0.3, 1.16 + Math.floor(k / 3) * 0.16, cz0 - 0.3), 1);
      // the soda fountain: a black tower with six levers, a drip tray, a stack of cups
      ob.add(boxGeo(V(fx + 3.6, 0, fz - 2.4), V(fx + 4.6, 1.0, fz - 1.8)), M.steel());
      ob.add(boxGeo(V(fx + 3.7, 1.0, fz - 2.35), V(fx + 4.5, 1.75, fz - 2.0)), M.black());
      ob.add(boxGeo(V(fx + 3.72, 1.45, fz - 1.99), V(fx + 4.48, 1.72, fz - 1.97)), lam("fountainPanel", () => ({ color: "#c4161c" })));
      for (let k = 0; k < 6; k++) ob.add(boxGeo(V(fx + 3.78 + k * 0.12, 1.22, fz - 2.0), V(fx + 3.84 + k * 0.12, 1.35, fz - 1.9)), M.steelDark());
      for (let k = 0; k < 7; k++) cupGeo(ob, new THREE.Matrix4().makeTranslation(fx + 4.2, 1.0 + k * 0.018, fz - 1.9), 1);
      // the condiment station: cabinet, pumps (ketchup, mustard, relish), the onion crank, napkins
      const [sx, sz] = [fx - 4.0, fz - 0.2];
      ob.add(boxGeo(V(sx - 0.7, 0, sz - 0.35), V(sx + 0.7, 0.95, sz + 0.35)), M.steel());
      [["#c8202a", -0.45], ["#f2c21b", -0.15], ["#3a8a3a", 0.15]].forEach(([col, dx]) => {
        const x = sx + (dx as number);
        ob.add(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14).translate(x, 1.1, sz), lam("pump" + col, () => ({ color: col as string })));
        ob.add(rod([x, 1.25, sz], [x, 1.36, sz], 0.012), M.steelDark()); ob.add(boxGeo(V(x - 0.05, 1.36, sz - 0.02), V(x + 0.07, 1.39, sz + 0.02)), M.black());
        ob.add(rod([x + 0.05, 1.37, sz], [x + 0.05, 1.3, sz + 0.12], 0.008), M.black());
      });
      ob.add(new THREE.CylinderGeometry(0.11, 0.09, 0.32, 16).translate(sx + 0.48, 1.12, sz), lam("onionHopper", () => ({ color: "#e8eaec" })));
      ob.add(rod([sx + 0.48, 1.3, sz], [sx + 0.62, 1.3, sz], 0.01), M.steelDark()); ob.add(rod([sx + 0.62, 1.3, sz], [sx + 0.62, 1.4, sz], 0.01), M.steelDark());
      ob.add(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8).translate(sx + 0.62, 1.43, sz), M.black());
      ob.add(boxGeo(V(sx - 0.68, 0.95, sz - 0.33), V(sx - 0.58, 1.2, sz - 0.2)), M.steelDark());
      // tables, a steel column with the wall calendar, carts, and racking all round
      for (const [x, z] of [[-2.6, 1.55], [2.7, 1.3], [-3.0, 3.6], [3.2, 3.8], [0.2, 5.4]] as const) tableGeo(ob, fx + x, fz + z);
      // the combo on a red tray on the near-left table (shot 7)
      ob.add(boxGeo(V(fx - 2.86, 0.78, fz + 1.4), V(fx - 2.34, 0.795, fz + 1.72)), M.red());
      hotdogGeo(ob, new THREE.Matrix4().makeRotationY(0.15).setPosition(fx - 2.66, 0.795, fz + 1.6), 1);
      cupGeo(ob, new THREE.Matrix4().makeTranslation(fx - 2.45, 0.795, fz + 1.48), 1);
      ob.add(boxGeo(V(fx - 2.82, 0.795, fz + 1.44), V(fx - 2.74, 0.8, fz + 1.52)), M.white());
      // a step ladder at the menu board (shot 4): two rails, four treads, a top cap
      const lx = fx - 2.75, lz = COUNTER_Z - 0.72, ly = lam("ladderAl", () => ({ color: "#c8ccd0" }));
      for (const sx of [-0.24, 0.24]) { ob.add(bar([lx + sx, 0, lz + 0.24], [lx + sx, 1.0, lz + 0.04], 0.05, 0.025), ly); ob.add(bar([lx + sx, 0, lz - 0.22], [lx + sx, 1.0, lz - 0.04], 0.04, 0.02), ly); }
      for (let k = 1; k <= 3; k++) ob.add(boxGeo(V(lx - 0.24, k * 0.25 - 0.02, lz + 0.24 - k * 0.05 - 0.05), V(lx + 0.24, k * 0.25 + 0.01, lz + 0.24 - k * 0.05 + 0.05)), ly);
      ob.add(boxGeo(V(lx - 0.28, 0.98, lz - 0.1), V(lx + 0.28, 1.04, lz + 0.1)), lam("ladderCap", () => ({ color: "#d8302a" })));
      ob.add(boxGeo(V(fx + 2.75, 0, fz - 1.3), V(fx + 3.05, 9.5, fz - 1.0)), M.blue());
      for (const [x, z, a] of [[-5.2, 2.0, 0.4], [5.6, 1.0, -0.6], [-6.0, 4.5, 1.2], [6.3, 4.0, 2.0]] as const) cartGeo(ob, fx + x, fz + z, a);
      racking(ob, fx - 12.6, fx - 6.0, fz - 4.0, 1.1, 1, 11); racking(ob, fx + 6.0, fx + 12.6, fz - 4.0, 1.1, 1, 12);
      racking(ob, fx - 12.9, fx - 7.5, fz + 3, 1.1, 1, 13);
    }

    // ================= the demo aisle: four pedestals =================
    {
      const [ex, , ez] = EXHIBIT;
      warehouse(ob, R, [ex, 0, ez + 3], 22, 20, 9.5);
      racking(ob, ex - 10.8, ex + 10.8, ez - 3.2, 1.1, 1, 21);
      racking(ob, ex - 10.8, ex - 4.0, ez + 4, 1.1, 1, 22);
      const ped = lam("pedestal", () => ({ color: "#f4f2ec" }));
      PED_X.forEach((px, i) => {
        const x = ex + px;
        ob.add(boxGeo(V(x - 0.32, 0, ez - 0.32), V(x + 0.32, 1.0, ez + 0.32)), ped);
        ob.add(boxGeo(V(x - 0.35, 1.0, ez - 0.35), V(x + 0.35, 1.04, ez + 0.35)), M.steelDark());
        ob.add(rod([x - 0.25, 1.04, ez - 0.2], [x - 0.25, 3.6, ez - 0.2], 0.018), M.steelDark());
        const m = new THREE.Matrix4().makeRotationY(0.35).setPosition(x + 0.04, 1.04, ez + 0.02);
        if (i === 0) burgerGeo(ob, m, 3.2); else if (i === 1) gasPumpGeo(ob, m.clone().multiply(new THREE.Matrix4().makeRotationY(-0.6)), 1.9); else if (i === 2) sodaGeo(ob, m, 2.4);
        else { hotdogGeo(ob, m.clone().multiply(new THREE.Matrix4().makeRotationY(-0.2)), 2.6); cupGeo(ob, new THREE.Matrix4().makeTranslation(x - 0.02, 1.04, ez - 0.2), 2.0); }
      });
    }

    // ================= the money chain aisle =================
    {
      const [qx, , qz] = CHAIN;
      warehouse(ob, R, [qx, 0, qz + 3], 26, 20, 9.5);
      racking(ob, qx - 12.6, qx + 12.6, qz - 3.4, 1.1, 1, 31);
      const ped = lam("pedestal", () => ({ color: "#f4f2ec" }));
      // the hot dog combo on its pedestal
      ob.add(boxGeo(V(qx + CHAIN_X[0] - 0.35, 0, qz - 0.35), V(qx + CHAIN_X[0] + 0.35, 1.0, qz + 0.35)), ped);
      ob.add(boxGeo(V(qx + CHAIN_X[0] - 0.26, 1.0, qz - 0.18), V(qx + CHAIN_X[0] + 0.26, 1.02, qz + 0.18)), lam("tray", () => ({ color: "#c4161c" })));
      hotdogGeo(ob, new THREE.Matrix4().makeRotationY(0.25).setPosition(qx + CHAIN_X[0] - 0.05, 1.02, qz + 0.05), 2.4);
      cupGeo(ob, new THREE.Matrix4().makeTranslation(qx + CHAIN_X[0] + 0.2, 1.02, qz - 0.1), 1.8);
      // the membership card on an easel stand (a real 3D slab with the card face)
      const cardM = lam("memberCard", () => ({ map: memberTex() }));
      const card = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 0.035), [M.white(), M.white(), M.white(), M.white(), cardM, M.white()]);
      card.position.set(qx + CHAIN_X[2], 1.55, qz); card.rotation.set(-0.12, -0.12, 0); R.add(card);
      ob.add(rod([qx + CHAIN_X[2] - 0.4, 0, qz + 0.25], [qx + CHAIN_X[2] - 0.35, 1.15, qz - 0.05], 0.02), M.black());
      ob.add(rod([qx + CHAIN_X[2] + 0.4, 0, qz + 0.25], [qx + CHAIN_X[2] + 0.35, 1.15, qz - 0.05], 0.02), M.black());
      ob.add(rod([qx + CHAIN_X[2], 0, qz - 0.5], [qx + CHAIN_X[2], 1.2, qz - 0.08], 0.02), M.black());
      ob.add(boxGeo(V(qx + CHAIN_X[2] - 0.7, 1.08, qz - 0.1), V(qx + CHAIN_X[2] + 0.7, 1.12, qz + 0.06)), M.black());
      // the vault: a thick steel box, the round door swung open, bolts, the wheel; stacks of cash inside (they grow)
      const vx = qx + CHAIN_X[3], vm = lam("vaultSteel", () => ({ color: "#8c939c" })), vd = lam("vaultDark", () => ({ color: "#3a3e46" }));
      ob.add(boxGeo(V(vx - 0.95, 0, qz - 1.3), V(vx + 0.95, 2.3, qz - 0.2)), vm);
      ob.add(boxGeo(V(vx - 0.75, 0.15, qz - 0.21), V(vx + 0.75, 2.1, qz - 0.19)), vd);
      ob.add(new THREE.TorusGeometry(0.9, 0.08, 10, 40).translate(vx, 1.15, qz - 0.18), vm);
      const door = new THREE.Group(), dbb = new Batch();
      dbb.add(new THREE.CylinderGeometry(0.88, 0.88, 0.3, 40).rotateX(Math.PI / 2).translate(0.88, 0, 0.15), vm);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; dbb.add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10).rotateX(Math.PI / 2).translate(0.88 + Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.15), lam("bolt", () => ({ color: "#c8cdd4" }))); }
      dbb.add(new THREE.TorusGeometry(0.3, 0.035, 8, 28).translate(0.88, 0, 0.33), vd);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; dbb.add(bar([0.88 - Math.cos(a) * 0.3, -Math.sin(a) * 0.3, 0.33], [0.88 + Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.33], 0.04), vd); }
      dbb.build(door); door.position.set(vx + 0.9, 1.15, qz - 0.18); door.rotation.y = -1.9; R.add(door);
      const cb = new Batch(), cash = lam("cashBundle", () => ({ color: "#6aa65a" })), band = lam("cashBand", () => ({ color: "#f2e6b4" }));
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) {
        const x = -0.6 + i * 0.3, z = -0.9 + j * 0.28, y = k * 0.1;
        cb.add(boxGeo(V(x - 0.13, y, z - 0.07), V(x + 0.13, y + 0.09, z + 0.07)), cash); cb.add(boxGeo(V(x - 0.03, y - 0.002, z - 0.072), V(x + 0.03, y + 0.092, z + 0.072)), band);
      }
      cb.build(this.vaultCash); this.vaultCash.position.set(vx, 0.15, qz); R.add(this.vaultCash);
    }

    // ================= the head office (modest) =================
    {
      const [ox, , oz] = OFFICE, ob2 = ob;
      ob2.add(quadUp(ox - 5, ox + 5, oz - 3, oz + 6, 5, 4.5, 0), lam("officeCarpet", () => ({ map: carpetTex() })));
      const ow = lam("officeWall", () => ({ color: "#e8e2d4" }));
      ob2.add(wallZ(ox - 5, ox + 5, 0, 3.0, oz - 3, 5, 1.5), ow); ob2.add(wallX(oz - 3, oz + 6, 0, 3.0, ox - 5, 4.5, 1.5, true), ow); ob2.add(wallX(oz - 3, oz + 6, 0, 3.0, ox + 5, 4.5, 1.5), ow);
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 9).rotateX(Math.PI / 2).translate(ox, 3.0, oz + 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82, 0.82, 0.8) })); R.add(ceil);
      planeTex(2.2, 1.3, lam("blinds", () => ({ map: blindsTex() })), [ox - 2.2, 1.75, oz - 2.98], 0, R);
      ob2.add(boxGeo(V(ox - 3.35, 1.05, oz - 3), V(ox - 1.05, 1.1, oz - 2.88)), M.white());
      planeTex(1.2, 0.9, lam("wallChart", () => ({ map: chartTex() })), [ox + 1.9, 1.8, oz - 2.98], 0, R);
      const [dx, , dz] = DESK, lam1 = lam("deskTop", () => ({ color: "#a88a62" }));
      ob2.add(boxGeo(V(dx - 0.9, 0.72, dz - 0.42), V(dx + 0.9, 0.76, dz + 0.42)), lam1);
      ob2.add(boxGeo(V(dx - 0.88, 0, dz - 0.4), V(dx - 0.45, 0.72, dz + 0.4)), lam1); ob2.add(boxGeo(V(dx + 0.45, 0, dz - 0.4), V(dx + 0.88, 0.72, dz + 0.4)), lam1);
      ob2.add(boxGeo(V(dx - 0.45, 0.3, dz + 0.36), V(dx + 0.45, 0.72, dz + 0.4)), lam1);
      ob2.add(boxGeo(V(dx - 0.8, 0.76, dz - 0.3), V(dx - 0.4, 1.08, dz - 0.26)).rotateY(0.0), M.black()); ob2.add(boxGeo(V(dx - 0.63, 0.76, dz - 0.34), V(dx - 0.57, 0.9, dz - 0.28)), M.black());
      ob2.add(boxGeo(V(dx - 0.5, 0.76, dz - 0.05), V(dx - 0.1, 0.78, dz + 0.25)), M.white());
      ob2.add(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 20).translate(dx + 0.62, 0.768, dz + 0.12), M.white());
      hotdogGeo(ob2, new THREE.Matrix4().makeRotationY(0.4).setPosition(dx + 0.62, 0.775, dz + 0.12), 1);
      ob2.add(boxGeo(V(dx - 0.3, 0.45, dz - 1.0), V(dx + 0.3, 0.5, dz - 0.5)), M.black()); ob2.add(boxGeo(V(dx - 0.3, 0.5, dz - 1.02), V(dx + 0.3, 1.3, dz - 0.95)), M.black());
      ob2.add(boxGeo(V(ox + 3.3, 0, oz - 2.95), V(ox + 4.6, 2.1, oz - 2.55)), lam("bookcase", () => ({ color: "#8a6a4a" })));
      for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k < 10; k++) ob2.add(boxGeo(V(ox + 3.35 + k * 0.12, 0.1 + r2 * 0.5, oz - 2.9), V(ox + 3.44 + k * 0.12, 0.42 + r2 * 0.5 - (k % 3) * 0.04, oz - 2.62)), lam("book" + (k % 4), () => ({ color: ["#2f5a8a", "#8a2f2a", "#3a6a3a", "#d8c8a0"][k % 4] })));
      ob2.add(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 14).translate(ox - 4.3, 0.2, oz - 2.4), lam("pot", () => ({ color: "#8a4a2a" })));
      for (let k = 0; k < 7; k++) { const a = k * 0.9; ob2.add(new THREE.SphereGeometry(0.35, 10, 6).scale(0.3, 0.12, 1).rotateY(a).rotateX(0.55).translate(ox - 4.3 + 0.2 * Math.cos(a), 0.85, oz - 2.4 + 0.2 * Math.sin(a)), lam("palm", () => ({ color: "#4f8a4a" }))); }
      ob2.add(boxGeo(V(ox + 4.3, 0, oz + 0.6), V(ox + 4.98, 2.15, oz + 1.6)), lam("officeDoor", () => ({ color: "#9a7a52" })));
      for (let k = 0; k < 3; k++) { const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), glowMat(1.5, 1.5, 1.45)); pf.rotation.x = Math.PI / 2; pf.position.set(ox - 2 + k * 2, 2.99, oz + 0.5); pf.layers.set(NOINK); R.add(pf); }
    }

    // ================= the hot dog plant: the sausage line =================
    {
      const [px, , pz] = FACT, tile = lam("plantTile", () => ({ map: tileTex() }));
      ob.add(quadUp(px - 8, px + 8, pz - 4, pz + 6, 4, 2.5, 0), lam("epoxyFloor", () => ({ color: "#8aa0a8" })));
      ob.add(wallZ(px - 8, px + 8, 0, 4.5, pz - 4, 16, 4.5), tile); ob.add(wallX(pz - 4, pz + 6, 0, 4.5, px - 8, 10, 4.5, true), tile); ob.add(wallX(pz - 4, pz + 6, 0, 4.5, px + 8, 10, 4.5), tile);
      const pc = new THREE.Mesh(new THREE.PlaneGeometry(16, 10).rotateX(Math.PI / 2).translate(px, 4.5, pz + 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.86, 0.88, 0.88) })); R.add(pc);
      for (let k = 0; k < 4; k++) { const pf = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.35), glowMat(1.6, 1.65, 1.65)); pf.rotation.x = Math.PI / 2; pf.position.set(px - 5 + k * 3.3, 4.48, pz + 0.3); pf.layers.set(NOINK); R.add(pf); }
      const st = M.steel();
      // the conveyor: a long white belt on stainless legs, side rails
      ob.add(boxGeo(V(px - 7.5, 0.86, pz - 0.65), V(px + 7.5, 0.92, pz - 0.15)), lam("belt", () => ({ color: "#f0f2f0" })));
      for (const zz of [pz - 0.68, pz - 0.12]) ob.add(boxGeo(V(px - 7.5, 0.8, zz - 0.03), V(px + 7.5, 1.0, zz + 0.03)), st);
      for (let x = px - 7.2; x <= px + 7.2; x += 1.2) for (const zz of [pz - 0.62, pz - 0.18]) ob.add(boxGeo(V(x - 0.035, 0, zz - 0.035), V(x + 0.035, 0.8, zz + 0.035)), st);
      // the stuffer/linker (left), the smokehouse doors (back), the packer (right), hoppers and pipes
      ob.add(boxGeo(V(px - 6.4, 0, pz - 1.6), V(px - 4.4, 1.9, pz - 0.7)), st);
      ob.add(new THREE.CylinderGeometry(0.55, 0.3, 1.1, 20).translate(px - 5.4, 2.45, pz - 1.15), st);
      ob.add(rod([px - 4.4, 1.0, pz - 0.95], [px - 3.9, 0.98, pz - 0.4], 0.06), st);
      ob.add(boxGeo(V(px - 5.9, 1.2, pz - 0.71), V(px - 4.9, 1.6, pz - 0.69)), lam("hmiScreen", () => ({ color: "#1a3a5a" })));
      for (let k = 0; k < 3; k++) { ob.add(boxGeo(V(px - 2.6 + k * 2.2, 0, pz - 3.98), V(px - 0.8 + k * 2.2, 3.2, pz - 3.92)), st); ob.add(rod([px - 1.0 + k * 2.2, 1.4, pz - 3.88], [px - 1.0 + k * 2.2, 1.9, pz - 3.88], 0.03), M.steelDark()); }
      ob.add(boxGeo(V(px + 4.2, 0, pz - 1.4), V(px + 6.6, 1.7, pz - 0.6)), st);
      ob.add(boxGeo(V(px + 4.3, 1.0, pz - 0.61), V(px + 6.5, 1.5, pz - 0.59)), lam("packWindow", () => ({ color: "#bfe0e8" })));
      for (const y of [3.6, 3.9]) ob.add(rod([px - 8, y, pz - 3.7], [px + 8, y, pz - 3.7], 0.06), st);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) ob.add(boxGeo(V(px + 5.2 + (j % 2) * 0.5, i * 0.28, pz + 2.2 + Math.floor(j / 2) * 0.6), V(px + 5.65 + (j % 2) * 0.5, i * 0.28 + 0.27, pz + 2.75 + Math.floor(j / 2) * 0.6)), M.carton(i % 6));
      // the sausages riding the belt in links (posed per frame)
      for (let i = 0; i < 64; i++) { const g = new THREE.Group(), b2 = new Batch(); b2.add(new THREE.CapsuleGeometry(0.022, 0.13, 5, 10).rotateZ(Math.PI / 2).translate(0, 0.024, 0), M.sausage()); b2.build(g); R.add(g); this.sausages.push(g); }
    }

    // ================= outdoors: the new plant going up =================
    {
      const [gx, , gz] = FEXT;
      gb.add(quadUp(gx - 300, gx + 300, gz - 300, gz + 300, 60, 60, 0), lam("dirtLot", () => ({ color: "#b8a888" })));
      gb.add(quadUp(gx - 30, gx + 40, gz + 6, gz + 40, 14, 7, 0.02), lam("asphalt", () => ({ map: asphaltTex() })));
      const pb = new Batch(), wallP = lam("plantPanel", () => ({ map: ribWallTex("plantPanel", "#e6e6e2") }));
      pb.add(wallZ(-9, 9, 0, 9, 4, 4.5, 2.25), wallP); pb.add(wallX(-6, 4, 0, 9, -9, 2.5, 2.25, true), wallP); pb.add(wallX(-6, 4, 0, 9, 9, 2.5, 2.25), wallP);
      pb.add(boxGeo(V(-9.2, 8.6, -6.2), V(9.2, 9.2, 4.2)), M.white());
      pb.add(boxGeo(V(-9.05, 6.8, 4.0), V(9.05, 7.4, 4.08)), M.red());
      for (let k = 0; k < 3; k++) pb.add(boxGeo(V(-7 + k * 4.8, 0, 4.0), V(-4.2 + k * 4.8, 3.8, 4.1)), lam("dockDoor", () => ({ map: ribWallTex("dockDoor", "#9aa2aa") })));
      for (let x = -9; x <= 9; x += 3) pb.add(boxGeo(V(x - 0.15, 0, 3.8), V(x + 0.15, 9, 4.15)), M.steelDark());
      pb.build(this.plant); this.plant.position.set(gx, 0, gz); R.add(this.plant);
      // the crane: lattice mast, jib, counter-jib, hook; a delivery truck; fence; trees
      const cx = gx + 12, cz = gz - 9, y = lam("craneYellow", () => ({ color: "#f2b81b" }));
      for (const [ax, az] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]] as const) gb.add(bar([cx + ax, 0, cz + az], [cx + ax, 26, cz + az], 0.2), y);
      for (let h = 0; h < 26; h += 2) for (const [a0, a1] of [[[-0.8, -0.8], [0.8, -0.8]], [[0.8, -0.8], [0.8, 0.8]], [[0.8, 0.8], [-0.8, 0.8]], [[-0.8, 0.8], [-0.8, -0.8]]] as const) gb.add(bar([cx + a0[0], h, cz + a0[1]], [cx + a1[0], h + 2, cz + a1[1]], 0.08), y);
      gb.add(bar([cx - 22, 26.5, cz], [cx + 8, 26.5, cz], 0.6), y); gb.add(boxGeo(V(cx + 5, 25, cz - 1.2), V(cx + 8, 26.2, cz + 1.2)), lam("concreteBlock", () => ({ color: "#9a9a96" })));
      gb.add(boxGeo(V(cx - 1, 26, cz - 1), V(cx + 1.3, 28.2, cz + 1)), y); gb.add(rod([cx - 16, 26.3, cz], [cx - 16, 14, cz], 0.03), M.black());
      gb.add(boxGeo(V(cx - 16.5, 12.6, cz - 0.5), V(cx - 15.5, 14, cz + 0.5)), M.steelDark());
      const tx = gx - 6.5, tz = gz + 12;
      gb.add(boxGeo(V(tx - 4, 1.0, tz - 1.2), V(tx + 2.4, 3.8, tz + 1.2)), M.white()); gb.add(boxGeo(V(tx + 2.5, 0.9, tz - 1.15), V(tx + 4.4, 3.0, tz + 1.15)), M.red());
      gb.add(boxGeo(V(tx + 3.6, 2.0, tz - 1.16), V(tx + 4.35, 2.8, tz + 1.16)), lam("truckGlass", () => ({ color: "#2a3a4a" })));
      for (const wx of [tx - 3, tx - 1.8, tx + 3.4]) for (const s of [-1, 1]) gb.add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 18).rotateX(Math.PI / 2).translate(wx, 0.5, tz + s * 1.1), M.black());
      for (let x = gx - 40; x < gx + 40; x += 2.5) gb.add(rod([x, 0, gz + 44], [x, 2.2, gz + 44], 0.035), M.steelDark());
      gb.add(boxGeo(V(gx - 40, 2.0, gz + 43.98), V(gx + 40, 2.05, gz + 44.02)), M.steelDark());
      const lf = lam("treeLeaf", () => ({ color: "#5f9a4a" })), tr = lam("trunk", () => ({ color: "#5a4030" }));
      for (let k = 0; k < 16; k++) { const x = gx - 60 + k * 8 + hh(k, 1) * 3, z = gz - 30 - hh(k, 2) * 20; gb.add(rod([x, 0, z], [x, 4, z], 0.3, 0.2), tr); gb.add(new THREE.SphereGeometry(3 + hh(k, 3) * 1.5, 12, 8).translate(x, 6, z), lf); }
    }

    // ================= outdoors: the mountain of hot dogs =================
    {
      const [mx, , mz] = MOUNT;
      gb.add(quadUp(mx - 300, mx + 300, mz - 300, mz + 300, 60, 60, 0), lam("mountGrass", () => ({ map: grassHD() })));
      gb.add(quadUp(mx - 14, mx + 14, mz - 14, mz + 14, 5, 5, 0.02), lam("concretePad", () => ({ map: concreteTex() })));
      // the chute from a conveyor tower, high above the pile
      const st = M.steel();
      for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) gb.add(bar([mx - 9 + ax, 0, mz - 4 + az], [mx - 9 + ax, 16, mz - 4 + az], 0.2), st);
      gb.add(bar([mx - 9, 16, mz - 4], [mx - 0.5, 14.5, mz - 0.3], 0.9, 0.6), st);
      // the pile: hot dogs on a growing cone (instanced; posed per frame)
      const N = 3400, dummy = new THREE.Object3D(), r = rng(245);
      const bun = new THREE.CapsuleGeometry(0.045 * 4.5, 0.19 * 4.5, 4, 8).rotateZ(Math.PI / 2).scale(1, 0.8, 1.25);
      const dog = new THREE.CapsuleGeometry(0.028 * 4.5, 0.25 * 4.5, 4, 8).rotateZ(Math.PI / 2).translate(0, 0.15, 0);
      this.pileBun = new THREE.InstancedMesh(bun, M.bun(), N); this.pileDog = new THREE.InstancedMesh(dog, M.sausage(), N);
      const spots: { p: THREE.Vector3; e: THREE.Euler; key: number }[] = [];
      for (let i = 0; i < N; i++) {
        const u = i / N, rad = 8 * Math.sqrt(1 - u) * (0.75 + 0.25 * r()), a = r() * Math.PI * 2, hgt = 9.5 * u ** 0.9;
        const p = new THREE.Vector3(mx + Math.cos(a) * rad * (1 - u * 0.15), 0.3 + hgt * (1 - (rad / 8) ** 1.5) + r() * 0.3, mz + Math.sin(a) * rad);
        // piled from the chute down: centre-bottom first, then outward and upward (a real heap under a chute)
        spots.push({ p, e: new THREE.Euler((r() - 0.5) * 0.8, r() * Math.PI, (r() - 0.5) * 0.6), key: Math.hypot(p.x - mx, p.z - mz) * 0.55 + p.y + r() * 0.6 });
      }
      spots.sort((a2, b2) => a2.key - b2.key).forEach((sp, i) => {
        dummy.position.copy(sp.p); dummy.rotation.copy(sp.e); dummy.updateMatrix();
        this.pileBun.setMatrixAt(i, dummy.matrix); this.pileDog.setMatrixAt(i, dummy.matrix);
      });
      this.pileN = N;
      for (const im of [this.pileBun, this.pileDog]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; R.add(im); }
      const lf = lam("treeLeaf", () => ({ color: "#5f9a4a" })), tr = lam("trunk", () => ({ color: "#5a4030" }));
      for (let k = 0; k < 18; k++) { const x = mx - 70 + k * 8 + hh(k, 5) * 3, z = mz - 45 - hh(k, 6) * 25; gb.add(rod([x, 0, z], [x, 4, z], 0.3, 0.2), tr); gb.add(new THREE.SphereGeometry(3 + hh(k, 7) * 1.5, 12, 8).translate(x, 6, z), lf); }
    }

    // ================= outdoors: the warehouse entrance at opening time =================
    {
      const [wx, , wz] = ENTR;
      gb.add(quadUp(wx - 300, wx + 300, wz - 300, wz + 300, 80, 80, 0), lam("asphaltLot", () => ({ map: asphaltTex() })));
      gb.add(quadUp(wx - 60, wx + 60, wz - 0.1, wz + 5, 30, 2, 0.04), lam("sidewalk", () => ({ map: concreteTex() })));
      for (let x = wx - 50; x < wx + 50; x += 2.8) gb.add(quadUp(x - 0.06, x + 0.06, wz + 9, wz + 15, 1, 1, 0.03), M.white());
      const fw = lam("facade", () => ({ map: ribWallTex("facade", "#d6d8d6") }));
      gb.add(wallZ(wx - 60, wx + 60, 0, 11, wz - 0.4, 30, 2.75), fw);
      gb.add(boxGeo(V(wx - 60, 8.2, wz - 0.4), V(wx + 60, 9.2, wz - 0.3)), M.red());
      gb.add(boxGeo(V(wx - 60, 9.2, wz - 0.4), V(wx + 60, 9.5, wz - 0.3)), lam("bandBlue", () => ({ color: "#1f4f9a" })));
      // the entrance: a canopy on posts, two big glass door pairs, a door mat; a cart corral of carts
      gb.add(boxGeo(V(wx - 4.5, 4.6, wz - 0.4), V(wx + 4.5, 5.0, wz + 4)), M.white()); gb.add(boxGeo(V(wx - 4.55, 4.4, wz + 3.9), V(wx + 4.55, 4.65, wz + 4.05)), M.red());
      for (const x of [-4.3, 4.3]) gb.add(boxGeo(V(wx + x - 0.12, 0, wz + 3.7), V(wx + x + 0.12, 4.6, wz + 3.94)), M.steelDark());
      for (const [a, b] of [[-3.6, -0.6], [0.6, 3.6]] as const) {
        gb.add(boxGeo(V(wx + a, 0, wz - 0.42), V(wx + b, 3.4, wz - 0.38)), lam("doorGlass", () => ({ color: "#30485e" })));
        for (const x of [a, (a + b) / 2, b]) gb.add(boxGeo(V(wx + x - 0.05, 0, wz - 0.38), V(wx + x + 0.05, 3.4, wz - 0.33)), M.steelDark());
        gb.add(boxGeo(V(wx + a, 3.35, wz - 0.38), V(wx + b, 3.45, wz - 0.33)), M.steelDark());
      }
      for (let k = 0; k < 6; k++) cartGeo(gb, wx - 9.5 - k * 0.32, wz + 2.2, Math.PI);
      gb.add(rod([wx - 8.8, 0, wz + 1.6], [wx - 8.8, 1.0, wz + 1.6], 0.04), M.steelDark()); gb.add(rod([wx - 8.8, 1.0, wz + 1.6], [wx - 11.8, 1.0, wz + 1.6], 0.04), M.steelDark());
      for (let k = 0; k < 4; k++) gb.add(rod([wx - 3.4 + k * 1.1, 0, wz + 4.2], [wx - 3.4 + k * 1.1, 0.9, wz + 4.2], 0.12), M.yellow());
      // parked cars further out, light poles
      for (let k = 0; k < 10; k++) {
        const x = wx - 22 + k * 5.2, z = wz + 12 + (k % 2) * 0.6, col = ["#c8302a", "#e8e8e6", "#2a3a5a", "#7a7e84", "#1a1a1e"][k % 5];
        gb.add(boxGeo(V(x - 0.9, 0.3, z - 2.1), V(x + 0.9, 1.0, z + 2.1)), lam("car" + col, () => ({ color: col })));
        gb.add(boxGeo(V(x - 0.8, 1.0, z - 1.0), V(x + 0.8, 1.5, z + 1.2)), lam("carGlass", () => ({ color: "#3a4a5a" })));
        for (const sz of [-1.4, 1.4]) for (const sx of [-0.85, 0.85]) gb.add(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 14).rotateZ(Math.PI / 2).translate(x + sx, 0.33, z + sz), M.black());
      }
      for (const x of [-18, 0, 18]) { gb.add(rod([wx + x, 0, wz + 20], [wx + x, 11, wz + 20], 0.15, 0.1), M.steelDark()); gb.add(boxGeo(V(wx + x - 0.9, 10.8, wz + 19.7), V(wx + x + 0.9, 11.1, wz + 20.3)), M.steelDark()); }
    }

    ob.build(R); gb.build(R);
    void rng; void grassHD;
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

    // ---- the plant rising, the pile growing, the cash in the vault, the sausages on the line ----
    const rise = id === 10 ? smooth((t - BUILT_T) / 1.1) : 1;
    this.plant.scale.set(1, Math.max(0.02, rise), 1); this.plant.visible = rise > 0.02;
    const pk = id === 11 ? pileK(t) : 1;
    const n = Math.max(1, Math.round(this.pileN * pk));
    this.pileBun.count = n; this.pileDog.count = n;
    this.vaultCash.scale.y = id === 8 ? 0.3 + 0.7 * smooth((t - POUR_T) / 2.2) : 1;
    const beltV = 0.55, L0 = FACT[0] - 7.2, BL = 14.4;
    this.sausages.forEach((g, i) => { const x = (((i * 0.225 + beltV * t) % BL) + BL) % BL; g.position.set(L0 + x, 0.92, FACT[2] - 0.4); g.visible = id === 10; });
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
    void clamp01; void add; void EXHIBIT; void hh;
    return focus;
  }
}
export { clamp01, hh };
