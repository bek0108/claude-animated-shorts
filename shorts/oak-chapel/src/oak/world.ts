// The whole place as one three.js scene, every set far from the others.
// The village square: grass and a gravel path, the old oak in the middle, the stone church behind it, old stone and
// half-timbered houses round the square. The oak: a vast, twisted, gnarled trunk on spreading roots, heavy limbs and
// leaf crowns; its states: intact (before the lightning), burnt hollow, the chapel being built (the door, the altar, a
// window, the spiral stair step by step, the little pointed roof), the chapel in the 1790s, and today (wooden props,
// oak shingles on the dead wood, thinner leaves). The chapel inside the trunk: a tiny round room, the altar, the
// Madonna, candles.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, V3, clamp01, segAt, hh, alias, T1, CHAPEL, oakAt, trunkR, STEP_N, stepAt, UPPER_TH, DOOR_TH, TRUNK_H, STEP_RISE, LADDER_TH, LADDER_H, ladderAt } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const barkTex = () => rep(ctex("oakBark", 512, 1024, (g, r) => {
  g.fillStyle = "#a08a6c"; g.fillRect(0, 0, 512, 1024);
  // deep vertical furrows, ridged plates between them
  for (let i = 0; i < 34; i++) { const x0 = r() * 512; g.strokeStyle = `rgba(40,30,22,${(0.45 + r() * 0.3).toFixed(2)})`; g.lineWidth = 4 + r() * 7; g.beginPath(); let x = x0; g.moveTo(x, 0); for (let y = 0; y <= 1024; y += 64) { x += (r() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,136,116" : "60,50,40"},0.25)`; g.fillRect(r() * 512, r() * 1024, 8 + r() * 18, 3 + r() * 4); }
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(90,120,60,0.22)"; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 20 + r() * 40, 40 + r() * 80, 0, 0, 7); g.fill(); }
}));
const shingleTex = () => rep(ctex("oakShingles", 512, 512, (g, r) => {
  g.fillStyle = "#8a7660"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = -((y / 32) % 2) * 20; x < 512; x += 40) { const c = 110 + Math.floor(r() * 40); g.fillStyle = `rgb(${c},${c - 14},${c - 30})`; g.fillRect(x + 2, y + 2, 36, 30); g.strokeStyle = "rgba(50,40,30,0.6)"; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, 36, 30); g.fillStyle = "rgba(40,30,20,0.35)"; g.fillRect(x + 2, y + 26, 36, 6); }
}));
const grassTex = () => rep(ctex("squareGrass", 512, 512, (g, r) => {
  g.fillStyle = "#6a9a48"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "50,90,36" : "150,196,100"},0.35)`; g.lineWidth = 1.5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 5 - r() * 5); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,250,240,0.8)" : "rgba(250,220,80,0.8)"; g.beginPath(); g.arc(r() * 512, r() * 512, 2.5, 0, 7); g.fill(); }
}));
const gravelTex = () => rep(ctex("gravel", 512, 512, (g, r) => {
  g.fillStyle = "#c4b8a0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { const c = 140 + Math.floor(r() * 90); g.fillStyle = `rgb(${c},${c - 8},${c - 22})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 2.5, 0, 7); g.fill(); }
}));
const stoneTex = (key: string, base: string) => rep(ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 42) for (let x = -((y / 42) % 2) * 34; x < 512; x += 68) { const c = r(); g.fillStyle = `rgba(${c < 0.5 ? "255,248,230" : "110,100,84"},${(0.1 + r() * 0.15).toFixed(2)})`; g.fillRect(x + 3, y + 3, 62, 36); g.strokeStyle = "rgba(90,80,66,0.6)"; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, 62, 36); }
  for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(80,100,60,0.15)"; g.beginPath(); g.ellipse(r() * 512, 380 + r() * 130, 30 + r() * 50, 12 + r() * 20, 0, 0, 7); g.fill(); }
}));
const timberTex = () => rep(ctex("halfTimber", 512, 512, (g) => {
  g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#5a3a24";
  for (const x of [0, 120, 250, 380, 500]) g.fillRect(x, 0, 14, 512);
  for (const y of [0, 250, 498]) g.fillRect(0, y, 512, 14);
  g.save(); for (const [x0, x1] of [[14, 120], [264, 380]]) { g.beginPath(); g.moveTo(x0, 250); g.lineTo(x1, 14); g.lineTo(x1, 34); g.lineTo(x0 + 16, 250); g.fill(); } g.restore();
}));
const roofTileTex = (key: string, base: string) => rep(ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(30,24,20,0.35)"; g.fillRect(0, y + 13, 256, 3); for (let x = -((y / 16) % 2) * 8; x < 256; x += 16) { g.fillStyle = `rgba(${r() < 0.5 ? "255,240,220" : "40,30,26"},0.1)`; g.fillRect(x + 1, y, 14, 13); } }
}));
const panelTex = () => rep(ctex("chapelWood", 512, 512, (g, r) => {
  g.fillStyle = "#8a5a32"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = `rgba(${r() < 0.5 ? "255,220,170" : "40,24,12"},0.08)`; g.fillRect(x, 0, 62, 512); g.fillStyle = "rgba(40,24,12,0.5)"; g.fillRect(x + 62, 0, 2, 512); }
  for (let i = 0; i < 80; i++) { g.strokeStyle = "rgba(60,36,18,0.2)"; g.lineWidth = 1; const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); g.stroke(); }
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

/** a gnarled, twisting tube (branches, roots): rods between points with a tapering radius */
const limb = (b: Batch | THREE.Group, m: THREE.Material, pts: V3[], r0: number, r1: number) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const ra = r0 + (r1 - r0) * (i / (pts.length - 1)), rb = r0 + (r1 - r0) * ((i + 1) / (pts.length - 1));
    const g = rod(pts[i], pts[i + 1], ra, rb, 12);
    if (b instanceof Batch) b.add(g, m); else { const me = new THREE.Mesh(g, m); me.castShadow = true; b.add(me); }
    const j = new THREE.SphereGeometry(rb * 1.02, 12, 8).translate(...pts[i + 1]);
    if (b instanceof Batch) b.add(j, m); else b.add(new THREE.Mesh(j, m));
  }
};
/** the trunk: a lobed, twisted cylinder on the trunkR profile; `hollow` darkens the burnt opening at the front */
const trunkGeo = (hollow: boolean) => {
  const g = new THREE.CylinderGeometry(1, 1, TRUNK_H, 128, 60, true).translate(0, TRUNK_H / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), th = Math.atan2(z, x), r = trunkR(y, th);
    pos.setXYZ(k, Math.cos(th) * r, y, Math.sin(th) * r);
    uv.setXY(k, (th / (Math.PI * 2)) * 6, y / 2.2);
    // the hollow: an arched opening about the door direction, charred round its edge
    let d = th - DOOR_TH; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const hw = 0.44 * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 1.55) / 0.85) ** 2)), ad = Math.abs(d);
    let c = 1;
    if (hollow && y < 2.4) { if (ad < hw) c = 0.03; else if (ad < hw + 0.12) c = 0.3; }
    col[k * 3] = c; col[k * 3 + 1] = c * (c < 0.5 ? 0.85 : 1); col[k * 3 + 2] = c * (c < 0.5 ? 0.75 : 1);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
/** a point on the trunk surface (slightly out), for fixtures */
const onTrunk = (y: number, th: number, out = 0.03): V3 => { const r = trunkR(y, th) + out; return [Math.cos(th) * r, y, Math.sin(th) * r]; };
/** an arched panel (door / window) w x h, standing at p, facing direction th (outward) */
const arch = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); return new THREE.ShapeGeometry(s, 16); };
const facing = (g: THREE.BufferGeometry, p: V3, th: number) => g.rotateY(Math.PI / 2 - th).translate(...p);

/** a village house: stone or half-timbered walls, a steep tiled roof, windows with shutters, a door */
const house = (b: Batch, x: number, z: number, w: number, d: number, h: number, yaw: number, k: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const wall = k % 3 === 2 ? lam("halfTimber", () => ({ map: timberTex() })) : lam("stoneWall" + (k % 2), () => ({ map: stoneTex("stoneWall" + (k % 2), k % 2 ? "#c8b898" : "#b8a888") }));
  b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 2.5), wall, m);
  const roofG = new THREE.BufferGeometry(), rh = 0.75 * d;
  const P = [-w / 2 - 0.2, h, -d / 2 - 0.3, w / 2 + 0.2, h, -d / 2 - 0.3, w / 2 + 0.2, h + rh, 0, -w / 2 - 0.2, h, -d / 2 - 0.3, w / 2 + 0.2, h + rh, 0, -w / 2 - 0.2, h + rh, 0,
    -w / 2 - 0.2, h, d / 2 + 0.3, -w / 2 - 0.2, h + rh, 0, w / 2 + 0.2, h + rh, 0, -w / 2 - 0.2, h, d / 2 + 0.3, w / 2 + 0.2, h + rh, 0, w / 2 + 0.2, h, d / 2 + 0.3];
  roofG.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); roofG.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w, 0, w, 2, 0, 0, w, 2, 0, 2, 0, 0, 0, 2, w, 2, 0, 0, w, 2, w, 0].map((v) => v * 0.5), 2)); roofG.computeVertexNormals();
  b.add(roofG, lam(k % 2 ? "roofTile" : "roofSlate", () => ({ map: k % 2 ? roofTileTex("roofTile", "#a8543a") : roofTileTex("roofSlate", "#4a5058"), side: THREE.DoubleSide })), m);
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([s * w / 2, h, -d / 2, s * w / 2, h, d / 2, s * w / 2, h + rh, 0], 3)); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); b.add(g, wall, m); }
  const glass = lam("houseGlass", () => ({ color: "#3a4a5a" })), shut = lam("shutter" + (k % 3), () => ({ color: ["#3a6a4a", "#4a5a7a", "#8a4a3a"][k % 3] }));
  const n = Math.max(2, Math.floor(w / 2.2));
  for (let i = 0; i < n; i++) for (const yy of h > 4 ? [1.2, 3.6] : [1.2]) {
    const wx = -w / 2 + (i + 0.5) * (w / n);
    if (yy === 1.2 && i === Math.floor(n / 2)) { b.add(boxGeo(V(wx - 0.5, 0, d / 2), V(wx + 0.5, 2.1, d / 2 + 0.05)), lam("houseDoor", () => ({ color: "#5a3a24" })), m); continue; }
    b.add(boxGeo(V(wx - 0.45, yy, d / 2), V(wx + 0.45, yy + 1.2, d / 2 + 0.04)), glass, m);
    for (const s of [-1, 1]) b.add(boxGeo(V(wx + s * 0.45 + (s < 0 ? -0.45 : 0), yy, d / 2), V(wx + s * 0.45 + (s < 0 ? 0 : 0.45), yy + 1.2, d / 2 + 0.06)), shut, m);
  }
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
  private trunkIntact = new THREE.Group(); private trunkHollow = new THREE.Group();
  private door = new THREE.Group(); private altar = new THREE.Group(); private window = new THREE.Group(); private steps: THREE.Group[] = [];
  private rail = new THREE.Group(); private upper = new THREE.Group(); private roof = new THREE.Group(); private supports = new THREE.Group();
  private shingles = new THREE.Group(); private sign = new THREE.Group(); private ladder = new THREE.Group(); private leavesFull = new THREE.Group(); private leavesToday = new THREE.Group();
  private char = new THREE.Group(); private rain = new THREE.Group();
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
    const bark = lam("oakBark", () => ({ map: barkTex() })), barkV = lam("oakBarkV", () => ({ map: barkTex(), vertexColors: true }));
    const wood = lam("stairWood", () => ({ color: "#8a6440" })), woodD = lam("darkWood", () => ({ color: "#5a3a22" })), iron = lam("iron", () => ({ color: "#2e2e34" }));
    const leaf = lam("oakLeaf", () => ({ color: "#6a9e3c" })), leafL = lam("oakLeafL", () => ({ color: "#8cbc4c" }));
    const add = (gr: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; gr.add(me); return me; };

    // ================= the village square =================
    {
      tiles(nb, lam("squareGrass", () => ({ map: grassTex() })), -36, 36, -30, 30, 3, 0.3);
      // a gravel path to the chapel door, a ring of gravel round the tree
      tiles(nb, lam("gravel", () => ({ map: gravelTex() })), -1.2, 1.2, 3.0, 30, 2, 0.5, 0.012);
      nb.add(new THREE.RingGeometry(2.9, 4.4, 64).rotateX(-Math.PI / 2).translate(0, 0.011, 0), lam("gravel", () => ({ map: gravelTex() })));
      // the church behind: a stone nave with a slate roof, a tower and spire at its west end
      const cs = lam("churchStone", () => ({ map: stoneTex("churchStone", "#c8bca4") }));
      const cx = -6, cz = -17;
      ob.add(boxGeo(V(cx - 5, 0, cz - 9), V(cx + 5, 7, cz + 5), 3), cs);
      const nave = new THREE.BufferGeometry(); nave.setAttribute("position", new THREE.Float32BufferAttribute([cx - 5.3, 7, cz - 9, cx - 5.3, 7, cz + 5, cx, 11, cz + 5, cx - 5.3, 7, cz - 9, cx, 11, cz + 5, cx, 11, cz - 9, cx + 5.3, 7, cz + 5, cx + 5.3, 7, cz - 9, cx, 11, cz - 9, cx + 5.3, 7, cz + 5, cx, 11, cz - 9, cx, 11, cz + 5], 3)); nave.computeVertexNormals(); nave.setAttribute("uv", new THREE.Float32BufferAttribute(Array(24).fill(0).map((_, i) => (i % 2 ? (i % 4 < 2 ? 0 : 3) : (i % 6 < 3 ? 0 : 4))), 2));
      ob.add(nave, lam("roofSlate", () => ({ map: roofTileTex("roofSlate", "#4a5058"), side: THREE.DoubleSide })));
      ob.add(boxGeo(V(cx - 2.2, 0, cz + 5), V(cx + 2.2, 14, cz + 9.4), 3), cs);
      ob.add(new THREE.ConeGeometry(3.0, 9, 8).rotateY(Math.PI / 8).translate(cx, 18.5, cz + 7.2), lam("roofSlate", () => ({ map: roofTileTex("roofSlate", "#4a5058") })));
      ob.add(rod([cx, 23, cz + 7.2], [cx, 24.6, cz + 7.2], 0.06), iron); ob.add(rod([cx - 0.5, 24.1, cz + 7.2], [cx + 0.5, 24.1, cz + 7.2], 0.05), iron);
      ob.add(new THREE.PlaneGeometry(2.0, 3.6).translate(cx, 1.8, cz + 9.42), lam("churchDoor", () => ({ color: "#4a2e1c" })));
      ob.add(arch(1.4, 3.0).translate(cx, 8.5, cz + 9.42), lam("belfry", () => ({ color: "#2a2420" })));
      // houses round the square (no shop names)
      const H: [number, number, number, number, number, number][] = [[-16, 6, 9, 7, 6, Math.PI / 2], [-16, -4, 8, 7, 5, Math.PI / 2], [-17, 15, 8, 7, 6.5, Math.PI / 2], [16, 4, 9, 7, 6, -Math.PI / 2], [16, -6, 8, 7, 5.5, -Math.PI / 2], [17, 14, 8, 7, 6, -Math.PI / 2], [-6, 24, 9, 7, 6, Math.PI], [5, 24, 8, 7, 5, Math.PI], [14, 23, 7, 7, 6.5, Math.PI], [-15, 24, 7, 7, 5.5, Math.PI], [9, -16, 9, 7, 6, 0]];
      H.forEach(([x, z, w, d, h, yaw], k) => house(ob, x, z, w, d, h, yaw, k));
      for (const [x, z, s] of [[-10, 12, 1.2], [11, 11, 1.1], [-11, -10, 1.3], [12, -12, 1.2], [-24, 2, 1.6], [24, -2, 1.5]] as const) { ob.add(rod([x, 0, z], [x + 0.1, 2.6 * s, z], 0.18 * s, 0.12 * s), lam("treeTrunk", () => ({ color: "#6a4a32" }))); for (let k = 0; k < 4; k++) ob.add(new THREE.IcosahedronGeometry(1.2 * s, 1).translate(x + (k - 1.5) * 0.7 * s, 3.4 * s + (k % 2) * 0.6 * s, z + (k % 2 - 0.5) * 0.6 * s), k % 2 ? leaf : leafL); }
      for (const [x, z, yaw] of [[-4.5, 6.5, 0.4], [4.6, 7.0, -0.4]] as const) { const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z); for (const g of [boxGeo(V(-0.9, 0.42, -0.2), V(0.9, 0.48, 0.2)), boxGeo(V(-0.9, 0.48, -0.22), V(0.9, 0.9, -0.18)), ...[-0.8, 0.8].map((dx) => boxGeo(V(dx - 0.04, 0, -0.2), V(dx + 0.04, 0.42, 0.2)))]) add(this.supports, g.applyMatrix4(m), woodD); }
      for (let k = 0; k < 14; k++) hill(nb, lam("farField", () => ({ color: "#7a9a58" })), -80 + k * 13, -70 - hh(k, 2) * 20, 16 + hh(k, 3) * 10, 4 + hh(k, 4) * 4, k);
    }

    // ================= the oak =================
    {
      add(this.trunkIntact, trunkGeo(false), bark);
      add(this.trunkHollow, trunkGeo(true), barkV);
      // the top of the trunk, roots, the great limbs
      for (const g of [this.trunkIntact, this.trunkHollow]) add(g, new THREE.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2).translate(0, TRUNK_H - 0.02, 0), bark);
      const og = new THREE.Group(); R.add(og);
      for (let k = 0; k < 9; k++) { const th = (k / 9) * Math.PI * 2 + 0.3, len = 0.7 + hh(k, 2) * 0.7; if (Math.sin(th) > 0.7) continue; limb(og, bark, [[Math.cos(th) * 2.3, 0.22, Math.sin(th) * 2.3], [Math.cos(th + 0.08) * (2.6 + len * 0.5), 0.08, Math.sin(th + 0.08) * (2.6 + len * 0.5)], [Math.cos(th + 0.12) * (2.6 + len), -0.05, Math.sin(th + 0.12) * (2.6 + len)]], 0.38, 0.1); }
      const L: V3[][] = [
        [[0.6, 5.0, 0.4], [2.2, 6.6, 1.0], [3.8, 7.4, 1.6], [5.2, 8.4, 1.4]],
        [[-0.6, 5.2, 0.2], [-2.4, 6.8, 0.6], [-4.0, 7.6, 1.4], [-5.0, 8.8, 1.0]],
        [[0.2, 5.4, -0.6], [0.8, 7.2, -2.4], [1.4, 8.4, -3.8], [1.0, 9.6, -4.6]],
        [[-0.3, 5.6, -0.2], [-0.8, 7.6, -1.2], [-1.6, 9.0, -1.8], [-2.0, 10.4, -2.4]],
        [[0.4, 5.3, 0.5], [1.0, 7.0, 2.4], [0.6, 8.2, 3.6], [0.2, 9.0, 4.4]],
      ];
      for (const pts of L) limb(og, bark, pts, 0.62, 0.22);
      og.traverse((c) => ((c as THREE.Mesh).castShadow = false));
      // leaf crowns: full in the past, thinner today
      const crowns: [number, number, number, number][] = [[5.2, 8.8, 1.4, 2.3], [-5.0, 9.2, 1.0, 2.4], [1.0, 10.0, -4.6, 2.2], [-2.0, 10.8, -2.4, 2.5], [0.2, 9.6, 4.4, 2.0], [2.4, 9.6, 0.6, 2.2], [-2.6, 9.4, 1.6, 2.0], [0.0, 11.2, 0.0, 2.6]];
      crowns.forEach(([x, y, z, r], k) => { for (let j = 0; j < 4; j++) add(this.leavesFull, new THREE.IcosahedronGeometry(r * (0.75 + 0.2 * j % 2), 1).translate(x + (j - 1.5) * r * 0.5, y + (j % 2) * r * 0.35, z + ((j % 3) - 1) * r * 0.4), (k + j) % 2 ? leaf : leafL); });
      this.leavesFull.traverse((c) => ((c as THREE.Mesh).castShadow = false));
      crowns.forEach(([x, y, z, r], k) => { if (k % 3 === 2) return; for (let j = 0; j < 2; j++) add(this.leavesToday, new THREE.IcosahedronGeometry(r * 0.6, 1).translate(x + (j - 0.5) * r * 0.6, y + j * r * 0.3, z), (k + j) % 2 ? leaf : leafL); });
      // the chapel door in the hollow: an arched plank door, iron straps, a small cross over it
      const dp = onTrunk(0.0, DOOR_TH, 0.08);
      add(this.door, facing(arch(0.92, 2.0), [0, 0.02, dp[2]], DOOR_TH), lam("chapelDoor", () => ({ map: ctex("chapelDoorTex", 128, 256, (g) => { g.fillStyle = "#6a4428"; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(30,18,8,0.6)"; for (let x = 0; x < 128; x += 21) g.fillRect(x, 0, 2, 256); g.fillStyle = "#2a2622"; for (const y of [60, 180]) g.fillRect(0, y, 128, 8); g.fillStyle = "#c8a040"; g.beginPath(); g.arc(100, 140, 6, 0, 7); g.fill(); }), side: THREE.DoubleSide })));
      add(this.door, facing(arch(1.08, 2.14), [0, 0.0, dp[2] - 0.01], DOOR_TH), woodD);
      add(this.door, boxGeo(V(-0.03, 2.25, dp[2] - 0.05), V(0.03, 2.65, dp[2] + 0.01)), woodD); add(this.door, boxGeo(V(-0.14, 2.48, dp[2] - 0.05), V(0.14, 2.53, dp[2] + 0.01)), woodD);
      // the chapel window and the Hermit's Room window / door high on the trunk
      const wp = onTrunk(2.4, DOOR_TH + 0.62, 0.06);
      add(this.window, facing(arch(0.36, 0.6), wp, DOOR_TH + 0.62), lam("leadedGlass", () => ({ map: ctex("leaded", 64, 128, (g) => { g.fillStyle = "#e8d890"; g.fillRect(0, 0, 64, 128); g.strokeStyle = "#2a2a2a"; g.lineWidth = 3; for (let k = -128; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke(); } }), side: THREE.DoubleSide })));
      const up = onTrunk(4.25, UPPER_TH, 0.06);
      add(this.upper, facing(arch(0.62, 1.35), up, UPPER_TH), lam("chapelDoor", () => ({})));
      add(this.upper, facing(arch(0.74, 1.45), [up[0] - Math.cos(UPPER_TH) * 0.01, up[1] - 0.04, up[2] - Math.sin(UPPER_TH) * 0.01], UPPER_TH), woodD);
      const uw = onTrunk(4.9, UPPER_TH + 0.55, 0.06);
      add(this.upper, facing(arch(0.3, 0.45), uw, UPPER_TH + 0.55), lam("leadedGlass", () => ({})));
      // the spiral stair: each tread its own piece (it is built step by step), a stringer post under the outer edge
      for (let i = 0; i < STEP_N; i++) {
        const s = stepAt(i), gr = new THREE.Group(), w2 = 0.16;
        const a0 = s.th + 0.06, a1 = s.th - 0.06;
        const P: [number, number][] = [[Math.cos(a0) * s.r0, Math.sin(a0) * s.r0], [Math.cos(a0) * s.r1, Math.sin(a0) * s.r1], [Math.cos(a1) * s.r1, Math.sin(a1) * s.r1], [Math.cos(a1) * s.r0, Math.sin(a1) * s.r0]];
        const sh2 = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
        add(gr, new THREE.ExtrudeGeometry(sh2, { depth: 0.07, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, s.y - 0.07, 0), wood);
        const ox = Math.cos(s.th) * (s.r1 - 0.05), oz = Math.sin(s.th) * (s.r1 - 0.05);
        add(gr, rod([ox, 0, oz], [ox, s.y - 0.07, oz], 0.045), woodD);
        add(gr, rod([ox, s.y, oz], [ox, s.y + 0.95, oz], 0.03), woodD);
        void w2;
        R.add(gr); this.steps.push(gr);
      }
      // the handrail along the post tops, the landing at the top
      const railPts: V3[] = []; for (let i = 0; i < STEP_N; i++) { const s = stepAt(i); railPts.push([Math.cos(s.th) * (s.r1 - 0.05), s.y + 0.95, Math.sin(s.th) * (s.r1 - 0.05)]); }
      for (let i = 0; i + 1 < railPts.length; i++) add(this.rail, rod(railPts[i], railPts[i + 1], 0.035), wood);
      const ls = stepAt(STEP_N - 1);
      add(this.rail, boxGeo(V(-0.5, ls.y - 0.07, -0.5), V(0.5, ls.y, 0.5)).translate(Math.cos(UPPER_TH) * (ls.mid - 0.1), 0, Math.sin(UPPER_TH) * (ls.mid - 0.1)), wood);
      // the little pointed roof: an octagonal drum and a shingled spire with a cross
      add(this.roof, new THREE.CylinderGeometry(1.35, 1.5, 0.5, 8).translate(0, TRUNK_H + 0.2, 0), lam("oakShingles", () => ({ map: shingleTex() })));
      add(this.roof, new THREE.ConeGeometry(1.45, 2.4, 8).translate(0, TRUNK_H + 1.65, 0), lam("oakShingles", () => ({ map: shingleTex() })));
      add(this.roof, rod([0, TRUNK_H + 2.8, 0], [0, TRUNK_H + 3.5, 0], 0.04), iron); add(this.roof, rod([-0.22, TRUNK_H + 3.25, 0], [0.22, TRUNK_H + 3.25, 0], 0.035), iron);
      // today: oak shingles over the dead wood (sides and back, above the door), the props under the great limbs
      const sg = new THREE.CylinderGeometry(1, 1, 3.0, 64, 16, true, 0, Math.PI * 2 - 1.5).translate(0, 4.2, 0);
      const sp = sg.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < sp.count; k++) { const x = sp.getX(k), y = sp.getY(k), z = sp.getZ(k); let th = Math.atan2(z, x); th += DOOR_TH + 0.75 - Math.atan2(Math.sin(0), Math.cos(0)); const r = trunkR(y, th) + 0.04; sp.setXYZ(k, Math.cos(th) * r, y, Math.sin(th) * r); }
      sg.computeVertexNormals(); add(this.shingles, sg, lam("oakShinglesD", () => { const tx = shingleTex().clone(); tx.repeat.set(10, 5); tx.needsUpdate = true; return { map: tx, side: THREE.DoubleSide }; }));
      this.leavesToday.traverse((c) => ((c as THREE.Mesh).castShadow = false));
      for (const [a, b] of [[[4.2, 0, 1.6], [3.0, 6.9, 1.2]], [[-4.4, 0, 1.0], [-3.2, 7.1, 0.9]], [[1.2, 0, -4.6], [1.0, 7.9, -3.0]]] as [V3, V3][]) { add(this.supports, rod(a, b, 0.12), woodD); add(this.supports, boxGeo(V(a[0] - 0.3, 0, a[2] - 0.3), V(a[0] + 0.3, 0.12, a[2] + 0.3)), lam("plinth", () => ({ color: "#9a9488" }))); }
      // the Revolution's sign
      const sgp = onTrunk(3.05, DOOR_TH, 0.38);
      add(this.sign, boxGeo(V(-0.85, -0.18, -0.03), V(0.85, 0.18, 0.03)).translate(sgp[0], sgp[1], sgp[2]), lam("signBoard", () => ({ map: ctex("templeSign2", 840, 160, (g) => { g.fillStyle = "#d8c8a0"; g.fillRect(0, 0, 840, 160); g.strokeStyle = "#5a4028"; g.lineWidth = 10; g.strokeRect(5, 5, 830, 150); g.fillStyle = "#1e1a16"; g.font = "bold 62px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TEMPLE DE LA RAISON", 420, 84); }) })));
      // the ladder he climbs to nail it up: two rails and rungs, leaning on the trunk right of the door
      { const tg: V3 = [-Math.sin(LADDER_TH), 0, Math.cos(LADDER_TH)], sh = (p: V3, d: number): V3 => [p[0] + tg[0] * d, p[1], p[2] + tg[2] * d];
        for (const d of [-0.22, 0.22]) add(this.ladder, rod(sh(ladderAt(0), d), sh(ladderAt(LADDER_H), d), 0.035), woodD);
        for (let y = 0.3; y < LADDER_H - 0.1; y += 0.32) add(this.ladder, rod(sh(ladderAt(y), -0.22), sh(ladderAt(y), 0.22), 0.025), woodD); }
      // the charred inside glimpsed through the hollow (shot 4)
      add(this.char, new THREE.SphereGeometry(0.3, 8, 6).translate(0, -5, 0), woodD);
      for (const g of [this.trunkIntact, this.trunkHollow, this.door, this.altar, this.window, this.rail, this.upper, this.roof, this.supports, this.shingles, this.sign, this.ladder, this.leavesFull, this.leavesToday, this.char]) R.add(g);
      // rain (storm only)
      const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.78, 0.95), transparent: true, opacity: 0.45, fog: false });
      for (let k = 0; k < 260; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 0.7), rm); m.position.set(-8 + hh(k, 1) * 18, 6, -2 + hh(k, 2) * 16); m.layers.set(NOINK); this.rain.add(m); }
      R.add(this.rain);
    }

    // ================= the chapel inside the trunk =================
    {
      const [hx, , hz] = CHAPEL, rr = 1.35;
      const wall = new THREE.CylinderGeometry(rr, rr, 2.4, 40, 1, true).translate(hx, 1.2, hz);
      nb.add(wall, lam("chapelWood", () => ({ map: panelTex(), side: THREE.BackSide })));
      nb.add(new THREE.CircleGeometry(rr, 40).rotateX(-Math.PI / 2).translate(hx, 0.01, hz), lam("chapelFloor", () => ({ map: stoneTex("chapelFloor", "#a89a88") })));
      nb.add(new THREE.CircleGeometry(rr, 40).rotateX(Math.PI / 2).translate(hx, 2.4, hz), lam("chapelCeil", () => ({ color: "#4a2e1c" })));
      // the doorway glowing with daylight behind the camera, a little round window
      const dl = new THREE.Mesh(arch(0.8, 1.9).rotateY(Math.PI).translate(hx, 0, hz + rr - 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.3), fog: false, side: THREE.DoubleSide })); dl.layers.set(NOINK); R.add(dl);
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20).rotateY(-Math.PI / 2).translate(hx + rr - 0.02, 1.7, hz - 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.6, 1.0), fog: false })); win.layers.set(NOINK); R.add(win);
      // the altar (built in shot 11): a stone table with a white cloth, the Madonna in a niche, candlesticks
      add(this.altar, boxGeo(V(hx - 0.5, 0, hz - 1.3), V(hx + 0.5, 0.9, hz - 0.85)), lam("altarStone", () => ({ map: stoneTex("altarStone", "#d8ccb4") })));
      add(this.altar, boxGeo(V(hx - 0.52, 0.9, hz - 1.32), V(hx + 0.52, 0.94, hz - 0.83)), lam("altarCloth", () => ({ color: "#f4f0e6" })));
      add(this.altar, new THREE.ConeGeometry(0.16, 0.55, 16).translate(hx, 1.22, hz - 1.15), lam("madonnaBlue", () => ({ color: "#3a5a9a" })));
      add(this.altar, new THREE.SphereGeometry(0.075, 14, 10).translate(hx, 1.56, hz - 1.15), lam("madonnaFace", () => ({ color: "#f0d8b8" })));
      add(this.altar, new THREE.TorusGeometry(0.11, 0.012, 6, 20).translate(hx, 1.62, hz - 1.2), lam("halo", () => ({ color: "#e8c040" })));
      for (const dx of [-0.32, 0.32]) { add(this.altar, new THREE.CylinderGeometry(0.035, 0.05, 0.12, 10).translate(hx + dx, 1.0, hz - 1.0), lam("brass", () => ({ color: "#c8a040" }))); add(this.altar, new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10).translate(hx + dx, 1.17, hz - 1.0), lam("candle", () => ({ color: "#f4f0e0" }))); }
      R.add(this.altar);
      // ex-voto plaques on the wall, a little bench
      for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (k - 3.5) * 0.32, r2 = rr - 0.02; ob.add(new THREE.PlaneGeometry(0.16, 0.11).rotateY(-a - Math.PI / 2).translate(hx + Math.cos(a) * r2, 1.55 + (k % 2) * 0.22, hz + Math.sin(a) * r2), lam("exvoto", () => ({ color: "#ece4d0" }))); }
      ob.add(boxGeo(V(hx - 0.6, 0.42, hz + 0.3), V(hx + 0.6, 0.47, hz + 0.6)), woodD);
    }
    ob.build(R); nb.build(R, false);
    void T1; void FPS; void STEP_RISE;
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
    const az = THREE.MathUtils.degToRad(s.light === "inside" ? L.az : id === 12 ? 200 : 155), el = THREE.MathUtils.degToRad(s.light === "inside" ? L.el : Math.max(L.el, 58));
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
    this.fog.near = s.light === "storm" || s.light === "night" ? 20 : 50; this.fog.far = s.light === "storm" || s.light === "night" ? 160 : 400;
    scene.fog = this.fog; scene.background = null;

    // ---- the oak's state in this shot ----
    const o = oakAt(id, t);
    this.trunkIntact.visible = !o.hollow; this.trunkHollow.visible = o.hollow;
    this.door.visible = o.door; this.altar.visible = o.altar; this.window.visible = o.window;
    this.steps.forEach((m, i) => (m.visible = i < o.steps));
    this.rail.visible = o.steps >= this.steps.length; this.upper.visible = o.upper;
    this.roof.visible = o.roof; this.supports.visible = o.today; this.shingles.visible = o.today; this.sign.visible = o.sign; this.ladder.visible = o.ladder;
    this.leavesFull.visible = !o.today; this.leavesToday.visible = o.today; this.char.visible = o.char;
    this.rain.visible = s.light === "storm";
    if (this.rain.visible) this.rain.children.forEach((r, i) => { r.position.y = 12 - ((t * 14 + hh(i, 3) * 12) % 12); });
    this.clouds.forEach((m) => (m.visible = !o.inside));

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
