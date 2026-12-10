// The whole place as one three.js scene, every set far from the others.
// Outdoors (x < 2500): the 1900 town street (cobbles, stone pavements, Haussmann-style facades with mansard roofs, gas
// lamps, the tyre shop's green storefront with its striped awning), which runs east into a poplar-lined country road
// through fields to the 1926 auberge (stone inn, tiled roof, terrace, sign).
// Indoors: the modern restaurant kitchen (stainless pass, copper pans, the hood, stoves) with a mountain of tyres rising
// behind its back wall; the tyre shop's interior (counter, brass register, tyres on racks and in stacks, the red books);
// the auberge's dining room (white cloths, beams, the inspector's table).
// Cars (vehicles.ts) are posed per shot. update(id, f, camera) poses everything for shot `id` at frame f.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, house } from "./build";
import { ctex, cloudHD, cobbleHD, stoneHD, planksHD, roofHD, facadeHD, beamHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import { buildCar1900, buildCar1920, driveCar, Car, tyreGeo, rubberMat, wheel, Wheel } from "./vehicles";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, alias, KITCHEN, SHOP, INN, STREET, SHOPFRONT_Z, ROAD_Z, INN_X, INN_FRONT_Z,
  COUNTER_Y, COUNTER_Z, loneX, carAway, roadCarX, queueX, wearAt, T0, ICON_T, ROLL_T, T1,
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

const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 140, el: 55 }, 19: { az: 140, el: 55 }, 20: { az: 140, el: 55 }, 10: { az: 120, el: 35 } };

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
  private lone!: Car; private kerb: Car[] = []; private roadCar!: Car; private queue: Car[] = []; private parked: Car[] = [];
  private wornMats: THREE.Material[] = [];
  private leaf!: THREE.Group; private rollTyre!: Wheel; private pile = new THREE.Group(); private bookTable = new THREE.Group();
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
    const wood = lam("woodDark", () => ({ color: "#6a4228" })), woodL = lam("woodLight", () => ({ color: "#a8743f" })), white = lam("paintWhite", () => ({ color: "#f2efe6" }));
    const brass = lam("brassW", () => ({ color: "#d4a54a" })), copper = lam("copper", () => ({ color: "#c8743c" })), steel = lam("steelK", () => ({ map: steelTex() }));

    // ================= the modern kitchen (+ the tyre mountain) =================
    {
      const [kx, , kz] = KITCHEN;
      ob.add(quadUp(kx - 16, kx + 16, kz - 16, kz + 12, 16, 14, 0), lam("kitchenFloor", () => ({ map: tileTex("kfloor", "#8f8a84", "#96918a", "#5a5650", 8) })));
      // the back wall (metro tiles) with the pass in front of it, heat lamps, plates, the hood, copper pans on a rail
      ob.add(boxGeo(V(kx - 6, 0, kz - 2.6), V(kx + 6, 3.0, kz - 2.4)), lam("metro", () => ({ map: metroTex() })));
      ob.add(boxGeo(V(kx - 6.05, 3.0, kz - 2.65), V(kx + 6.05, 3.12, kz - 2.35)), steel);
      ob.add(boxGeo(V(kx - 4, 0, kz - 2.0), V(kx + 4, 0.9, kz - 1.15)), steel);
      ob.add(boxGeo(V(kx - 4.05, 0.9, kz - 2.05), V(kx + 4.05, 0.94, kz - 1.1)), steel);
      for (let x = -3.8; x < 4; x += 0.95) ob.add(boxGeo(V(kx + x, 0.12, kz - 1.149), V(kx + x + 0.85, 0.82, kz - 1.14)), lam("doorSteel", () => ({ color: "#d6dade" })));
      ob.add(boxGeo(V(kx - 4, 1.58, kz - 2.4), V(kx + 4, 1.62, kz - 2.05)), steel);
      for (let x = -3.6; x < 3.8; x += 0.5) for (let k = 0; k < 6; k++) ob.add(new THREE.CylinderGeometry(0.13, 0.11, 0.018, 20).translate(kx + x, 1.63 + k * 0.022, kz - 2.22), white);
      for (const x of [-2.4, -0.8, 0.8, 2.4]) {
        ob.add(rod([kx + x, 3.0, kz - 1.6], [kx + x, 2.15, kz - 1.6], 0.012), lam("blackRod", () => ({ color: "#222" })));
        ob.add(new THREE.ConeGeometry(0.16, 0.2, 18, 1, true).translate(kx + x, 2.07, kz - 1.6), lam("lampShade", () => ({ color: "#c0392b", side: THREE.DoubleSide })));
        const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16).rotateX(Math.PI / 2), glowMat(2.2, 1.4, 0.6)); bulb.position.set(kx + x, 1.97, kz - 1.6); bulb.layers.set(NOINK); R.add(bulb);
      }
      ob.add(rod([kx - 3.5, 2.55, kz - 2.32], [kx + 3.5, 2.55, kz - 2.32], 0.02), brass);
      for (let k = 0; k < 9; k++) {
        const x = kx - 3.2 + k * 0.8, r = 0.11 + 0.05 * hh(k, 1), y = 2.2 - r;
        ob.add(rod([x, 2.55, kz - 2.3], [x, y + r + 0.15, kz - 2.3], 0.008), brass);
        ob.add(new THREE.CylinderGeometry(r, r * 0.9, r * 0.9, 20, 1, false).rotateX(Math.PI / 2).translate(x, y, kz - 2.28), copper);
        ob.add(rod([x, y + r, kz - 2.28], [x, y + r + 0.15, kz - 2.28], 0.012), copper);
      }
      // side lines: stoves with burner glow and pots (left), prep tables with boards and vegetables (right)
      for (const s of [-1, 1]) {
        const x0 = kx + s * 3.0;
        ob.add(boxGeo(V(x0 - 0.5, 0, kz - 1.0), V(x0 + 0.5, 0.9, kz + 3.5)), steel);
        ob.add(boxGeo(V(x0 - 0.52, 0.9, kz - 1.02), V(x0 + 0.52, 0.94, kz + 3.52)), s < 0 ? lam("stoveTop", () => ({ color: "#2a2a2e" })) : steel);
      }
      for (let k = 0; k < 4; k++) {
        const z = kz - 0.4 + k * 1.0, x = kx - 3.0;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 24).rotateX(Math.PI / 2), glowMat(1.6, 0.6, 0.2)); ring.position.set(x, 0.945, z); ring.layers.set(NOINK); R.add(ring);
        ob.add(new THREE.CylinderGeometry(0.17, 0.16, 0.24, 22).translate(x, 1.07, z), k % 2 ? copper : steel);
        ob.add(new THREE.CylinderGeometry(0.175, 0.175, 0.02, 22).translate(x, 1.2, z), steel);
        ob.add(new THREE.SphereGeometry(0.025, 8, 6).translate(x, 1.225, z), lam("blackKnob", () => ({ color: "#1a1a1a" })));
      }
      for (let k = 0; k < 3; k++) {
        const z = kz - 0.3 + k * 1.2, x = kx + 3.0;
        ob.add(boxGeo(V(x - 0.3, 0.94, z - 0.2), V(x + 0.3, 0.97, z + 0.2)), lam("board", () => ({ color: "#d9b07a" })));
        for (let j = 0; j < 4; j++) ob.add(new THREE.SphereGeometry(0.045, 12, 8).translate(x - 0.2 + j * 0.12, 1.0, z + 0.08 * Math.sin(j * 2)), lam(["tomato", "lemon", "lime", "onion"][(j + k) % 4], () => ({ color: ["#d8322a", "#f2d23c", "#7ab83a", "#e8d6b8"][(j + k) % 4] })));
      }
      const hood = boxGeo(V(kx - 3.2, 2.3, kz - 2.4), V(kx + 3.2, 2.36, kz - 1.0)); void hood;
      // the tyre mountain: columns of stacked tyres rising behind the back wall (a stepped heap, highest at the middle)
      const sm = stackMat();
      for (let i = -12; i <= 12; i++) for (let j = 0; j < 10; j++) {
        const x = kx + i * 0.72 + (j % 2) * 0.36, z = kz - 3.3 - j * 0.68;
        const n = Math.max(4, Math.round(38 - Math.abs(i) * 2.0 - j * 1.1 + 4 * hh(i * 7 + j, 2) - (j === 0 ? 10 : 0)));
        gb.add(tyreStack(n).translate(x, 0, z), sm);
        gb.add(new THREE.CircleGeometry(0.17, 14).rotateX(-Math.PI / 2).translate(x, n * 0.23 + 0.005, z), lam("tyreHole", () => ({ color: "#0e0e10" })));
      }
      // a few tyre stacks inside the kitchen too (by the stoves), the loose one in shot 20 rolls in (posed)
      for (const [x, z, n] of [[-4.3, -1.5, 6], [4.4, -1.4, 7], [4.4, -0.7, 4]] as const) gb.add(tyreStack(n).translate(kx + x, 0, kz + z), sm);
      this.rollTyre = wheel(0.36, 0.22, "disc", "#b9bec6"); R.add(this.rollTyre.g); this.rollTyre.g.visible = false;
      // the warehouse round it all: dark walls, a roof with skylights (no shadows from the roof)
      const wh = lam("warehouse", () => ({ color: "#5a5e66" }));
      ob.add(wallZ(kx - 18, kx + 18, 0, 16, kz - 12, 6, 3), wh); ob.add(wallX(kz - 12, kz + 12, 0, 16, kx - 18, 6, 3, true), wh); ob.add(wallX(kz - 12, kz + 12, 0, 16, kx + 18, 6, 3), wh);
      const roofM = new THREE.Mesh(new THREE.PlaneGeometry(36, 24).rotateX(Math.PI / 2).translate(kx, 16, kz), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.34, 0.38) })); R.add(roofM);
      for (let k = -2; k <= 2; k++) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(4, 18).rotateX(Math.PI / 2).translate(kx + k * 6, 15.95, kz), glowMat(1.5, 1.6, 1.7)); sl.layers.set(NOINK); R.add(sl); }
    }

    // ================= the tyre shop (interior) =================
    {
      const [sx, , sz] = SHOP;
      ob.add(quadUp(sx - 5.2, sx + 5.2, sz - 3.4, sz + 6, 5, 4.5, 0), lam("planksHD", () => ({ map: planksHD() })));
      ob.add(boxGeo(V(sx - 5.2, 0, sz - 3.5), V(sx + 5.2, 4.4, sz - 3.3)), lam("shopPanel", () => ({ map: panelTex("shopPanel", "#5f7a5a", "#4a6246") })));
      ob.add(boxGeo(V(sx - 5.4, 0, sz - 3.5), V(sx - 5.2, 4.4, sz + 6)), lam("shopPanel", () => ({ map: panelTex("shopPanel", "#5f7a5a", "#4a6246") })));
      ob.add(boxGeo(V(sx + 5.2, 0, sz - 3.5), V(sx + 5.4, 4.4, sz + 6)), lam("shopPanel", () => ({ map: panelTex("shopPanel", "#5f7a5a", "#4a6246") })));
      ob.add(boxGeo(V(sx - 5.2, 0, sz - 3.3), V(sx + 5.2, 1.0, sz - 3.25)), wood);
      for (let x = -4.6; x <= 4.6; x += 2.3) ob.add(boxGeo(V(sx + x - 0.12, 3.9, sz - 3.3), V(sx + x + 0.12, 4.15, sz + 6)), lam("beamHD", () => ({ map: beamHD() })));
      // the counter: dark panelled front, a lighter top
      ob.add(boxGeo(V(sx - 2.6, 0, sz + COUNTER_Z - 0.45), V(sx + 2.6, COUNTER_Y - 0.04, sz + COUNTER_Z)), wood);
      for (let x = -2.4; x < 2.5; x += 0.8) ob.add(boxGeo(V(sx + x, 0.15, sz + COUNTER_Z), V(sx + x + 0.62, 0.85, sz + COUNTER_Z + 0.02)), lam("counterPanel", () => ({ color: "#7d4f2e" })));
      ob.add(boxGeo(V(sx - 2.7, COUNTER_Y - 0.04, sz + COUNTER_Z - 0.5), V(sx + 2.7, COUNTER_Y, sz + COUNTER_Z + 0.05)), woodL);
      // the brass cash register (ornate box, sloping keyboard, a drawer, an empty top plate)
      const rx = sx + 1.15, rz = sz + COUNTER_Z - 0.25;
      ob.add(boxGeo(V(rx - 0.22, COUNTER_Y, rz - 0.18), V(rx + 0.22, COUNTER_Y + 0.32, rz + 0.12)), brass);
      ob.add(boxGeo(V(rx - 0.22, COUNTER_Y, rz + 0.12), V(rx + 0.22, COUNTER_Y + 0.14, rz + 0.26)), lam("brassDark", () => ({ color: "#b88a3a" })));
      for (let k = 0; k < 12; k++) ob.add(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10).translate(rx - 0.18 + (k % 6) * 0.07, COUNTER_Y + 0.16 + Math.floor(k / 6) * 0.05, rz + 0.17 + Math.floor(k / 6) * 0.04), white);
      ob.add(boxGeo(V(rx - 0.16, COUNTER_Y + 0.32, rz - 0.12), V(rx + 0.16, COUNTER_Y + 0.44, rz - 0.1)), lam("plate", () => ({ color: "#f2e6c0" })));
      ob.add(rod([rx + 0.24, COUNTER_Y + 0.12, rz], [rx + 0.36, COUNTER_Y + 0.3, rz], 0.012), brass);
      ob.add(new THREE.SphereGeometry(0.03, 10, 8).translate(rx + 0.36, COUNTER_Y + 0.3, rz), lam("knob", () => ({ color: "#2a2a2a" })));
      // the pile of red guidebooks on the counter
      { const pb = new Batch(); for (let k = 0; k < 9; k++) pb.add(boxGeo(V(sx - 1.95 + (k % 2) * 0.02, COUNTER_Y + k * 0.032, sz + COUNTER_Z - 0.38), V(sx - 1.67 + (k % 2) * 0.02, COUNTER_Y + k * 0.032 + 0.03, sz + COUNTER_Z - 0.18)), lam("bookRed", () => ({ color: "#b8252c" }))); pb.build(this.pile); R.add(this.pile); }
      this.leaf = openBook(R, [sx - 0.8, COUNTER_Y, sz - 0.85]);
      // tyres hung on wooden racks on the back wall, stacks on the floor at both ends
      const rub = rubberMat(0);
      for (const y of [2.15, 3.3]) {
        ob.add(boxGeo(V(sx - 5, y + 0.3, sz - 3.3), V(sx + 5, y + 0.38, sz - 3.12)), woodL);
        for (let x = -4.5; x <= 4.6; x += 0.78) { ob.add(rod([sx + x, y + 0.34, sz - 3.2], [sx + x, y + 0.34, sz - 2.95], 0.02), woodL); ob.add(tyreGeo(0.34, 0.14, 28).translate(sx + x, y, sz - 3.05), rub); }
      }
      const sm = stackMat();
      for (const [x, z, n] of [[-4.4, -2.6, 9], [-3.7, -2.7, 7], [-4.4, -1.9, 5], [3.8, -2.6, 8], [4.5, -2.5, 10], [4.4, -1.7, 4], [-4.3, 1.4, 3], [4.3, 1.6, 4]] as const) gb.add(tyreStack(n).translate(sx + x, 0, sz + z), sm);
      // shelves of tins, a wall clock, pendant lamps, a framed road map, an enamel plaque on the back wall
      ob.add(boxGeo(V(sx - 2.4, 1.55, sz - 3.3), V(sx + 2.4, 1.59, sz - 3.0)), woodL);
      for (let k = 0; k < 16; k++) ob.add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12).translate(sx - 2.2 + k * 0.29, 1.67, sz - 3.12), lam(["tinR", "tinB", "tinY"][k % 3], () => ({ color: ["#b8312c", "#2f5f9a", "#d8a83a"][k % 3] })));
      ob.add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 28).rotateX(Math.PI / 2).translate(sx + 2.9, 2.75, sz - 3.27), lam("clockFace", () => ({ map: ctex("clock", 256, 256, (g) => { g.fillStyle = "#f6f0de"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#5a3a20"; g.stroke(); g.fillStyle = "#222"; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.fillRect(124 + Math.cos(a) * 100, 124 + Math.sin(a) * 100, 8, 8); } g.lineWidth = 7; g.strokeStyle = "#222"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 60); g.moveTo(128, 128); g.lineTo(176, 140); g.stroke(); }) })));
      ob.add(boxGeo(V(sx - 0.9, 2.3, sz - 3.3), V(sx + 0.9, 3.1, sz - 3.26)), lam("plaque", () => ({ map: signTex("plaque", "PNEUS", "réparations · montage", "#1d3b6a", "#f2e6c0") })));
      for (const x of [-2.3, 0, 2.3]) {
        ob.add(rod([sx + x, 4.4, sz - 0.4], [sx + x, 3.1, sz - 0.4], 0.01), lam("blackRod", () => ({ color: "#222" })));
        ob.add(new THREE.ConeGeometry(0.22, 0.18, 20, 1, true).translate(sx + x, 3.02, sz - 0.4), lam("enamelGreen", () => ({ color: "#2d5a3c", side: THREE.DoubleSide })));
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(2.4, 1.9, 1.1)); bl.position.set(sx + x, 2.93, sz - 0.4); bl.layers.set(NOINK); R.add(bl);
      }
    }

    // ================= the auberge's dining room =================
    {
      const [ix, , iz] = INN;
      ob.add(quadUp(ix - 6, ix + 6, iz - 5, iz + 6, 6, 5.5, 0), lam("innFloor", () => ({ map: tileTex("innFloor", "#b45a3a", "#a8543a", "#6a3a28", 8) })));
      ob.add(boxGeo(V(ix - 6, 0, iz - 5.2), V(ix + 6, 3.6, iz - 5)), lam("innPlaster", () => ({ map: plasterTex("innPlaster", "#efe2c6") })));
      ob.add(boxGeo(V(ix - 6.2, 0, iz - 5.2), V(ix - 6, 3.6, iz + 6)), lam("innPlaster", () => ({ map: plasterTex("innPlaster", "#efe2c6") })));
      ob.add(boxGeo(V(ix + 6, 0, iz - 5.2), V(ix + 6.2, 3.6, iz + 6)), lam("innPlaster", () => ({ map: plasterTex("innPlaster", "#efe2c6") })));
      ob.add(boxGeo(V(ix - 6, 0, iz - 5.0), V(ix + 6, 1.0, iz - 4.95)), wood);
      for (let x = -5; x <= 5; x += 2.5) ob.add(boxGeo(V(ix + x - 0.14, 3.2, iz - 5), V(ix + x + 0.14, 3.45, iz + 6)), lam("beamHD", () => ({ map: beamHD() })));
      // a window with daylight on the back wall, a dresser with plates, framed pictures
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), glowMat(1.6, 1.65, 1.5)); win.position.set(ix + 2.6, 1.9, iz - 4.94); win.layers.set(NOINK); R.add(win);
      ob.add(boxGeo(V(ix + 1.85, 1.05, iz - 4.98), V(ix + 3.35, 1.12, iz - 4.85)), white);
      for (const dx of [-0.75, 0, 0.75]) ob.add(boxGeo(V(ix + 2.6 + dx - 0.04, 1.1, iz - 4.95), V(ix + 2.6 + dx + 0.04, 2.7, iz - 4.9)), white);
      ob.add(boxGeo(V(ix - 3.6, 0, iz - 4.9), V(ix - 1.6, 2.1, iz - 4.4)), wood);
      for (let k = 0; k < 6; k++) ob.add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 20).rotateX(Math.PI / 2).translate(ix - 3.3 + (k % 3) * 0.6, 1.4 + Math.floor(k / 3) * 0.4, iz - 4.38), lam("plateBlue", () => ({ map: ctex("plateBlue", 128, 128, (g) => { g.fillStyle = "#f6f3ea"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#2f5f9a"; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.stroke(); }) })));
      // tables with white cloths: the inspector's at the origin, more behind
      const cloth = lam("tablecloth", () => ({ map: clothTex() }));
      for (const [x, z] of [[0, 0], [-2.4, -2.2], [2.4, -2.4], [-2.9, 1.6], [3.1, 1.2]] as const) {
        ob.add(boxGeo(V(ix + x - 0.5, 0.62, iz + z - 0.45), V(ix + x + 0.5, 0.78, iz + z + 0.45)), cloth);
        ob.add(rod([ix + x, 0, iz + z], [ix + x, 0.62, iz + z], 0.05), wood);
        ob.add(new THREE.CylinderGeometry(0.22, 0.04, 0.03, 16).translate(ix + x, 0.015, iz + z), wood);
        ob.add(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8).translate(ix + x + 0.2, 0.87, iz + z - 0.2), lam("candle", () => ({ color: "#f6f0dc" })));
        ob.add(new THREE.CylinderGeometry(0.035, 0.05, 0.02, 10).translate(ix + x + 0.2, 0.79, iz + z - 0.2), brass);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6).scale(1, 1.8, 1), glowMat(2.4, 1.6, 0.6)); fl.position.set(ix + x + 0.2, 0.985, iz + z - 0.2); fl.layers.set(NOINK); R.add(fl);
        ob.add(new THREE.CylinderGeometry(0.03, 0.025, 0.12, 10, 1, true).translate(ix + x - 0.22, 0.85, iz + z - 0.12), lam("wineGlass", () => ({ color: "#d8e6ee" })));
        ob.add(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 10).translate(ix + x - 0.22, 0.815, iz + z - 0.12), lam("wine", () => ({ color: "#7a1a2a" })));
      }
      // the inspector's soup: a plate, a bowl of orange soup, bread
      ob.add(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 24).translate(ix, 0.79, iz + 0.05), white);
      ob.add(new THREE.CylinderGeometry(0.12, 0.08, 0.07, 24, 1, true).translate(ix, 0.835, iz + 0.05), white);
      ob.add(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 24).translate(ix, 0.855, iz + 0.05), lam("soup", () => ({ color: "#e08a3a" })));
      ob.add(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8).rotateZ(Math.PI / 2).translate(ix + 0.26, 0.82, iz + 0.2), lam("bread", () => ({ color: "#d8a050" })));
      for (const [x, z] of [[0, -0.62], [-2.4, -2.85], [2.4, -3.05], [-2.9, 0.95], [3.1, 0.55]] as const) {
        ob.add(boxGeo(V(ix + x - 0.22, 0.44, iz + z - 0.2), V(ix + x + 0.22, 0.48, iz + z + 0.2)), wood);
        ob.add(boxGeo(V(ix + x - 0.22, 0.48, iz + z - 0.24), V(ix + x + 0.22, 1.0, iz + z - 0.2)), wood);
      }
    }

    // ================= the 1900 street, the country road, the auberge =================
    {
      const [x0, , z0] = STREET;
      gb.add(quadUp(x0 - 90, x0 + 54, z0 - 4, z0 + 4, 36, 2, 0.0), lam("cobbleHD", () => ({ map: cobbleHD() })));
      for (const s of [-1, 1]) {
        gb.add(quadUp(x0 - 90, x0 + 54, s < 0 ? z0 - 6.5 : z0 + 4, s < 0 ? z0 - 4 : z0 + 6.5, 48, 1, 0.14), lam("flags", () => ({ map: stoneHD("flags", ["#c9c2b4", "#bdb6a8", "#d2cbbd", "#b8b1a3"], "#8f887a") })));
        gb.add(boxGeo(V(x0 - 90, 0, s < 0 ? z0 - 4.12 : z0 + 4), V(x0 + 54, 0.14, s < 0 ? z0 - 4 : z0 + 4.12)), lam("kerb", () => ({ color: "#a8a196" })));
      }
      // facades both sides (stone, shutters, balconies by the cornice), mansard roofs with dormers and chimneys
      const cols = ["#e8dcc4", "#e3d3b8", "#ead9bd", "#dfd2bd", "#efe3cc"], shut = ["#5a7a6a", "#7a5a4a", "#4a5e7a", "#6a6a5a"];
      const blocks: [number, number][] = [];
      for (let x = -88; x < 50; ) { const w = 8 + Math.round(hh(x, 3) * 4); blocks.push([x, w]); x += w; }
      blocks.forEach(([bx, w], i) => {
        for (const s of [-1, 1]) {
          const fz = s < 0 ? SHOPFRONT_Z : -SHOPFRONT_Z, h = 13 + Math.round(hh(i, s + 3) * 4), wall = cols[(i + (s > 0 ? 2 : 0)) % cols.length];
          const isShop = s < 0 && bx <= -4 && bx + w >= 4;
          const fm = lam(`fac${i}_${s}`, () => ({ map: facadeHD(`street${i}_${s}`, w, h - 4.2, { wall, shutter: shut[i % shut.length] }) }));
          // upper floors (facade texture) over a ground floor of shopfronts
          gb.add(s < 0 ? wallZ(bx, bx + w, 4.2, h, fz, 1, 1) : wallZ(bx, bx + w, 4.2, h, fz, 1, 1, true), fm);
          gb.add(boxGeo(V(bx, 0, s < 0 ? fz - 10 : fz), V(bx + w, h, s < 0 ? fz : fz + 10)), lam("buildingSide", () => ({ color: "#d8ccb4" })));
          gb.add(boxGeo(V(bx - 0.05, 4.05, s < 0 ? fz - 0.05 : fz - 0.25), V(bx + w + 0.05, 4.3, s < 0 ? fz + 0.25 : fz + 0.05)), lam("cornice", () => ({ color: "#f2ead8" })));
          gb.add(boxGeo(V(bx - 0.05, h - 0.25, s < 0 ? fz - 0.05 : fz - 0.4), V(bx + w + 0.05, h, s < 0 ? fz + 0.4 : fz + 0.05)), lam("cornice", () => ({ color: "#f2ead8" })));
          // iron balcony rail on the second floor
          for (let k = 0; k < Math.floor(w / 0.25); k++) gb.add(rod([bx + 0.2 + k * 0.25, 7.0, fz - s * 0.32], [bx + 0.2 + k * 0.25, 7.9, fz - s * 0.32], 0.012), lam("iron", () => ({ color: "#2a2a30" })));
          gb.add(boxGeo(V(bx + 0.1, 6.95, s < 0 ? fz : fz - 0.4), V(bx + w - 0.1, 7.0, s < 0 ? fz + 0.4 : fz)), lam("iron", () => ({ color: "#2a2a30" })));
          gb.add(boxGeo(V(bx + 0.1, 7.88, s < 0 ? fz + 0.3 : fz - 0.34), V(bx + w - 0.1, 7.93, s < 0 ? fz + 0.34 : fz - 0.3)), lam("iron", () => ({ color: "#2a2a30" })));
          // mansard: a steep slate slope + flat top, dormers, chimneys
          const mz = s < 0 ? fz : fz, back = s < 0 ? fz - 10 : fz + 10;
          const roofG = new THREE.BufferGeometry();
          const yA = h, yB = h + 3.2, dz = s < 0 ? -1.4 : 1.4;
          roofG.setAttribute("position", new THREE.Float32BufferAttribute([bx, yA, mz, bx + w, yA, mz, bx + w, yB, mz + dz, bx, yA, mz, bx + w, yB, mz + dz, bx, yB, mz + dz,
            bx, yB, mz + dz, bx + w, yB, mz + dz, bx + w, yB, back, bx, yB, mz + dz, bx + w, yB, back, bx, yB, back], 3));
          roofG.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w / 2, 0, w / 2, 1.6, 0, 0, w / 2, 1.6, 0, 1.6, 0, 0, w / 2, 0, w / 2, 4, 0, 0, w / 2, 4, 0, 4], 2));
          if (s > 0) { const p = roofG.attributes.position; for (let k = 0; k < p.count; k += 3) { const a = [p.getX(k + 1), p.getY(k + 1), p.getZ(k + 1)]; p.setXYZ(k + 1, p.getX(k + 2), p.getY(k + 2), p.getZ(k + 2)); p.setXYZ(k + 2, a[0], a[1], a[2]); } }
          roofG.computeVertexNormals();
          gb.add(roofG, lam("slateHD", () => ({ map: roofHD("#5d6672", true) })));
          for (let k = 0; k < Math.floor(w / 2.6); k++) {
            const dx = bx + 1.3 + k * 2.6;
            gb.add(boxGeo(V(dx - 0.45, h + 0.4, s < 0 ? fz - 0.9 : fz + 0.3), V(dx + 0.45, h + 1.9, s < 0 ? fz - 0.3 : fz + 0.9)), lam("dormer", () => ({ color: "#ece3d0" })));
            gb.add(boxGeo(V(dx - 0.3, h + 0.6, s < 0 ? fz - 0.29 : fz + 0.28), V(dx + 0.3, h + 1.6, s < 0 ? fz - 0.28 : fz + 0.29)), lam("dormerGlass", () => ({ color: "#4a6a8a" })));
          }
          gb.add(boxGeo(V(bx + w - 1.4, h + 3.0, back - s * 2.5 - 0.4), V(bx + w - 0.6, h + 4.6, back - s * 2.5 + 0.4)), lam("chimney", () => ({ color: "#b06a4a" })));
          // ground floor: painted shopfronts (glass, pilasters, a fascia) except the tyre shop, built below
          if (!isShop) {
            const pc = ["#2d4a3a", "#6a2a2a", "#2a3a5a", "#5a4a2a"][(i + (s > 0 ? 1 : 0)) % 4];
            gb.add(s < 0 ? wallZ(bx, bx + w, 0, 4.2, fz, 1, 1) : wallZ(bx, bx + w, 0, 4.2, fz, 1, 1, true), lam("pierStone", () => ({ color: "#d8ccb4" })));
            gb.add(boxGeo(V(bx + 0.5, 0, s < 0 ? fz : fz - 0.12), V(bx + w - 0.5, 3.6, s < 0 ? fz + 0.12 : fz)), lam("shopPaint" + pc, () => ({ color: pc })));
            gb.add(boxGeo(V(bx + 0.8, 0.8, s < 0 ? fz + 0.12 : fz - 0.14), V(bx + w - 0.8, 2.9, s < 0 ? fz + 0.14 : fz - 0.12)), lam("shopGlass", () => ({ color: "#3d5570" })));
            gb.add(boxGeo(V(bx + 0.6, 3.05, s < 0 ? fz + 0.12 : fz - 0.2), V(bx + w - 0.6, 3.5, s < 0 ? fz + 0.2 : fz - 0.12)), lam("fascia" + pc, () => ({ color: pc })));
          }
        }
      });
      // the tyre shop's storefront: green woodwork, two windows with tyres behind, the door, a sign, a striped awning
      const g1 = lam("shopGreen", () => ({ color: "#2f5a3e" })), gl = lam("shopGlassShop", () => ({ color: "#5d7f9a" }));
      const fz = SHOPFRONT_Z;
      gb.add(wallZ(x0 - 4.8, x0 + 4.8, 0, 4.2, fz - 0.02, 1, 1), lam("pierStone", () => ({ color: "#d8ccb4" })));
      gb.add(boxGeo(V(x0 - 4.5, 0, fz), V(x0 + 4.5, 0.7, fz + 0.18)), g1);
      gb.add(boxGeo(V(x0 - 4.5, 3.0, fz), V(x0 + 4.5, 3.9, fz + 0.22)), lam("shopSign", () => ({ map: signTex("shopSign", "PNEUS  ·  CYCLES  ·  AUTOMOBILES", "", "#1e2a24", "#e8c45a") })));
      for (const x of [-4.5, -1.0, 1.0, 4.3]) gb.add(boxGeo(V(x0 + x, 0, fz), V(x0 + x + 0.22, 3.0, fz + 0.2)), g1);
      for (const [a, b] of [[-4.28, -1.0], [1.22, 4.3]] as const) {
        gb.add(boxGeo(V(x0 + a, 0.7, fz + 0.04), V(x0 + b, 2.95, fz + 0.06)), gl);
        gb.add(boxGeo(V(x0 + a, 1.8, fz + 0.06), V(x0 + b, 1.84, fz + 0.1)), g1);
      }
      gb.add(boxGeo(V(x0 - 0.78, 0, fz - 0.6), V(x0 + 0.78, 2.6, fz + 0.01)), lam("doorDark", () => ({ color: "#2a2220" })));
      gb.add(boxGeo(V(x0 - 1.0, 2.6, fz), V(x0 + 1.0, 3.0, fz + 0.2)), g1);
      const sm = stackMat();
      for (const [x, n] of [[-3.2, 5], [-2.3, 7], [2.2, 6], [3.3, 4]] as const) gb.add(tyreStack(n).translate(x0 + x, 0.7, fz - 0.6), sm);
      for (const [x, z, n] of [[-3.4, -5.4, 4], [-2.6, -5.5, 6], [3.6, -5.5, 3]] as const) gb.add(tyreStack(n).translate(x0 + x, 0.14, z0 + z), sm);
      const awn = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.9).rotateX(-Math.PI / 2 + 0.42).translate(x0, 3.0, fz + 0.86), lam("awning", () => ({ map: awningTex("#c8282e", "#f4efe2"), side: THREE.DoubleSide })));
      R.add(awn);
      for (let k = 0; k < 23; k++) { const val = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.25, 3).rotateX(Math.PI).translate(x0 - 4.4 + k * 0.4, 2.52, fz + 1.72), lam(k % 2 ? "valR" : "valW", () => ({ color: k % 2 ? "#c8282e" : "#f4efe2" }))); R.add(val); }
      // the books table on the pavement (shot 12)
      const tb = new Batch();
      tb.add(boxGeo(V(x0 - 0.2, 0.88, z0 - 5.95), V(x0 + 1.6, 0.92, z0 - 5.15)), woodL);
      for (const [x, z] of [[-0.1, -5.9], [1.5, -5.9], [-0.1, -5.2], [1.5, -5.2]] as const) tb.add(rod([x0 + x, 0.14, z0 + z], [x0 + x, 0.88, z0 + z], 0.03), wood);
      for (let k = 0; k < 14; k++) tb.add(boxGeo(V(x0 + 0.05 + (k % 3) * 0.42, 0.92 + Math.floor(k / 3) * 0.035, z0 - 5.75), V(x0 + 0.33 + (k % 3) * 0.42, 0.952 + Math.floor(k / 3) * 0.035, z0 - 5.45)), lam("bookRed", () => ({ color: "#b8252c" })));
      tb.build(this.bookTable); R.add(this.bookTable);
      // gas lamps along both kerbs, a tree or two
      for (let x = -84; x < 50; x += 13) for (const s of [-1, 1]) {
        const z = s * 4.45;
        gb.add(rod([x0 + x, 0.14, z0 + z], [x0 + x, 3.6, z0 + z], 0.07, 0.05), lam("lampPost", () => ({ color: "#2e3a34" })));
        gb.add(new THREE.CylinderGeometry(0.22, 0.12, 0.5, 6).translate(x0 + x, 3.9, z0 + z), lam("lampHead", () => ({ color: "#f0e6c0" })));
        gb.add(new THREE.ConeGeometry(0.28, 0.25, 6).translate(x0 + x, 4.27, z0 + z), lam("lampPost", () => ({ color: "#2e3a34" })));
      }
      // ---- east of the town: the country road, fields, poplars, farms, hills ----
      gb.add(quadUp(x0 + 50, x0 + 900, z0 - 3.2, z0 + 3.2, 60, 1, 0.01), lam("gravelRoad", () => ({ map: gravelTex() })));
      gb.add(quadUp(x0 - 200, x0 + 1200, z0 - 600, z0 + 600, 120, 120, -0.01), lam("field", () => ({ map: fieldTex() })));
      for (let x = 56; x < 880; x += 11) for (const s of [-1, 1]) {
        if (x > 360 && x < 470) continue; // the auberge's frontage is open
        const z = s * (5.2 + hh(x, s) * 0.6), ht = 9 + hh(x, s + 4) * 3;
        gb.add(rod([x0 + x, 0, z0 + z], [x0 + x, ht * 0.35, z0 + z], 0.16, 0.12), lam("trunk", () => ({ color: "#6a5a48" })));
        gb.add(new THREE.SphereGeometry(1, 10, 8).scale(1.3, ht * 0.42, 1.3).translate(x0 + x, ht * 0.62, z0 + z), lam("poplar", () => ({ color: "#5d8f3e" })));
      }
      for (let k = 0; k < 40; k++) { const x = 70 + k * 22 + hh(k, 1) * 10, s = k % 2 ? 1 : -1; gb.add(new THREE.SphereGeometry(1, 10, 6).scale(6 + hh(k, 2) * 6, 1.4, 1.2).translate(x0 + x, 0.6, z0 + s * (14 + hh(k, 3) * 20)), lam("hedge", () => ({ color: "#4f7d34" }))); }
      for (let k = 0; k < 14; k++) { const x = 100 + k * 60, s = k % 2 ? 1 : -1; house(gb, x0 + x, z0 + s * (60 + hh(k, 5) * 60), s > 0 ? Math.PI : 0, 9, 7, 6, k); }
      for (let k = 0; k < 24; k++) { const x = -100 + k * 60, s = k % 2 ? 1 : -1; gb.add(new THREE.SphereGeometry(1, 16, 10).scale(90 + hh(k, 1) * 60, 26 + hh(k, 2) * 22, 70).translate(x0 + x, -4, z0 + s * (300 + hh(k, 3) * 120)), lam("hill", () => ({ color: "#6f9e48" }))); }
      // the auberge (1926): stone walls, red tiled gable roof, shuttered windows, a door, a sign, a striped awning, a terrace
      const ax = INN_X, af = INN_FRONT_Z;
      const innFac = lam("innFac", () => ({ map: facadeHD("innFront", 18, 7, { wall: "#d8c8a8", shutter: "#3f6a4a", door: false }) }));
      gb.add(boxGeo(V(ax - 9, 0, af - 9), V(ax + 9, 7, af)), lam("innSide", () => ({ map: stoneHD("innStone") })));
      gb.add(wallZ(ax - 9, ax + 9, 0, 7, af + 0.01, 1, 1), innFac);
      const gable = new THREE.BufferGeometry();
      gable.setAttribute("position", new THREE.Float32BufferAttribute([ax - 9.6, 7, af + 0.8, ax + 9.6, 7, af + 0.8, ax + 9.6, 11, af - 4.5, ax - 9.6, 7, af + 0.8, ax + 9.6, 11, af - 4.5, ax - 9.6, 11, af - 4.5], 3));
      gable.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 8, 0, 8, 3, 0, 0, 8, 3, 0, 3], 2)); gable.computeVertexNormals();
      gb.add(gable, lam("tilesRed", () => ({ map: roofHD("#b4523a") })));
      gb.add(boxGeo(V(ax - 9.6, 7, af - 9.8), V(ax + 9.6, 11, af - 4.5)), lam("tilesRed", () => ({ map: roofHD("#b4523a") })));
      gb.add(boxGeo(V(ax - 0.9, 0, af - 0.2), V(ax + 0.9, 2.5, af + 0.06)), lam("innDoor", () => ({ color: "#5a3420" })));
      gb.add(boxGeo(V(ax - 3.2, 3.0, af), V(ax + 3.2, 3.9, af + 0.15)), lam("innSign", () => ({ map: signTex("innSign", "AUBERGE DU CARREFOUR", "restaurant · chambres", "#f2e6c8", "#6a2a1a") })));
      const awn2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.8).rotateX(-Math.PI / 2 + 0.38).translate(ax, 2.85, af + 0.82), lam("awning2", () => ({ map: awningTex("#2f6a4a", "#f4efe2"), side: THREE.DoubleSide })));
      R.add(awn2);
      gb.add(quadUp(ax - 9, ax + 9, af, af + 4.5, 9, 2.5, 0.06), lam("flags", () => ({ map: stoneHD("flags", ["#c9c2b4", "#bdb6a8", "#d2cbbd", "#b8b1a3"], "#8f887a") })));
      for (const x of [-6.5, -3.5, 3.5, 6.5]) {
        gb.add(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 20).translate(ax + x, 0.78, af + 2.4), lam("tableWhite", () => ({ color: "#f6f2e8" })));
        gb.add(rod([ax + x, 0, af + 2.4], [ax + x, 0.78, af + 2.4], 0.04), lam("iron", () => ({ color: "#2a2a30" })));
        for (const dz of [-0.6, 0.6]) gb.add(boxGeo(V(ax + x - 0.2, 0.44, af + 2.4 + dz - 0.2), V(ax + x + 0.2, 0.48, af + 2.4 + dz + 0.2)), lam("iron", () => ({ color: "#2a2a30" })));
      }
      for (let k = 0; k < 6; k++) { const x = ax - 8 + k * 3.2; gb.add(boxGeo(V(x - 0.5, 1.0, af + 0.02), V(x + 0.5, 1.25, af + 0.3)), lam("flowerBox", () => ({ color: "#6a3a20" }))); for (let j = 0; j < 5; j++) gb.add(new THREE.SphereGeometry(0.1, 8, 6).translate(x - 0.4 + j * 0.2, 1.32, af + 0.16), lam(j % 2 ? "geranium" : "leafG", () => ({ color: j % 2 ? "#d8323a" : "#3f7a34" }))); }
    }

    ob.build(R); gb.build(R);
    // ---- cars ----
    this.lone = buildCar1900("#7a1f22"); R.add(this.lone.root);
    for (const c of ["#2f5a3e", "#1f2f4a"]) { const k = buildCar1900(c); R.add(k.root); this.kerb.push(k); }
    this.roadCar = buildCar1900("#24406e"); R.add(this.roadCar.root);
    for (let w = 0; w <= 5; w++) this.wornMats.push(rubberMat(w / 5));
    for (const [c, d] of [["#6a1e24", "#e8d8b0"], ["#2a4a34", "#d8c8a0"], ["#2f4a6e", "#efe4c8"], ["#3a3a40", "#d8c8a0"], ["#7a6a3a", "#2a2a2a"]] as const) { const q = buildCar1920(c, d); R.add(q.root); this.queue.push(q); }
    for (const c of ["#4a2a5a", "#2a2a2e"]) { const p = buildCar1920(c); R.add(p.root); this.parked.push(p); }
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
    cam.fov = c.fov; cam.near = 0.03; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 110);
    if (!indoor) Rr = Math.max(Rr, 30);
    if (id === 1) Rr = 22;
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
    this.fog.near = indoor ? 60 : Math.max(L.fogNear, 120); this.fog.far = indoor ? 400 : Math.max(L.fogFar, 1400);
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * 0.004, d = 1500 + (i % 3) * 200, w = 520 + (i % 4) * 160;
      m.position.set(cam.position.x + Math.cos(a) * d, cam.position.y + 220 + (i % 4) * 90, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !indoor;
    }

    // ---- cars ----
    const all = [this.lone, ...this.kerb, this.roadCar, ...this.queue, ...this.parked];
    all.forEach((cc) => (cc.root.visible = false));
    if (id === 5) { const x = loneX(t); driveCar(this.lone, x, 1.0, 0, x, 0, 0.012 * Math.sin(t * 23)); }
    if (id === 9 || id === 2 || id === 12) this.kerb.forEach((k, i) => { const p = id === 9 ? carAway(i, t) : { x: i ? 11 : -9, z: -2.6 }; driveCar(k, p.x, p.z, 0, p.x, 0, 0.01 * Math.sin(t * 20 + i)); });
    if (id === 10) {
      const x = roadCarX(t); driveCar(this.roadCar, x, ROAD_Z, 0, x, 0, 0.015 * Math.sin(t * 17));
      const w = Math.round(wearAt(t) * 5), near = this.roadCar.wheels.find((ww) => ww.g.position.x < 0 && ww.g.position.z > 0)!;
      near.tyre.material = this.wornMats[w];
    } else this.roadCar.wheels.forEach((ww) => (ww.tyre.material = this.wornMats[0]));
    if (id === 16 || id === 17 || id === 13) {
      this.queue.forEach((q, k) => { const x = id === 17 ? queueX(k, t) : INN_X - 6 - k * 5.4 + 0.9; driveCar(q, x, -1.6, 0, x, 0, 0.006 * Math.sin(t * 18 + k)); if (id === 13 && k > 1) q.root.visible = false; });
      this.parked.forEach((p, k) => driveCar(p, INN_X + 8 + k * 5.2, -1.6, 0, 0));
    }
    // ---- the book's page flips (shot 8), the tyre rolls in (shot 20) ----
    if (id === 8) { const u = clamp01((t - ICON_T[1] + 0.25) / 0.5), u2 = clamp01((t - ICON_T[3] + 0.25) / 0.5); this.leaf.rotation.z = Math.PI * smooth(u > 0.999 ? u2 : u) * 0.98; this.leaf.visible = true; }
    else { this.leaf.rotation.z = 0; }
    this.leaf.parent!.visible = id === 8; this.pile.visible = id >= 7; this.bookTable.visible = id === 12;
    this.rollTyre.g.visible = false;
    void ROLL_T;
    void T0; void T1; void hh; void COUNTER_Z;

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
