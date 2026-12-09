// The whole place as one three.js scene, every set far from the others: the Eiffel Tower on the Champ de Mars (Paris
// apartment rows down both sides of the lawn, the Seine and the Trocadero hill behind), the same place under snow (a
// winter layer switched on for the winter shots), a riveted girder on trestles out on the lawn, the inside of the iron
// (a warm abstract room for the atoms), and the chain bridge of the earlier short with an expansion gap in its deck.
// The tower is lattice iron in five stacked sections (legs, legs, shaft, shaft, top) posed per frame so it can stretch
// (summer heat) and bend (the lean away from the sun): story.ts secPose / towerXY.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, house } from "./build";
import { ctex, stoneHD, cloudHD, planksHD, grassHD, rep, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, add, alias, TWR, BEAM, BEAM_L, ATOMS, BRIDGE, DECK_Y,
  SEC, halfW, lin, secPose, defAt, beamGrow, heatAt, gapAt, sunU,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const dirtTex = (key: string, base: string, spot: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${spot},${(0.05 + r() * 0.08).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 140, 20 + r() * 70, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,45,35" : "235,220,195"},${(0.12 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 3); }
});
const snowTex = () => ctex("snowGround", 1024, 1024, (g, r) => {
  g.fillStyle = "#eef2f7"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "150,170,205" : "255,255,255"},${(0.06 + r() * 0.1).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 50 + r() * 160, 18 + r() * 50, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(170,185,215,${(0.08 + r() * 0.14).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 1 + r() * 2); }
});
/** the yellow tape measure: ticks + numbers every 10 cm along a strip (the girder's ruler) */
const rulerTex = () => ctex("ruler", 2048, 128, (g) => {
  g.fillStyle = "#f2c230"; g.fillRect(0, 0, 2048, 128);
  g.fillStyle = "#2a2018"; g.textAlign = "center"; g.font = "bold 34px Arial, sans-serif";
  for (let i = 0; i <= 90; i++) { const x = (i / 90) * 2048, big = i % 10 === 0, mid = i % 5 === 0; g.fillRect(x - (big ? 2.5 : 1.2), 0, big ? 5 : 2.4, big ? 54 : mid ? 38 : 24); if (big && i > 0 && i < 90) g.fillText(String(i / 10), x, 96); }
  g.strokeStyle = "#8a6a1a"; g.lineWidth = 6; g.strokeRect(3, 3, 2042, 122);
});
const ironWallTex = () => ctex("ironWall", 1024, 1024, (g, r) => {
  const gr = g.createRadialGradient(512, 470, 40, 512, 512, 720); gr.addColorStop(0, "#c5703a"); gr.addColorStop(0.55, "#7a3c22"); gr.addColorStop(1, "#3a1c14");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.lineWidth = 4;
  for (let i = 0; i < 70; i++) {
    const cx = r() * 1024, cy = r() * 1024, n = 6, rad = 50 + r() * 70;
    g.strokeStyle = `rgba(255,190,120,${(0.08 + r() * 0.08).toFixed(2)})`; g.beginPath();
    for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2 + r() * 0.3; const x = cx + rad * Math.cos(a), y = cy + rad * Math.sin(a); if (k) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
});
const waterTex = () => ctex("riverFlat", 512, 512, (g, r) => {
  g.fillStyle = "#3d7fae"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(200,235,250,${(0.15 + r() * 0.25).toFixed(2)})`; g.lineWidth = 3; const x = r() * 512, y = r() * 512, w = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
});

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 6) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, Math.max(1e-3, A.distanceTo(Bv)), seg, 1, true);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
/** a square-section iron member between two points (reads as a riveted angle/girder; clean ink edges) */
const bar = (a: V3, b: V3, w: number) => {
  const A = V(...a), Bv = V(...b), L = Math.max(1e-3, A.distanceTo(Bv)), g = new THREE.BoxGeometry(w, L, w);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** a lumpy hill (flattened, squashed spheres) */
const hill = (b: Batch, mat: THREE.Material, x: number, z: number, rx: number, ry: number, rz: number, seed: number) => {
  const r = rng(seed);
  b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, ry, rz).translate(x, -ry * 0.12, z), mat);
  for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx * (0.35 + r() * 0.2), ry * (0.75 + r() * 0.3), rz * 0.4).translate(x + (r() - 0.5) * rx, -ry * 0.1, z + (r() - 0.5) * rz * 0.6), mat);
};
const snowM = () => lam("snowCap", () => ({ color: "#f4f7fb" }));

// ---------------- the tower ----------------
const IRON = "#87644a";
const legW = (h: number) => lin([[0, 25], [57, 16.5], [116, 10.5]], h);
/** one section of the tower in its own local frame (y = 0 at the section base); sb gets the snow caps */
const buildSection = (i: number, iron: THREE.Material, deck: THREE.Material, b: Batch, sb: Batch) => {
  const h0 = SEC[i], h1 = SEC[i + 1], Y = (h: number): number => h - h0;
  const P = (x: number, h: number, z: number): V3 => [x, Y(h), z];
  if (i <= 1) {
    // four legs: square lattice columns leaning in along the outline, X-braced on every face
    const n = 6, hs = Array.from({ length: n + 1 }, (_, k) => h0 + ((h1 - h0) * k) / n);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cor = (h: number, cx: number, cz: number): V3 => { const W = halfW(h), L = legW(h); return P(sx * (W - L * cx), h, sz * (W - L * cz)); };
      const C = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
      for (let k = 0; k < n; k++) {
        const a = hs[k], c = hs[k + 1];
        for (const [cx, cz] of C) b.add(bar(cor(a, cx, cz), cor(c, cx, cz), 1.5), iron);
        for (let e = 0; e < 4; e++) {
          const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4];
          b.add(bar(cor(a, ax, az), cor(c, bx, bz), 0.55), iron); b.add(bar(cor(a, bx, bz), cor(c, ax, az), 0.55), iron);
          b.add(bar(cor(c, ax, az), cor(c, bx, bz), 0.7), iron);
        }
      }
    }
  } else if (i <= 3) {
    // the shaft: one square lattice tower narrowing upward, X-braced, with a lift column inside
    const n = 8, hs = Array.from({ length: n + 1 }, (_, k) => h0 + ((h1 - h0) * k) / n);
    const cor = (h: number, sx: number, sz: number) => { const W = halfW(h); return P(sx * W, h, sz * W); };
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    for (let k = 0; k < n; k++) {
      const a = hs[k], c = hs[k + 1];
      for (const [sx, sz] of C) b.add(bar(cor(a, sx, sz), cor(c, sx, sz), 1.4), iron);
      for (let e = 0; e < 4; e++) {
        const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4];
        b.add(bar(cor(a, ax, az), cor(c, bx, bz), 0.5), iron); b.add(bar(cor(a, bx, bz), cor(c, ax, az), 0.5), iron);
        b.add(bar(cor(c, ax, az), cor(c, bx, bz), 0.65), iron);
        b.add(bar(cor(a, (ax + bx) / 2, (az + bz) / 2), cor(c, (ax + bx) / 2, (az + bz) / 2), 0.4), iron);
      }
    }
    b.add(bar(P(0, h0, 0), P(0, h1, 0), 1.6), iron);
  } else {
    // the top: the deck, the little lattice campanile, the lantern and the mast
    const W0 = 8.6;
    b.add(boxGeo(V(-W0, 1.6, -W0), V(W0, 3.2, W0)), deck);
    b.add(boxGeo(V(-5.2, 0, -5.2), V(5.2, 1.6, 5.2)), iron);
    sb.add(boxGeo(V(-W0 - 0.05, 3.2, -W0 - 0.05), V(W0 + 0.05, 3.7, W0 + 0.05)), snowM());
    for (const [x0, z0, x1, z1] of [[-W0, W0, W0, W0], [W0, W0, W0, -W0], [W0, -W0, -W0, -W0], [-W0, -W0, -W0, W0]] as const) {
      b.add(bar([x0, 4.4, z0], [x1, 4.4, z1], 0.22), iron);
      for (let k = 0; k <= 8; k++) { const u = k / 8, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; b.add(bar([x, 3.2, z], [x, 4.4, z], 0.16), iron); }
    }
    const hs = [276, 284, 292, 300];
    const cor = (h: number, sx: number, sz: number): V3 => { const W = lin([[276, 4.6], [300, 3.0]], h); return P(sx * W, h + 3.2, sz * W); };
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) {
      const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4], a = hs[k], c = hs[k + 1];
      b.add(bar(cor(a, ax, az), cor(c, ax, az), 0.9), iron);
      b.add(bar(cor(a, ax, az), cor(c, bx, bz), 0.4), iron); b.add(bar(cor(a, bx, bz), cor(c, ax, az), 0.4), iron);
      b.add(bar(cor(c, ax, az), cor(c, bx, bz), 0.5), iron);
    }
    b.add(new THREE.CylinderGeometry(2.6, 3.4, 4, 12).translate(0, Y(303.2) + 2, 0), iron);
    b.add(new THREE.ConeGeometry(2.8, 4.2, 12).translate(0, Y(307.2) + 2.1, 0), iron);
    b.add(rod([0, Y(310), 0], [0, Y(326), 0], 1.1, 0.7), lam("mast", () => ({ color: "#c8c0b0" })));
    sb.add(new THREE.ConeGeometry(2.9, 1.4, 12).translate(0, Y(307.2) + 1.4, 0), snowM());
  }
  if (i === 0) {
    // the four great arches between the feet (two rims with ties), one on each face
    for (let face = 0; face < 4; face++) {
      const rot = new THREE.Matrix4().makeRotationY((face * Math.PI) / 2);
      const pt = (th: number, rx: number, ry: number, z: number) => V(rx * Math.cos(th), 9 + ry * Math.sin(th), z).applyMatrix4(rot).toArray() as V3;
      const z = 41.5, N = 22;
      for (let k = 0; k < N; k++) {
        const a = Math.PI * (k / N), c = Math.PI * ((k + 1) / N);
        b.add(bar(pt(a, 35, 33, z), pt(c, 35, 33, z), 1.1), iron); b.add(bar(pt(a, 31.5, 29, z), pt(c, 31.5, 29, z), 0.8), iron);
        b.add(bar(pt(a, 35, 33, z), pt(c, 31.5, 29, z), 0.4), iron);
      }
    }
    // first floor: a deep girder ring (the gallery) with a railing; snow on its top
    const o = 36.5, inn = 21, y0 = Y(52.5), y1 = Y(58.5), gal = lam("gallery", () => ({ color: "#7a5a42" }));
    const ring = [[-o, inn, o, o], [-o, -o, o, -inn], [-o, -inn, -inn, inn], [inn, -inn, o, inn]] as const;
    for (const [ax, az, bx, bz] of ring) b.add(boxGeo(V(ax, y0, az), V(bx, y1, bz)), gal);
    for (const s of [-1, 1]) { b.add(bar([-o, y1 + 1.3, s * o], [o, y1 + 1.3, s * o], 0.25), iron); b.add(bar([s * o, y1 + 1.3, -o], [s * o, y1 + 1.3, o], 0.25), iron); }
    for (let k = -9; k <= 9; k++) for (const s of [-1, 1]) { const u = (k / 9) * o; b.add(bar([u, y1, s * o], [u, y1 + 1.3, s * o], 0.18), iron); b.add(bar([s * o, y1, u], [s * o, y1 + 1.3, u], 0.18), iron); }
    for (const [ax, az, bx, bz] of ring) sb.add(boxGeo(V(ax, y1, az), V(bx, y1 + 0.7, bz)), snowM());
  }
  if (i === 1) {
    // second floor: a solid deck at 116 m with a railing (the top of section 1)
    const o = 21.5, y0 = Y(112.5), y1 = Y(116.5);
    b.add(boxGeo(V(-o, y0, -o), V(o, y1, o)), deck);
    for (let k = -6; k <= 6; k++) for (const s of [-1, 1]) { const u = (k / 6) * o; b.add(bar([u, y1, s * o], [u, y1 + 1.2, s * o], 0.18), iron); b.add(bar([s * o, y1, u], [s * o, y1 + 1.2, u], 0.18), iron); }
    for (const s of [-1, 1]) { b.add(bar([-o, y1 + 1.2, s * o], [o, y1 + 1.2, s * o], 0.25), iron); b.add(bar([s * o, y1 + 1.2, -o], [s * o, y1 + 1.2, o], 0.25), iron); }
    sb.add(boxGeo(V(-o, y1, -o), V(o, y1 + 0.6, o)), snowM());
  }
};

// ---------------- trees ----------------
const leafyTree = (b: Batch, x: number, z: number, s: number, k: number) => {
  b.add(rod([x, 0, z], [x, 3.2 * s, z], 0.22 * s, 0.16 * s, 7), lam("trunk", () => ({ color: "#5a4030" })));
  const cols = ["#5f9a4a", "#4f8a3e", "#6aa652"];
  for (let j = 0; j < 4; j++) b.add(new THREE.SphereGeometry((1.6 + hh(k * 7 + j, 3) * 0.6) * s, 12, 9).translate(x + (hh(k * 7 + j, 4) - 0.5) * 2 * s, (4.2 + hh(k * 7 + j, 5) * 1.6) * s, z + (hh(k * 7 + j, 6) - 0.5) * 2 * s), lam("leaf" + (j % 3), () => ({ color: cols[j % 3] })));
};
const bareTree = (b: Batch, x: number, z: number, s: number, k: number) => {
  const tm = lam("trunkW", () => ({ color: "#4a3a32" }));
  b.add(rod([x, 0, z], [x, 4.2 * s, z], 0.22 * s, 0.12 * s, 7), tm);
  for (let j = 0; j < 6; j++) {
    const a = j * 1.1 + hh(k, 2), y = (2.2 + j * 0.35) * s, L = (1.6 + hh(k * 9 + j, 1)) * s;
    b.add(rod([x, y, z], [x + Math.cos(a) * L, y + 1.3 * s, z + Math.sin(a) * L], 0.08 * s, 0.03 * s, 5), tm);
  }
  b.add(new THREE.SphereGeometry(0.9 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.35, 1.4).translate(x, 0.12, z), snowM());
};

/** per-shot sun (camera-relative az/el) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 125, el: 26 }, 2: { az: 140, el: 52 }, 3: { az: 135, el: 50 }, 4: { az: 150, el: 62 }, 5: { az: 150, el: 60 }, 6: { az: 140, el: 55 },
  7: { az: 128, el: 40 }, 8: { az: 130, el: 40 }, 10: { az: 140, el: 45 }, 11: { az: 140, el: 48 }, 12: { az: 150, el: 60 },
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
  private secs: THREE.Group[] = []; private secSnow: THREE.Group[] = [];
  private winter = new THREE.Group(); private summer = new THREE.Group();
  private beam = new THREE.Group();
  private halfA = new THREE.Group(); private halfB = new THREE.Group();
  private atomWall: THREE.MeshBasicMaterial;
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const names: LightName[] = ["day", "golden", "night", "fire", "winter"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const gb = new Batch(), ob = new Batch(), sumB = new Batch(), winB = new Batch();
    const iron = lam("eiffelIron", () => ({ color: IRON })), deck = lam("eiffelDeck", () => ({ color: "#6e5240" }));

    // ================= the tower: five posed sections =================
    for (let i = 0; i < SEC.length - 1; i++) {
      const g = new THREE.Group(), sg = new THREE.Group(), b = new Batch(), sb = new Batch();
      buildSection(i, iron, deck, b, sb);
      b.build(g); sb.build(sg, false); g.add(sg);
      R.add(g); this.secs.push(g); this.secSnow.push(sg);
    }

    // ================= the Champ de Mars, Paris =================
    const [tx, , tz] = TWR;
    gb.add(quadUp(tx - 1000, tx + 1000, tz - 1000, tz + 1000, 400, 400, 0), lam("gravel", () => ({ map: dirtTex("gravel", "#cdb894", "140,115,80") })));
    const lawn = lam("lawn", () => ({ map: grassHD() }));
    gb.add(quadUp(tx - 44, tx + 44, tz + 100, tz + 900, 20, 160, 0.04), lawn);
    for (const s of [-1, 1]) gb.add(quadUp(tx + s * 62 - 14, tx + s * 62 + 14, tz + 100, tz + 900, 6, 160, 0.04), lawn);
    for (let k = 0; k < 18; k++) for (const s of [-1, 1]) gb.add(quadUp(tx + s * 40 - 2, tx + s * 40 + 2, tz + 130 + k * 42, tz + 130 + k * 42 + 18, 1, 4, 0.07), lam("flowers" + (k % 2), () => ({ color: k % 2 ? "#d8463e" : "#e8b030" })));
    // the Seine behind the tower, the Trocadero hill and palace beyond
    gb.add(quadUp(tx - 1000, tx + 1000, tz - 290, tz - 170, 40, 4, 0.08), lam("seine", () => ({ map: rep(waterTex(), 40, 4) })));
    hill(gb, lam("trocaHill", () => ({ color: "#8fb07a" })), tx, tz - 520, 260, 40, 120, 3);
    gb.add(boxGeo(V(tx - 120, 24, tz - 560), V(tx + 120, 52, tz - 520)), lam("trocadero", () => ({ color: "#e8dcc4" })));
    for (const s of [-1, 1]) gb.add(boxGeo(V(tx + s * 150 - 18, 24, tz - 620), V(tx + s * 150 + 18, 70, tz - 590)), lam("trocadero", () => ({ color: "#e8dcc4" })));
    // apartment rows down both sides of the lawn, the far skyline all round
    for (const s of [-1, 1]) for (let k = 0; k < 34; k++) { const w = [22, 24][k % 2], h = [18, 21][(k >> 1) % 2]; house(gb, tx + s * 165, tz + 60 + k * 24.5, s > 0 ? -Math.PI / 2 : Math.PI / 2, w, 16, h, [0, 6, 7, 4][k % 4]); }
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2, d = 900 + hh(k, 1) * 250, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d * 0.9, h = 18 + hh(k, 2) * 26, w = 30 + hh(k, 3) * 40;
      gb.add(boxGeo(V(x - w / 2, 0, z - w / 2), V(x + w / 2, h, z + w / 2)), lam("skyline" + (k % 3), () => ({ color: ["#b9b4c8", "#c8bfc6", "#aeb6c8"][k % 3] })));
    }
    // trees: leafy for summer, bare + snow for winter
    let ti = 0;
    for (const s of [-1, 1]) for (const xo of [52, 74, 100]) for (let z = 110; z < 880; z += 16) {
      const x = tx + s * xo + (hh(ti, 1) - 0.5) * 2, zz = tz + z + (hh(ti, 2) - 0.5) * 3, sc = 1.25 + hh(ti, 3) * 0.3;
      leafyTree(sumB, x, zz, sc, ti); bareTree(winB, x, zz, sc, ti); ti++;
    }
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, x = tx + Math.cos(a) * 125, z = tz + Math.sin(a) * 125; if (z > tz + 60 && Math.abs(x - tx) < 70) continue; leafyTree(sumB, x, z, 1.4, 500 + k); bareTree(winB, x, z, 1.4, 500 + k); }
    // winter: snow over the ground (a little above the lawns), drifts on the lawn
    winB.add(quadUp(tx - 1000, tx + 1000, tz - 1000, tz + 1000, 300, 300, 0.12), lam("snowGround", () => ({ map: snowTex() })));
    for (let k = 0; k < 60; k++) winB.add(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(4 + hh(k, 1) * 6, 0.8 + hh(k, 2), 3 + hh(k, 3) * 4).translate(tx + (hh(k, 4) - 0.5) * 300, 0.1, tz + 60 + hh(k, 5) * 520), snowM());
    sumB.build(this.summer); winB.build(this.winter, false); R.add(this.summer, this.winter);

    // ================= the girder on its trestles =================
    const [bx, , bz] = BEAM, wood = lam("trestle", () => ({ color: "#8a5a34" }));
    for (const s of [-1, 1]) {
      const x = bx + s * (BEAM_L / 2 - 0.9);
      for (const sz of [-1, 1]) { ob.add(rod([x - 0.35, 0, bz + sz * 0.45], [x, 1.0, bz + sz * 0.2], 0.05), wood); ob.add(rod([x + 0.35, 0, bz + sz * 0.45], [x, 1.0, bz + sz * 0.2], 0.05), wood); }
      ob.add(boxGeo(V(x - 0.25, 0.95, bz - 0.3), V(x + 0.25, 1.05, bz + 0.3)), wood);
    }
    {
      // the girder: an I-section along x from its left end (posed per frame: it stretches to the right), rivet heads on the web
      const b = new Batch(), gi = lam("girder", () => ({ color: "#8a5f42" })), rv = lam("rivet", () => ({ color: "#6e4a34" }));
      b.add(boxGeo(V(0, 0, -0.22), V(BEAM_L, 0.09, 0.22)), gi); b.add(boxGeo(V(0, 0.51, -0.22), V(BEAM_L, 0.6, 0.22)), gi);
      b.add(boxGeo(V(0, 0.09, -0.05), V(BEAM_L, 0.51, 0.05)), gi);
      for (let x = 0.2; x < BEAM_L; x += 0.32) for (const y of [0.17, 0.43]) b.add(new THREE.SphereGeometry(0.035, 8, 5).scale(1, 1, 0.6).translate(x, y, 0.055), rv);
      b.build(this.beam); this.beam.position.set(bx - BEAM_L / 2, 1.05, bz); R.add(this.beam);
    }
    // the tape measure on a plank in front of it, from the girder's left end past its right end; a red mark at the cold end
    ob.add(boxGeo(V(bx - BEAM_L / 2 - 0.1, 0.0, bz + 0.5), V(bx + BEAM_L / 2 + 1.0, 1.0, bz + 0.6)), wood);
    const rul = new THREE.Mesh(new THREE.PlaneGeometry(BEAM_L + 1, 0.16), lam("rulerTape", () => ({ map: rulerTex() })));
    rul.position.set(bx + 0.5, 0.9, bz + 0.605); R.add(rul);
    ob.add(boxGeo(V(bx + BEAM_L / 2 - 0.02, 0.75, bz + 0.6), V(bx + BEAM_L / 2 + 0.02, 1.08, bz + 0.64)), lam("markRed", () => ({ color: "#d8302a" })));

    // ================= inside the iron (the atoms) =================
    const [ax, , az] = ATOMS;
    this.atomWall = new THREE.MeshBasicMaterial({ map: ironWallTex(), color: new THREE.Color(1, 1, 1) });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 17), this.atomWall); wall.position.set(ax, 3.5, az - 3.2); wall.layers.set(NOINK); R.add(wall);
    ob.add(quadUp(ax - 15, ax + 15, az - 3.2, az + 16, 6, 4, 0), lam("ironFloor", () => ({ color: "#5a3424" })));

    // ================= the chain bridge (the earlier short) =================
    const [rx, , rz] = BRIDGE, sand = lam("bridgeStone", () => ({ map: stoneHD("bridgeStoneHD") })), grass = lam("bankGrass", () => ({ map: grassHD() }));
    gb.add(quadUp(rx - 300, rx + 300, rz - 34, rz + 34, 60, 7, 0.8), lam("river", () => ({ map: rep(waterTex(), 60, 7) })));
    for (const s of [-1, 1]) {
      gb.add(quadUp(rx - 300, rx + 300, s > 0 ? rz + 34 : rz - 400, s > 0 ? rz + 400 : rz - 34, 120, 70, 3), grass);
      const zz = rz + s * 34;
      gb.add(s > 0 ? quad(V(rx - 300, 0, zz), V(rx + 300, 0, zz), V(rx + 300, 3, zz), V(rx - 300, 3, zz), 120, 1) : quad(V(rx + 300, 0, zz), V(rx - 300, 0, zz), V(rx - 300, 3, zz), V(rx + 300, 3, zz), 120, 1), sand);
    }
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) house(gb, rx - 90 + k * 26, rz + s * 70, s > 0 ? Math.PI : 0, 20, 12, 10 + (k % 3) * 2.5, k % 8, 3);
    for (let k = 0; k < 6; k++) hill(gb, lam("hillBlue", () => ({ color: "#8aa6b6" })), rx - 420, rz - 250 + k * 100, 40, 30 + hh(k, 5) * 20, 80, k + 7);
    const ironD = lam("bridgeIron", () => ({ color: "#3a3a40" }));
    for (const zc of [rz - 22, rz + 22]) {
      for (const xc of [rx - 3.4, rx + 3.4]) { ob.add(boxGeo(V(xc - 0.7, 0, zc - 0.8), V(xc + 0.7, 15.6, zc + 0.8), 2), sand); ob.add(boxGeo(V(xc - 0.95, 0, zc - 1.05), V(xc + 0.95, 2.0, zc + 1.05), 2), sand); ob.add(new THREE.ConeGeometry(0.95, 1.4, 4).rotateY(Math.PI / 4).translate(xc, 18.1, zc), sand); }
      ob.add(boxGeo(V(rx - 4.1, 15.6, zc - 0.8), V(rx + 4.1, 17.4, zc + 0.8), 2, true), sand);
    }
    // chains: anchor -> tower saddle -> sag to mid -> saddle -> anchor, two per side; hangers to the deck
    const chainY = (z: number) => { const a = Math.abs(z - rz); return a >= 22 ? lin([[22, 17.6], [40, 3.6]], a) : 7.6 + (17.6 - 7.6) * (a / 22) ** 2; };
    for (const xs of [rx - 2.9, rx + 2.9]) {
      for (let z = -40; z < 40; z += 1) ob.add(rod([xs, chainY(rz + z), rz + z], [xs, chainY(rz + z + 1), rz + z + 1], 0.16), ironD);
      for (let z = -20; z <= 20; z += 2) if (Math.abs(z) > 0.5) ob.add(rod([xs, DECK_Y + 0.3, rz + z], [xs, chainY(rz + z), rz + z], 0.035), ironD);
    }
    // the deck in two halves meeting at the expansion gap (z = 0): planks, side beams, railings, steel comb teeth
    for (const [g, s] of [[this.halfA, -1], [this.halfB, 1]] as const) {
      const b = new Batch(), pl = lam("deckPlanks", () => ({ map: planksHD() })), comb = lam("combSteel", () => ({ color: "#a4aab2" }));
      b.add(boxGeo(V(-2.6, -0.4, s > 0 ? 0.4 : -42), V(2.6, 0, s > 0 ? 42 : -0.4)), pl);
      for (const xs of [-2.6, 2.6]) {
        b.add(boxGeo(V(xs - 0.12, -0.7, s > 0 ? 0.4 : -42), V(xs + 0.12, 0.15, s > 0 ? 42 : -0.4)), lam("deckBeam", () => ({ color: "#5a4030" })));
        b.add(bar([xs, 1.05, s * 0.5], [xs, 1.05, s * 42], 0.09), ironD);
        for (let z = 0.5; z < 42; z += 1.5) b.add(bar([xs, 0, s * z], [xs, 1.05, s * z], 0.06), ironD);
      }
      // a steel plate at the end with fingers that interleave with the other half's
      b.add(boxGeo(V(-2.5, -0.38, s > 0 ? 0.4 : -0.9), V(2.5, 0.03, s > 0 ? 0.9 : -0.4)), comb);
      for (let k = 0; k < 9; k++) { const x = -2.2 + k * 0.55 + (s > 0 ? 0.27 : 0); b.add(boxGeo(V(x - 0.11, -0.38, s > 0 ? -0.35 : -0.4), V(x + 0.11, 0.03, s > 0 ? 0.4 : 0.35)), comb); }
      b.build(g); R.add(g);
    }

    ob.build(R); gb.build(R);
    void rng;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    if (id === 9) {
      // the time-lapse: the sun crosses from east (screen left) to west (screen right) behind the tower
      const a = Math.PI * sunU(f0 / FPS);
      return new THREE.Vector3(-Math.cos(a) * 0.9, 0.18 + 0.72 * Math.sin(a), -0.55).normalize();
    }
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
    cam.fov = c.fov; cam.near = 0.05; cam.far = 6000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    // shadows: tight round the subject for close shots; the whole tower and its shadow on the lawn for the wide ones
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 110);
    const sc0 = focus.clone();
    if (!indoor) Rr = Math.max(Rr, 30);
    if (dist > 150) { Rr = 420; sc0.set(TWR[0], 90, TWR[2] + 120); }
    this.sun.position.copy(sc0).addScaledVector(sunDir, 900); this.sun.target.position.copy(sc0);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 2200; sc.updateProjectionMatrix();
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
    this.fog.near = indoor ? 60 : Math.max(L.fogNear, dist * 1.2); this.fog.far = indoor ? 400 : Math.max(L.fogFar, dist * 3.5, 1400);
    scene.fog = this.fog; scene.background = null;
    // clouds: a ring far round the camera; they race across in the time-lapse
    const race = id === 9 ? t * 0.35 : 0;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / this.clouds.length) * Math.PI * 2 + 0.3 + race, d = 1700 + (i % 3) * 120, w = 340 + (i % 4) * 90;
      m.position.set(cam.position.x + Math.cos(a) * d, 260 + (i % 4) * 80, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !indoor;
    }

    // ---- the tower's pose, the seasons, the girder, the atoms' glow, the bridge gap ----
    const d = defAt(id, t), win = s.light === "winter";
    this.secs.forEach((g, i) => { const p = secPose(i, d); g.position.set(TWR[0] + p.x, p.y, TWR[2]); g.rotation.set(0, 0, p.a); g.scale.set(1, 1 + d.s, 1); });
    this.secSnow.forEach((g) => { g.visible = win; });
    this.winter.visible = win; this.summer.visible = !win;
    this.beam.scale.x = 1 + 0.045 * beamGrow(id, t);
    const hk = heatAt(t);
    this.atomWall.color.setRGB(0.8 + 0.45 * hk, 0.75 + 0.2 * hk, 0.75 - 0.1 * hk);
    const gp = gapAt(id, t);
    this.halfA.position.set(BRIDGE[0], DECK_Y, BRIDGE[2] - gp / 2); this.halfB.position.set(BRIDGE[0], DECK_Y, BRIDGE[2] + gp / 2);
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
    void clamp01; void smooth; void add; void ATOMS;
    return focus;
  }
}
export { clamp01, hh };
