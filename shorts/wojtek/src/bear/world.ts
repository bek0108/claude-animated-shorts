// The whole place as one three.js scene, every set far from the others.
// The camp: a sandy plain, rows of canvas ridge tents, parked trucks, stacked jerrycans and crates, a flagpole, low
// dusty hills. The mountain road in Iran: a dirt road under rocky ochre mountains, a parked truck. The desert road for
// the truck ride (telegraph poles, dunes). The port: a concrete quay, a grey troopship with its gangway, the
// NO ANIMALS sign, a table. Monte Cassino: a rocky hillside with scrub and olive trees, ammunition crates stacked,
// a truck, a field gun under netting, the monastery on its mountain far off. The badge plate. The Scottish zoo: grass,
// rocks, a pool, a stone wall, iron railings. One moving truck (shot 8).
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
  FPS, SHOTS, camAt, ShotDef, V3, clamp01, segAt, hh, alias, T1,
  LINE_X0, IRAN, ROAD, PORT, CASSINO, BADGE, ZOO, RAMP_X0, RAMP_X1, DECK_Y, RAMP_Z, STACK, LORRY, truckX,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const sandTex = (key: string, base: string) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,96,60" : "250,236,200"},${(0.08 + r() * 0.14).toFixed(2)})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(150,120,80,0.12)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 80, 12 + r() * 20, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(110,96,80,0.5)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 5, 2 + r() * 3, 0, 0, 7); g.fill(); }
}));
const rockTex = (key: string, base: string) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(70,50,36,0.35)"; g.lineWidth = 2 + r() * 3; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 90; y += r() * 50; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,70,50" : "240,220,190"},0.12)`; g.fillRect(r() * 512, r() * 512, 3, 3); }
}));
const canvasTex = () => rep(ctex("tentCanvas", 256, 256, (g, r) => {
  g.fillStyle = "#b8a878"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(120,100,60,0.18)"; g.lineWidth = 2; const x = r() * 256; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 30, 256); g.stroke(); }
  g.fillStyle = "rgba(120,96,60,0.25)"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * 256, 200 + r() * 56, 30, 10, 0, 0, 7); g.fill(); }
}));
const grassTex = () => rep(ctex("zooGrass", 512, 512, (g, r) => {
  g.fillStyle = "#5e8a3e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "40,80,30" : "150,190,90"},0.35)`; g.lineWidth = 1.5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 6 - r() * 6); g.stroke(); }
}));
const concreteTex = () => rep(ctex("quayConcrete", 512, 512, (g, r) => {
  g.fillStyle = "#a8a498"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(80,76,68,0.6)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "70,66,60" : "220,216,206"},0.15)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(60,56,50,0.15)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 50, 20 + r() * 30, 0, 0, 7); g.fill(); }
}));
const hullTex = () => rep(ctex("shipHull", 1024, 512, (g, r) => {
  g.fillStyle = "#5a6068"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#8a2a22"; g.fillRect(0, 430, 1024, 82);
  for (let x = 0; x < 1024; x += 64) { g.fillStyle = "rgba(40,44,50,0.4)"; g.fillRect(x, 0, 3, 430); }
  for (let x = 32; x < 1024; x += 90) { g.fillStyle = "#2a2e34"; g.beginPath(); g.arc(x, 140, 13, 0, 7); g.fill(); g.strokeStyle = "#a8acb0"; g.lineWidth = 4; g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(120,70,40,0.3)"; g.fillRect(r() * 1024, 160 + r() * 260, 4, 30 + r() * 60); }
}));
const signTex = () => ctex("noAnimals", 512, 340, (g) => {
  g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, 512, 340); g.strokeStyle = "#b8281e"; g.lineWidth = 18; g.strokeRect(9, 9, 494, 322);
  // a paw print under a red bar
  g.fillStyle = "#2a2226"; g.beginPath(); g.ellipse(256, 150, 46, 38, 0, 0, 7); g.fill(); for (const [x, y] of [[200, 92], [236, 74], [276, 74], [312, 92]]) { g.beginPath(); g.ellipse(x, y, 15, 19, 0, 0, 7); g.fill(); }
  g.strokeStyle = "#b8281e"; g.lineWidth = 16; g.beginPath(); g.arc(256, 128, 92, 0, 7); g.stroke(); g.beginPath(); g.moveTo(192, 64); g.lineTo(320, 192); g.stroke();
  g.fillStyle = "#1e1a1c"; g.font = "900 66px Montserrat, Arial Black, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NO ANIMALS", 256, 280);
});
const monasteryTex = () => ctex("monastery", 512, 256, (g, r) => {
  g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 3; row++) for (let x = 14; x < 512; x += 26) { g.fillStyle = "#3a3430"; g.fillRect(x, 50 + row * 60, 10, 22); }
  g.fillStyle = "rgba(120,100,80,0.25)"; for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 256, 20, 4);
});
const woolTex = () => ctex("badgeWool", 1024, 1024, (g, r) => {
  g.fillStyle = "#6a6040"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,36,22" : "150,140,100"},0.15)`; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  const vg = g.createRadialGradient(512, 512, 200, 512, 512, 760); vg.addColorStop(0, "rgba(255,240,200,0.08)"); vg.addColorStop(1, "rgba(0,0,0,0.5)"); g.fillStyle = vg; g.fillRect(0, 0, 1024, 1024);
});
const stoneWallTex = () => rep(ctex("zooStone", 512, 512, (g, r) => {
  g.fillStyle = "#8a8478"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 48) for (let x = -((y / 48) % 2) * 40; x < 512; x += 80) { const c = 110 + Math.floor(r() * 50); g.fillStyle = `rgb(${c},${c - 6},${c - 16})`; g.beginPath(); g.ellipse(x + 40, y + 24, 36, 20, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(50,46,40,0.6)"; g.lineWidth = 3; g.stroke(); }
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

/** a WWII 3-ton truck along +x (cab at +x): sand-painted body, a flat windscreen, round fenders, a canvas tilt over
 *  the bed, six wheels. Adds static pieces to `b`; with `wheels` it returns the wheel meshes separately (moving) */
const PAINT = "#9a8a5a";
const truckParts = (add: (g: THREE.BufferGeometry, m: THREE.Material) => void, wheel: (g: THREE.BufferGeometry, m: THREE.Material) => void) => {
  const body = lam("truckPaint", () => ({ color: PAINT })), dark = lam("truckDark", () => ({ color: "#3a3630" })), tilt = lam("tentCanvas", () => ({ map: canvasTex() }));
  const glass = lam("truckGlass", () => ({ color: "#3a4a58" })), tyre = lam("tyre", () => ({ color: "#1e1e20" })), hub = lam("hub", () => ({ color: "#6a6250" }));
  add(boxGeo(V(-2.6, 0.55, -0.95), V(2.2, 0.8, 0.95)), dark);                       // chassis
  add(boxGeo(V(-2.6, 0.8, -1.05), V(0.6, 1.25, 1.05)), body);                       // bed sides
  add(new THREE.CylinderGeometry(1.05, 1.05, 3.2, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(-1.0, 1.25, 0).scale(1, 1, 1), tilt);
  // the cab: a lower body, a roof, a back wall, corner pillars; the side windows are open (we see who rides in it)
  add(boxGeo(V(0.7, 0.8, -0.95), V(1.7, 1.42, 0.95)), body); add(boxGeo(V(0.66, 1.9, -0.98), V(1.74, 2.04, 0.98)), body);
  add(boxGeo(V(0.7, 1.42, -0.95), V(0.8, 1.9, 0.95)), body);
  for (const s of [-1, 1]) add(boxGeo(V(1.6, 1.42, s * 0.95 - 0.07), V(1.7, 1.9, s * 0.95 + 0.07)), body);
  add(boxGeo(V(0.8, 1.0, -0.9), V(1.0, 1.65, 0.9)), dark);                           // the seat back
  add(boxGeo(V(1.7, 0.8, -0.7), V(2.6, 1.45, 0.7)), body);                          // bonnet
  add(boxGeo(V(1.69, 1.5, -0.85), V(1.72, 1.95, 0.85)), glass);                     // windscreen
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).translate(2.05, 0.75, s * 0.85), body); // fender
  }
  add(boxGeo(V(2.6, 0.9, -0.6), V(2.65, 1.35, 0.6)), lam("grille", () => ({ color: "#2a2a26" })));
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14).rotateZ(Math.PI / 2).translate(2.66, 1.2, s * 0.5), lam("lamp", () => ({ color: "#e8e0c0" })));
  for (const x of [-2.0, -1.1, 2.0]) for (const s of [-1, 1]) { wheel(new THREE.CylinderGeometry(0.45, 0.45, 0.32, 20).rotateX(Math.PI / 2).translate(x, 0.45, s * 0.92), tyre); wheel(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10).rotateX(Math.PI / 2).translate(x, 0.45, s * 0.92), hub); }
};
const staticTruck = (b: Batch, x: number, z: number, yaw: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const f = (g: THREE.BufferGeometry, mt: THREE.Material) => b.add(g, mt, m);
  truckParts(f, f);
};
/** a ridge tent: two pitched canvas planes, end walls, a pole */
const tent = (b: Batch, x: number, z: number, w = 3.0, d = 4.0, h = 2.2) => {
  const c = lam("tentCanvas", () => ({ map: canvasTex(), side: THREE.DoubleSide }));
  const g = new THREE.BufferGeometry();
  const P = [[-w / 2, 0, -d / 2], [0, h, -d / 2], [-w / 2, 0, d / 2], [0, h, -d / 2], [0, h, d / 2], [-w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [0, h, -d / 2], [0, h, -d / 2], [w / 2, 0, d / 2], [0, h, d / 2],
    [-w / 2, 0, d / 2], [0, h, d / 2], [w / 2, 0, d / 2], [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [0, h, -d / 2]].flat();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  g.setAttribute("uv", new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 0 ? v * 0.3 : i % 3 === 1 ? v * 0.3 : 0)).filter((_, i) => i % 3 !== 2), 2));
  b.add(g.translate(x, 0, z), c);
  b.add(new THREE.PlaneGeometry(0.7, 1.5).translate(x, 0.75, z + d / 2 + 0.01), lam("tentDoor", () => ({ color: "#3a3424" })));
};
const hill = (b: Batch, m: THREE.Material, x: number, z: number, r: number, h: number, seed: number) => {
  const g = new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) { const y = pos.getY(k); pos.setY(k, (y / r) * h * (1 + 0.15 * Math.sin(pos.getX(k) * 0.3 + seed) * (y / r))); }
  g.computeVertexNormals(); b.add(g.translate(x, 0, z), m);
};
const crateStack = (b: Batch, x: number, z: number, nx: number, nz: number, ny: number) => {
  const w = lam("crateWood", () => ({ color: "#8a6a3a" })), dk = lam("crateEdge", () => ({ color: "#5a4222" }));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < ny - ((i + j) % 2); k++) {
    const x0 = x + i * 0.62, z0 = z + j * 0.42, y0 = k * 0.36;
    b.add(boxGeo(V(x0, y0, z0), V(x0 + 0.58, y0 + 0.34, z0 + 0.38)), w);
    b.add(boxGeo(V(x0 - 0.005, y0 + 0.14, z0 - 0.005), V(x0 + 0.585, y0 + 0.17, z0 + 0.385)), dk);
  }
};
const tree = (b: Batch, x: number, z: number, s: number, leafCol: string, key: string) => {
  b.add(rod([x, 0, z], [x + 0.1 * s, 1.6 * s, z], 0.12 * s, 0.08 * s), lam("treeTrunk", () => ({ color: "#6a4a32" })));
  for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(0.9 * s, 1).translate(x + (k - 1) * 0.5 * s, 2.0 * s + (k % 2) * 0.4 * s, z + (k - 1) * 0.2 * s), lam(key, () => ({ color: leafCol })));
};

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
  private movTruck = new THREE.Group(); private wheels: THREE.Mesh[] = []; private dust = new THREE.Group();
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
    const sand = lam("sand", () => ({ map: sandTex("sand", "#d2b882") })), ochre = lam("ochreHill", () => ({ map: rockTex("ochreRock", "#b88a5a") })), dune = lam("dune", () => ({ color: "#dcc08a" }));
    const iron = lam("iron", () => ({ color: "#2e2e34" })), wood = lam("plank", () => ({ color: "#7a5a3a" }));

    // ================= the camp =================
    {
      tiles(nb, sand, -40, 40, -20, 12, 4, 0.25);
      for (let x = -36; x <= 36; x += 6) tent(ob, x + (Math.abs(x) % 12 ? 1 : 0), -8.5, 3.0, 4.0, 2.2);
      for (let x = -33; x <= 33; x += 6) tent(ob, x, -14, 3.2, 4.2, 2.4);
      staticTruck(ob, -16, -4.2, 0.3); staticTruck(ob, 6.5, -4.6, -0.2); staticTruck(ob, 28.5, -4.0, 0.1);
      // the flagpole (a plain red-and-white Polish flag), jerrycans, a crate stack, a water tank on stands
      ob.add(rod([2.8, 0, -3.2], [2.8, 6.5, -3.2], 0.05), lam("pole", () => ({ color: "#e8e4dc" })));
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 8, 1), lam("flagPL", () => ({ map: ctex("flagPL", 64, 40, (g) => { g.fillStyle = "#f4f2ee"; g.fillRect(0, 0, 64, 20); g.fillStyle = "#d4213d"; g.fillRect(0, 20, 64, 20); }), side: THREE.DoubleSide })));
      const fp = flag.geometry.attributes.position as THREE.BufferAttribute; for (let k = 0; k < fp.count; k++) fp.setZ(k, 0.08 * Math.sin((fp.getX(k) + 0.7) * 4));
      flag.geometry.computeVertexNormals(); flag.position.set(3.52, 6.0, -3.2); flag.castShadow = true; R.add(flag);
      for (let k = 0; k < 8; k++) ob.add(boxGeo(V(9.5 + (k % 4) * 0.4, 0, -2.4 + Math.floor(k / 4) * 0.25), V(9.85 + (k % 4) * 0.4, 0.5, -2.2 + Math.floor(k / 4) * 0.25)), lam("jerry", () => ({ color: "#6a6a3a" })));
      crateStack(ob, 13.5, -3.0, 3, 2, 3); crateStack(ob, 22.0, -3.2, 2, 2, 2);
      ob.add(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 18).rotateZ(Math.PI / 2).translate(-21, 1.6, -3.0), lam("tank", () => ({ color: "#7a7a52" })));
      for (const dx of [-0.5, 0.5]) ob.add(boxGeo(V(-21 + dx - 0.05, 0, -3.3), V(-21 + dx + 0.05, 0.9, -2.7)), wood);
      // low dusty hills all round
      for (let k = 0; k < 14; k++) hill(nb, k % 2 ? dune : ochre, -60 + k * 10 + hh(k, 1) * 6, -40 - hh(k, 2) * 30, 14 + hh(k, 3) * 12, 5 + hh(k, 4) * 6, k);
    }
    // ================= the mountain road in Iran =================
    {
      const [ix, , iz] = IRAN;
      tiles(nb, lam("iranGround", () => ({ map: sandTex("iranGround", "#c4a476") })), ix - 30, ix + 30, iz - 14, iz + 12, 4, 0.25);
      tiles(nb, lam("dirtRoad", () => ({ map: sandTex("dirtRoad", "#a8885e") })), ix - 30, ix + 30, iz - 0.6, iz + 2.2, 4, 0.5, 0.01);
      const rock = lam("iranRock", () => ({ map: rockTex("iranRock", "#a87a52") }));
      for (let k = 0; k < 10; k++) hill(nb, rock, ix - 50 + k * 11, iz - 28 - hh(k, 7) * 14, 12 + hh(k, 8) * 8, 14 + hh(k, 9) * 14, k + 3);
      for (let k = 0; k < 8; k++) hill(nb, lam("snowCap", () => ({ color: "#e8e4dc" })), ix - 40 + k * 12, iz - 70, 16, 26 + hh(k, 2) * 10, k);
      for (let k = 0; k < 14; k++) ob.add(new THREE.DodecahedronGeometry(0.3 + hh(k, 3) * 0.5, 0).translate(ix - 12 + k * 2.1, 0.2, iz - 2.5 - hh(k, 4) * 3), rock);
      staticTruck(ob, ix + 3.6, iz - 1.8, 0.05);
      for (let k = 0; k < 6; k++) ob.add(boxGeo(V(ix - 3.2 + k * 0.3, 0, iz - 1.6), V(ix - 3.0 + k * 0.3, 0.3, iz - 1.4)), lam("kitbag", () => ({ color: "#7a6a42" })));
    }
    // ================= the desert road (the truck ride) =================
    {
      const [rx, , rz] = ROAD;
      tiles(nb, sand, rx - 20, rx + 60, rz - 30, rz + 20, 4, 0.25);
      tiles(nb, lam("dirtRoad", () => ({ map: sandTex("dirtRoad", "#a8885e") })), rx - 20, rx + 60, rz - 1.6, rz + 1.6, 4, 0.5, 0.01);
      for (let x = rx - 16; x < rx + 60; x += 9) { ob.add(rod([x, 0, rz + 3.2], [x, 5.5, rz + 3.2], 0.08), wood); ob.add(boxGeo(V(x - 0.6, 5.1, rz + 3.15), V(x + 0.6, 5.2, rz + 3.25)), wood); }
      for (let k = 0; k < 12; k++) hill(nb, dune, rx - 20 + k * 8, rz + 18 + hh(k, 5) * 8, 8 + hh(k, 6) * 6, 2 + hh(k, 7) * 3, k);
      for (let k = 0; k < 12; k++) hill(nb, ochre, rx - 30 + k * 9, rz + 40, 12, 6 + hh(k, 2) * 5, k);
      // the moving truck: built once, posed each frame
      const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; this.movTruck.add(me); };
      const wh = (g: THREE.BufferGeometry, m: THREE.Material) => { g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox!.getCenter(c); g.translate(-c.x, -c.y, -c.z); const me = new THREE.Mesh(g, m); me.position.copy(c); me.castShadow = true; this.movTruck.add(me); this.wheels.push(me); };
      truckParts(add, wh); R.add(this.movTruck, this.dust);
    }
    // ================= the port =================
    {
      const [px, , pz] = PORT;
      tiles(nb, lam("quay", () => ({ map: concreteTex() })), px - 20, px + 20, pz - 2.0, pz + 14, 4, 0.25);
      nb.add(new THREE.PlaneGeometry(200, 60).rotateX(-Math.PI / 2).translate(px, -1.2, pz - 32), lam("harbour", () => ({ color: "#3a5a6a" })));
      ob.add(boxGeo(V(px - 20, -1.2, pz - 2.2), V(px + 20, 0, pz - 2.0)), lam("quayEdge", () => ({ color: "#7a766c" })));
      for (let x = px - 16; x < px + 18; x += 6) ob.add(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12).translate(x, 0.25, pz - 1.75), iron);
      // the troopship: a long grey hull, a white superstructure, a funnel, masts
      const hull = lam("shipHull", () => ({ map: hullTex() })), white = lam("shipWhite", () => ({ color: "#e8e6de" }));
      ob.add(boxGeo(V(px - 16, -1.2, pz - 10), V(px + 22, 4.6, pz - 2.4)), hull);
      ob.add(boxGeo(V(px - 6, 4.6, pz - 9), V(px + 10, 8.0, pz - 3.4)), white);
      for (let k = 0; k < 14; k++) ob.add(boxGeo(V(px - 5.5 + k * 1.1, 6.6, pz - 3.42), V(px - 5.0 + k * 1.1, 7.2, pz - 3.38)), lam("shipWin", () => ({ color: "#2a3440" })));
      ob.add(new THREE.CylinderGeometry(1.1, 1.3, 4.0, 18).translate(px + 2, 10, pz - 6.2), lam("funnel", () => ({ color: "#2a2a2e" })));
      ob.add(new THREE.CylinderGeometry(1.12, 1.12, 0.8, 18).translate(px + 2, 10.6, pz - 6.2), lam("funnelBand", () => ({ color: "#c8a040" })));
      for (const x of [px - 12, px + 17]) ob.add(rod([x, 4.6, pz - 6], [x, 14, pz - 6], 0.12), iron);
      ob.add(boxGeo(V(px - 16, 4.6, pz - 2.5), V(px + 22, 5.6, pz - 2.4)), white);
      // the gangway: an inclined walkway with rails, a landing platform at the top against the hull
      const len = Math.hypot(RAMP_X1 - RAMP_X0, DECK_Y), ang = Math.atan2(DECK_Y, RAMP_X1 - RAMP_X0);
      const gw = new THREE.Group(); gw.add(new THREE.Mesh(boxGeo(V(0, -0.06, -0.45), V(len, 0, 0.45)), wood));
      for (let k = 0; k < 14; k++) gw.add(new THREE.Mesh(boxGeo(V(k * len / 14, 0, -0.44), V(k * len / 14 + 0.05, 0.03, 0.44)), lam("cleat", () => ({ color: "#5a4028" }))));
      for (const s of [-1, 1]) { gw.add(new THREE.Mesh(rod([0, 0.95, s * 0.45], [len, 0.95, s * 0.45], 0.025), iron)); for (let k = 0; k <= 6; k++) gw.add(new THREE.Mesh(rod([k * len / 6, 0, s * 0.45], [k * len / 6, 0.95, s * 0.45], 0.02), iron)); }
      gw.rotation.z = ang; gw.position.set(RAMP_X0, 0.02, RAMP_Z); gw.updateMatrixWorld(true);
      ob.addObject(gw, new THREE.Matrix4());
      ob.add(boxGeo(V(RAMP_X1, DECK_Y - 0.08, RAMP_Z - 0.6), V(RAMP_X1 + 1.2, DECK_Y, pz - 2.4)), wood);
      ob.add(boxGeo(V(RAMP_X1 + 0.1, DECK_Y, pz - 2.42), V(RAMP_X1 + 1.1, DECK_Y + 2.0, pz - 2.38)), lam("hullDoor", () => ({ color: "#1e2226" })));
      // the sign on its post, the table
      ob.add(rod([px + 0.35, 0, pz - 0.75], [px + 0.35, 1.9, pz - 0.75], 0.04), wood);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), lam("noAnimals", () => ({ map: signTex() }))); sign.position.set(px + 0.35, 2.05, pz - 0.72); sign.castShadow = true; R.add(sign);
      ob.add(boxGeo(V(px - 0.9, 0.72, pz - 0.5), V(px - 0.1, 0.76, pz + 0.05)), wood);
      for (const [dx, dz] of [[-0.85, -0.45], [-0.15, -0.45], [-0.85, 0.0], [-0.15, 0.0]]) ob.add(boxGeo(V(px + dx - 0.025, 0, pz + dz - 0.025), V(px + dx + 0.025, 0.72, pz + dz + 0.025)), wood);
      ob.add(boxGeo(V(px - 0.7, 0.76, pz - 0.35), V(px - 0.35, 0.77, pz - 0.1)), lam("paper", () => ({ color: "#f2ecdc" })));
      // crates and kitbags waiting on the quay, a crane
      crateStack(ob, px - 8, pz - 1.4, 3, 2, 2);
      for (let k = 0; k < 10; k++) ob.add(new THREE.CapsuleGeometry(0.18, 0.4, 4, 8).rotateZ(Math.PI / 2).translate(px - 4.4 + (k % 5) * 0.45, 0.18 + Math.floor(k / 5) * 0.3, pz - 1.3), lam("kitbag", () => ({ color: "#7a6a42" })));
      ob.add(rod([px - 13, 0, pz - 1.0], [px - 13, 9, pz - 1.0], 0.25), lam("crane", () => ({ color: "#c8902a" }))); ob.add(rod([px - 13, 9, pz - 1.0], [px - 8, 11, pz - 5], 0.18), lam("crane", () => ({ color: "#c8902a" })));
      for (let k = 0; k < 6; k++) ob.add(boxGeo(V(px - 22 + k * 8, 0, pz + 9), V(px - 16 + k * 8, 5 + hh(k, 2) * 4, pz + 14)), lam("warehouse", () => ({ color: "#b8a888" })));
    }
    // ================= Monte Cassino: the hillside supply line =================
    {
      const [cx, , cz] = CASSINO, rock = lam("cassRock", () => ({ map: rockTex("cassRock", "#a89878") }));
      tiles(nb, lam("cassGround", () => ({ map: sandTex("cassGround", "#a89a72") })), cx - 30, cx + 30, cz - 16, cz + 12, 4, 0.25);
      for (let k = 0; k < 16; k++) ob.add(new THREE.DodecahedronGeometry(0.25 + hh(k, 3) * 0.6, 0).translate(cx - 14 + k * 1.9, 0.15, cz - 3.5 - hh(k, 4) * 4), rock);
      for (let k = 0; k < 7; k++) tree(ob, cx - 13 + k * 4.5, cz - 6 - hh(k, 1) * 4, 0.9 + hh(k, 2) * 0.4, "#7a8a52", "olive");
      crateStack(ob, STACK[0] - 0.9, STACK[2] - 0.6, 3, 2, 3);
      staticTruck(ob, LORRY[0], LORRY[2], 0);
      // a field gun under camouflage netting off to the right (its flashes are effects)
      const gx = cx + 8, gz = cz - 5;
      ob.add(rod([gx, 1.0, gz], [gx + 2.6, 1.9, gz - 0.3], 0.09), lam("gun", () => ({ color: "#5a5a3a" })));
      ob.add(boxGeo(V(gx - 0.4, 0.6, gz - 0.7), V(gx + 0.1, 1.5, gz + 0.7)), lam("gun", () => ({ color: "#5a5a3a" })));
      for (const s of [-1, 1]) ob.add(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 16).rotateX(Math.PI / 2).translate(gx - 0.2, 0.55, gz + s * 0.85), lam("tyre", () => ({ color: "#1e1e20" })));
      ob.add(rod([gx - 0.3, 0.4, gz], [gx - 2.4, 0.1, gz + 0.8], 0.06), lam("gun", () => ({ color: "#5a5a3a" })));
      // the slopes behind, the mountain with the monastery on top far away
      for (let k = 0; k < 10; k++) hill(nb, rock, cx - 45 + k * 10, cz - 22 - hh(k, 5) * 10, 10 + hh(k, 6) * 8, 6 + hh(k, 7) * 6, k);
      hill(nb, lam("farMount", () => ({ color: "#8a8a7a" })), cx - 3, cz - 90, 40, 38, 2);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(22, 5, 8), lam("monastery", () => ({ map: monasteryTex() }))); mon.position.set(cx - 3, 40, cz - 86); R.add(mon);
    }
    // ================= the badge plate =================
    { const [bx, by, bz] = BADGE; const bp = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: woolTex(), fog: false })); bp.position.set(bx, by, bz - 3); bp.layers.set(NOINK); R.add(bp); }
    // ================= the Scottish zoo =================
    {
      const [zx, , zz] = ZOO;
      tiles(nb, lam("zooGrass", () => ({ map: grassTex() })), zx - 20, zx + 20, zz - 12, zz + 0.9, 2, 0.4);
      tiles(nb, lam("zooPath", () => ({ map: sandTex("zooPath", "#b8b0a0") })), zx - 20, zx + 20, zz + 0.9, zz + 10, 2, 0.4);
      const stone = lam("zooStone", () => ({ map: stoneWallTex() }));
      ob.add(boxGeo(V(zx - 20, 0, zz - 6.0), V(zx + 20, 2.6, zz - 5.4), 1), stone);
      for (let k = 0; k < 6; k++) ob.add(new THREE.DodecahedronGeometry(0.7 + hh(k, 2) * 0.8, 0).translate(zx - 5 + k * 2.1, 0.4, zz - 3.5 - hh(k, 3) * 1.5), lam("zooRock", () => ({ map: rockTex("zooRock", "#8a8678") })));
      nb.add(new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2).translate(zx + 2.6, 0.01, zz - 2.2), lam("pool", () => ({ color: "#4a6a7a" })));
      // the low wall and iron railings between the bear and the visitors
      ob.add(boxGeo(V(zx - 20, 0, zz + 0.8), V(zx + 20, 0.45, zz + 1.1)), stone);
      for (let x = zx - 20; x <= zx + 20; x += 0.16) ob.add(rod([x, 0.45, zz + 0.95], [x, 1.55, zz + 0.95], 0.012), iron);
      for (const y of [0.6, 1.45]) ob.add(rod([zx - 20, y, zz + 0.95], [zx + 20, y, zz + 0.95], 0.018), iron);
      for (let k = 0; k < 8; k++) tree(ob, zx - 18 + k * 5, zz - 8 - hh(k, 1) * 2, 1.4 + hh(k, 3) * 0.5, "#3e6a32", "zooTree");
      for (let k = 0; k < 6; k++) ob.add(boxGeo(V(zx - 14 + k * 5, 0, zz + 6), V(zx - 13 + k * 5, 0.45, zz + 6.5)), wood);
    }
    ob.build(R); nb.build(R, false);
    void T1; void FPS; void LINE_X0;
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
    this.fog.near = s.light === "winter" ? 30 : 60; this.fog.far = s.light === "winter" ? 220 : 520;
    scene.fog = this.fog; scene.background = null;

    // ---- moving pieces ----
    this.movTruck.visible = id === 8; if (id === 8) { this.movTruck.position.set(truckX(t), 0.04 * Math.abs(Math.sin(t * 17)), ROAD[2]); this.wheels.forEach((w) => (w.rotation.z = -(truckX(t) - ROAD[0]) / 0.45)); }
    this.dust.visible = false; void clamp01;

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
