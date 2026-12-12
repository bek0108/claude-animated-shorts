// The whole place as one three.js scene, every set far from the others.
// The street: an asphalt road along x (lane lines, a crossing), kerbs and pavements, storefronts on both sides, street
// lamps, planters, a parked works van; the open square manhole at the origin (a steel frame, orange cones round it, the
// broken old cover in pieces beside it), its concrete shaft with a steel ladder down to the brick sewer tunnel that runs
// under the road (a walkway, a channel of water); the round manhole down the road. The shiny square cover and the round
// iron cover are moving pieces.
// Elsewhere: the workshop (square covers stacked on pallets) and the blueprint studio for the diagrams.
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
  HOLE_W, COVER_W, SHAFT_Y, TUN_Y, TUN_R, TUN_FLOOR, RHOLE, SHOP, DIAG, coverAt, roundAt,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const asphaltTex = () => rep(ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#4a4d52"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "30,32,36" : "120,122,128"},${(0.2 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5 + r() * 2, 1.5 + r() * 2); }
  for (let i = 0; i < 10; i++) { g.strokeStyle = "rgba(25,26,30,0.5)"; g.lineWidth = 2 + r() * 3; g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(30,32,38,0.25)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 80, 30 + r() * 60, r() * 3, 0, 7); g.fill(); }
}));
const paveTex = () => rep(ctex("pavement", 512, 512, (g, r) => {
  g.fillStyle = "#b8b4ac"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) for (let y = 0; y < 512; y += 128) { g.fillStyle = `rgba(${r() < 0.5 ? "255,252,246" : "150,146,138"},${(0.12 + r() * 0.12).toFixed(2)})`; g.fillRect(x + 3, y + 3, 122, 122); }
  g.strokeStyle = "#8a8680"; g.lineWidth = 4; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
}));
/** shiny steel tread plate (diamond pattern) for the new square cover */
const treadTex = () => ctex("treadPlate", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#d8dde2"); gr.addColorStop(0.5, "#f2f4f6"); gr.addColorStop(1, "#c4cad0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < 512; x += 40) { g.save(); g.translate(x, y); g.rotate((y / 40) % 2 ? 0.8 : -0.8); g.fillStyle = "#a8b0b8"; g.fillRect(-12, -3, 24, 6); g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(-12, -3, 24, 2); g.restore(); }
  g.strokeStyle = "#8a9298"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 498);
});
const rustTex = () => ctex("rustPlate", 256, 256, (g, r) => {
  g.fillStyle = "#6a4a36"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "140,70,30" : "50,40,34"},${(0.3 + r() * 0.4).toFixed(2)})`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 4, 0, 7); g.fill(); }
});
/** a cast-iron round cover: raised rings and a grid, worn bright on the bumps */
const ironTex = () => ctex("ironCover", 512, 512, (g) => {
  g.fillStyle = "#3e4246"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#6a7076"; g.lineWidth = 10; for (const r2 of [240, 200, 120]) { g.beginPath(); g.arc(256, 256, r2, 0, 7); g.stroke(); }
  g.lineWidth = 8; for (let k = -160; k <= 160; k += 40) { const h = Math.sqrt(Math.max(0, 196 * 196 - k * k)); g.beginPath(); g.moveTo(256 + k, 256 - h); g.lineTo(256 + k, 256 + h); g.stroke(); g.beginPath(); g.moveTo(256 - h, 256 + k); g.lineTo(256 + h, 256 + k); g.stroke(); }
  g.fillStyle = "#8a9096"; g.beginPath(); g.arc(256, 256, 34, 0, 7); g.fill();
});
const concreteTex = () => rep(ctex("shaftConcrete", 256, 256, (g, r) => {
  g.fillStyle = "#8e8a84"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,58,54" : "170,166,160"},${(0.15 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(60,80,60,0.25)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 20 + r() * 50, 0, 0, 7); g.fill(); }
}));
const brickTex = () => rep(ctex("sewerBrick", 512, 512, (g, r) => {
  g.fillStyle = "#5a3e30"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = -((y / 32) % 2) * 32; x < 512; x += 64) { g.fillStyle = `rgb(${120 + Math.floor(r() * 40)},${66 + Math.floor(r() * 24)},${48 + Math.floor(r() * 16)})`; g.fillRect(x + 3, y + 3, 58, 26); }
  for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(40,70,50,0.25)"; g.beginPath(); g.ellipse(r() * 512, 300 + r() * 212, 20 + r() * 60, 10 + r() * 30, 0, 0, 7); g.fill(); }
}));
/** a storefront: a sign band (no lettering), big windows with a lit interior, a door; brick or plaster above */
const shopTex = (k: number) => ctex("shop" + k, 512, 768, (g, r) => {
  const walls = ["#c87a5a", "#e2c79a", "#9ab0c4", "#d8a0a0", "#c8c0b0", "#a8c49a"], awn = ["#d84a3a", "#2a6ae0", "#2a9a5a", "#e8a02a", "#7a4ab0", "#333a44"];
  g.fillStyle = walls[k % 6]; g.fillRect(0, 0, 512, 768);
  for (let y = 40; y < 420; y += 130) for (let x = 40; x < 512; x += 150) { g.fillStyle = "#2a3a50"; g.fillRect(x, y, 80, 100); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 6, y + 6, 24, 88); g.strokeStyle = "#f4f0e8"; g.lineWidth = 6; g.strokeRect(x, y, 80, 100); }
  g.fillStyle = awn[k % 6]; g.fillRect(0, 470, 512, 50);
  g.fillStyle = "#ffe8b0"; g.fillRect(30, 540, 300, 200); g.fillStyle = "rgba(160,120,80,0.6)"; for (let i = 0; i < 5; i++) g.fillRect(50 + i * 56, 640, 36, 80);
  g.strokeStyle = "#2a2a2e"; g.lineWidth = 10; g.strokeRect(30, 540, 300, 200); g.beginPath(); g.moveTo(180, 540); g.lineTo(180, 740); g.stroke();
  g.fillStyle = "#3a2a20"; g.fillRect(370, 560, 100, 208); g.fillStyle = "#c8a040"; g.fillRect(450, 660, 8, 8);
  void r;
});
const blueprintTex = () => ctex("blueprint", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 450, 80, 512, 512, 760); gr.addColorStop(0, "#2d5fa8"); gr.addColorStop(1, "#0f2350"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(170,210,255,0.16)"; g.lineWidth = 2; for (let k = 0; k <= 1024; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
  g.strokeStyle = "rgba(170,210,255,0.3)"; g.lineWidth = 3; for (let k = 0; k <= 1024; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
});
const floorTex = () => rep(ctex("shopFloor", 512, 512, (g, r) => {
  g.fillStyle = "#9a958c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "70,66,60" : "190,186,178"},0.2)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(60,50,40,0.2)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); }
}));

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
/** a ground tile from x0..x1, z0..z1 at y, UVs in world metres x uvPerM, with optional square or round holes cut out */
const holedTile = (x0: number, x1: number, z0: number, z1: number, y: number, uvPerM: number, holes: { x: number; z: number; w?: number; r?: number }[]) => {
  const sh = new THREE.Shape(); sh.moveTo(x0, -z0); sh.lineTo(x1, -z0); sh.lineTo(x1, -z1); sh.lineTo(x0, -z1); sh.closePath();
  for (const h of holes) { const p = new THREE.Path(); if (h.r) p.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true); else { const w = (h.w ?? 1) / 2; p.moveTo(h.x - w, -h.z - w); p.lineTo(h.x - w, -h.z + w); p.lineTo(h.x + w, -h.z + w); p.lineTo(h.x + w, -h.z - w); p.closePath(); } sh.holes.push(p); }
  const g = new THREE.ShapeGeometry(sh, 48); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) * uvPerM, pos.getZ(k) * uvPerM);
  return g;
};
const tiles = (b: Batch, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, tile: number, uvPerM: number, y: number) => {
  for (let x = x0; x < x1; x += tile) for (let z = z0; z < z1; z += tile) b.add(holedTile(x, Math.min(x + tile, x1), z, Math.min(z + tile, z1), y, uvPerM, []), m);
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });

// ---------------- the world ----------------
const SUN_SHOT: Record<number, { az?: number; el?: number }> = Object.fromEntries([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 16, 17, 18, 19, 20, 21].map((i) => [i, { az: 140, el: 74 }]));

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
  private cover = new THREE.Group(); private round = new THREE.Group(); private broken = new THREE.Group();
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
    const gb = new Batch(), ob = new Batch();
    const asphalt = lam("asphalt", () => ({ map: asphaltTex() })), pave = lam("pavement", () => ({ map: paveTex() })), kerb = lam("kerb", () => ({ color: "#a8a49c" }));
    const white = lam("lineWhite", () => ({ color: "#f2f0e8" })), steel = lam("frameSteel", () => ({ color: "#5a5e64" })), conc = lam("shaftConcrete", () => ({ map: concreteTex() }));

    // ================= the street =================
    {
      // the road (z -4..4): two 2 m tiles with the manhole openings cut out, 1 m tiles round them, 4 m tiles further off
      const SQ = { x0: -1, x1: 1, z0: -1, z1: 1 }, RD = { x0: RHOLE[0] - 1, x1: RHOLE[0] + 1, z0: RHOLE[2] - 1, z1: RHOLE[2] + 1 };
      gb.add(holedTile(SQ.x0, SQ.x1, SQ.z0, SQ.z1, 0, 0.25, [{ x: 0, z: 0, w: HOLE_W + 0.12 }]), asphalt);
      gb.add(holedTile(RD.x0, RD.x1, RD.z0, RD.z1, 0, 0.25, [{ x: RHOLE[0], z: RHOLE[2], r: HOLE_W / 2 + 0.06 }]), asphalt);
      const inside = (x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }) => x >= r.x0 - 1e-6 && x + 1 <= r.x1 + 1e-6 && z >= r.z0 - 1e-6 && z + 1 <= r.z1 + 1e-6;
      for (let x = -24; x < 24; x += 1) for (let z = -4; z < 4; z += 1) { if (inside(x, z, SQ) || inside(x, z, RD)) continue; gb.add(holedTile(x, x + 1, z, z + 1, 0, 0.25, []), asphalt); }
      for (let x = -200; x < 200; x += 4) { if (x >= -24 && x < 24) continue; for (let z = -4; z < 4; z += 4) gb.add(holedTile(x, x + 4, z, z + 4, 0, 0.25, []), asphalt); }
      // lane lines (dashed centre line at z 0 skipped near the hole), a zebra crossing
      for (let x = -200; x < 200; x += 6) { if (Math.abs(x - 0) < 3 || Math.abs(x - RHOLE[0]) < 3) continue; gb.add(quadUp(x, x + 3, -0.06 + 2.0, 0.06 + 2.0, 1, 1, 0.012), white); }
      for (let k = 0; k < 8; k++) gb.add(quadUp(-14, -11, -3.6 + k, -3.1 + k, 1, 1, 0.012), white);
      // kerbs and pavements, a strip of pavement tiles
      for (const s2 of [-1, 1]) {
        gb.add(boxGeo(V(-200, 0, s2 > 0 ? 4 : -4.2), V(200, 0.15, s2 > 0 ? 4.2 : -4)), kerb);
        tiles(gb, pave, -200, 200, s2 > 0 ? 4.2 : -8, s2 > 0 ? 8 : -4.2, 8, 0.5, 0.15);
      }
      // storefronts on both sides (no lettering), roofs, street lamps, planters with trees
      for (let i = -30; i <= 30; i++) for (const s2 of [-1, 1]) {
        const x = i * 6.2 + (s2 > 0 ? 0 : 3), w = 6.0, h = 9 + hh(i * 3 + s2, 1) * 6, z = s2 * 8;
        const m = lam("shop" + ((i + 40 + (s2 > 0 ? 0 : 3)) % 6), () => ({ map: shopTex((i + 40 + (s2 > 0 ? 0 : 3)) % 6) }));
        const geo = boxGeo(V(x - w / 2, 0, s2 > 0 ? z : z - 8), V(x + w / 2, h, s2 > 0 ? z + 8 : z));
        const uv = geo.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), uv.getY(k) * h / 13.5);
        gb.add(geo, m); gb.add(boxGeo(V(x - w / 2 - 0.1, h, s2 > 0 ? z - 0.2 : z - 8), V(x + w / 2 + 0.1, h + 0.4, s2 > 0 ? z + 8 : z + 0.2)), lam("cornice", () => ({ color: "#e8e4dc" })));
      }
      const pole = lam("lampPole", () => ({ color: "#3a3e44" })), leaf = lam("streetTree", () => ({ color: "#4f8a3a" })), trunk = lam("treeTrunk", () => ({ color: "#6a4a32" }));
      for (let x = -54; x <= 60; x += 12) for (const s2 of [-1, 1]) {
        gb.add(rod([x, 0.15, s2 * 4.6], [x, 5.2, s2 * 4.6], 0.07), pole); gb.add(rod([x, 5.2, s2 * 4.6], [x, 5.2, s2 * 3.6], 0.05), pole);
        gb.add(boxGeo(V(x - 0.25, 5.0, s2 * 3.6 - 0.15), V(x + 0.25, 5.15, s2 * 3.6 + 0.15)), pole);
        if (Math.abs(x + 6) > 5) { gb.add(boxGeo(V(x + 5.5, 0.15, s2 * 5.2 - 0.5), V(x + 6.5, 0.6, s2 * 5.2 + 0.5)), lam("planter", () => ({ color: "#8a8478" })));
        gb.add(rod([x + 6, 0.6, s2 * 5.2], [x + 6, 2.6, s2 * 5.2], 0.1), trunk); gb.add(new THREE.IcosahedronGeometry(1.3, 1).translate(x + 6, 3.3, s2 * 5.2), leaf); }
      }
      // the parked works van (white with an orange stripe, no lettering)
      const van = lam("vanWhite", () => ({ color: "#f2f2ee" })), vanO = lam("vanOrange", () => ({ color: "#f47a1e" })), tyre = lam("vanTyre", () => ({ color: "#1e1e22" })), glass = lam("vanGlass", () => ({ color: "#2a3a4a" }));
      ob.add(boxGeo(V(-7.8, 0.45, -3.6), V(-3.4, 2.5, -1.6)), van); ob.add(boxGeo(V(-3.4, 0.45, -3.6), V(-2.4, 1.7, -1.6)), van);
      ob.add(boxGeo(V(-7.82, 1.0, -3.62), V(-2.38, 1.25, -1.58)), vanO); ob.add(boxGeo(V(-3.38, 1.75, -3.5), V(-3.0, 2.4, -1.7)), glass);
      for (const [x, z] of [[-6.8, -3.6], [-6.8, -1.6], [-3.4, -3.6], [-3.4, -1.6]] as const) ob.add(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18).rotateX(Math.PI / 2).translate(x, 0.42, z), tyre);
      // the square manhole: the steel frame with its lip, the concrete shaft, the ladder
      const H = HOLE_W / 2;
      for (const [a, b, c, d] of [[-H - 0.06, H + 0.06, -H - 0.06, -H], [-H - 0.06, H + 0.06, H, H + 0.06], [-H - 0.06, -H, -H, H], [H, H + 0.06, -H, H]] as const) ob.add(boxGeo(V(a, -0.06, c), V(b, 0.02, d)), steel);
      for (const s2 of [-1, 1]) { ob.add(boxGeo(V(-H, SHAFT_Y, s2 * H - (s2 > 0 ? 0 : 0.12)), V(H, -0.06, s2 * H + (s2 > 0 ? 0.12 : 0))), conc); ob.add(boxGeo(V(s2 * H - (s2 > 0 ? 0 : 0.12), SHAFT_Y, -H), V(s2 * H + (s2 > 0 ? 0.12 : 0), -0.06, H)), conc); }
      const rung = lam("rungSteel", () => ({ color: "#9aa2aa" }));
      for (let y = -0.3; y > TUN_FLOOR + 0.2; y -= 0.3) { const z0 = -0.22, z1 = 0.22, x = -H + (y > SHAFT_Y ? 0.02 : -0.4); ob.add(rod([x, y, z0], [x + 0.14, y, z0], 0.015), rung); ob.add(rod([x, y, z1], [x + 0.14, y, z1], 0.015), rung); ob.add(rod([x + 0.14, y, z0], [x + 0.14, y, z1], 0.018), rung); }
      // cones round the hole and a striped barrier behind (kept out of the actors' way)
      const coneO = lam("cone", () => ({ color: "#f46a1e" })), coneW = lam("coneWhite", () => ({ color: "#f8f8f4" }));
      for (const [x, z] of [[-0.9, -0.95], [0.95, -0.95], [-1.6, -0.3], [1.7, -0.25]] as const) { ob.add(new THREE.ConeGeometry(0.16, 0.7, 16).translate(x, 0.35, z), coneO); ob.add(new THREE.CylinderGeometry(0.1, 0.125, 0.12, 16).translate(x, 0.42, z), coneW); ob.add(boxGeo(V(x - 0.2, 0, z - 0.2), V(x + 0.2, 0.04, z + 0.2)), coneO); }
      ob.add(boxGeo(V(-1.2, 0.8, -1.55), V(1.2, 1.0, -1.5)), lam("barrierStripe", () => ({ map: ctex("barrierStripe", 256, 32, (g) => { for (let x = -32; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? "#f4f4f0" : "#e8322a"; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 32); g.fill(); } }) })));
      for (const x of [-1.1, 1.1]) for (const dz of [-0.25, 0.25]) ob.add(rod([x, 0, -1.52 + dz], [x, 1.0, -1.52], 0.025), lam("barrierLeg", () => ({ color: "#f4f4f0" })));
      // the round manhole: the frame ring, its shaft
      ob.add(new THREE.RingGeometry(HOLE_W / 2 - 0.02, HOLE_W / 2 + 0.08, 48).rotateX(-Math.PI / 2).translate(RHOLE[0], 0.015, RHOLE[2]), steel);
      ob.add(new THREE.CylinderGeometry(HOLE_W / 2, HOLE_W / 2, 3, 32, 1, true).translate(RHOLE[0], -1.5, RHOLE[2]), lam("shaftIn", () => ({ map: concreteTex(), side: THREE.BackSide })));
      ob.add(new THREE.CircleGeometry(HOLE_W / 2, 32).rotateX(-Math.PI / 2).translate(RHOLE[0], -2.2, RHOLE[2]), lam("shaftDark", () => ({ color: "#1a1a1e" })));
    }
    // ================= the sewer tunnel under the road (along z) =================
    {
      const brick = lam("sewerBrick", () => ({ map: brickTex(), side: THREE.BackSide }));
      const tg = new THREE.CylinderGeometry(TUN_R, TUN_R, 30, 40, 1, true, 0, Math.PI * 2).rotateX(Math.PI / 2).translate(0, TUN_Y, 0);
      const uv = tg.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 6, uv.getY(k) * 12);
      ob.add(tg, brick);
      ob.add(boxGeo(V(0.3, TUN_FLOOR - 0.3, -15), V(TUN_R, TUN_FLOOR, 15)), lam("walkway", () => ({ map: concreteTex() })));
      ob.add(boxGeo(V(-TUN_R, TUN_FLOOR - 0.3, -15), V(-0.4, TUN_FLOOR, 15)), lam("walkway", () => ({ map: concreteTex() })));
      ob.add(quadUp(-0.4, 0.3, -15, 15, 1, 20, TUN_FLOOR - 0.25), lam("sewerWater", () => ({ color: "#3a5a52" })));
      // the shaft's opening through the vault, a dim cage lamp further down
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), glowMat(2.4, 2.0, 1.2)); lamp.position.set(-1.2, TUN_Y + 0.6, -6); lamp.layers.set(NOINK); R.add(lamp);
    }
    // ================= the broken old cover (shot 3): rusty cracked pieces beside the hole =================
    {
      const rust = lam("rustPlate", () => ({ map: rustTex() }));
      const pieces: [number, number][][] = [[[0, 0], [0.38, 0], [0.3, 0.32], [0, 0.38]], [[0.38, 0], [0.76, 0], [0.76, 0.36], [0.3, 0.32]], [[0, 0.38], [0.3, 0.32], [0.76, 0.36], [0.76, 0.76], [0, 0.76]]];
      pieces.forEach((pts, i) => { const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }).rotateX(Math.PI / 2).translate(-0.6 + i * 0.12, 0.04, 1.0 + i * 0.08); g.rotateY(0.15 * i); this.broken.add(new THREE.Mesh(g, rust)); });
      this.broken.children.forEach((c) => { (c as THREE.Mesh).castShadow = true; (c as THREE.Mesh).receiveShadow = true; });
      R.add(this.broken);
    }
    // ================= the moving covers =================
    {
      const sq = new THREE.Mesh(new THREE.BoxGeometry(COVER_W, 0.035, COVER_W), [lam("coverEdge", () => ({ color: "#9aa2aa" })), lam("coverEdge", () => ({ color: "#9aa2aa" })), lam("tread", () => ({ map: treadTex() })), lam("coverUnder", () => ({ color: "#7a828a" })), lam("coverEdge", () => ({ color: "#9aa2aa" })), lam("coverEdge", () => ({ color: "#9aa2aa" }))]);
      sq.castShadow = true; sq.receiveShadow = true; this.cover.add(sq); R.add(this.cover);
      const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 48), [lam("ironRim", () => ({ color: "#33373b" })), lam("ironTop", () => ({ map: ironTex() })), lam("ironUnder", () => ({ color: "#2a2d30" }))]);
      rd.castShadow = true; rd.receiveShadow = true; this.round.add(rd); R.add(this.round);
    }
    // ================= the workshop: square covers stacked on pallets =================
    {
      const [sx, , sz] = SHOP, kb = new Batch();
      kb.add(quadUp(sx - 8, sx + 8, sz - 8, sz + 8, 4, 4, 0), lam("shopFloor", () => ({ map: floorTex() })));
      kb.add(boxGeo(V(sx - 8, 0, sz - 3.4), V(sx + 8, 4.5, sz - 3.2)), lam("shopWall", () => ({ color: "#b8a890" })));
      kb.add(boxGeo(V(sx - 4.2, 0, sz - 3.2), V(sx - 4.0, 4.5, sz + 4)), lam("shopWall", () => ({ color: "#b8a890" })));
      const pallet = lam("pallet", () => ({ color: "#b08a5a" })), plate = lam("treadStack", () => ({ map: treadTex() })), edge = lam("coverEdge", () => ({ color: "#9aa2aa" }));
      for (const [px, pz] of [[-1.0, -0.6], [0.0, -0.6], [1.0, -0.6], [-0.5, 0.5], [0.5, 0.5]] as const) {
        kb.add(boxGeo(V(sx + px - 0.42, 0, sz + pz - 0.42), V(sx + px + 0.42, 0.14, sz + pz + 0.42)), pallet);
        const n = 8 + Math.floor(hh(px * 7 + pz, 1) * 6);
        for (let k = 0; k < n; k++) { const y = 0.14 + k * 0.04; kb.add(boxGeo(V(sx + px - COVER_W / 2, y, sz + pz - COVER_W / 2), V(sx + px + COVER_W / 2, y + 0.036, sz + pz + COVER_W / 2)), edge); kb.add(quadUp(sx + px - COVER_W / 2, sx + px + COVER_W / 2, sz + pz - COVER_W / 2, sz + pz + COVER_W / 2, 1, 1, y + 0.037), plate); }
      }
      kb.add(boxGeo(V(sx + 2.0, 0.85, sz - 3.0), V(sx + 4.5, 0.92, sz - 2.0)), lam("bench", () => ({ color: "#6a5a4a" })));
      kb.build(R);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), glowMat(2.4, 2.2, 1.6)); lamp.position.set(sx, 3.6, sz); lamp.layers.set(NOINK); R.add(lamp);
    }
    // ================= the blueprint studio =================
    { const [dx, dy, dz] = DIAG; const bp = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: blueprintTex(), fog: false })); bp.position.set(dx, dy, dz - 3); bp.layers.set(NOINK); R.add(bp); }

    // rain streaks (unused unless a storm shot above ground)
    R.add(this.rain);
    ob.build(R); gb.build(R);
    void T1; void FPS;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), timeLapse = false, ck = id * 100000 + sa;
    let v = timeLapse ? undefined : this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = Math.max(sa, -200); f < Math.min(sb, sa + 400); f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    let azd = SUN_SHOT[id]?.az ?? L.az, eld = SUN_SHOT[id]?.el ?? L.el;
    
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
    cam.fov = c.fov; cam.near = 0.1; cam.far = 12000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const far = c.pos[0] > 2500, under = c.pos[1] < -0.5;
    let Rr = THREE.MathUtils.clamp(dist * 1.2 + 4, 5, 40);
    if (id === 18) Rr = 14;
    const sf = focus;
    this.sun.position.copy(sf).addScaledVector(sunDir, 300); this.sun.target.position.copy(sf);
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
    this.fog.near = under ? 6 : s.light === "inside" ? 30 : 60; this.fog.far = under ? 26 : s.light === "inside" ? 200 : 700;
    scene.fog = this.fog; scene.background = null;
    const rate = id === 8 ? 0.8 : id === 11 ? 0.25 : s.light === "storm" ? 0.03 : 0.004;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * rate, d = 1500 + (i % 3) * 250, w = 900 + (i % 4) * 300;
      m.position.set(cam.position.x + Math.cos(a) * d, 420 + (i % 4) * 110 - (s.light === "storm" ? 160 : 0), cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !under && s.light !== "inside";
    }

    // ---- the covers ----
    const cp = coverAt(id, t);
    this.cover.visible = cp.on; this.cover.position.set(...cp.pos); this.cover.rotation.set(0, cp.yaw, 0); this.cover.rotateX(cp.tilt); this.cover.rotateZ(cp.roll);
    const rp = roundAt(id, t);
    this.round.visible = rp.on; this.round.position.set(...rp.pos); this.round.rotation.set(0, rp.yaw, 0); this.round.rotateZ(rp.tilt); this.round.rotateY(rp.roll);
    this.broken.visible = id === 3;
    this.rain.visible = false;
    void clamp01; void HOLE_W;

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
