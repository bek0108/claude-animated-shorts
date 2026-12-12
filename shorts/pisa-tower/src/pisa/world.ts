// The whole place as one three.js scene, every set far from the others.
// Piazza dei Miracoli: the bell tower at the origin (white marble: the blind-arcaded base storey, six open galleries of
// columns and arches, the bell chamber), leaning toward +x about its base; the cathedral to the west (striped marble
// nave and aisles, transept, the dome, the apse toward the tower), the round baptistery beyond, the old city wall to
// the north, roofs of the town round about; the lawn with its paths. The medieval square (1173) on the same spot: bare
// earth, the three-storey stub in wooden scaffolding, a treadwheel crane, stone blocks. The 1990s barriers, the props
// under the low side, night spotlights.
// Elsewhere: the soil cutaway (the foundation cut open over mud, clay and sand; the extraction tubes) and the night
// control tent.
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
  TOWER_R, STOREY0, GALLERY_H, BELL_R, BELL_H, CUT, TENT,
  leanAt, storeysAt, medievalAt, squishAt, lapseAt, packAt, fallAt, barrierAt, digAt,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** white marble ashlar: courses of blocks, faint grey veins */
const marbleTex = () => rep(ctex("marble", 512, 512, (g, r) => {
  g.fillStyle = "#f1ece0"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { const off = (y / 32) % 2 ? 0 : 48; for (let x = -96 + off; x < 512; x += 96) { g.fillStyle = `rgba(${r() < 0.5 ? "255,252,244" : "214,206,190"},${(0.25 + r() * 0.3).toFixed(2)})`; g.fillRect(x + 2, y + 2, 92, 28); } g.fillStyle = "rgba(150,140,120,0.35)"; g.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(150,150,150,${(0.08 + r() * 0.1).toFixed(2)})`; g.lineWidth = 1 + r(); g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
}));
/** the base storey: a blind arcade of tall arches on half-columns, round panels between (one tile = 4 bays) */
const baseTex = () => rep(ctex("towerBase", 1024, 512, (g, r) => {
  g.fillStyle = "#efe9dc"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 28) { g.fillStyle = "rgba(150,140,120,0.22)"; g.fillRect(0, y, 1024, 2); }
  for (let k = 0; k < 4; k++) {
    const x0 = k * 256;
    g.fillStyle = "#ddd3c0"; g.beginPath(); g.moveTo(x0 + 40, 512); g.lineTo(x0 + 40, 170); g.arc(x0 + 128, 170, 88, Math.PI, 0); g.lineTo(x0 + 216, 512); g.closePath(); g.fill();
    g.strokeStyle = "#b8ab92"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#f6f2e8"; g.fillRect(x0 + 0, 0, 22, 512); g.fillRect(x0 + 234, 0, 22, 512);
    g.fillStyle = "#c9bca2"; g.beginPath(); g.arc(x0 + 128, 300, 26, 0, 7); g.fill();
    if (r() < 0.5) { g.fillStyle = "#3a3430"; g.fillRect(x0 + 108, 400, 40, 112); }
  }
}));
/** a gallery storey's inner wall: dark doorways and windows behind the colonnade */
const galleryWallTex = () => rep(ctex("galleryWall", 512, 256, (g) => {
  g.fillStyle = "#e6dfcf"; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 4; k++) { const x0 = k * 128; g.fillStyle = "#4a4038"; g.beginPath(); g.moveTo(x0 + 44, 256); g.lineTo(x0 + 44, 110); g.arc(x0 + 64, 110, 20, Math.PI, 0); g.lineTo(x0 + 84, 256); g.closePath(); g.fill(); }
  for (let y = 0; y < 256; y += 26) { g.fillStyle = "rgba(150,140,120,0.22)"; g.fillRect(0, y, 512, 2); }
}));
/** the arch band over a colonnade: white marble with the arch openings cut out (alpha) */
const archTex = () => rep(ctex("archBand", 512, 128, (g) => {
  g.fillStyle = "#f3eee2"; g.fillRect(0, 0, 512, 128);
  g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 4; k++) { const cx = k * 128 + 64; g.beginPath(); g.moveTo(cx - 52, 128); g.lineTo(cx - 52, 80); g.arc(cx, 80, 52, Math.PI, 0); g.lineTo(cx + 52, 128); g.closePath(); g.fill(); }
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "#cfc4ae"; g.lineWidth = 5; for (let k = 0; k < 4; k++) { const cx = k * 128 + 64; g.beginPath(); g.arc(cx, 80, 54, Math.PI, 0); g.stroke(); }
}));
/** Pisan Romanesque striped marble (white with thin grey bands) for the cathedral and baptistery */
const stripeTex = () => rep(ctex("stripeMarble", 512, 512, (g, r) => {
  g.fillStyle = "#f0eadc"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "#9aa0a6"; g.fillRect(0, y + 50, 512, 8); }
  for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(150,140,120,0.2)"; g.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,252,244" : "210,200,186"},0.3)`; g.fillRect(r() * 512, r() * 512, 60, 20); }
}));
/** the cathedral facade/wall arcades (blind arches, small windows) on the striped marble */
const arcadeWallTex = () => rep(ctex("arcadeWall", 512, 512, (g) => {
  g.drawImage((stripeTex().image as HTMLCanvasElement), 0, 0);
  for (let k = 0; k < 4; k++) { const x0 = k * 128; g.strokeStyle = "#a89c86"; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 + 20, 512); g.lineTo(x0 + 20, 200); g.arc(x0 + 64, 200, 44, Math.PI, 0); g.lineTo(x0 + 108, 512); g.stroke(); g.fillStyle = "#3a3a44"; g.fillRect(x0 + 54, 230, 20, 60); }
}));
const lawnTex = () => rep(ctex("lawn", 1024, 1024, (g, r) => {
  g.fillStyle = "#66a83e"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = (x / 128) % 2 ? "rgba(255,255,210,0.07)" : "rgba(10,40,10,0.06)"; g.fillRect(x, 0, 128, 1024); }
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "46,96,28" : "150,196,90"},${(0.2 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
}));
const pathTex = () => rep(ctex("piazzaPath", 512, 512, (g, r) => {
  g.fillStyle = "#ddd2bc"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "170,158,136" : "246,240,226"},${(0.3 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}));
const earthTex = () => rep(ctex("medievalEarth", 512, 512, (g, r) => {
  g.fillStyle = "#b0a184"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,96,66" : "200,180,146"},${(0.2 + r() * 0.3).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 2, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(110,140,70,0.25)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); }
}));
const brickTex = () => rep(ctex("cityBrick", 512, 512, (g, r) => {
  g.fillStyle = "#b8734e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) for (let x = -((y / 16) % 2) * 16; x < 512; x += 32) { g.fillStyle = `rgba(${r() < 0.5 ? "150,80,50" : "214,150,110"},${(0.3 + r() * 0.3).toFixed(2)})`; g.fillRect(x + 1, y + 1, 30, 14); }
}));
const roofTex = () => rep(ctex("terracotta", 512, 512, (g, r) => {
  g.fillStyle = "#c0603a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 24) { g.fillStyle = "rgba(90,30,16,0.35)"; g.fillRect(0, y + 20, 512, 4); for (let x = 0; x < 512; x += 20) { g.fillStyle = `rgba(${r() < 0.5 ? "230,130,90" : "150,60,36"},0.25)`; g.fillRect(x, y, 10, 20); } }
}));
const plasterTex = (key: string, base: string) => rep(ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 30; y < 256; y += 80) for (let x = 20; x < 256; x += 60) { g.fillStyle = "#4a3a30"; g.fillRect(x, y, 20, 32); g.fillStyle = "#2e5a3a"; g.fillRect(x - 4, y, 4, 32); g.fillRect(x + 20, y, 4, 32); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,240" : "150,120,90"},0.08)`; g.fillRect(r() * 256, r() * 256, 40, 30); }
}));
const woodTex = () => rep(ctex("scaffWood", 256, 64, (g, r) => {
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 20; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "60,40,24" : "170,130,90"},0.4)`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 64; g.moveTo(0, y); g.lineTo(256, y + (r() - 0.5) * 6); g.stroke(); }
}));
/** the cut face of the ground under the tower: topsoil, soft grey clay, sand, deep clay (y 0 .. -24 m) */
const soilLayersTex = () => ctex("soilLayers", 512, 1024, (g, r) => {
  const band = (y0: number, y1: number, a: string, b: string, n: number, dot: string) => {
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, y0, 512, y1 - y0);
    for (let i = 0; i < n; i++) { g.fillStyle = dot; const s = 1.5 + r() * 3; g.beginPath(); g.ellipse(r() * 512, y0 + r() * (y1 - y0), s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  };
  const Y = (m: number) => (m / 24) * 1024;
  band(0, Y(3), "#8a6a44", "#6e5236", 500, "rgba(60,40,24,0.5)");
  band(Y(3), Y(10), "#7f8584", "#6a7072", 600, "rgba(200,210,214,0.35)");
  band(Y(10), Y(14), "#c8b07a", "#b89e68", 1600, "rgba(120,96,60,0.5)");
  band(Y(14), Y(24), "#5a6266", "#464c50", 500, "rgba(160,170,176,0.3)");
  for (const y of [Y(3), Y(10), Y(14)]) { g.strokeStyle = "rgba(30,24,20,0.5)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + (r() - 0.5) * 8); g.stroke(); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(60,44,28,0.5)"; g.lineWidth = 2; g.beginPath(); let x = r() * 512, y = r() * 60; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += 10 + r() * 20; g.lineTo(x, y); } g.stroke(); }
});
const tentTex = () => rep(ctex("tentCanvas", 512, 512, (g, r) => {
  g.fillStyle = "#e8e6de"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(120,116,104,0.18)"; g.fillRect(x, 0, 4, 512); }
  for (let i = 0; i < 80; i++) { g.strokeStyle = "rgba(140,150,170,0.25)"; g.lineWidth = 2; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x - 6, y + 30); g.stroke(); }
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
/** ground tiled in pieces (one huge triangle pair loses depth precision and flickers against the layers above it) */
const groundTiles = (b: Batch, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, tile: number, uvPerM: number, y: number) => {
  for (let x = x0; x < x1; x += tile) for (let z = z0; z < z1; z += tile) { const xa = Math.min(x + tile, x1), za = Math.min(z + tile, z1); const g = quadUp(x, xa, z, za, 1, 1, y), uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, (k === 1 || k === 2 || k === 4 ? xa : x) * uvPerM, (k === 2 || k === 4 || k === 5 ? z : za) * uvPerM); b.add(g, m); }
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
const cyl = (r: number, h: number, y0: number, seg = 48, uRep = 1, vRep = 1, open = false) => {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1, open).translate(0, y0 + h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * uRep, uv.getY(k) * vRep);
  return g;
};
/** a gable roof prism along x from x0 to x1 over z0..z1, eaves at y0, ridge at y1 */
const gable = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => {
  const zm = (z0 + z1) / 2, P = [
    x0, y0, z0, x1, y0, z0, x1, y1, zm, x0, y0, z0, x1, y1, zm, x0, y1, zm,
    x1, y0, z1, x0, y0, z1, x0, y1, zm, x1, y0, z1, x0, y1, zm, x1, y1, zm,
    x0, y0, z1, x0, y0, z0, x0, y1, zm, x1, y0, z0, x1, y0, z1, x1, y1, zm];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  const L = Math.abs(x1 - x0) / 6, H = Math.hypot(y1 - y0, (z1 - z0) / 2) / 6;
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, L, 0, L, H, 0, 0, L, H, 0, H, 0, 0, L, 0, L, H, 0, 0, L, H, 0, H, 0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1], 2));
  g.computeVertexNormals(); return g;
};

// ---------------- the tower ----------------
/** the tower, storey by storey (index 0 base .. 6 the last gallery, 7 the bell chamber), into its own groups */
const buildTower = (storeys: THREE.Group[]) => {
  const marble = lam("marble", () => ({ map: marbleTex() })), base = lam("towerBase", () => ({ map: baseTex() })), wall = lam("galleryWall", () => ({ map: galleryWallTex() }));
  const arch = lam("archBand", () => ({ map: archTex(), alphaTest: 0.5, side: THREE.DoubleSide })), dark = lam("towerDark", () => ({ color: "#3e3630" }));
  const ledge = (b: Batch, y: number, r: number) => { b.add(cyl(r + 0.35, 0.45, y - 0.22, 64), marble); b.add(cyl(r + 0.1, 0.25, y + 0.23, 64), marble); };
  // the base storey: solid, the blind arcade, a door on the north side
  { const b = new Batch(); b.add(cyl(TOWER_R, STOREY0, 0, 64, 4, 1), base); b.add(cyl(TOWER_R + 0.4, 0.8, -0.2, 64, 8, 0.2), marble); ledge(b, STOREY0, TOWER_R); b.build(storeys[0]); }
  // six galleries: the inner wall, 30 columns, the arch band, the floor ledge
  for (let k = 0; k < 6; k++) {
    const b = new Batch(), y0 = STOREY0 + k * GALLERY_H, y1 = y0 + GALLERY_H, rc = TOWER_R - 0.35;
    b.add(cyl(TOWER_R - 1.7, GALLERY_H, y0, 48, 6, 1), wall);
    b.add(cyl(TOWER_R - 1.7, 0.2, y0, 48), dark);
    for (let j = 0; j < 30; j++) { const a = (j / 30) * Math.PI * 2, x = Math.cos(a) * rc, z = Math.sin(a) * rc; b.add(new THREE.CylinderGeometry(0.2, 0.24, GALLERY_H - 1.4, 10).translate(x, y0 + (GALLERY_H - 1.4) / 2, z), marble); b.add(boxGeo(V(x - 0.3, y0 + GALLERY_H - 1.5, z - 0.3), V(x + 0.3, y0 + GALLERY_H - 1.3, z + 0.3)), marble); }
    b.add(cyl(TOWER_R - 0.2, 1.4, y1 - 1.4, 64, 7.5, 1, true), arch);
    b.add(new THREE.RingGeometry(TOWER_R - 1.7, TOWER_R + 0.1, 64).rotateX(-Math.PI / 2).translate(0, y1 - 0.02, 0), marble);
    ledge(b, y1, TOWER_R);
    b.build(storeys[k + 1]);
  }
  // the bell chamber: a smaller drum of arches, its roof
  { const b = new Batch(), y0 = STOREY0 + 6 * GALLERY_H; b.add(cyl(BELL_R - 1.0, BELL_H, y0, 40, 4, 1), wall); for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.22, 0.26, BELL_H - 1.2, 10).translate(Math.cos(a) * (BELL_R - 0.3), y0 + (BELL_H - 1.2) / 2, Math.sin(a) * (BELL_R - 0.3)), marble); }
    b.add(cyl(BELL_R - 0.15, 1.2, y0 + BELL_H - 1.2, 48, 4, 1, true), arch); b.add(cyl(BELL_R + 0.25, 0.5, y0 + BELL_H, 48), marble); b.add(new THREE.ConeGeometry(BELL_R - 0.6, 1.0, 40).translate(0, y0 + BELL_H + 1.0, 0), lam("leadRoof", () => ({ color: "#8e9296" })));
    b.build(storeys[7]); }
};

// ---------------- the world ----------------
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 150, el: 42 }, 2: { az: 150, el: 42 }, 22: { az: 150, el: 42 }, 5: { az: 120, el: 40 }, 9: { az: 120, el: 40 }, 18: { az: 120, el: 40 }, 19: { az: 120, el: 40 } };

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
  // the tower: a pivot (moved to the low edge for the imagined fall) > the leaning group > the storeys
  private pivot = new THREE.Group(); private tower = new THREE.Group(); private storeys: THREE.Group[] = [];
  private cutPivot = new THREE.Group(); private cutStoreys: THREE.Group[] = [];
  private modern = new THREE.Group(); private medieval = new THREE.Group(); private scaff = new THREE.Group();
  private plumb = new THREE.Group(); private barriers = new THREE.Group(); private gates: THREE.Group[] = []; private props = new THREE.Group(); private beams = new THREE.Group();
  private mud!: THREE.Mesh; private claySeg: THREE.Mesh[] = []; private tubes = new THREE.Group(); private found!: THREE.Mesh;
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
    const stripe = lam("stripeMarble", () => ({ map: stripeTex() })), arcade = lam("arcadeWall", () => ({ map: arcadeWallTex() })), roof = lam("terracotta", () => ({ map: roofTex() }));
    const lead = lam("leadGrey", () => ({ color: "#9aa0a6" })), wood = lam("scaffWood", () => ({ map: woodTex() })), stone = lam("blockStone", () => ({ map: marbleTex() }));

    // ================= the town round the piazza, the wall, the hills =================
    {
      groundTiles(gb, lam("townGround", () => ({ map: earthTex() })), -1600, 1600, -1600, 1600, 200, 0.05, -0.12);
      // the old city wall to the north (brick, crenellated), with a gate tower
      const brick = lam("cityBrick", () => ({ map: brickTex() }));
      gb.add(boxGeo(V(-320, 0, -96), V(160, 11, -92), 4), brick);
      for (let x = -320; x < 160; x += 4) gb.add(boxGeo(V(x, 11, -96), V(x + 2.2, 12.6, -92)), brick);
      gb.add(boxGeo(V(-40, 0, -100), V(-28, 18, -88), 4), brick);
      // houses: plaster walls, terracotta roofs, green shutters, all round
      const walls = ["#e8c890", "#e0a878", "#f0dcb0", "#d8b08a", "#e6cfa0"];
      for (let k = 0; k < 160; k++) {
        const a = (k / 160) * Math.PI * 2 + hh(k, 1) * 0.04, d = 190 + hh(k, 2) * 160, x = -60 + Math.cos(a) * d * 1.3, z = Math.sin(a) * d;
        if (z < -90 && z > -230 && x > -330 && x < 170) continue;
        const w = 12 + hh(k, 3) * 10, dd = 10 + hh(k, 4) * 8, h = 9 + hh(k, 5) * 10, m = lam("house" + (k % 5), () => ({ map: plasterTex("house" + (k % 5), walls[k % 5]) }));
        const geo = boxGeo(V(x - w / 2, 0, z - dd / 2), V(x + w / 2, h, z + dd / 2)); const uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / 8, uv.getY(q) * h / 8);
        gb.add(geo, m); gb.add(gable(x - w / 2 - 0.4, x + w / 2 + 0.4, z - dd / 2 - 0.4, z + dd / 2 + 0.4, h, h + 3.2), roof);
      }
      for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2, r2 = 1200 + hh(k, 1) * 500; gb.add(new THREE.SphereGeometry(1, 20, 10).scale(380 + hh(k, 2) * 300, 110 + hh(k, 3) * 120, 260).translate(Math.cos(a) * r2, -30, Math.sin(a) * r2), lam("hill" + (k % 2), () => ({ color: k % 2 ? "#7fa06a" : "#6c9060" }))); }
      const pine = lam("pine", () => ({ color: "#3f6e3a" })), trunk = lam("pineTrunk", () => ({ color: "#6a4a32" }));
      for (let k = 0; k < 40; k++) { const x = 60 + hh(k, 1) * 120, z = -80 + hh(k, 2) * 200; if (Math.hypot(x, z) < 50) continue; gb.add(rod([x, 0, z], [x, 7, z], 0.35, 0.25), trunk); gb.add(new THREE.SphereGeometry(4.5, 12, 8).scale(1.3, 0.55, 1.3).translate(x, 8.5, z), pine); }
    }

    // ================= the cathedral and the baptistery (both stood in 1173, the cathedral finished, the baptistery begun) =================
    {
      const cx0 = -150, cx1 = -38;
      ob.add(boxGeo(V(cx0, 0, -10), V(cx1, 30, 10), 6), arcade);                        // the nave
      ob.add(gable(cx0, cx1, -10.5, 10.5, 30, 36), lead);
      for (const s of [-1, 1]) { ob.add(boxGeo(V(cx0, 0, s > 0 ? 10 : -20), V(cx1, 18, s > 0 ? 20 : -10), 6), arcade); ob.add(new THREE.BoxGeometry(cx1 - cx0, 0.6, 11).rotateX(s * 0.32).translate((cx0 + cx1) / 2, 19.6, s * 15), lead); }
      ob.add(boxGeo(V(-86, 0, -44), V(-68, 27, 44), 6), arcade);                         // the transept
      ob.add(gable(-86.5, -67.5, -44, 44, 27, 33).rotateY(0), lead);
      ob.add(new THREE.CylinderGeometry(9.5, 9.5, 8, 32).translate(-77, 36, 0), stripe);   // the drum and the elliptical dome
      ob.add(new THREE.SphereGeometry(9.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.85, 1).translate(-77, 40, 0), lead);
      ob.add(new THREE.CylinderGeometry(10, 10, 24, 32, 1, false, -Math.PI / 2, Math.PI).translate(cx1, 12, 0), arcade); // the apse toward the tower
      ob.add(new THREE.SphereGeometry(10.2, 24, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2).scale(1, 0.5, 1).translate(cx1, 24, 0), lead);
    }
    // the baptistery (west of the cathedral): a round drum, a gallery band, the dome (built at its own origin)
    const bap = new Batch();
    { bap.add(cyl(18, 22, 0, 64, 10, 3), arcade); bap.add(cyl(18.6, 1.0, 22, 64), stripe); bap.add(new THREE.SphereGeometry(17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 23, 0), lead); bap.add(new THREE.ConeGeometry(4, 7, 24).translate(0, 43, 0), lead); }

    // ================= the modern piazza: lawn, paths, tourists' ground =================
    {
      const lawn = lam("lawn", () => ({ map: lawnTex() })), path = lam("piazzaPath", () => ({ map: pathTex() }));
      const mb = new Batch();
      groundTiles(mb, lawn, -260, 120, -90, 90, 20, 0.05, -0.04);
      for (const [x0, x1, z0, z1] of [[-260, 120, 28, 36], [-260, 120, -36, -28], [-30, -18, -90, 90], [16, 24, 28, 90]] as const) groundTiles(mb, path, x0, x1, z0, z1, 20, 0.15, 0.0);
      mb.add(new THREE.RingGeometry(TOWER_R + 0.2, TOWER_R + 4.5, 64).rotateX(-Math.PI / 2).translate(0, 0.01, 0), path);
      mb.build(this.modern);
    }
    // ================= the medieval square (1173): bare earth, scaffolding, the crane, blocks =================
    {
      const eb = new Batch(), earth = lam("medievalEarth", () => ({ map: earthTex() }));
      groundTiles(eb, earth, -260, 120, -90, 90, 20, 0.08, -0.02);
      // stone blocks stacked about, a cart, a lime pit
      for (let k = 0; k < 28; k++) { const x = 12 + hh(k, 1) * 14, z = -14 + hh(k, 2) * 30, s = 0.6 + hh(k, 3) * 0.3; if (Math.hypot(x, z) < TOWER_R + 3) continue; eb.add(boxGeo(V(x - s, 0, z - s * 0.6), V(x + s, s, z + s * 0.6)), stone); if (hh(k, 4) < 0.4) eb.add(boxGeo(V(x - s * 0.9, s, z - s * 0.5), V(x + s * 0.8, s * 1.9, z + s * 0.5)), stone); }
      eb.add(boxGeo(V(18, 0.6, -18), V(22, 1.2, -15.6)), wood); for (const [x, z] of [[18.6, -18.2], [21.4, -18.2], [18.6, -15.4], [21.4, -15.4]] as const) eb.add(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 14).rotateX(Math.PI / 2).translate(x, 0.55, z), wood);
      eb.add(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 24).translate(-14, 0.02, 16), lam("lime", () => ({ color: "#f2f0e6" })));
      // the treadwheel crane: an A-frame, the big wheel, the jib with a block on its rope
      const cxr = -16, czr = 6;
      for (const s of [-1, 1]) { eb.add(rod([cxr - 2.5, 0, czr + s * 1.6], [cxr, 12, czr + s * 0.4], 0.18), wood); eb.add(rod([cxr + 2.5, 0, czr + s * 1.6], [cxr, 12, czr + s * 0.4], 0.18), wood); }
      eb.add(new THREE.TorusGeometry(2.6, 0.18, 8, 32).translate(cxr, 3.0, czr - 1.0), wood); eb.add(new THREE.TorusGeometry(2.6, 0.18, 8, 32).translate(cxr, 3.0, czr + 1.0), wood);
      for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; eb.add(rod([cxr + Math.cos(a) * 2.6, 3 + Math.sin(a) * 2.6, czr - 1], [cxr + Math.cos(a) * 2.6, 3 + Math.sin(a) * 2.6, czr + 1], 0.09), wood); }
      eb.add(rod([cxr, 12, czr], [cxr + 9, 16, czr - 2], 0.2), wood);
      eb.add(rod([cxr + 9, 16, czr - 2], [cxr + 9, 9.5, czr - 2], 0.03), lam("rope", () => ({ color: "#c8b48a" })));
      eb.add(boxGeo(V(cxr + 8.3, 8.5, czr - 2.6), V(cxr + 9.7, 9.5, czr - 1.4)), stone);
      eb.build(this.medieval);
      // the scaffolding round the stub: poles, ledgers, planks, ladders (three storeys and a bit)
      const sb = new Batch(), Rs = TOWER_R + 1.4, H = STOREY0 + 2 * GALLERY_H + 3.5;
      for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2; sb.add(rod([Math.cos(a) * Rs, 0, Math.sin(a) * Rs], [Math.cos(a) * Rs, H, Math.sin(a) * Rs], 0.11), wood); }
      for (let y = 3; y < H; y += 3.2) { for (let j = 0; j < 18; j++) { const a0 = (j / 18) * Math.PI * 2, a1 = ((j + 1) / 18) * Math.PI * 2; sb.add(rod([Math.cos(a0) * Rs, y, Math.sin(a0) * Rs], [Math.cos(a1) * Rs, y, Math.sin(a1) * Rs], 0.08), wood); } sb.add(new THREE.RingGeometry(TOWER_R + 0.1, Rs + 0.2, 36).rotateX(-Math.PI / 2).translate(0, y + 0.05, 0), wood); }
      for (let j = 0; j < 9; j++) { const a = (j / 9) * Math.PI * 2 + 0.2, x0 = Math.cos(a) * Rs, z0 = Math.sin(a) * Rs, x1 = Math.cos(a + 0.33) * Rs, z1 = Math.sin(a + 0.33) * Rs; sb.add(rod([x0, 3, z0], [x1, 9.4, z1], 0.07), wood); }
      sb.build(this.scaff);
    }

    // ================= the tower =================
    for (let k = 0; k < 8; k++) { const g = new THREE.Group(); this.storeys.push(g); this.tower.add(g); }
    buildTower(this.storeys);
    this.tower.add(this.scaff);
    this.pivot.add(this.tower); R.add(this.pivot);
    // the mud squishing out under the low side (shot 4): a flattened blob that swells
    this.mud = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("mud", () => ({ color: "#5e4a34" })));
    this.mud.position.set(TOWER_R + 0.5, 0, 0); this.mud.scale.set(3.6, 0.01, 7); this.mud.visible = false; R.add(this.mud);
    // the 1990s barriers: a ring of steel crowd fences, three gates that swing shut
    {
      const fb = new Batch(), steel = lam("fenceSteel", () => ({ color: "#b8bec6" })), Rb = 15;
      const fence = (b: Batch, x0: number, z0: number, x1: number, z1: number) => { b.add(rod([x0, 0, z0], [x0, 1.1, z0], 0.04), steel); b.add(rod([x1, 0, z1], [x1, 1.1, z1], 0.04), steel); b.add(rod([x0, 1.1, z0], [x1, 1.1, z1], 0.04), steel); b.add(rod([x0, 0.25, z0], [x1, 0.25, z1], 0.03), steel); for (let q = 1; q < 8; q++) { const u = q / 8; b.add(rod([x0 + (x1 - x0) * u, 0.25, z0 + (z1 - z0) * u], [x0 + (x1 - x0) * u, 1.1, z0 + (z1 - z0) * u], 0.015), steel); } };
      for (let j = 0; j < 40; j++) { if (j >= 4 && j < 7) continue; const a0 = (j / 40) * Math.PI * 2, a1 = ((j + 1) / 40) * Math.PI * 2; fence(fb, Math.cos(a0) * Rb, Math.sin(a0) * Rb, Math.cos(a1) * Rb, Math.sin(a1) * Rb); }
      fb.build(this.barriers);
      for (let j = 4; j < 7; j++) { const a0 = (j / 40) * Math.PI * 2, a1 = ((j + 1) / 40) * Math.PI * 2, g = new THREE.Group(), b = new Batch(), x0 = Math.cos(a0) * Rb, z0 = Math.sin(a0) * Rb, x1 = Math.cos(a1) * Rb, z1 = Math.sin(a1) * Rb; fence(b, 0, 0, x1 - x0, z1 - z0); b.build(g); g.position.set(x0, 0, z0); this.gates.push(g); this.barriers.add(g); }
      R.add(this.barriers);
    }
    // the props someone might wedge under the low side (shot 17): big timbers
    { const pb = new Batch(); for (let j = -2; j <= 2; j++) { const z = j * 2.4; pb.add(rod([24, 0, z * 1.3], [TOWER_R + 0.3, 9 + Math.abs(j) * 0.5, z], 0.32), wood); pb.add(boxGeo(V(23, 0, z * 1.3 - 0.8), V(25.5, 0.5, z * 1.3 + 0.8)), wood); } pb.build(this.props); R.add(this.props); }
    // the 1990 comparison (shot 12): a ghost of the tower standing straight, a red arrow between the two tops
    {
      const ghostM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), transparent: true, opacity: 0.28, depthWrite: false, fog: false });
      const ghost = new THREE.Mesh(new THREE.CylinderGeometry(TOWER_R, TOWER_R, STOREY0 + 6 * GALLERY_H, 48, 1, true).translate(0, (STOREY0 + 6 * GALLERY_H) / 2, 0), ghostM); ghost.layers.set(NOINK); ghost.renderOrder = 2; this.plumb.add(ghost);
      const gtop = new THREE.Mesh(new THREE.CylinderGeometry(BELL_R, BELL_R, BELL_H, 32, 1, true).translate(0, STOREY0 + 6 * GALLERY_H + BELL_H / 2, 0), ghostM); gtop.layers.set(NOINK); gtop.renderOrder = 2; this.plumb.add(gtop);
      const edge = glowMat(1.6, 1.6, 1.6);
      for (const s2 of [-1, 1]) { const ln = new THREE.Mesh(new THREE.BoxGeometry(0.18, STOREY0 + 6 * GALLERY_H, 0.18).translate(s2 * TOWER_R, (STOREY0 + 6 * GALLERY_H) / 2, 0), edge); ln.layers.set(NOINK); this.plumb.add(ln); }
      const red = glowMat(1.6, 0.2, 0.15);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.5).translate(0.5, 0, 0), red); shaft.name = "shaft"; shaft.layers.set(NOINK); this.plumb.add(shaft);
      for (const s2 of [-1, 1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 12), red); tip.name = s2 > 0 ? "tipL" : "tipR"; tip.layers.set(NOINK); this.plumb.add(tip); }
      R.add(this.plumb);
    }
    // night spotlights (shot 14): lamps on the lawn, beams up the tower
    {
      const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.95, 0.8), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      for (const [x, z] of [[24, 18], [26, -14], [-6, 26]] as const) {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.8, 12), lam("lampBox", () => ({ color: "#2a2c30" }))); lamp.position.set(x, 0.4, z); this.beams.add(lamp);
        const L = Math.hypot(x, z, 40), cone = new THREE.Mesh(new THREE.ConeGeometry(9, L, 24, 1, true).translate(0, -L / 2, 0), beamM);
        cone.position.set(x, 0.8, z); cone.lookAt(0, 38, 0); cone.rotateX(-Math.PI / 2); cone.layers.set(NOINK); this.beams.add(cone);
      }
      R.add(this.beams);
    }
    ob.build(R); gb.build(R);
    { const g = new THREE.Group(); bap.build(g); g.position.set(-215, 0, 0); R.add(g); }
    R.add(this.modern, this.medieval);

    // ================= the soil cutaway (the foundation cut open) =================
    {
      const [cx, , cz] = CUT;
      // the layered face, split per layer so the clay can pack down (shot 9)
      const tex = soilLayersTex();
      const bands: [number, number][] = [[0, 3], [3, 10], [10, 14], [14, 24]];
      bands.forEach(([a, b], i) => {
        const t = tex.clone(); t.needsUpdate = true; t.repeat.set(4, (b - a) / 24); t.offset.set(0, 1 - b / 24); t.wrapS = THREE.RepeatWrapping;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(80, b - a), lam("soilBand" + i, () => ({ map: t })));
        m.position.set(cx, -(a + b) / 2, cz); m.receiveShadow = true; R.add(m); this.claySeg.push(m);
      });
      // the ground behind the cut, the lawn on it; a block of earth so nothing shows through
      const cb = new Batch();
      groundTiles(cb, lam("lawn", () => ({ map: lawnTex() })), cx - 120, cx + 120, cz - 160, cz, 20, 0.05, 0);
      cb.add(boxGeo(V(cx - 120, -40, cz - 160), V(cx + 120, -0.05, cz - 0.05)), lam("deepEarth", () => ({ color: "#4e4a44" })));
      cb.build(R);
      // the tower behind the cut face (base and two galleries), leaning with the story
      this.cutPivot.position.set(cx, 0, cz - TOWER_R - 0.1);
      for (let k = 0; k < 8; k++) { const g = new THREE.Group(); this.cutStoreys.push(g); this.cutPivot.add(g); }
      buildTower(this.cutStoreys);
      R.add(this.cutPivot);
      // the foundation in section: a stone ring footing drawn on the face (it leans with the tower)
      this.found = new THREE.Mesh(new THREE.PlaneGeometry(2 * TOWER_R + 2, 3.0).translate(0, -1.5, 0), lam("foundation", () => ({ map: marbleTex(), color: "#a8a096" })));
      this.found.position.set(cx, 0, cz + 0.05); R.add(this.found);
      // the extraction tubes under the high side (shot 18): steel pipes angled down under the footing, a drill rig
      const tb = new Batch(), pipe = lam("pipe", () => ({ color: "#8a9096" }));
      for (let j = 0; j < 3; j++) tb.add(rod([cx - 17 - j * 0.6, 0.6, cz + 0.4], [cx - 6.5 + j * 1.0, -3.2 - j * 0.9, cz + 0.4], 0.22), pipe);
      tb.add(boxGeo(V(cx - 22, 0, cz - 3), V(cx - 16, 2.4, cz + 1.4)), lam("rigYellow", () => ({ color: "#f2c21b" })));
      tb.add(rod([cx - 18.5, 2.4, cz - 0.8], [cx - 18.5, 9, cz - 0.8], 0.25), lam("rigMast", () => ({ color: "#5a6068" })));
      tb.build(this.tubes); R.add(this.tubes);
    }

    // ================= the night control tent =================
    {
      const [tx, , tz] = TENT;
      const kb = new Batch();
      kb.add(quadUp(tx - 6, tx + 6, tz - 6, tz + 6, 6, 6, 0), lam("tentFloor", () => ({ color: "#5a6a4a" })));
      const canvas = lam("tentCanvas", () => ({ map: tentTex(), side: THREE.DoubleSide }));
      kb.add(boxGeo(V(tx - 4, 0, tz - 3.2), V(tx + 4, 2.6, tz - 3.1)), canvas);
      for (const s of [-1, 1]) kb.add(boxGeo(V(tx + s * 4 - 0.05, 0, tz - 3.2), V(tx + s * 4 + 0.05, 2.6, tz + 3)), canvas);
      kb.add(gable(tx - 4.2, tx + 4.2, tz - 3.4, tz + 3.2, 2.6, 3.8), canvas);
      // the desk, monitors, a laptop, a thermos, cables
      const desk = lam("desk", () => ({ color: "#8a6a4a" })), dark = lam("monitorDark", () => ({ color: "#1e2228" }));
      kb.add(boxGeo(V(tx - 2.4, 0.74, tz - 2.0), V(tx + 2.4, 0.8, tz - 1.0)), desk);
      for (const x of [-2.2, 2.2]) for (const z of [-1.95, -1.05]) kb.add(boxGeo(V(tx + x - 0.04, 0, tz + z - 0.04), V(tx + x + 0.04, 0.74, tz + z + 0.04)), desk);
      for (const x of [-1.1, 0.25]) { kb.add(boxGeo(V(tx + x - 0.55, 0.85, tz - 1.85), V(tx + x + 0.55, 1.55, tz - 1.8)), dark); kb.add(boxGeo(V(tx + x - 0.05, 0.8, tz - 1.85), V(tx + x + 0.05, 0.86, tz - 1.7)), dark); }
      kb.add(boxGeo(V(tx + 1.3, 0.8, tz - 1.6), V(tx + 1.8, 0.82, tz - 1.25)), dark);
      kb.add(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 12).translate(tx + 2.0, 0.95, tz - 1.4), lam("thermos", () => ({ color: "#c8323a" })));
      kb.build(R);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), glowMat(2.4, 2.2, 1.6)); lamp.position.set(tx, 2.4, tz - 0.5); lamp.layers.set(NOINK); R.add(lamp);
    }

    // rain: streaks that ride with the camera in the storm
    for (let k = 0; k < 220; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.78, 0.86, 1.0), transparent: true, opacity: 0.45, depthWrite: false, fog: false })); m.position.set((hh(k, 1) - 0.5) * 30, (hh(k, 2) - 0.5) * 34, -3 - hh(k, 3) * 30); m.rotation.z = 0.18; m.layers.set(NOINK); this.rain.add(m); }
    R.add(this.rain);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), timeLapse = id === 8, ck = id * 100000 + sa;
    let v = timeLapse ? undefined : this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = Math.max(sa, -200); f < Math.min(sb, sa + 400); f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    let azd = SUN_SHOT[id]?.az ?? L.az, eld = SUN_SHOT[id]?.el ?? L.el;
    if (timeLapse) { const u = ((f0 / FPS - T0(8)) / (T1(8) - T0(8)) * 6) % 1; azd = -80 + 160 * u; eld = 10 + 50 * Math.sin(Math.PI * u); }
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
    const far = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.1 + 10, 12, 140);
    if (!far) Rr = Math.max(Rr, 70);
    const sf = far ? focus : V(0, 20, 0);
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
    this.fog.near = s.light === "storm" ? 60 : s.light === "inside" ? 30 : 250; this.fog.far = s.light === "storm" ? 900 : s.light === "inside" ? 200 : 3200;
    scene.fog = this.fog; scene.background = null;
    const rate = id === 8 ? 0.8 : id === 11 ? 0.25 : s.light === "storm" ? 0.03 : 0.004;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + t * rate, d = 1500 + (i % 3) * 250, w = 900 + (i % 4) * 300;
      m.position.set(cam.position.x + Math.cos(a) * d, 420 + (i % 4) * 110 - (s.light === "storm" ? 160 : 0), cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = s.light !== "inside";
    }

    // ---- the tower: its era, storeys, lean; the imagined fall pivots on the low edge ----
    const med = medievalAt(id), n = id === 10 ? 8 : storeysAt(id, t);
    this.modern.visible = !med; this.medieval.visible = med; this.scaff.visible = med && id !== 10;
    this.storeys.forEach((g, k) => (g.visible = k < n));
    const lean = THREE.MathUtils.degToRad(id === 10 ? fallAt(t) : leanAt(id, t));
    const px = id === 10 ? TOWER_R : 0, sink = id === 4 ? -0.6 * squishAt(t) : 0;
    this.pivot.position.set(px, sink, 0); this.tower.position.set(-px, 0, 0); this.pivot.rotation.z = -lean;
    if (id === 10) this.scaff.visible = false;
    this.mud.visible = id === 4; this.mud.scale.y = 0.01 + 0.9 * squishAt(t);
    // the cutaway tower: three storeys in the old days (5, 9), all of it later; its lean
    const nc = id === 5 || id === 9 ? 3 : 8;
    this.cutStoreys.forEach((g, k) => (g.visible = k < nc));
    const cl = THREE.MathUtils.degToRad(leanAt(id, t));
    this.cutPivot.rotation.z = -cl; this.found.rotation.z = -cl;
    this.found.position.y = id === 5 ? -0.5 * clamp01((t - T0(5)) / 3) : 0;
    // the soft clay packs down (9): the clay band gets thinner, the bands below ride up
    const pk = id === 9 ? packAt(t) : id >= 11 ? 1 : 0, clayH = 7 - 1.4 * pk;
    const hs = [3, clayH, 4, 10], h0 = [3, 7, 4, 10]; let y = 0;
    this.claySeg.forEach((m, i) => { m.scale.y = hs[i] / h0[i]; m.position.y = -(y + hs[i] / 2); y += hs[i]; });
    this.tubes.visible = id === 18 || id === 19;
    void digAt;
    // ---- the 1990s fences and gates; the props; the spotlights ----
    this.barriers.visible = id >= 13 && id <= 20 && id !== 15;
    const shut = id === 13 ? barrierAt(t) : 1;
    this.gates.forEach((g, k) => { g.rotation.y = (1 - shut) * (1.3 + k * 0.15); });
    this.props.visible = id === 17;
    this.beams.visible = id === 14;
    // the 1990 comparison (12): the ghost fades in, then the arrow grows from the straight top to the real top
    this.plumb.visible = id === 12;
    if (id === 12) {
      const ln = THREE.MathUtils.degToRad(leanAt(12, t)), top = STOREY0 + 6 * GALLERY_H + BELL_H, tx = Math.sin(ln) * top;
      const ka = clamp01((t - T0(12) - 1.0) / 0.6), y = top + 3.5;
      const sh = this.plumb.getObjectByName("shaft")!, tl = this.plumb.getObjectByName("tipL")!, tr = this.plumb.getObjectByName("tipR")!;
      sh.position.set(0.9, y, 0); sh.scale.set(Math.max(0.01, (tx - 1.8) * ka), 1, 1);
      tl.position.set(0.9, y, 0); tl.rotation.set(0, 0, Math.PI / 2); tr.position.set(0.9 + (tx - 1.8) * ka, y, 0); tr.rotation.set(0, 0, -Math.PI / 2);
      sh.visible = tl.visible = tr.visible = ka > 0.01;
    }
    // ---- rain rides with the camera in the storm ----
    this.rain.visible = s.light === "storm";
    if (this.rain.visible) { this.rain.position.copy(cam.position); this.rain.quaternion.copy(cam.quaternion); this.rain.children.forEach((m, k) => { m.position.y = (((hh(k, 2) * 34 - t * 26) % 34) + 51) % 34 - 17; }); }
    void lapseAt;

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
