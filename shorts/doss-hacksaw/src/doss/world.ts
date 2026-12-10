// The whole place as one three.js scene, every set far from the others.
// Outdoors (x < 2500): the top of the Maeda Escarpment ("Hacksaw Ridge") on Okinawa, 1945: a shell-torn plateau of
// rubble, craters, shattered tree stumps, boulders the riflemen shelter behind, barbed wire; the cliff face (layered
// rock) drops ~22 m to the base, with cargo nets hanging down it; the base below, where the rescued are laid out.
// Indoors/elsewhere: the 1942 training camp (barracks, a parade ground, the flag) and the White House lawn (a white
// porticoed facade, a podium, flags). update(id, f, camera) poses everything for shot `id` at frame f.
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
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, alias, RIDGE, CLIFF_H, BASE_Y, ROCKS, NETS_X, CAMP, LAWN, FREEZE_ID, FREEZE_T,
  lowerY, T0, faceZ,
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

const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 10: { az: 170, el: 38 }, 11: { az: 160, el: 38 }, 13: { az: 160, el: 38 }, 15: { az: 170, el: 38 }, 18: { az: 150, el: 35 }, 20: { az: 165, el: 22 }, 19: { az: 120, el: 25 } };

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
  private rope!: THREE.Mesh; private flags: THREE.Mesh[] = [];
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
    const names: LightName[] = ["day", "golden", "night", "fire", "winter", "inside"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), gb = new Batch();
    void planksHD; void stoneHD;
    const wood = lam("woodDark", () => ({ color: "#6a4228" })), woodL = lam("woodLight", () => ({ color: "#a8743f" })), white = lam("paintWhite", () => ({ color: "#f2efe6" }));
    const brass = lam("brassW", () => ({ color: "#d4a54a" })), copper = lam("copper", () => ({ color: "#c8743c" })), steel = lam("steelK", () => ({ map: steelTex() }));

    // ================= the escarpment: the plateau on top, the cliff face, the base =================
    {
      const dirt = lam("rubbleDirt", () => ({ map: rubbleTex() })), rockM = lam("cliffRock", () => ({ map: strataTex() }));
      // the plateau (y = 0 for z < 0), gently rolling, with the far enemy-held ridges rising beyond
      const plat = new THREE.PlaneGeometry(240, 200, 120, 100).rotateX(-Math.PI / 2).translate(0, 0, -100);
      { const p = plat.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = clamp01(-z / 3);
        p.setY(i, edge * (0.25 * Math.sin(x * 0.7) * Math.sin(z * 0.6) + 0.15 * Math.sin(x * 2.1 + z * 1.3)) + Math.max(0, -z - 60) * 0.12); } plat.computeVertexNormals();
        const uv = plat.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 34); }
      gb.add(plat, dirt);
      // the cliff face: a ragged wall from the edge down to the base (bulging strata), and the base below
      const face = new THREE.PlaneGeometry(240, CLIFF_H + 1, 160, 40).translate(0, -(CLIFF_H + 1) / 2, 0);
      { const p = face.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = clamp01((y + CLIFF_H) / CLIFF_H);
        p.setZ(i, faceZ(y) + (1 - u * u) * (0.35 * Math.sin(x * 0.45 + y * 0.3) * Math.sin(y * 0.9) + 0.2 * Math.sin(x * 1.7 - y * 1.1)) - 0.15); } face.computeVertexNormals();
        const uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 24, uv.getY(i) * 2.4); }
      gb.add(face, rockM);
      gb.add(quadUp(-120, 120, 1.0, 140, 60, 35, BASE_Y), lam("baseGround", () => ({ map: rubbleTex() })));
      // boulders (the riflemen's cover), scattered rocks, craters, stumps, barbed wire, sandbags
      const rockGeo = (seed: number, s: number) => { const g = new THREE.IcosahedronGeometry(s, 3); const p = g.attributes.position; const a1 = hh(seed, 1) * 6, a2 = hh(seed, 2) * 6;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x / s * 2.3 + a1) * Math.cos(z / s * 2.1 + a2) + 0.08 * Math.sin(y / s * 4 + a1 + a2); p.setXYZ(i, x * n * 1.3, Math.max(-0.25 * s, y * n * 0.78), z * n); }
        g.deleteAttribute("normal"); const m = mergeVertices(g); m.computeVertexNormals(); return m; };
      ROCKS.forEach(([x, z, s2], i) => gb.add(rockGeo(i, s2).translate(x, 0.45 * s2, z), lam("boulder", () => ({ map: strataTex() }))));
      for (let k = 0; k < 90; k++) { const x = -40 + hh(k, 1) * 80, z = -2 - hh(k, 2) * 60, s2 = 0.15 + hh(k, 3) * 0.5; if (Math.abs(x - 0.4) < 4.5 && z > -24 && z < -2) continue; gb.add(rockGeo(k + 20, s2).translate(x, 0.1 * s2, z), lam("boulder", () => ({ map: strataTex() }))); }
      for (let k = 0; k < 26; k++) { const x = -30 + hh(k, 4) * 60, z = -4 - hh(k, 5) * 50, r = 0.8 + hh(k, 6) * 1.6;
        gb.add(new THREE.TorusGeometry(r, 0.22, 5, 18).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 0.05, z), dirt);
        gb.add(new THREE.CircleGeometry(r * 0.95, 18).rotateX(-Math.PI / 2).translate(x, 0.03, z), lam("craterDark", () => ({ color: "#4a3a2e" }))); }
      for (let k = 0; k < 30; k++) { const x = -40 + hh(k, 7) * 80, z = -6 - hh(k, 8) * 60, h = 1.2 + hh(k, 9) * 2.5; if (Math.abs(x - 0.4) < 4.5 && z > -24) continue;
        gb.add(new THREE.CylinderGeometry(0.1, 0.18, h, 6).translate(x, h / 2, z), lam("stump", () => ({ color: "#4a3a2c" })));
        gb.add(new THREE.ConeGeometry(0.12, 0.4, 5).rotateZ(0.6).translate(x + 0.1, h + 0.1, z), lam("stump", () => ({ color: "#4a3a2c" }))); }
      for (let x = -14; x < 14; x += 2.2) { gb.add(rod([x, 0, -15.5], [x + 0.1, 1.1, -15.5], 0.035), lam("wirePost", () => ({ color: "#3a3028" }))); for (const y of [0.4, 0.8]) gb.add(rod([x, y, -15.5], [x + 2.2, y + 0.05, -15.4], 0.008), lam("wire", () => ({ color: "#2a2a2a" }))); }
      for (let k = 0; k < 14; k++) { const x = -14 + k * 1.0; if (x > -5) continue; gb.add(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8).rotateZ(Math.PI / 2).translate(x, 0.17 + (k % 2) * 0.3, -9.6 - (k % 2) * 0.05), lam("sandbag", () => ({ color: "#a8946a" }))); }
      // the cargo nets down the face (rope grid), the anchor stump at the edge the rope runs round
      const netM = lam("netRope", () => ({ color: "#c8b48a" }));
      for (const nx of NETS_X) {
        const zAt = (y: number) => faceZ(y) + 0.55;
        for (let k = -6; k <= 6; k++) { const x = nx + k * 0.38; for (let y = 0; y > -CLIFF_H; y -= 1.0) gb.add(rod([x, y, zAt(y) - 0.2], [x, y - 1.0, zAt(y - 1.0) - 0.2], 0.018), netM); }
        for (let y = 0; y > -CLIFF_H; y -= 0.45) gb.add(rod([nx - 2.3, y, zAt(y) - 0.2], [nx + 2.3, y, zAt(y) - 0.2], 0.016), netM);
      }
      gb.add(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 8).translate(2.2, 0.45, -1.6), lam("stump", () => ({ color: "#4a3a2c" })));
      // far ridges (enemy-held high ground) and Okinawa's hills behind the base
      for (let k = 0; k < 16; k++) gb.add(new THREE.SphereGeometry(1, 16, 8).scale(40 + hh(k, 1) * 40, 10 + hh(k, 2) * 14, 25).translate(-200 + k * 28, -2, -110 - hh(k, 3) * 40), lam("farRidge", () => ({ color: "#6a6a50" })));
      for (let k = 0; k < 12; k++) gb.add(new THREE.SphereGeometry(1, 16, 8).scale(50 + hh(k, 4) * 40, 18 + hh(k, 5) * 12, 30).translate(-200 + k * 36, BASE_Y - 4, 150 + hh(k, 6) * 40), lam("greenHill", () => ({ color: "#5d7a40" })));
      // the rope (posed per frame) from the anchor to the man being lowered
      this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6).translate(0, -0.5, 0), lam("ropeLive", () => ({ color: "#d8c49a" })));
      this.rope.visible = false; R.add(this.rope);
    }

    // ================= the training camp =================
    {
      const [cx, , cz] = CAMP;
      gb.add(quadUp(cx - 60, cx + 60, cz - 40, cz + 40, 30, 20, 0), lam("campDirt", () => ({ map: campDirtTex() })));
      const wood = lam("barrackWood", () => ({ map: sidingTex() })), roofM = lam("barrackRoof", () => ({ map: roofHD("#5a5e52") }));
      for (const [bx, bz, w] of [[-9, -10, 12], [5, -11, 14], [-24, -4, 12], [20, -6, 12]] as const) {
        gb.add(boxGeo(V(cx + bx - w / 2, 0, cz + bz - 4), V(cx + bx + w / 2, 3.2, cz + bz + 4)), wood);
        const g = new THREE.BufferGeometry(), x0 = cx + bx - w / 2 - 0.3, x1 = cx + bx + w / 2 + 0.3, z0 = cz + bz - 4.4, z1 = cz + bz + 4.4, zm = cz + bz;
        g.setAttribute("position", new THREE.Float32BufferAttribute([x0, 3.2, z1, x1, 3.2, z1, x1, 5.0, zm, x0, 3.2, z1, x1, 5.0, zm, x0, 5.0, zm, x1, 3.2, z0, x0, 3.2, z0, x0, 5.0, zm, x1, 3.2, z0, x0, 5.0, zm, x1, 5.0, zm], 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w / 2, 0, w / 2, 2, 0, 0, w / 2, 2, 0, 2, 0, 0, w / 2, 0, w / 2, 2, 0, 0, w / 2, 2, 0, 2], 2)); g.computeVertexNormals();
        gb.add(g, roofM);
        for (let k = 0; k < Math.floor(w / 2); k++) gb.add(boxGeo(V(cx + bx - w / 2 + 0.7 + k * 2, 1.2, cz + bz + 4.0), V(cx + bx - w / 2 + 1.7 + k * 2, 2.3, cz + bz + 4.05)), lam("winDark", () => ({ color: "#34404a" })));
        gb.add(boxGeo(V(cx + bx - 0.6, 0, cz + bz + 4.0), V(cx + bx + 0.6, 2.3, cz + bz + 4.06)), lam("doorGreen", () => ({ color: "#3a4a34" })));
        gb.add(boxGeo(V(cx + bx - 1.2, 0, cz + bz + 4.0), V(cx + bx + 1.2, 0.3, cz + bz + 5.0)), lam("step", () => ({ color: "#8a7a62" })));
      }
      gb.add(rod([cx + 9, 0, cz - 3], [cx + 9, 11, cz - 3], 0.08), lam("pole", () => ({ color: "#d8d8d8" })));
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4, 12, 1).translate(1.3, 0, 0), lam("usFlag", () => ({ map: flagTex(), side: THREE.DoubleSide })));
      flag.position.set(cx + 9.08, 10.2, cz - 3); R.add(flag); this.flags.push(flag);
      for (let x = -40; x < 40; x += 3) gb.add(rod([cx + x, 0, cz - 18], [cx + x, 1.3, cz - 18], 0.05), lam("fencePost", () => ({ color: "#6a5a44" })));
      gb.add(boxGeo(V(cx - 40, 1.0, cz - 18.03), V(cx + 40, 1.08, cz - 17.97)), lam("fencePost", () => ({ color: "#6a5a44" })));
      for (let k = 0; k < 8; k++) gb.add(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8).rotateZ(Math.PI / 2).translate(cx - 4 + k * 0.85, 0.17, cz - 5), lam("sandbag", () => ({ color: "#a8946a" })));
      for (let k = 0; k < 10; k++) { const x = cx - 50 + k * 11, z = cz - 30 - hh(k, 1) * 8; gb.add(rod([x, 0, z], [x, 4, z], 0.25, 0.18), lam("trunk", () => ({ color: "#5a4632" }))); gb.add(new THREE.SphereGeometry(3 + hh(k, 2) * 1.5, 12, 8).translate(x, 6, z), lam("pine", () => ({ color: "#3f6a34" }))); }
    }

    // ================= the White House lawn (October 1945) =================
    {
      const [lx, , lz] = LAWN;
      gb.add(quadUp(lx - 60, lx + 60, lz - 40, lz + 40, 40, 30, 0), lam("lawnGrass", () => ({ map: lawnTex() })));
      const white = lam("whStone", () => ({ color: "#f2efe6" }));
      // the porticoed white facade behind: a long block, columns, a pediment-less balustrade, windows
      gb.add(boxGeo(V(lx - 26, 0, lz - 30), V(lx + 26, 13, lz - 18)), lam("whWall", () => ({ map: facadeHD("whFront", 52, 13, { wall: "#f4f1e8", shutter: "#e8e4da" }) })));
      for (let k = 0; k < 6; k++) gb.add(new THREE.CylinderGeometry(0.55, 0.6, 11, 16).translate(lx - 6.5 + k * 2.6, 5.5, lz - 15.5), white);
      gb.add(new THREE.CylinderGeometry(7.6, 7.6, 0.9, 32, 1, false, 0, Math.PI).rotateY(Math.PI / 2).translate(lx, 11.5, lz - 18), white);
      gb.add(boxGeo(V(lx - 8, 11.0, lz - 18.2), V(lx + 8, 11.9, lz - 14.8)), white);
      for (let k = 0; k < 30; k++) gb.add(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 8).translate(lx - 7.6 + k * 0.52, 12.3, lz - 15.0), white);
      gb.add(boxGeo(V(lx - 8, 0, lz - 18), V(lx + 8, 0.6, lz - 14)), white);
      // the podium, two flags on stands, rows of chairs behind the men
      gb.add(boxGeo(V(lx + 2.2, 0, lz - 1.6), V(lx + 2.9, 1.15, lz - 1.0)), lam("podium", () => ({ color: "#5a3a24" })));
      for (const x of [-3.2, 4.0]) { gb.add(rod([lx + x, 0, lz - 3], [lx + x, 3.6, lz - 3], 0.03), lam("brassPole", () => ({ color: "#c8a24a" }))); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0, 10, 1).translate(0.75, 0, 0), lam("usFlag", () => ({ map: flagTex(), side: THREE.DoubleSide }))); fl.position.set(lx + x + 0.03, 3.0, lz - 3); R.add(fl); this.flags.push(fl); }
      for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 10; k++) { const x = lx - 6 + k * 1.3, z = lz + 5 + r2 * 1.2; gb.add(boxGeo(V(x - 0.25, 0.44, z - 0.25), V(x + 0.25, 0.48, z + 0.25)), lam("chair", () => ({ color: "#d8d2c4" }))); }
      for (let k = 0; k < 8; k++) { const x = lx - 40 + k * 11; gb.add(new THREE.SphereGeometry(4 + hh(k, 3) * 2, 12, 8).scale(1, 1.2, 1).translate(x, 6, lz - 26 - hh(k, 4) * 6), lam("elm", () => ({ color: "#4f7a3a" }))); gb.add(rod([x, 0, lz - 26], [x, 3, lz - 26], 0.3), lam("trunk", () => ({ color: "#5a4632" }))); }
    }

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
    const t = id === FREEZE_ID ? FREEZE_T : f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id0, f0);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.03; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 110);
    if (!indoor) Rr = Math.max(Rr, 30);
    if (id === 10 || id === 13 || id === 15 || id === 20) Rr = Math.max(Rr, 45);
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
    // battle haze over the ridge: warm smoke-grey fog, nearer on top (the lawn and camp stay clear)
    const ridge = c.pos[0] < 2500;
    this.fog.near = ridge ? 40 : 120; this.fog.far = ridge ? 260 : 1400;
    if (ridge && s.light === "day") this.fog.color.setRGB(0.62, 0.56, 0.5);
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * 0.004, d = 1500 + (i % 3) * 200, w = 520 + (i % 4) * 160;
      m.position.set(cam.position.x + Math.cos(a) * d, cam.position.y + 220 + (i % 4) * 90, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = true;
    }

    // ---- the rope (shots 17-19): from the anchor stump over the edge to the man being lowered ----
    this.rope.visible = id === 18 || id === 19;
    if (this.rope.visible) {
      const y = id === 18 ? lowerY(t) + 1.25 : -2.6 - 1.4 * Math.sin(t * 0.8), A = V(2.2, 0.75, -1.6), Bp = V(3.6, y, faceZ(y) + 0.5);
      const d = Bp.clone().sub(A); this.rope.position.copy(A); this.rope.scale.set(1, d.length(), 1);
      this.rope.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
    }
    this.flags.forEach((fl, i) => { const p = fl.geometry.attributes.position as THREE.BufferAttribute; if (!fl.userData.x0) fl.userData.x0 = Float32Array.from(p.array as Float32Array);
      const x0 = fl.userData.x0 as Float32Array; for (let k = 0; k < p.count; k++) { const x = x0[k * 3]; p.setZ(k, 0.12 * x * Math.sin(x * 2.6 - t * 6 + i)); } p.needsUpdate = true; });
    void smooth; void T0; void FREEZE_ID; void FREEZE_T; void RIDGE;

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
