// The whole place as one three.js scene, every set far from the others: Jacobs' Pharmacy in Atlanta (soda fountain,
// back bar, chalkboard), Pemberton's back room (the kettle, the ledger), an Atlanta street of 1888, Candler's office
// (desk, safe, easel, wall map), Oakland Cemetery at dusk, a bottling works, the globe in the dark, and a tower of crates
// at sunset. Brand care: generic straight 1890s bottles with a plain red label, no logo anywhere.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad, house } from "./build";
import { ctex, stoneHD, cloudHD, planksHD, grassHD, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, add, PHARM, COUNTER_Z, FOUNTAIN, BOARD, BACK, KETTLE, LEDGER, STREET,
  OFFICE, CDESK, SAFE, EASEL, MAP, GRAVE, PLANT, GLOBE, TOWER, boardReveal, safeDoor, crateX, JUG_IN_T, globeRot, beltX,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const boardsTex = (key: string, base: string, n = 8) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const c = new THREE.Color(base), w = 512 / n;
  for (let i = 0; i < n; i++) {
    const k = 0.88 + r() * 0.24; g.fillStyle = `rgb(${(c.r * 255 * k) | 0},${(c.g * 255 * k) | 0},${(c.b * 255 * k) | 0})`;
    g.fillRect(i * w + 2, 0, w - 2, 512);
    g.fillStyle = "rgba(30,15,10,0.5)"; g.fillRect(i * w, 0, 2.5, 512);
    for (let k2 = 0; k2 < 5; k2++) { g.strokeStyle = `rgba(50,25,15,${(0.08 + r() * 0.1).toFixed(2)})`; g.lineWidth = 1.5; g.beginPath(); const x = i * w + 6 + r() * (w - 12); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512); g.stroke(); }
  }
});
const plasterTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "90,70,50"},${(r() * 0.05).toFixed(3)})`; g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 30, 0, 7); g.fill(); }
});
const dirtTex = (key: string, base: string, spot: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${spot},${(0.05 + r() * 0.08).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 140, 20 + r() * 70, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,45,35" : "235,220,195"},${(0.12 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 3); }
});
const tilesTex = () => ctex("tilesBW", 512, 512, (g, r) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2a2a30" : "#ece6d8"; g.fillRect(x * 64, y * 64, 64, 64); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,100,80,${(r() * 0.06).toFixed(3)})`; g.fillRect(r() * 512, r() * 512, 3 + r() * 10, 2); }
});
const wallpaperTex = (key: string, base: string, dot: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(i * 64 + 26, 0, 12, 512); }
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillStyle = dot; g.beginPath(); g.ellipse(x + 32, y + 32 + (r() - 0.5) * 3, 6, 10, 0, 0, 7); g.fill(); }
});
const brickTex = () => ctex("brickRoom", 512, 512, (g, r) => {
  g.fillStyle = "#cfa98a"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) {
    const x = i * 64 + (row % 2) * 32, y = row * 32, k = 0.85 + r() * 0.25;
    g.fillStyle = `rgb(${(168 * k) | 0},${(78 * k) | 0},${(52 * k) | 0})`; g.fillRect(x + 2, y + 2, 60, 28);
  }
});
const marbleTex = () => ctex("marble", 512, 512, (g, r) => {
  g.fillStyle = "#eeeae2"; g.fillRect(0, 0, 512, 512);
  g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(120,120,135,${(0.15 + r() * 0.2).toFixed(2)})`; g.beginPath(); let x = r() * 512, y = 0; g.moveTo(x, y); while (y < 512) { x += (r() - 0.5) * 60; y += 30 + r() * 40; g.lineTo(x, y); } g.stroke(); }
});
/** the chalkboard (written): plain chalk lettering, no logo */
const chalkTex = () => ctex("chalkboard", 512, 384, (g, r) => {
  g.fillStyle = "#2f3a34"; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${(r() * 0.05).toFixed(3)})`; g.fillRect(r() * 512, r() * 384, 6 + r() * 30, 2); }
  g.fillStyle = "#f2efe6"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "italic 64px Georgia, serif"; g.fillText("Coca-Cola", 256, 120);
  g.font = "bold 92px Georgia, serif"; g.fillText("5¢", 256, 230);
  g.font = "italic 34px Georgia, serif"; g.fillText("a glass", 256, 310);
  g.strokeStyle = "#f2efe6"; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 170); g.lineTo(392, 170); g.stroke();
});
const ledgerTex = () => ctex("ledger", 512, 360, (g, r) => {
  g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 512, 360);
  g.strokeStyle = "rgba(60,90,160,0.5)"; g.lineWidth = 1.5; for (let y = 40; y < 360; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = "rgba(190,50,50,0.7)"; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 360); g.stroke();
  g.fillStyle = "#3a2a2a"; g.font = "24px Georgia, serif";
  for (let k = 0; k < 10; k++) { g.fillText("~~~~~~", 20, 60 + k * 24); g.fillText("$" + (3 + Math.floor(r() * 9)) + ".00", 180, 60 + k * 24); }
  g.fillStyle = "#b02a2a"; g.font = "bold 30px Georgia, serif"; g.fillText("-$20.00", 340, 300);
});
const headstoneTex = () => ctex("headstone", 512, 640, (g, r) => {
  g.fillStyle = "#a8a6a0"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,60,60" : "230,230,225"},${(r() * 0.12).toFixed(2)})`; g.beginPath(); g.arc(r() * 512, r() * 640, 2 + r() * 8, 0, 7); g.fill(); }
  g.fillStyle = "#4a4844"; g.textAlign = "center"; g.font = "bold 46px Georgia, serif";
  g.fillText("JOHN S.", 256, 230); g.fillText("PEMBERTON", 256, 290); g.font = "40px Georgia, serif"; g.fillText("1831 – 1888", 256, 370);
});
const crateTex = () => ctex("crateSide", 256, 256, (g, r) => {
  g.fillStyle = "#b98a56"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) { const k = 0.85 + r() * 0.2; g.fillStyle = `rgb(${(185 * k) | 0},${(138 * k) | 0},${(86 * k) | 0})`; g.fillRect(4, i * 64 + 4, 248, 56); g.fillStyle = "rgba(60,35,20,0.6)"; g.fillRect(0, i * 64, 256, 4); }
  g.fillStyle = "#c0332e"; g.fillRect(70, 100, 116, 56); g.strokeStyle = "#7a1e1a"; g.lineWidth = 4; g.strokeRect(70, 100, 116, 56);
});
const mapTex = () => ctex("usMap", 1024, 640, (g) => {
  g.fillStyle = "#efe3c4"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#8a6a44"; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 630);
  const US: [number, number][] = [[-124.7, 48.4], [-123, 46], [-124, 42], [-122.4, 37.8], [-120.6, 34.5], [-117.1, 32.5], [-114.7, 32.7], [-111, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103, 29], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8], [-94.7, 29.4], [-90, 29.2], [-88.9, 30.4], [-85, 29.7], [-83, 29], [-82.7, 27.5], [-81.3, 25.2], [-80, 26.7], [-81.3, 30.7], [-79.2, 33.2], [-75.5, 35.2], [-76, 37], [-74, 40.5], [-70, 41.5], [-70.6, 42.7], [-67, 44.8], [-69.2, 47.4], [-71.5, 45], [-75, 45], [-79, 43.3], [-83, 42], [-82.5, 45.3], [-84.6, 46.5], [-89, 48], [-95, 49], [-123.3, 49]];
  const P = (lo: number, la: number): [number, number] => [70 + ((lo + 126) / 60) * 880, 60 + ((50 - la) / 26) * 520];
  g.fillStyle = "#c9b48a"; g.strokeStyle = "#5a4430"; g.lineWidth = 5; g.beginPath();
  US.forEach(([lo, la], i) => { const [x, y] = P(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke();
  const [ax, ay] = P(-84.4, 33.75); g.fillStyle = "#c0332e"; g.beginPath(); g.arc(ax, ay, 12, 0, 7); g.fill();
});
const continents: [number, number][][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 62], [-64, 60], [-55, 50], [-66, 45], [-75, 38], [-81, 30], [-80, 25], [-83, 29], [-90, 29], [-97, 26], [-97, 20], [-90, 15], [-83, 9], [-78, 8], [-86, 14], [-92, 15], [-105, 20], [-110, 24], [-115, 30], [-118, 34], [-124, 40], [-125, 48], [-135, 58], [-150, 60], [-165, 62]],
  [[-80, 9], [-72, 12], [-60, 10], [-50, 0], [-35, -6], [-38, -13], [-41, -22], [-48, -28], [-58, -38], [-65, -41], [-68, -50], [-72, -53], [-75, -46], [-73, -37], [-71, -28], [-70, -18], [-76, -14], [-81, -6], [-80, 0]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [0, 50], [5, 53], [8, 57], [5, 62], [12, 66], [18, 70], [30, 71], [42, 67], [40, 60], [45, 55], [40, 48], [30, 45], [28, 41], [23, 37], [20, 40], [15, 38], [12, 44], [8, 44], [3, 42], [-2, 37]],
  [[-17, 21], [-16, 12], [-8, 5], [5, 5], [9, 4], [9, -3], [13, -10], [12, -18], [15, -27], [20, -35], [26, -34], [33, -27], [35, -20], [40, -15], [40, -5], [43, 0], [51, 11], [43, 12], [38, 18], [33, 28], [30, 31], [20, 32], [10, 37], [0, 36], [-6, 36], [-10, 30], [-14, 26]],
  [[40, 48], [45, 55], [40, 60], [42, 67], [60, 70], [80, 73], [105, 78], [140, 72], [170, 68], [180, 65], [178, 62], [160, 60], [155, 52], [140, 48], [130, 42], [122, 40], [122, 30], [110, 20], [108, 12], [104, 9], [100, 14], [98, 8], [92, 20], [88, 22], [80, 15], [77, 8], [72, 20], [66, 25], [58, 25], [56, 27], [50, 30], [48, 29], [43, 13], [36, 28], [34, 32], [36, 36], [30, 40], [28, 41], [40, 45]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -18], [153, -25], [151, -34], [146, -39], [140, -38], [135, -35], [130, -32], [117, -35], [115, -32]],
  [[-50, 60], [-20, 70], [-25, 82], [-60, 82], [-72, 76], [-55, 65]],
  [[-6, 50], [2, 51], [0, 55], [-4, 58], [-6, 56]], [[130, 31], [136, 34], [141, 41], [142, 45], [139, 38], [132, 33]],
  [[95, 5], [105, -6], [115, -8], [120, -5], [110, 2], [100, 5]], [[44, -25], [49, -15], [50, -24], [45, -26]],
];
/** the globe: sea blue, land green-tan, equirectangular */
const globeTex = () => ctex("globe", 2048, 1024, (g) => {
  g.fillStyle = "#2f6fa8"; g.fillRect(0, 0, 2048, 1024);
  for (let y = 0; y < 1024; y += 128) { g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
  for (let x = 0; x < 2048; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
  const P = (lo: number, la: number): [number, number] => [((lo + 180) / 360) * 2048, ((90 - la) / 180) * 1024];
  for (const c of continents) {
    g.fillStyle = "#7fb06a"; g.strokeStyle = "#3e6a3a"; g.lineWidth = 6; g.beginPath();
    c.forEach(([lo, la], i) => { const [x, y] = P(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = "#eef3f6"; g.fillRect(0, 960, 2048, 64);
});
const starsTex = () => ctex("stars", 1024, 1024, (g, r) => {
  const gr = g.createRadialGradient(512, 512, 50, 512, 512, 700); gr.addColorStop(0, "#1d2a52"); gr.addColorStop(1, "#070b1c");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${(0.3 + r() * 0.7).toFixed(2)})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, r() * 1.8 + 0.4, 0, 7); g.fill(); }
});

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(Bv), seg);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** a lumpy wooded hill (flattened, squashed spheres) */
const hill = (b: Batch, mat: THREE.Material, x: number, z: number, rx: number, ry: number, rz: number, seed: number) => {
  const r = rng(seed);
  b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, ry, rz).translate(x, -ry * 0.12, z), mat);
  for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx * (0.35 + r() * 0.2), ry * (0.75 + r() * 0.3), rz * 0.4).translate(x + (r() - 0.5) * rx, -ry * 0.1, z + (r() - 0.5) * rz * 0.6), mat);
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** room shell: floor, back + side walls, ceiling (open toward +z, where the cameras stand) */
const room = (b: Batch, ceil: Batch, c: V3, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material, top: THREE.Material, tile = 2, back = true) => {
  const [x, y, z] = c, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  b.add(quadUp(x0, x1, z0, z1 + 3, w / tile, (d + 3) / tile, y), floor);
  if (back) b.add(quad(V(x0, y, z0), V(x1, y, z0), V(x1, y + h, z0), V(x0, y + h, z0), w / tile, h / tile), wall);
  b.add(quad(V(x0, y, z1 + 3), V(x0, y, z0), V(x0, y + h, z0), V(x0, y + h, z1 + 3), (d + 3) / tile, h / tile), wall);
  b.add(quad(V(x1, y, z0), V(x1, y, z1 + 3), V(x1, y + h, z1 + 3), V(x1, y + h, z0), (d + 3) / tile, h / tile), wall);
  ceil.add(quad(V(x0, y + h, z0), V(x1, y + h, z0), V(x1, y + h, z1 + 3), V(x0, y + h, z1 + 3)), top);
};

/** a straight 1890s soda bottle (no contour, no logo): green glass, a plain red paper label; height ~0.24 m */
const bottleGeo = () => new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.15], [0.03, 0.18], [0.016, 0.205], [0.014, 0.23], [0.017, 0.24], [0, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
const labelGeo = () => new THREE.CylinderGeometry(0.0368, 0.0368, 0.06, 14, 1, true).translate(0, 0.085, 0);
const glassM = () => lam("bottleGlass", () => ({ color: "#5f9a7a" }));
const labelM = () => lam("bottleLabel", () => ({ color: "#c0332e" }));
const addBottle = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const m = new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z);
  b.add(bottleGeo(), glassM(), m); b.add(labelGeo(), labelM(), m);
};
/** a wooden crate of 12 bottles (0.5 x 0.3 x 0.32), origin at its floor centre */
const addCrate = (b: Batch, x: number, y: number, z: number, yaw = 0, bottles = true) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), cm = lam("crate", () => ({ map: crateTex() }));
  b.add(boxGeo(V(-0.26, 0, -0.17), V(0.26, 0.3, 0.17)), cm, m);
  if (bottles) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    const mm = m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.18 + i * 0.12, 0.1, -0.1 + k * 0.1));
    b.add(bottleGeo(), glassM(), mm);
  }
};

/** per-shot sun (camera-relative az/el) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 150, el: 58 }, 2: { az: 150, el: 58 }, 3: { az: 150, el: 58 }, 4: { az: 125, el: 48 }, 5: { az: 150, el: 58 }, 6: { az: 150, el: 58 },
  7: { az: 150, el: 58 }, 8: { az: 150, el: 58 }, 9: { az: 125, el: 48 }, 10: { az: 150, el: 58 }, 11: { az: 150, el: 70 }, 12: { az: 150, el: 60 },
  13: { az: 120, el: 30 }, 14: { az: 150, el: 58 }, 15: { az: 140, el: 14 },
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
  private boardCover: THREE.Mesh;
  private safeDoorG = new THREE.Group(); private jugInSafe = new THREE.Group(); private deskCrate = new THREE.Group();
  private globe: THREE.Mesh;
  private belt: THREE.Group[] = [];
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
    const names: LightName[] = ["day", "golden", "night", "fire"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), cb = new Batch(), gb = new Batch();
    const wood = lam("darkWood", () => ({ color: "#5a3622" })), woodL = lam("lightWood", () => ({ color: "#9a6a42" })), brass = lam("brass", () => ({ color: "#c9a24a" }));
    const iron = lam("iron", () => ({ color: "#2e2e34" })), paper = lam("paper", () => ({ color: "#f4efe0" })), marble = lam("marble", () => ({ map: marbleTex() }));
    const ceil = (col: string) => new THREE.MeshBasicMaterial({ map: wallpaperTex("ceil" + col, col, "rgba(0,0,0,0.03)"), color: new THREE.Color(0.6, 0.57, 0.52) });

    // ================= Jacobs' Pharmacy, 1886 =================
    const [px, , pz] = PHARM, pback = pz - 3.5;
    room(ob, cb, PHARM, 9, 7, 3.4, lam("tiles", () => ({ map: tilesTex() })), lam("pharmWall", () => ({ map: wallpaperTex("pharmPaper", "#3f6a58", "rgba(230,210,150,0.35)") })), ceil("#d8cdb4"), 1.2);
    // counter: dark wood body, marble top, a brass foot rail
    const cz0 = COUNTER_Z - 0.62, cz1 = COUNTER_Z;
    ob.add(boxGeo(V(px - 2.4, 0, cz0), V(px + 2.6, 0.98, cz1)), lam("counterWood", () => ({ map: boardsTex("counterBoards", "#6a3a22", 12) })));
    ob.add(boxGeo(V(px - 2.48, 0.98, cz0 - 0.04), V(px + 2.68, 1.05, cz1 + 0.06)), marble);
    ob.add(rod([px - 2.4, 0.18, cz1 + 0.18], [px + 2.6, 0.18, cz1 + 0.18], 0.025), brass);
    for (let x = px - 2.2; x <= px + 2.4; x += 1.15) ob.add(rod([x, 0, cz1 + 0.18], [x, 0.18, cz1 + 0.05], 0.02), brass);
    // the soda fountain: a marble block with three brass taps, syrup jars
    const [fx, fy, fz] = FOUNTAIN;
    ob.add(boxGeo(V(fx - 0.35, fy, fz - 0.18), V(fx + 0.35, fy + 0.55, fz + 0.05)), marble);
    for (let k = 0; k < 3; k++) { const x = fx - 0.22 + k * 0.22; ob.add(rod([x, fy + 0.45, fz + 0.04], [x, fy + 0.45, fz + 0.16], 0.018), brass); ob.add(rod([x, fy + 0.45, fz + 0.16], [x, fy + 0.36, fz + 0.18], 0.014), brass); ob.add(new THREE.SphereGeometry(0.03, 10, 8).translate(x, fy + 0.58, fz - 0.05), brass); }
    for (let k = 0; k < 4; k++) ob.add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 12).translate(fx - 1.3 + k * 0.17, fy + 0.11, fz - 0.05), lam(`syrupJar${k % 2}`, () => ({ color: k % 2 ? "#7a3a1a" : "#c9a86a" })));
    // a lone little crate of bottles on the floor by the door (shot 10: bottling as a side business)
    addCrate(ob, px + 3.3, 0, pz - 0.2, 0.4, true);
    // stools in front of the counter
    for (let k = 0; k < 4; k++) { const x = px - 1.9 + k * 1.15, z = cz1 + 0.55; ob.add(rod([x, 0, z], [x, 0.7, z], 0.04), brass); ob.add(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 16).translate(x, 0.73, z), lam("stoolSeat", () => ({ color: "#8a2a24" }))); }
    // the back bar: a long mirror, shelves of apothecary jars
    ob.add(boxGeo(V(px - 4.2, 0, pback), V(px + 4.2, 0.95, pback + 0.55)), wood);
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.72, 0.78) })); mir.position.set(px - 0.2, 1.75, pback + 0.02); mir.layers.set(NOINK); R.add(mir);
    ob.add(boxGeo(V(px - 2.4, 1.15, pback), V(px + 2.0, 1.2, pback + 0.05)), wood); ob.add(boxGeo(V(px - 2.4, 2.3, pback), V(px + 2.0, 2.4, pback + 0.12)), wood);
    const jarCols = ["#c0332e", "#3d6aa0", "#e0b84a", "#5a8a4a", "#8a4a8a", "#d87a3a"];
    for (const [x0, x1] of [[px - 4.1, px - 2.6], [px + 2.2, px + 4.1]] as const) {
      ob.add(boxGeo(V(x0 - 0.1, 0.95, pback), V(x1 + 0.1, 3.1, pback + 0.45)), wood);
      for (let row = 0; row < 4; row++) for (let x = x0 + 0.12; x < x1; x += 0.26) {
        const y = 1.05 + row * 0.5, c = jarCols[Math.floor(hh(x * 13 + row, 3) * 6)];
        ob.add(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12).translate(x, y + 0.14, pback + 0.25), lam("jar" + c, () => ({ color: c })));
        ob.add(new THREE.SphereGeometry(0.06, 10, 6).translate(x, y + 0.32, pback + 0.25), brass);
      }
      for (let row = 0; row < 4; row++) ob.add(boxGeo(V(x0 - 0.1, 1.0 + row * 0.5, pback), V(x1 + 0.1, 1.04 + row * 0.5, pback + 0.47)), woodL);
    }
    for (let k = 0; k < 3; k++) ob.add(new THREE.SphereGeometry(0.2, 14, 10).translate(px - 2 + k * 2, 2.9, pz - 0.6), lam("lampGlobe", () => ({ color: "#f6ead0" })));
    for (let k = 0; k < 3; k++) ob.add(rod([px - 2 + k * 2, 3.4, pz - 0.6], [px - 2 + k * 2, 3.1, pz - 0.6], 0.012), brass);
    // the chalkboard on its easel; a board-coloured cover slides off it as he writes
    const [bx, , bz] = BOARD;
    for (const s of [-1, 1]) ob.add(rod([bx + s * 0.45, 0, bz + 0.15], [bx + s * 0.38, 1.85, bz - 0.05], 0.025), woodL);
    ob.add(rod([bx, 0, bz - 0.4], [bx, 1.75, bz - 0.05], 0.02), woodL);
    const brd = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), lam("chalk", () => ({ map: chalkTex() })));
    brd.position.set(bx, 1.32, bz + 0.02); brd.rotation.x = -0.08; brd.castShadow = true; R.add(brd);
    ob.add(boxGeo(V(bx - 0.55, 0.9, bz - 0.04), V(bx + 0.55, 1.75, bz + 0.0)).rotateX(-0.08), woodL);
    this.boardCover = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75).translate(0.5, 0, 0), lam("chalkBlank", () => ({ color: "#2f3a34" })));
    this.boardCover.position.set(bx - 0.5, 1.32, bz + 0.025); this.boardCover.rotation.x = -0.08; R.add(this.boardCover);

    // ================= the back room: stove, kettle, desk =================
    const [kx, , kz] = KETTLE, [lx, , lz] = LEDGER;
    room(ob, cb, BACK, 6.5, 5, 2.9, lam("backFloor", () => ({ map: planksHD() })), lam("brickWall", () => ({ map: brickTex() })), ceil("#8a7a6a"), 1.5);
    ob.add(boxGeo(V(kx - 0.7, 0, kz - 0.5), V(kx + 0.7, 0.75, kz + 0.5)), iron);                      // stove
    ob.add(rod([kx + 0.45, 0.75, kz - 0.35], [kx + 0.45, 2.9, kz - 0.35], 0.09), iron);
    ob.add(boxGeo(V(kx - 0.3, 0.2, kz + 0.49), V(kx + 0.3, 0.55, kz + 0.52)), lam("fireGlow", () => ({ color: "#ff8a3a", emissive: "#ff6a1a", emissiveIntensity: 1.5 })));
    ob.add(new THREE.LatheGeometry([[0.0, 0], [0.32, 0.02], [0.45, 0.2], [0.48, 0.45], [0.46, 0.62], [0.5, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)), 24, 0, Math.PI * 2).translate(kx, 0.75, kz), lam("kettle", () => ({ color: "#c08a3a", side: THREE.DoubleSide })));
    ob.add(new THREE.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2).translate(kx, 1.33, kz), lam("syrup", () => ({ color: "#4a1e10" })));
    // the desk: ledger open, cash box with its lid up, an oil lamp, a chair
    ob.add(boxGeo(V(lx - 0.7, 0.72, lz - 0.4), V(lx + 0.7, 0.78, lz + 0.4)), wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ob.add(boxGeo(V(lx + sx * 0.62 - 0.04, 0, lz + sz * 0.32 - 0.04), V(lx + sx * 0.62 + 0.04, 0.72, lz + sz * 0.32 + 0.04)), wood);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.38), lam("ledger", () => ({ map: ledgerTex() }))); led.rotation.x = -Math.PI / 2 + 0.15; led.position.set(lx - 0.15, 0.8, lz + 0.05); R.add(led);
    ob.add(boxGeo(V(lx + 0.25, 0.78, lz - 0.15), V(lx + 0.55, 0.9, lz + 0.1)), lam("cashBox", () => ({ color: "#3a4a5a" })));
    ob.add(boxGeo(V(lx + 0.25, 0.9, lz - 0.17), V(lx + 0.55, 1.12, lz - 0.15)), lam("cashBox", () => ({ color: "#3a4a5a" })));
    ob.add(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 12).translate(lx - 0.55, 0.88, lz - 0.2), brass);
    ob.add(new THREE.SphereGeometry(0.1, 12, 10).scale(1, 1.3, 1).translate(lx - 0.55, 1.08, lz - 0.2), lam("lampGlass", () => ({ color: "#f6e0a0", emissive: "#f0b040", emissiveIntensity: 0.8 })));
    for (let k = 0; k < 3; k++) ob.add(boxGeo(V(BACK[0] - 3.2, 0.9 + k * 0.55, BACK[2] - 2.48), V(BACK[0] - 1.0, 0.94 + k * 0.55, BACK[2] - 2.1)), woodL);
    for (let k = 0; k < 9; k++) ob.add(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10).translate(BACK[0] - 3.0 + (k % 3) * 0.7 + hh(k, 2) * 0.2, 1.05 + Math.floor(k / 3) * 0.55, BACK[2] - 2.3), lam("jar" + jarCols[k % 6], () => ({ color: jarCols[k % 6] })));
    const nwin = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), glowMat(0.12, 0.16, 0.38)); nwin.position.set(BACK[0] - 0.6, 1.7, BACK[2] - 2.47); nwin.layers.set(NOINK); R.add(nwin);

    // ================= an Atlanta street, 1888 =================
    gb.add(quadUp(-300, 300, -300, 300, 150, 150, 0), lam("streetDirt", () => ({ map: dirtTex("streetDirt", "#b89a74", "120,95,70") })));
    gb.add(quadUp(-80, 80, -7.5, -5.2, 40, 1.2, 0.12), lam("boardwalk", () => ({ map: planksHD() })));
    let hx = -70; for (let i = 0; hx < 70; i++) { const w = [7, 8, 9][i % 3], h = [9.8, 8.4, 11.2, 7][i % 4]; house(gb, hx + w / 2, -12.5, 0, w, 10, h, (i * 3 + 1) % 8, 0.12); hx += w + 0.2; }
    for (let x = -60; x < 60; x += 10) { gb.add(rod([x, 0.12, -5.5], [x, 3.4, -5.5], 0.06), iron); gb.add(boxGeo(V(x - 0.18, 3.4, -5.68), V(x + 0.18, 3.8, -5.32)), lam("gasLamp", () => ({ color: "#f2e2a8" }))); }
    for (let x = -50; x < 50; x += 7.3) { gb.add(rod([x, 0, -4.4], [x, 1.0, -4.4], 0.06), woodL); gb.add(rod([x, 0.95, -4.4], [x + 2, 0.95, -4.4], 0.04), woodL); }
    for (let k = 0; k < 8; k++) { const x = -30 + k * 8.5 + hh(k, 2) * 3; if (k % 2) addCrate(gb, x, 0.12, -6.6, 0.3); else gb.add(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 12).translate(x, 0.52, -6.6), lam("streetBarrel", () => ({ color: "#8a5a34" }))); }
    for (let k = 0; k < 5; k++) hill(gb, lam("hillBlue", () => ({ color: "#8aa6b6" })), -200 + k * 100, -220, 80, 30 + hh(k, 5) * 20, 40, k + 7);

    // ================= Candler's office =================
    const [ox, , oz] = OFFICE, oback = oz - 3.5;
    room(ob, cb, OFFICE, 8.5, 7, 3.2, lam("carpet", () => ({ map: wallpaperTex("carpetRed", "#7a2a26", "rgba(230,190,120,0.25)") })), lam("officePanel", () => ({ map: boardsTex("officePanel", "#6a4430", 8) })), ceil("#cfc3a8"), 1.6);
    const [dx, , dz] = CDESK;
    ob.add(boxGeo(V(dx - 1.0, 0.74, dz - 0.45), V(dx + 1.0, 0.8, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx - 1.0, 0, dz - 0.42), V(dx - 0.5, 0.74, dz + 0.45)), wood); ob.add(boxGeo(V(dx + 0.5, 0, dz - 0.42), V(dx + 1.0, 0.74, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx - 0.5, 0.35, dz + 0.4), V(dx + 0.5, 0.74, dz + 0.45)), wood);
    ob.add(boxGeo(V(dx - 0.6, 0.8, dz - 0.1), V(dx - 0.1, 0.82, dz + 0.25)), paper);
    ob.add(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 10).translate(dx + 0.7, 0.835, dz + 0.1), lam("inkwell", () => ({ color: "#20202a" })));
    ob.add(boxGeo(V(dx - 0.3, 0.45, dz - 1.0), V(dx + 0.3, 0.5, dz - 0.5)), wood); ob.add(boxGeo(V(dx - 0.3, 0.5, dz - 1.02), V(dx + 0.3, 1.35, dz - 0.95)), lam("chairLeather", () => ({ color: "#4a2a1e" })));
    // the safe: body, shelf, door (pivots at its left edge), dial
    const [sx, , sz] = SAFE;
    ob.add(boxGeo(V(sx - 0.6, 0, sz - 0.45), V(sx + 0.6, 1.5, sz + 0.45)), iron);
    ob.add(boxGeo(V(sx - 0.5, 0.1, sz + 0.44), V(sx + 0.5, 1.4, sz + 0.46)), lam("safeInside", () => ({ color: "#1a1a1e" })));
    ob.add(boxGeo(V(sx - 0.5, 0.75, sz + 0.2), V(sx + 0.5, 0.78, sz + 0.46)), lam("safeShelf", () => ({ color: "#6a6a72" })));
    const dg = new Batch();
    dg.add(boxGeo(V(0, 0.08, 0), V(1.05, 1.42, 0.1)), lam("safeDoor", () => ({ color: "#3a3a44" })));
    dg.add(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 20).rotateX(Math.PI / 2).translate(0.55, 0.9, 0.13), brass);
    dg.add(rod([0.85, 0.6, 0.12], [0.85, 0.6, 0.22], 0.025), brass);
    dg.add(boxGeo(V(0.3, 1.15, 0.1), V(0.8, 1.3, 0.11)), lam("safeGold", () => ({ color: "#c9a24a" })));
    dg.build(this.safeDoorG); this.safeDoorG.position.set(sx - 0.55, 0, sz + 0.46); R.add(this.safeDoorG);
    // the jug that goes in (shot 10)
    const jb = new Batch();
    jb.add(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.14, 0.05], [0.14, 0.22], [0.08, 0.3], [0.04, 0.33], [0.04, 0.38], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x, y)), 16), lam("jug", () => ({ color: "#d9c8a4" })));
    jb.add(new THREE.CylinderGeometry(0.142, 0.142, 0.1, 16, 1, true).translate(0, 0.14, 0), labelM());
    jb.build(this.jugInSafe); this.jugInSafe.position.set(sx, 0.78, sz + 0.3); R.add(this.jugInSafe);
    // the crate on the desk (shot 10)
    const crb = new Batch(); addCrate(crb, 0, 0, 0, 0, true); crb.build(this.deskCrate); R.add(this.deskCrate);
    // easel (the pie chart is a card from cast.ts), wall map, window, bookcase, a palm
    const [ex, , ez] = EASEL;
    for (const s of [-1, 1]) ob.add(rod([ex + s * 0.45, 0, ez + 0.15], [ex + s * 0.38, 1.9, ez - 0.05], 0.025), woodL);
    ob.add(rod([ex, 0, ez - 0.4], [ex, 1.8, ez - 0.05], 0.02), woodL);
    ob.add(boxGeo(V(ex - 0.55, 0.85, ez - 0.06), V(ex + 0.55, 1.9, ez - 0.02)), lam("easelBoard", () => ({ color: "#f2ead6" })));
    const map = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.375), lam("usMap", () => ({ map: mapTex() }))); map.position.set(MAP[0], MAP[1], oback + 0.03); R.add(map);
    ob.add(boxGeo(V(MAP[0] - 1.16, MAP[1] - 0.73, oback), V(MAP[0] + 1.16, MAP[1] + 0.73, oback + 0.02)), wood);
    const owin = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), glowMat(1.5, 1.6, 1.7)); owin.position.set(ox - 3.0, 1.75, oback + 0.02); owin.layers.set(NOINK); R.add(owin);
    for (const [a0, a1, b0, b1] of [[-0.62, -0.56, 0.9, 2.6], [0.56, 0.62, 0.9, 2.6], [-0.62, 0.62, 0.88, 0.94], [-0.62, 0.62, 2.56, 2.62], [-0.03, 0.03, 0.9, 2.6]] as const) ob.add(boxGeo(V(ox - 3.0 + a0, b0, oback), V(ox - 3.0 + a1, b1, oback + 0.06)), woodL);
    ob.add(boxGeo(V(ox + 3.2, 0, oback), V(ox + 4.2, 2.4, oback + 0.45)), lam("books", () => ({ color: "#4a2a1e" })));
    ob.add(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 12).translate(ox - 3.9, 0.22, oz - 2.8), lam("pot", () => ({ color: "#8a4a2a" })));
    for (let k = 0; k < 6; k++) { const a = k * 1.05; ob.add(new THREE.SphereGeometry(0.4, 10, 6).scale(0.35, 0.12, 1).rotateY(a).rotateX(0.5).translate(ox - 3.9 + 0.25 * Math.cos(a), 0.85, oz - 2.8 + 0.25 * Math.sin(a)), lam("palm", () => ({ color: "#4f8a4a" }))); }

    // ================= Oakland Cemetery at dusk =================
    const [gx, , gz] = GRAVE;
    gb.add(quadUp(gx - 300, gx + 300, gz - 300, gz + 300, 150, 150, 0), lam("graveGrass", () => ({ map: grassHD(), color: "#c8d2a8" })));
    gb.add(quadUp(gx - 0.8, gx + 0.8, gz + 0.3, gz + 3.5, 1, 2, 0.015), lam("graveSoil", () => ({ map: dirtTex("graveSoil", "#7a6248", "50,35,25") })));
    const hsM = lam("headstone", () => ({ map: headstoneTex() })), stoneM = lam("stoneGrey", () => ({ color: "#9a9890" }));
    gb.add(boxGeo(V(gx - 0.45, 0, gz - 0.12), V(gx + 0.45, 1.1, gz + 0.12)), stoneM);
    gb.add(boxGeo(V(gx - 0.5, 1.1, gz - 0.15), V(gx + 0.5, 1.2, gz + 0.15)), stoneM); // a cap stone
    gb.add(quad(V(gx - 0.42, 0.05, gz + 0.125), V(gx + 0.42, 0.05, gz + 0.125), V(gx + 0.42, 1.1, gz + 0.125), V(gx - 0.42, 1.1, gz + 0.125)), hsM);
    for (let k = 0; k < 14; k++) { const x = gx - 9 + (k % 7) * 3 + hh(k, 1), z = gz - 2.5 - Math.floor(k / 7) * 3.2 + hh(k, 2); if (Math.abs(x - gx) < 1.2 && z > gz - 3) continue; const h = 0.6 + hh(k, 3) * 0.7; gb.add(boxGeo(V(x - 0.3, 0, z - 0.1), V(x + 0.3, h, z + 0.1)), stoneM); if (k % 3 === 0) gb.add(boxGeo(V(x - 0.04, h, z - 0.04), V(x + 0.04, h + 0.5, z + 0.04)), stoneM), gb.add(boxGeo(V(x - 0.22, h + 0.28, z - 0.04), V(x + 0.22, h + 0.36, z + 0.04)), stoneM); }
    const trunk = lam("trunk", () => ({ color: "#4a3426" })), leafA = lam("autumnA", () => ({ color: "#d9893a" })), leafB = lam("autumnB", () => ({ color: "#b9542e" }));
    for (let k = 0; k < 6; k++) { const x = gx - 8 + k * 3.4 + hh(k, 5) * 1.5, z = gz - 6 - hh(k, 6) * 3; gb.add(rod([x, 0, z], [x, 3, z], 0.25, 0.18, 8), trunk); for (let j = 0; j < 5; j++) gb.add(new THREE.SphereGeometry(1.1 + hh(k * 5 + j, 7) * 0.5, 12, 8).translate(x + (hh(k * 5 + j, 8) - 0.5) * 2.4, 3.6 + hh(k * 5 + j, 9), z + (hh(k * 5 + j, 10) - 0.5) * 2), j % 2 ? leafA : leafB); }
    for (let x = gx - 12; x < gx + 12; x += 0.35) gb.add(rod([x, 0, gz - 10], [x, 1.2, gz - 10], 0.02), iron);
    gb.add(boxGeo(V(gx - 12, 1.0, gz - 10.03), V(gx + 12, 1.05, gz - 9.97)), iron);
    // a top hat left on the stone, flowers at its foot
    gb.add(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 16).translate(gx + 0.55, 0.1, gz + 0.35), iron); gb.add(new THREE.CylinderGeometry(0.19, 0.19, 0.015, 16).translate(gx + 0.55, 0.008, gz + 0.35), iron); // his top hat, left at the foot of the stone
    for (let k = 0; k < 7; k++) gb.add(new THREE.SphereGeometry(0.05, 8, 6).translate(gx - 0.25 + k * 0.08, 0.08 + hh(k, 11) * 0.05, gz + 0.3), lam(k % 2 ? "flowerW" : "flowerR", () => ({ color: k % 2 ? "#f4f0e6" : "#c0332e" })));
    for (let k = 0; k < 5; k++) hill(gb, lam("hillDusk", () => ({ color: "#7a7090" })), gx - 200 + k * 100, gz - 200, 80, 25 + hh(k, 12) * 20, 40, k + 20);

    // ================= the bottling works =================
    const [bx2, , bz2] = PLANT;
    room(ob, cb, PLANT, 14, 7, 4.6, lam("concrete", () => ({ map: dirtTex("concrete", "#b8b4aa", "90,90,90") })), lam("plantBrick", () => ({ map: brickTex() })), ceil("#9a948a"), 1.5);
    ob.add(boxGeo(V(bx2 - 7, 0.78, bz2 - 0.85), V(bx2 + 7, 0.86, bz2 - 0.35)), lam("belt", () => ({ color: "#2a2a30" })));
    for (let x = bx2 - 6.8; x < bx2 + 7; x += 1.2) for (const s of [-1, 1]) ob.add(boxGeo(V(x - 0.05, 0, bz2 - 0.6 + s * 0.27 - 0.03), V(x + 0.05, 0.8, bz2 - 0.6 + s * 0.27 + 0.03)), iron);
    // filler and capper: big machines straddling the belt
    for (const [x, h, col] of [[-1.2, 2.4, "#3d6a8a"], [2.2, 2.0, "#8a3a2a"]] as const) {
      ob.add(boxGeo(V(bx2 + x - 0.7, 0.86, bz2 - 1.4), V(bx2 + x + 0.7, h, bz2 - 1.0)), lam("machine" + col, () => ({ color: col })));
      ob.add(boxGeo(V(bx2 + x - 0.7, h - 0.4, bz2 - 1.0), V(bx2 + x + 0.7, h, bz2 - 0.2)), lam("machine" + col, () => ({ color: col })));
      for (let k = 0; k < 4; k++) ob.add(rod([bx2 + x - 0.45 + k * 0.3, h - 0.4, bz2 - 0.6], [bx2 + x - 0.45 + k * 0.3, 1.3, bz2 - 0.6], 0.03), brass);
    }
    ob.add(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 20).translate(bx2 - 1.2, 3.2, bz2 - 1.2), lam("syrupTank", () => ({ color: "#c9a24a" })));
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) addCrate(ob, bx2 - 6 + i * 0.6 + (k % 2) * 0.1, k * 0.31, bz2 - 3.0, 0, true);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) addCrate(ob, bx2 + 3.0 + i * 0.6, k * 0.31, bz2 - 3.0, 0, true);
    for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), glowMat(1.4, 1.5, 1.6)); w.position.set(bx2 - 5.6 + k * 2.8, 3.6, bz2 - 3.48); w.layers.set(NOINK); R.add(w); }
    // the bottles riding the belt (posed per frame)
    for (let i = 0; i < 46; i++) { const g = new THREE.Group(), b2 = new Batch(); addBottle(b2, 0, 0, 0); b2.build(g); R.add(g); this.belt.push(g); }

    // ================= the globe =================
    const stars = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: starsTex(), fog: false }));
    stars.position.set(GLOBE[0], GLOBE[1], GLOBE[2] - 12); stars.layers.set(NOINK); R.add(stars);
    ob.add(quadUp(GLOBE[0] - 30, GLOBE[0] + 30, GLOBE[2] - 30, GLOBE[2] + 30, 1, 1, -3), lam("void", () => ({ color: "#0a0e1e" })));
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 32), lam("globeMat", () => ({ map: globeTex() })));
    this.globe.position.set(...GLOBE); R.add(this.globe);

    // ================= the tower of crates at sunset =================
    const [tx, , tz] = TOWER;
    gb.add(quadUp(tx - 300, tx + 300, tz - 300, tz + 300, 150, 150, 0), lam("towerGround", () => ({ map: dirtTex("towerDirt", "#c8a47a", "120,90,60") })));
    let ci = 0;
    for (let lvl = 0; lvl < 28; lvl++) {
      const n = Math.max(1, 6 - Math.floor(lvl / 5)), w = n * 0.56;
      for (let i = 0; i < n; i++) for (let j = 0; j < (lvl < 20 ? 2 : 1); j++) addCrate(gb, tx - w / 2 + 0.28 + i * 0.56 + (hh(ci++, 1) - 0.5) * 0.06, lvl * 0.31, tz - j * 0.36, (hh(ci, 2) - 0.5) * 0.08, lvl === 27);
    }
    for (let k = 0; k < 30; k++) { const x = tx - 60 + k * 4 + hh(k, 3) * 2, h = 4 + hh(k, 4) * 10; gb.add(boxGeo(V(x, 0, tz - 60), V(x + 3.4, h, tz - 56)), lam("skyline", () => ({ color: "#6a5a7a" }))); }
    for (let k = 0; k < 14; k++) { const x = tx - 16 + k * 2.4; addCrate(gb, x, 0, tz + 3 + hh(k, 5) * 4, hh(k, 6), true); }

    ob.build(R); gb.build(R);
    const cg = new THREE.Group(); cb.build(cg, false); R.add(cg);
    void FPS; void stoneHD; void rng; void STREET;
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
    const ov = id === 13 ? { az: 120, el: 30 } : null; // the globe
    const az = THREE.MathUtils.degToRad(ov?.az ?? s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ov?.el ?? s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(ck, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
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

    // ---- the chalkboard, the safe, the jug, the crate, the bottles on the belt, the globe ----
    const rv = boardReveal(id, t);
    this.boardCover.visible = rv < 0.999;
    this.boardCover.scale.x = Math.max(0.001, 1 - rv); this.boardCover.position.x = BOARD[0] - 0.5 + rv;
    this.safeDoorG.rotation.y = -1.9 * safeDoor(id, t);
    this.jugInSafe.visible = id === 14 && t >= JUG_IN_T;
    const cx = crateX(id, t);
    this.deskCrate.visible = id === 1 || id === 6 || id === 7 || id === 8 || id === 14;
    this.deskCrate.position.set(CDESK[0] + 0.25 + cx, 0.8, CDESK[2] + 0.05);
    const bx0 = PLANT[0] - 7, BL = 14, bxv = beltX(t);
    this.belt.forEach((g, i) => { const x = (((i * 0.3 + bxv) % BL) + BL) % BL; g.position.set(bx0 + x, 0.86, PLANT[2] - 0.6); g.visible = id === 12; });
    this.globe.rotation.set(0.25, globeRot(t), 0);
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
    void clamp01; void smooth; void add; void OFFICE; void EASEL; void COUNTER_Z; void BACK;
    return focus;
  }
}
export { clamp01, hh };

