// The whole place as one three.js scene: the open Atlantic, December 1872, with the brigantine Mary Celeste (hull,
// deckhouses, masts, yards, sails, rigging, the yawl's empty chocks), the Dei Gratia and her boat, the New York wharf
// (shot 2), and five interior sets far from the sea: the saloon with the (legendary) dinner, the crew quarters, the
// cargo hold (barrels, water, the pump in pieces), Conan Doyle's study and a London street of 1884.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, Kit, setSight, quad } from "./build";
import { ctex, stoneHD, cobbleHD, cloudHD, beam, planksHD, rng, waterNear, waterFar, facadeHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone, LFB } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, La, DECK, RAIL, STERN, BOW, beamAt, CABIN_HOUSE, GALLEY, FORE_MAST,
  MAIN_MAST, CHOCKS, WHEEL, LADDER_X, ROWBOAT, DEI_GRATIA, WHARF_Z, WHARF_Y, GANGWAY_X, shipPose, toWorld, TABLE, FOCSLE, HOLD,
  PUMP, STUDY, DESK, STREET, DISHES, dishGone, SAIL_T, dockShift, holdWater, YAWL_LOWER0, yawlAt, wt,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const canvasTex = () => ctex("canvasSail", 512, 512, (g, r) => {
  g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(150,130,100,${(0.18 + r() * 0.08).toFixed(2)})`; g.fillRect(i * 64, 0, 3, 512); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,100,80,${(r() * 0.05).toFixed(3)})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 2); }
  g.fillStyle = "rgba(150,130,100,0.35)"; g.fillRect(0, 0, 512, 6); g.fillRect(0, 506, 512, 6);
});
const panelTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const c = new THREE.Color(base);
  for (let i = 0; i < 8; i++) {
    const k = 0.9 + r() * 0.2; g.fillStyle = `rgb(${(c.r * 255 * k) | 0},${(c.g * 255 * k) | 0},${(c.b * 255 * k) | 0})`;
    g.fillRect(i * 64 + 2, 0, 60, 512);
    g.fillStyle = "rgba(30,15,10,0.55)"; g.fillRect(i * 64, 0, 3, 512);
    for (let k2 = 0; k2 < 6; k2++) { g.strokeStyle = `rgba(60,30,15,${(0.08 + r() * 0.1).toFixed(2)})`; g.lineWidth = 1.5; g.beginPath(); const x = i * 64 + 8 + r() * 48; g.moveTo(x, 0); g.bezierCurveTo(x + 8, 170, x - 8, 340, x + 4, 512); g.stroke(); }
  }
});
const paperTex = () => ctex("wallpaper", 512, 512, (g, r) => {
  g.fillStyle = "#6e3b3a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = "#7c4744"; g.fillRect(i * 64 + 20, 0, 24, 512); }
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(220,180,110,0.35)"; g.beginPath(); g.ellipse(x + 32, y + 32 + (r() - 0.5) * 4, 5, 8, 0, 0, 7); g.fill(); }
});
const booksTex = () => ctex("books", 512, 512, (g, r) => {
  g.fillStyle = "#3a2418"; g.fillRect(0, 0, 512, 512);
  const cols = ["#7a2a2a", "#2a4a6a", "#3a5a3a", "#8a6a2a", "#5a3a5a", "#a0522d", "#2a2a3a"];
  for (let row = 0; row < 4; row++) {
    let x = 4; const y0 = row * 128 + 14, y1 = row * 128 + 120;
    while (x < 508) {
      const w = 12 + r() * 18, h = (y1 - y0) * (0.72 + r() * 0.28);
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y1 - h, w, h);
      g.fillStyle = "rgba(230,200,120,0.6)"; g.fillRect(x + 2, y1 - h + 10, w - 4, 3);
      g.strokeStyle = "rgba(20,10,10,0.7)"; g.lineWidth = 2; g.strokeRect(x, y1 - h, w, h);
      x += w + 1;
    }
    g.fillStyle = "#5a3a24"; g.fillRect(0, y1, 512, 8);
  }
});
const barrelTex = () => ctex("barrel", 256, 256, (g, r) => {
  g.fillStyle = "#9a6a3c"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${55 + r() * 25 | 0},30,0.5)`; g.fillRect(i * 21.3, 0, 20, 256); g.fillStyle = "rgba(40,20,10,0.6)"; g.fillRect(i * 21.3, 0, 1.5, 256); }
  g.fillStyle = "#3d3a3a"; for (const y of [26, 92, 156, 222]) g.fillRect(0, y, 256, 10);
});
const shirtTex = (key: string, col: string, coat: boolean) => ctex(key, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = col; g.strokeStyle = "#241726"; g.lineWidth = 6; g.lineJoin = "round";
  g.beginPath();
  if (coat) { g.moveTo(96, 20); g.lineTo(160, 20); g.lineTo(220, 60); g.lineTo(236, 170); g.lineTo(200, 172); g.lineTo(190, 100); g.lineTo(186, 244); g.lineTo(70, 244); g.lineTo(66, 100); g.lineTo(56, 172); g.lineTo(20, 170); g.lineTo(36, 60); }
  else { g.moveTo(96, 24); g.lineTo(160, 24); g.lineTo(228, 64); g.lineTo(206, 108); g.lineTo(184, 96); g.lineTo(184, 220); g.lineTo(72, 220); g.lineTo(72, 96); g.lineTo(50, 108); g.lineTo(28, 64); }
  g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(108, 24); g.lineTo(128, 50); g.lineTo(148, 24); g.stroke();
  g.fillStyle = "#3a2a2a"; g.fillRect(124, 12, 8, 14); // the hook's loop
});
const hullDark = "#2e3443", hullBand = "#e9dfc6", copper = "#8f5236", railWood = "#7a5236";

// ---------------- geometry helpers ----------------
/** cylinder (or cone) between two points */
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(Bv), seg);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
/** smooth grid surface from rows of points (each row one station), uv u along stations, v along the row */
const grid = (rows: THREE.Vector3[][], uScale = 1, vScale = 1) => {
  const n = rows.length, m = rows[0].length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let ul = 0;
  for (let i = 0; i < n; i++) {
    if (i) ul += rows[i][0].distanceTo(rows[i - 1][0]);
    let vl = 0;
    for (let j = 0; j < m; j++) { if (j) vl += rows[i][j].distanceTo(rows[i][j - 1]); const p = rows[i][j]; pos.push(p.x, p.y, p.z); uv.push(ul / uScale, vl / vScale); }
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = (i + 1) * m + j, c = (i + 1) * m + j + 1, d = i * m + j + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** a sail: a (u along width, v down the height) grid between four corners, bellied by `belly` along `dir` */
const sailGeo = (tl: V3, tr: V3, br: V3, bl: V3, belly: number, dir: V3, nu = 10, nv = 8) => {
  const rows: THREE.Vector3[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, row: THREE.Vector3[] = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, top = V(...tl).lerp(V(...tr), u), bot = V(...bl).lerp(V(...br), u), p = top.lerp(bot, v);
      const k = belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.15)) ** 0.8;
      row.push(p.add(V(...dir).multiplyScalar(k)));
    }
    rows.push(row);
  }
  return grid(rows, 4, 4);
};
const triSail = (a: V3, b: V3, c: V3, belly: number, dir: V3) => sailGeo(a, a, b, c, belly, dir);
/** a boat hull loft (bow toward +x): length L, half-beam B, depth D below the gunwale, gunwale at y = 0 */
const boatHull = (L: number, B: number, D: number, out: THREE.Material, inner: THREE.Material, band: THREE.Material, b: Batch, m?: THREE.Matrix4) => {
  const rows: THREE.Vector3[][] = [], rowsIn: THREE.Vector3[][] = [];
  for (let i = 0; i <= 20; i++) {
    const x = -L / 2 + (L * i) / 20, u = i / 20;
    const hb = B * (u < 0.15 ? 0.7 + 2 * u : 1) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.55) / 0.45) ** 2)) + 0.001;
    const prof = (s: number) => [V(x, 0, s * hb), V(x, -0.45 * D, s * hb * 0.95), V(x, -0.85 * D, s * hb * 0.6), V(x, -D, 0)];
    rows.push([...prof(-1), ...prof(1).reverse().slice(1)]);
    rowsIn.push([V(x, 0, hb * 0.92), V(x, -0.8 * D, 0.5 * hb), V(x, -0.8 * D, -0.5 * hb), V(x, 0, -hb * 0.92)]);
  }
  b.add(grid(rows, 1, 1), out, m);
  b.add(grid(rowsIn, 1, 1), inner, m);
  const rim: THREE.Vector3[][] = rows.map((r) => [r[0].clone().setY(0.04), r[0].clone().setY(-0.12)]);
  const rim2: THREE.Vector3[][] = rows.map((r) => [r[r.length - 1].clone().setY(-0.12), r[r.length - 1].clone().setY(0.04)]);
  b.add(grid(rim, 1, 1), band, m); b.add(grid(rim2, 1, 1), band, m);
  for (const x of [-L * 0.25, 0, L * 0.22]) b.add(boxGeo(V(x - 0.12, -0.3, -B * 0.85), V(x + 0.12, -0.24, B * 0.85)), inner, m); // thwarts
};

/** a brigantine: hull + deck + houses + masts + yards + sails; returns the group and the sail groups by state */
type Rig = { g: THREE.Group; full: THREE.Group; ghost: THREE.Group; furled: THREE.Group; yawl: THREE.Group; ladder: THREE.Group; lash: THREE.Group; gangway: THREE.Group };
const buildShip = (detail: boolean): Rig => {
  const g = new THREE.Group(), b = new Batch();
  const dark = lam("hullDark", () => ({ color: hullDark })), band = lam("hullBand", () => ({ color: hullBand })), cop = lam("copper", () => ({ color: copper }));
  const rail = lam("rail", () => ({ color: railWood })), bulk = lam("bulwarkIn", () => ({ color: "#d9ceb2" }));
  const deck = lam("deckPlanks", () => ({ map: planksHD() })), wood = lam("spar", () => ({ color: "#b08452" }));
  const white = lam("housePaint", () => ({ color: "#ece5d3" })), roofM = lam("houseRoof", () => ({ color: "#8f6b4a" }));
  const darkWin = lam("winGlass", () => ({ color: "#33435e" })), door = lam("houseDoor", () => ({ color: "#6a432b" }));
  const rope = lam("rope", () => ({ color: "#4a3a2c" })), sail = lam("sail", () => ({ map: canvasTex(), side: THREE.DoubleSide }));
  const xs: number[] = []; for (let x = STERN; x <= BOW + 1e-6; x += 0.5) xs.push(x);
  const prof = (x: number, rows: [number, number][]) => rows.map(([k, y]) => V(x, y, k * beamAt(x) + 0.001));
  // outer hull: band (rail .. 2.75), dark (2.75 .. 0.05), copper below the waterline, closed under the keel
  const half = (s: number, spec: [number, number][]) => xs.map((x) => prof(x, spec.map(([k, y]) => [s * k, y] as [number, number])));
  for (const s of [-1, 1]) {
    const flip = (rows: THREE.Vector3[][]) => (s < 0 ? rows : rows.map((r) => [...r].reverse()));
    b.add(grid(flip(half(s, [[1, RAIL], [1, 2.75]])), 2, 2), band);
    b.add(grid(flip(half(s, [[1, 2.75], [0.985, 1.4], [0.95, 0.05]])), 2, 2), dark);
    b.add(grid(flip(half(s, [[0.95, 0.05], [0.72, -1.3], [0.001, -2.4]])), 2, 2), cop);
    // inner bulwark + rail cap
    b.add(grid(xs.map((x) => [V(x, DECK, s * (beamAt(x) - 0.14)), V(x, RAIL - 0.08, s * (beamAt(x) - 0.14))]).map((r) => (s > 0 ? r.reverse() : r)), 2, 2), bulk);
    b.add(grid(xs.map((x) => (s > 0 ? [V(x, RAIL + 0.07, beamAt(x) + 0.04), V(x, RAIL + 0.07, beamAt(x) - 0.17)] : [V(x, RAIL + 0.07, -(beamAt(x) - 0.17)), V(x, RAIL + 0.07, -(beamAt(x) + 0.04))])), 2, 2), rail);
  }
  // transom
  const bt = beamAt(STERN);
  b.add(quad(V(STERN, 0.05, -bt * 0.95), V(STERN, 0.05, bt * 0.95), V(STERN, RAIL, bt), V(STERN, RAIL, -bt)), dark);
  b.add(quad(V(STERN - 0.01, 2.75, -bt), V(STERN - 0.01, 2.75, bt), V(STERN - 0.01, RAIL, bt), V(STERN - 0.01, RAIL, -bt)), band);
  // deck
  b.add(grid(xs.map((x) => [V(x, DECK, beamAt(x) - 0.1), V(x, DECK, -(beamAt(x) - 0.1))]), 4, 4), deck);
  // deckhouses
  const hs = (h: { x0: number; x1: number; z: number; h: number }, doorX: boolean) => {
    b.add(boxGeo(V(h.x0, DECK, -h.z), V(h.x1, DECK + h.h, h.z)), white);
    b.add(boxGeo(V(h.x0 - 0.15, DECK + h.h, -h.z - 0.15), V(h.x1 + 0.15, DECK + h.h + 0.18, h.z + 0.15)), roofM);
    if (doorX) b.add(quad(V(h.x1 + 0.01, DECK, 0.45), V(h.x1 + 0.01, DECK, -0.45), V(h.x1 + 0.01, DECK + 1.75, -0.45), V(h.x1 + 0.01, DECK + 1.75, 0.45)), door);
    for (let x = h.x0 + 0.8; x < h.x1 - 0.5; x += 1.4) for (const s of [-1, 1]) {
      const z = s * (h.z + 0.01), y0 = DECK + 0.95, y1 = DECK + 1.45, a = x - 0.3 * s, c = x + 0.3 * s;
      b.add(quad(V(a, y0, z), V(c, y0, z), V(c, y1, z), V(a, y1, z)), darkWin);
    }
  };
  hs(CABIN_HOUSE, true); hs(GALLEY, false);
  b.add(rod([GALLEY.x0 + 0.6, DECK + GALLEY.h, 0.8], [GALLEY.x0 + 0.6, DECK + GALLEY.h + 0.9, 0.8], 0.14), lam("iron", () => ({ color: "#3a3a40" }))); // galley chimney
  // hatches
  for (const [x0, x1] of [[-3.8, 0.6], [8.8, 10.4]]) b.add(boxGeo(V(x0, DECK, -1.0), V(x1, DECK + 0.45, 1.0)), rail);
  // the yawl's chocks (empty cradle) on the main hatch
  for (const x of [-3.0, -0.2]) for (const s of [-1, 1]) b.add(boxGeo(V(x - 0.15, DECK + 0.45, s * 0.45 - 0.12), V(x + 0.15, DECK + 0.8, s * 0.45 + 0.12)), wood);
  // wheel
  b.add(boxGeo(V(WHEEL[0] - 0.15, DECK, -0.15), V(WHEEL[0] + 0.15, DECK + 1.05, 0.15)), rail);
  const wheel = new THREE.TorusGeometry(0.55, 0.04, 6, 24); wheel.rotateY(Math.PI / 2); wheel.translate(WHEEL[0] + 0.2, DECK + 1.2, 0); b.add(wheel, rail);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.add(rod([WHEEL[0] + 0.2, DECK + 1.2, 0], [WHEEL[0] + 0.2, DECK + 1.2 + 0.72 * Math.sin(a), 0.72 * Math.cos(a)], 0.025), rail); }
  // masts, topmasts, bowsprit
  const mast = (x: number, top: number) => { b.add(rod([x, DECK, 0], [x, top * 0.62, 0], 0.3, 0.24, 12), wood); b.add(rod([x, top * 0.58, 0], [x, top, 0], 0.18, 0.1, 10), wood); b.add(boxGeo(V(x - 0.5, top * 0.6 - 0.08, -0.6), V(x + 0.5, top * 0.6 + 0.08, 0.6)), rail); };
  mast(FORE_MAST, 26); mast(MAIN_MAST, 24);
  b.add(rod([13, 3.4, 0], [24.5, 5.4, 0], 0.24, 0.12, 10), wood);
  // yards on the foremast (square sails) and the main boom + gaff
  const YARDS: [number, number][] = [[10.2, 13], [14.6, 11], [18.6, 9.4], [22.2, 7.4]];
  for (const [y, w] of YARDS) b.add(rod([FORE_MAST + 0.4, y, -w / 2], [FORE_MAST + 0.4, y, w / 2], 0.13, 0.13, 8), wood);
  b.add(rod([MAIN_MAST, 4.1, 0], [-14.5, 4.4, 0], 0.13, 0.11, 8), wood);
  b.add(rod([MAIN_MAST, 13.2, 0], [-12.6, 15.2, 0], 0.11, 0.09, 8), wood);
  // standing rigging
  if (detail) {
    for (const [mx, top] of [[FORE_MAST, 16], [MAIN_MAST, 14.8]] as const) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const x = mx - 1.2 + k * 0.6; b.add(rod([mx, top, s * 0.4], [x, RAIL + 0.05, s * (beamAt(x) + 0.05)], 0.035, 0.035, 5), rope);
    }
    for (const s of [-1, 1]) { b.add(rod([FORE_MAST, 25.5, 0], [FORE_MAST - 6, RAIL, s * 3.9], 0.03, 0.03, 5), rope); b.add(rod([MAIN_MAST, 23.5, 0], [-12.5, RAIL, s * 3.5], 0.03, 0.03, 5), rope); }
    b.add(rod([FORE_MAST, 25.8, 0], [24.2, 5.3, 0], 0.035, 0.035, 5), rope);
    b.add(rod([FORE_MAST, 21, 0], [20, 4.6, 0], 0.035, 0.035, 5), rope);
    b.add(rod([MAIN_MAST, 23.6, 0], [FORE_MAST, 16, 0], 0.035, 0.035, 5), rope);
    b.add(rod([MAIN_MAST, 13.2, 0], [FORE_MAST, 8.5, 0], 0.035, 0.035, 5), rope);
    for (const [y, w] of YARDS) for (const s of [-1, 1]) b.add(rod([FORE_MAST + 0.4, y, s * w * 0.48], [FORE_MAST, y + 2.4, 0], 0.02, 0.02, 4), rope); // lifts
    // anchors at the bow (catheads)
    for (const s of [-1, 1]) b.add(boxGeo(V(12.2, RAIL - 0.2, s * 3.0 - 0.12), V(12.6, RAIL + 0.1, s * 3.6)), rail);
  }
  b.build(g);
  // sails: "full" (sailing), "ghost" (as found: a few set, the rest furled or blown away), "furled" (in port)
  const full = new THREE.Group(), ghost = new THREE.Group(), furled = new THREE.Group();
  const sq = (k: number, grp: Batch, torn = false) => {
    const [y0, w0] = YARDS[k], [y1, w1] = k === 0 ? [4.4, 13.6] : YARDS[k - 1], x = FORE_MAST + 0.5;
    grp.add(sailGeo([x, y0 - 0.1, -w0 / 2], [x, y0 - 0.1, w0 / 2], [x, y1 + 0.25, (torn ? 0.6 : 1) * w1 / 2], [x, y1 + 0.25, -w1 / 2], 1.1, [1, 0, 0]), sail);
  };
  const jib = (grp: Batch) => {
    grp.add(triSail([FORE_MAST + 0.6, 21.5, 0], [24, 5.6, 0], [15.5, 5.0, 0], 0.8, [0, 0, 1]), sail);
    grp.add(triSail([FORE_MAST + 0.5, 17.5, 0], [20.2, 4.8, 0], [13.6, 4.6, 0], 0.7, [0, 0, 1]), sail);
  };
  const mainsail = (grp: Batch) => grp.add(sailGeo([MAIN_MAST - 0.3, 13.1, 0], [-12.5, 15.0, 0], [-14.2, 4.6, 0], [MAIN_MAST - 0.3, 4.4, 0], 1.0, [0, 0, 1]), sail);
  const roll = (grp: Batch, a: V3, c: V3, r = 0.26) => grp.add(rod(a, c, r, r * 0.9, 8), sail);
  const fb = new Batch(); [0, 1, 2, 3].forEach((k) => sq(k, fb)); jib(fb); mainsail(fb); fb.build(full);
  const gb = new Batch(); sq(1, gb); sq(2, gb, true); jib(gb);
  roll(gb, [FORE_MAST + 0.45, 10.0, -6.2], [FORE_MAST + 0.45, 10.0, 6.2]); roll(gb, [MAIN_MAST - 0.2, 4.55, 0], [-14.2, 4.8, 0], 0.3); gb.build(ghost);
  const ub = new Batch();
  for (const [y, w] of YARDS) roll(ub, [FORE_MAST + 0.45, y - 0.2, -w * 0.46], [FORE_MAST + 0.45, y - 0.2, w * 0.46], 0.22);
  roll(ub, [MAIN_MAST - 0.2, 4.55, 0], [-14.2, 4.8, 0], 0.3); roll(ub, [14, 4.0, 0], [23.5, 5.6, 0], 0.18); ub.build(furled);
  for (const s of [full, ghost, furled]) g.add(s);
  // the yawl on her chocks (in port and at sea, before), the cut lashings (after), the boarding ladder, the gangway
  const yawl = new THREE.Group(), yb = new Batch();
  boatHull(5.2, 0.95, 0.75, lam("yawlOut", () => ({ color: "#f0ebe0" })), lam("yawlIn", () => ({ color: "#b98d5c" })), lam("yawlBand", () => ({ color: "#2f5a6a" })), yb);
  for (const x of [-1.6, 0.2, 1.6]) for (const s of [-1, 1]) yb.add(rod([x, -0.1, s * 0.8], [x + 0.15, 0.25, s * 1.3], 0.035), lam("oar", () => ({ color: "#d7b98a" })));
  yb.build(yawl);
  yawl.position.set(CHOCKS[0], DECK + 0.8 + 0.75, 0); g.add(yawl);
  const lash = new THREE.Group(), lb = new Batch();
  for (const [x, s, k] of [[-3.0, 1, 0], [-0.2, -1, 1], [-0.2, 1, 2]] as const) {
    const p0: V3 = [x, DECK + 0.8, s * 0.45], p1: V3 = [x + 0.1, DECK + 0.2, s * (0.75 + 0.1 * k)];
    lb.add(rod(p0, p1, 0.035), rope); lb.add(rod(p1, [p1[0] + 0.25, DECK + 0.03, p1[2] + s * 0.3], 0.035), rope);
  }
  lb.build(lash); g.add(lash);
  const ladder = new THREE.Group(), lab = new Batch();
  for (const dz of [-0.28, 0.28]) lab.add(rod([LADDER_X + dz, RAIL + 0.1, beamAt(LADDER_X) + 0.06], [LADDER_X + dz, 0.4, beamAt(LADDER_X) * 0.96 + 0.08], 0.03), rope);
  for (let y = 0.7; y < RAIL; y += 0.38) lab.add(rod([LADDER_X - 0.3, y, beamAt(LADDER_X) * (0.96 + 0.04 * y / RAIL) + 0.09], [LADDER_X + 0.3, y, beamAt(LADDER_X) * (0.96 + 0.04 * y / RAIL) + 0.09], 0.035), lam("rung", () => ({ color: "#a8784a" })));
  lab.build(ladder); g.add(ladder);
  const gangway = new THREE.Group(), gwb = new Batch();
  const gw = (WHARF_Z + 1.6 - 3.7);
  gwb.add(boxGeo(V(-0.45, -0.06, 0), V(0.45, 0.06, gw)), lam("gangPlank", () => ({ map: beam() })));
  for (const s of [-1, 1]) gwb.add(rod([s * 0.45, 0.06, 0.1], [s * 0.45, 0.9, 0.1], 0.03), rope), gwb.add(rod([s * 0.45, 0.9, 0.1], [s * 0.45, 0.9, gw - 0.1], 0.03), rope);
  gwb.build(gangway);
  gangway.position.set(GANGWAY_X, RAIL + 0.05, 3.7); gangway.rotation.x = Math.atan2(RAIL + 0.05 - WHARF_Y, gw); g.add(gangway);
  return { g, full, ghost, furled, yawl, ladder, lash, gangway };
};

/** per-shot sun (camera-relative az/el) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 140, el: 38 }, 2: { az: 25, el: 14 }, 3: { az: 130, el: 45 }, 4: { az: 150, el: 60 }, 5: { az: 160, el: 62 }, 6: { az: 140, el: 42 },
  7: { az: 150, el: 62 }, 8: { az: 150, el: 58 }, 9: { az: 130, el: 40 }, 10: { az: 160, el: 62 }, 11: { az: 130, el: 34 }, 12: { az: 14, el: 15 },
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** room shell: floor, back + side walls, ceiling (open toward +z, where the cameras stand) */
const room = (b: Batch, ceil: Batch, c: V3, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material, top: THREE.Material, tile = 2) => {
  const [x, y, z] = c, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  b.add(quadUp(x0, x1, z0, z1 + 3, w / tile, (d + 3) / tile, y), floor);
  b.add(quad(V(x0, y, z0), V(x1, y, z0), V(x1, y + h, z0), V(x0, y + h, z0), w / tile, h / tile), wall);
  b.add(quad(V(x0, y, z1 + 3), V(x0, y, z0), V(x0, y + h, z0), V(x0, y + h, z1 + 3), (d + 3) / tile, h / tile), wall);
  b.add(quad(V(x1, y, z0), V(x1, y, z1 + 3), V(x1, y + h, z1 + 3), V(x1, y + h, z0), (d + 3) / tile, h / tile), wall);
  ceil.add(quad(V(x0, y + h, z0), V(x1, y + h, z0), V(x1, y + h, z1 + 3), V(x0, y + h, z1 + 3)), top);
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
  private WU: Record<string, THREE.IUniform>;
  private sea: THREE.Mesh;
  private ship: Rig; private dei: Rig;
  private rowboat = new THREE.Group(); private yawlSea = new THREE.Group();
  private dock = new THREE.Group();
  private dishes: THREE.Group[] = [];
  private clothes: THREE.Mesh[] = [];
  private holdWaterM: THREE.Mesh; private hwTex: THREE.Texture | null = null;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + clouds ----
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
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 820 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 190 + (i % 4) * 50;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // ---- the sea ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (shd) => {
      Object.assign(shd.uniforms, this.WU);
      shd.vertexShader = shd.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shd.fragmentShader = shd.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "atlantic1";
    this.sea = new THREE.Mesh(quadUp(-1500, 1500, -1500, 1500, 1, 1, 0), waterM);
    this.sea.receiveShadow = true; this.sea.layers.set(NOINK); R.add(this.sea);
    // ---- ships and boats ----
    this.ship = buildShip(true); R.add(this.ship.g);
    this.dei = buildShip(false); this.dei.g.position.set(...DEI_GRATIA); this.dei.g.rotation.y = 0.7; R.add(this.dei.g);
    this.dei.full.visible = true; this.dei.ghost.visible = false; this.dei.furled.visible = false; this.dei.ladder.visible = false; this.dei.lash.visible = false; this.dei.gangway.visible = false;
    const rb = new Batch();
    boatHull(5.0, 0.9, 0.7, lam("rowOut", () => ({ color: "#3f6a5a" })), lam("rowIn", () => ({ color: "#c9a06a" })), lam("rowBand", () => ({ color: "#e9dfc6" })), rb);
    rb.build(this.rowboat); R.add(this.rowboat);
    const yb = new Batch();
    boatHull(5.2, 0.95, 0.75, lam("yawlOut", () => ({ color: "#f0ebe0" })), lam("yawlIn", () => ({ color: "#b98d5c" })), lam("yawlBand", () => ({ color: "#2f5a6a" })), yb);
    yb.build(this.yawlSea); R.add(this.yawlSea);
    // ---- New York wharf (shot 2) ----
    setSight([]);
    const db = new Batch(), wharfM = lam("wharf", () => ({ map: planksHD() })), pile = lam("pile", () => ({ color: "#5a4636" }));
    db.add(quadUp(-60, 60, WHARF_Z, 40, 30, 9, WHARF_Y), wharfM);
    db.add(quad(V(-60, -0.5, WHARF_Z), V(60, -0.5, WHARF_Z), V(60, WHARF_Y, WHARF_Z), V(-60, WHARF_Y, WHARF_Z), 30, 1), lam("wharfFace", () => ({ map: beam() })));
    for (let x = -58; x <= 58; x += 2.6) db.add(rod([x, -0.6, WHARF_Z + 0.2], [x, WHARF_Y + 0.5, WHARF_Z + 0.2], 0.18, 0.18, 8), pile);
    const sts = [2, 5, 1, 6, 3, 0, 7, 4];
    let hx = -56; for (let i = 0; hx < 56; i++) { const w = [9, 10, 12, 8][i % 4], h = [8.4, 9.8, 11.2, 7][i % 4]; house(db, hx + w / 2, 32, Math.PI, w, 10, h, sts[i % 8], WHARF_Y); hx += w + 0.3; }
    const crate = lam("crate", () => ({ map: beam() })), barM = lam("barrelM", () => ({ map: barrelTex() }));
    const barrel = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(0.3 + 0.06 * Math.sin((i / 8) * Math.PI), (i / 8) * 0.9)), 14);
    for (let i = 0; i < 16; i++) {
      const x = -30 + i * 4 + (hh(i, 3) - 0.5) * 2, z = WHARF_Z + 4 + hh(i, 4) * 12;
      if (Math.abs(x - GANGWAY_X) < 3 && z < WHARF_Z + 9) continue;
      if (i % 3 === 0) db.add(boxGeo(V(x - 0.6, WHARF_Y, z - 0.6), V(x + 0.6, WHARF_Y + 1.1, z + 0.6)), crate);
      else db.add(barrel, barM, new THREE.Matrix4().makeTranslation(x, WHARF_Y, z));
    }
    for (const x of [-12, 8]) db.add(rod([x, WHARF_Y, WHARF_Z + 0.7], [x, WHARF_Y + 0.6, WHARF_Z + 0.7], 0.2, 0.17, 10), lam("bollard", () => ({ color: "#2a2a30" })));
    db.build(this.dock); R.add(this.dock);
    // ---- interiors (far from the sea) ----
    const ib = new Batch(), cb = new Batch();
    const plank = lam("floorPlank", () => ({ map: planksHD() })), panel = lam("panel", () => ({ map: panelTex("panelSaloon", "#8a5a36") }));
    const panelD = lam("panelDark", () => ({ map: panelTex("panelHold", "#5a3e2a") }));
    const ceilOf = (col: string) => new THREE.MeshBasicMaterial({ map: panelTex("ceil" + col, col), color: new THREE.Color(0.55, 0.5, 0.48) });
    const ceilM = ceilOf("#6a4a30");
    const tableM = lam("tableWood", () => ({ color: "#6e4226" })), cloth = lam("tablecloth", () => ({ color: "#f2ede2" })), plate = lam("plate", () => ({ color: "#fbf8f0" }));
    const brass = lam("brass", () => ({ color: "#c9a24a" })), iron = lam("iron", () => ({ color: "#3a3a40" }));
    // the saloon: table, chairs, bunk, portholes, lamp, a door at the back (Deveau comes in through it)
    room(ib, cb, TABLE, 8.4, 6.8, 2.6, plank, panel, ceilM);
    const [tx, , tz] = TABLE;
    ib.add(boxGeo(V(tx - 1.1, 0.74, tz - 0.6), V(tx + 1.1, 0.8, tz + 0.6)), cloth);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ib.add(boxGeo(V(tx + sx * 0.95 - 0.05, 0, tz + sz * 0.45 - 0.05), V(tx + sx * 0.95 + 0.05, 0.74, tz + sz * 0.45 + 0.05)), tableM);
    for (const [cx, cz, yaw] of [[-1.55, 0, 0], [1.55, 0, 0], [-0.5, -1.0, 1], [0.5, -1.0, 1], [-0.5, 1.0, 1], [0.6, 1.05, 1]] as const) {
      const x = tx + cx, z = tz + cz;
      ib.add(boxGeo(V(x - 0.22, 0.45, z - 0.22), V(x + 0.22, 0.5, z + 0.22)), tableM);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ib.add(boxGeo(V(x + sx * 0.18 - 0.03, 0, z + sz * 0.18 - 0.03), V(x + sx * 0.18 + 0.03, 0.45, z + sz * 0.18 + 0.03)), tableM);
      if (yaw) ib.add(boxGeo(V(x - 0.22, 0.5, z + (cz < 0 ? -0.22 : 0.18)), V(x + 0.22, 1.0, z + (cz < 0 ? -0.18 : 0.22))), tableM);
      else ib.add(boxGeo(V(x + (cx < 0 ? -0.22 : 0.18), 0.5, z - 0.22), V(x + (cx < 0 ? -0.18 : 0.22), 1.0, z + 0.22)), tableM);
    }
    const back = tz - 3.4;
    ib.add(boxGeo(V(tx - 4.1, 0, back + 0.02), V(tx - 2.2, 0.9, back + 0.9)), tableM);                  // bunk
    ib.add(boxGeo(V(tx - 4.05, 0.9, back + 0.05), V(tx - 2.25, 1.05, back + 0.85)), lam("blanket", () => ({ color: "#a33a36" })));
    ib.add(quad(V(tx + 1.4, 0, back + 0.02), V(tx + 2.3, 0, back + 0.02), V(tx + 2.3, 2.0, back + 0.02), V(tx + 1.4, 2.0, back + 0.02)), lam("doorway", () => ({ color: "#1e1612" })));
    for (const x of [tx - 1.2, tx + 3.4]) ib.add(new THREE.TorusGeometry(0.28, 0.05, 8, 20).translate(x, 1.65, back + 0.04), brass);
    const portM = glowMat(1.6, 1.8, 2.0);
    for (const x of [tx - 1.2, tx + 3.4]) { const pm = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), portM); pm.position.set(x, 1.65, back + 0.03); pm.layers.set(NOINK); R.add(pm); }
    ib.add(boxGeo(V(tx - 1.8, 1.6, back + 0.02), V(tx - 0.7, 1.62, back + 0.3)).translate(0, 0.3, 0), tableM); // shelf
    ib.add(rod([tx - 1.7, 2.6, tz - 1.2], [tx - 1.7, 2.35, tz - 1.2], 0.015), iron);
    ib.add(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 10).translate(tx - 1.7, 2.25, tz - 1.2), brass);
    // the dinner: 7 pieces that vanish one by one in shot 7
    const food = (col: string) => lam("food" + col, () => ({ color: col }));
    const DISH: { x: number; z: number; kind: number }[] = [
      { x: -0.55, z: 0.25, kind: 0 }, { x: 0.5, z: 0.25, kind: 0 }, { x: -0.1, z: -0.25, kind: 1 }, { x: 0.6, z: -0.28, kind: 2 },
      { x: -0.7, z: -0.25, kind: 3 }, { x: 0.05, z: 0.3, kind: 4 }, { x: 0.95, z: 0.05, kind: 5 },
    ];
    DISH.slice(0, DISHES).forEach((d, i) => {
      const gD = new THREE.Group(), bD = new Batch(), x = tx + d.x, y = 0.8, z = tz + d.z;
      if (d.kind === 0) { // plate with a half-eaten dinner
        bD.add(new THREE.CylinderGeometry(0.17, 0.13, 0.03, 20).translate(x, y + 0.015, z), plate);
        bD.add(new THREE.SphereGeometry(0.07, 10, 6).scale(1.2, 0.5, 1).translate(x - 0.04, y + 0.045, z), food("#8a4a2a"));
        bD.add(new THREE.SphereGeometry(0.035, 8, 6).translate(x + 0.06, y + 0.05, z + 0.03), food("#e8c060"));
        bD.add(new THREE.SphereGeometry(0.03, 8, 6).translate(x + 0.07, y + 0.05, z - 0.04), food("#e8c060"));
        bD.add(boxGeo(V(x + 0.18, y, z - 0.08), V(x + 0.2, y + 0.01, z + 0.1)), iron); // fork
      } else if (d.kind === 1) { // bread loaf, a slice cut
        bD.add(new THREE.SphereGeometry(0.13, 12, 8).scale(1.5, 0.75, 1).translate(x, y + 0.07, z), food("#c98a44"));
        bD.add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16).translate(x, y + 0.01, z), tableM);
      } else if (d.kind === 2) { // tea cup + saucer (the steam rises from here)
        bD.add(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 16).translate(x, y + 0.01, z), plate);
        bD.add(new THREE.CylinderGeometry(0.055, 0.04, 0.08, 14).translate(x, y + 0.055, z), plate);
        bD.add(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 14).translate(x, y + 0.09, z), food("#7a4a24"));
      } else if (d.kind === 3) { // teapot
        bD.add(new THREE.SphereGeometry(0.12, 14, 10).scale(1, 0.85, 1).translate(x, y + 0.1, z), lam("teapot", () => ({ color: "#3d6aa0" })));
        bD.add(rod([x + 0.1, y + 0.09, z], [x + 0.2, y + 0.16, z], 0.02, 0.012), lam("teapot", () => ({ color: "#3d6aa0" })));
      } else if (d.kind === 4) { // a bowl of soup (the spoon still in it)
        bD.add(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(x, y + 0.1, z), plate);
        bD.add(new THREE.CylinderGeometry(0.1, 0.1, 0.005, 14).translate(x, y + 0.085, z), food("#c8762a"));
        bD.add(rod([x, y + 0.09, z], [x + 0.12, y + 0.17, z + 0.06], 0.008), iron);
      } else { // a wine bottle and a glass
        bD.add(new THREE.CylinderGeometry(0.045, 0.05, 0.24, 12).translate(x, y + 0.12, z), lam("bottle", () => ({ color: "#2f5a3a" })));
        bD.add(new THREE.CylinderGeometry(0.018, 0.03, 0.08, 10).translate(x, y + 0.28, z), lam("bottle", () => ({ color: "#2f5a3a" })));
      }
      bD.build(gD); R.add(gD); this.dishes.push(gD);
    });
    // crew quarters: shelves of food, clothes on hooks, the table with pipes, bunks
    room(ib, cb, FOCSLE, 10.6, 4.8, 2.4, plank, panel, ceilM);
    const [fx, , fz] = FOCSLE, fb2 = fz - 2.4;
    const sack = lam("sack", () => ({ color: "#cdb98e" }));
    for (let i = 0; i < 3; i++) ib.add(boxGeo(V(fx - 5.2, 0.5 + i * 0.6, fb2 + 0.02), V(fx - 2.2, 0.55 + i * 0.6, fb2 + 0.55)), tableM);
    for (let i = 0; i < 12; i++) {
      const sx = fx - 5.0 + (i % 6) * 0.48, sy = 0.55 + Math.floor(i / 6) * 0.6 + (i % 4 === 0 ? 0.6 : 0);
      if (i % 2) ib.add(new THREE.SphereGeometry(0.22, 10, 8).scale(1, 1.15, 0.8).translate(sx, sy + 0.24, fb2 + 0.3), sack);
      else ib.add(barrel.clone().scale(0.55, 0.5, 0.55).translate(sx, sy, fb2 + 0.3), barM);
    }
    for (let i = 0; i < 4; i++) ib.add(barrel, barM, new THREE.Matrix4().makeTranslation(fx - 4.6 + i * 0.75, 0, fb2 + 1.1));
    for (const [i, x] of [-1.6, -0.9, -0.2, 0.5, 1.2].entries()) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), lam(`shirt${i}`, () => ({ map: shirtTex(`shirt${i}`, ["#3b5f8a", "#e8e2d2", "#8a3a30", "#2c2c34", "#6a7a4a"][i], i === 3), alphaTest: 0.5, side: THREE.DoubleSide })));
      m.geometry.translate(0, -0.3, 0); m.position.set(fx + x, 1.95, fb2 + 0.06); m.castShadow = true; R.add(m); this.clothes.push(m);
      ib.add(rod([fx + x, 1.95, fb2], [fx + x, 1.95, fb2 + 0.1], 0.015), iron);
    }
    ib.add(boxGeo(V(fx + 2.0, 0.74, fz - 1.2), V(fx + 3.6, 0.8, fz - 0.2)), tableM);
    for (const sx of [2.1, 3.5]) for (const sz of [-1.1, -0.3]) ib.add(boxGeo(V(fx + sx - 0.04, 0, fz + sz - 0.04), V(fx + sx + 0.04, 0.74, fz + sz + 0.04)), tableM);
    for (let i = 0; i < 4; i++) { // clay pipes on the table
      const x = fx + 2.3 + i * 0.35, z = fz - 0.6 + (i % 2) * 0.15;
      ib.add(rod([x, 0.82, z], [x + 0.2, 0.82, z + 0.05], 0.012), plate);
      ib.add(new THREE.CylinderGeometry(0.03, 0.022, 0.06, 10).translate(x, 0.84, z), plate);
    }
    ib.add(boxGeo(V(fx + 4.0, 0, fb2 + 0.02), V(fx + 5.3, 0.6, fb2 + 2.0)), tableM);                // bunks
    ib.add(boxGeo(V(fx + 4.0, 1.25, fb2 + 0.02), V(fx + 5.3, 1.35, fb2 + 2.0)), tableM);
    ib.add(boxGeo(V(fx + 4.05, 0.6, fb2 + 0.05), V(fx + 5.25, 0.7, fb2 + 1.95)), lam("blanketG", () => ({ color: "#5a6a4a" })));
    // the hold: ribs, barrels three rows deep, the pump, a square of daylight from the hatch
    room(ib, cb, HOLD, 22, 7, 3.2, lam("holdFloor", () => ({ map: planksHD(), color: "#9a8a7a" })), panelD, ceilOf("#4a3424"));
    const [hx0, , hz0] = HOLD, rib = lam("rib", () => ({ color: "#4a3020" }));
    for (let x = hx0 - 10.5; x <= hx0 + 10.5; x += 1.5) { ib.add(boxGeo(V(x - 0.12, 0, hz0 - 3.5), V(x + 0.12, 3.2, hz0 - 3.3)), rib); ib.add(boxGeo(V(x - 0.1, 3.0, hz0 - 3.5), V(x + 0.1, 3.2, hz0 + 4)), rib); }
    let nb = 0;
    for (const [zr, rows] of [[hz0 - 2.85, 3], [hz0 - 1.95, 2], [hz0 + 2.9, 2]] as const) for (let x = hx0 - 10.4; x < hx0 + 10.2; x += 0.78) for (let k = 0; k < rows; k++) {
      if (zr > hz0 && x > hx0 + 5.5) continue;   // room for the pump
      if (hh(nb++, 7) < 0.06) continue;
      const lay = new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(x + 0.45, 0.36 + k * 0.7, zr));
      ib.add(barrel, barM, lay);
    }
    const hatch = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8).rotateX(Math.PI / 2), glowMat(1.8, 1.9, 2.0));
    hatch.position.set(hx0 - 3, 3.19, hz0); hatch.layers.set(NOINK); R.add(hatch);
    const [px, , pz] = PUMP;
    ib.add(rod([px, 0, pz], [px, 3.2, pz], 0.12, 0.12, 12), iron);                   // pump barrel
    ib.add(boxGeo(V(px + 0.6, 0, pz - 0.5), V(px + 1.5, 0.6, pz + 0.4)), lam("crate", () => ({ map: beam() })));
    ib.add(rod([px + 0.7, 0.66, pz - 0.2], [px + 1.4, 0.66, pz + 0.1], 0.06), iron);          // pieces laid out on a crate
    ib.add(rod([px + 0.8, 0.68, pz + 0.25], [px + 1.1, 0.68, pz + 0.25], 0.09), brass);
    ib.add(rod([px - 0.3, 0.05, pz + 0.6], [px + 0.9, 0.05, pz + 1.1], 0.04), iron);         // the handle, on the floor
    ib.add(new THREE.TorusGeometry(0.12, 0.03, 6, 14).rotateX(Math.PI / 2).translate(px - 0.6, 0.03, pz + 0.2), brass);
    const hwTex = ctex("holdRipples", 512, 512, (g2, r2) => {
      g2.fillStyle = "#3d7286"; g2.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) { g2.strokeStyle = r2() < 0.5 ? "rgba(170,220,230,0.55)" : "rgba(20,50,70,0.5)"; g2.lineWidth = 2 + r2() * 2; g2.beginPath(); const x = r2() * 512, y = r2() * 512, w2 = 20 + r2() * 40; g2.moveTo(x - w2, y); g2.quadraticCurveTo(x, y - 8, x + w2, y); g2.stroke(); }
    });
    hwTex.repeat.set(6, 2);
    this.holdWaterM = new THREE.Mesh(new THREE.PlaneGeometry(22, 7, 1, 1).rotateX(-Math.PI / 2), lam("holdWater", () => ({ map: hwTex, transparent: true, opacity: 0.9 })));
    this.hwTex = hwTex;
    this.holdWaterM.position.set(hx0, 0.75, hz0); this.holdWaterM.layers.set(NOINK); R.add(this.holdWaterM);
    // Conan Doyle's study: desk, lamp, bookshelves, a night window
    room(ib, cb, STUDY, 6, 6, 2.9, lam("rug", () => ({ map: planksHD(), color: "#b08a6a" })), lam("wallpaper", () => ({ map: paperTex() })), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.36, 0.3) }));
    const [dx, , dz] = DESK, deskM = lam("desk", () => ({ color: "#5a3420" }));
    ib.add(boxGeo(V(dx - 0.9, 0.72, dz - 0.4), V(dx + 0.9, 0.78, dz + 0.45)), deskM);
    ib.add(boxGeo(V(dx - 0.9, 0, dz - 0.38), V(dx - 0.45, 0.72, dz + 0.4)), deskM);
    ib.add(boxGeo(V(dx + 0.45, 0, dz - 0.38), V(dx + 0.9, 0.72, dz + 0.4)), deskM);
    ib.add(boxGeo(V(dx - 0.45, 0.4, dz + 0.36), V(dx + 0.45, 0.72, dz + 0.42)), deskM);
    ib.add(boxGeo(V(dx - 0.35, 0.78, dz - 0.05), V(dx + 0.15, 0.79, dz + 0.3)), lam("paperS", () => ({ color: "#f4efe0" })));
    ib.add(boxGeo(V(dx + 0.2, 0.78, dz - 0.2), V(dx + 0.55, 0.81, dz + 0.1)), lam("paperS", () => ({ color: "#f4efe0" })));
    ib.add(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 10).translate(dx - 0.55, 0.815, dz + 0.1), lam("inkwell", () => ({ color: "#20202a" })));
    ib.add(new THREE.CylinderGeometry(0.07, 0.1, 0.3, 12).translate(dx + 0.65, 0.93, dz - 0.15), brass);   // oil lamp
    ib.add(new THREE.SphereGeometry(0.14, 14, 10).translate(dx + 0.65, 1.2, dz - 0.15), lam("lampShade", () => ({ color: "#e8b060" })));
    const [sx0, , sz0] = STUDY;
    ib.add(boxGeo(V(sx0 - 2.9, 0, sz0 - 2.98), V(sx0 - 0.8, 2.4, sz0 - 2.6)), lam("books", () => ({ map: booksTex() })));
    ib.add(boxGeo(V(sx0 + 1.2, 0, sz0 - 2.98), V(sx0 + 2.9, 2.4, sz0 - 2.6)), lam("books", () => ({ map: booksTex() })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), glowMat(0.18, 0.24, 0.55)); win.position.set(sx0 + 0.2, 1.7, sz0 - 2.97); win.layers.set(NOINK); R.add(win);
    ib.add(boxGeo(V(sx0 - 0.42, 0.95, sz0 - 2.99), V(sx0 + 0.82, 1.0, sz0 - 2.85)), deskM);
    ib.add(boxGeo(V(sx0 + 0.17, 1.0, sz0 - 2.99), V(sx0 + 0.23, 2.4, sz0 - 2.9)), deskM);
    ib.add(boxGeo(V(sx0 - 0.42, 1.68, sz0 - 2.99), V(sx0 + 0.82, 1.72, sz0 - 2.9)), deskM);
    // a London street of 1884
    const [stx, , stz] = STREET;
    ib.add(quadUp(stx - 60, stx + 60, stz - 6, stz + 20, 30, 13, 0), lam("cobbleHD", () => ({ map: cobbleHD() })));
    ib.add(quadUp(stx - 60, stx + 60, stz - 9, stz - 6, 30, 2, 0.12), lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cfc6b6", "#c4bba9", "#d6cebf", "#bdb3a2"], "#9a907f") })));
    let sx = stx - 50; for (let i = 0; sx < stx + 50; i++) { const w = [7, 8, 9][i % 3], h = [9.8, 11.2, 8.4, 12.6][i % 4]; house(ib, sx + w / 2, stz - 14, 0, w, 10, h, (i * 3) % 8, 0.12); sx += w + 0.2; }
    for (let x = stx - 40; x < stx + 40; x += 9) { ib.add(rod([x, 0.12, stz - 6.4], [x, 3.6, stz - 6.4], 0.06), iron); ib.add(boxGeo(V(x - 0.18, 3.6, stz - 6.58), V(x + 0.18, 4.0, stz - 6.22)), lam("lampGlass", () => ({ color: "#f2e2a8" }))); }
    ib.build(R);
    const cg = new THREE.Group(); cb.build(cg, false); R.add(cg);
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
    const az = THREE.MathUtils.degToRad(s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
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
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    // ---- the ship ----
    const pose = shipPose(id, t), S = this.ship;
    S.g.position.set(pose.x, pose.heave, pose.z); S.g.rotation.set(pose.roll, pose.yaw, pose.pitch, "YZX");
    const ghost = id === 1 || id === 6 || id === 12;
    S.full.visible = id === 3 || id === 11; S.ghost.visible = ghost; S.furled.visible = id === 2;
    S.yawl.visible = id === 2 || id === 3 || (id === 11 && t < YAWL_LOWER0);
    S.lash.visible = id === 6 || id === 1;
    S.ladder.visible = id === 1;
    S.gangway.visible = id === 2 && t < SAIL_T - 0.4;
    S.g.visible = !indoor;
    this.dei.g.visible = id === 1 && !indoor;
    this.dei.g.position.y = 0.2 * Math.sin(t * 0.9);
    // Dei Gratia's boat alongside (shot 1)
    this.rowboat.visible = id === 1 && !indoor;
    const rp = toWorld(pose, ROWBOAT);
    this.rowboat.position.set(rp[0], 0.45 + 0.12 * Math.sin(1.3 * t + 0.5), rp[2]); this.rowboat.rotation.set(0.04 * Math.sin(1.1 * t), 0.05, 0.03 * Math.sin(0.9 * t));
    // the yawl at sea: lowered in shot 11 then rowing away; a speck in shot 12
    const ya = yawlAt(id, t);
    this.yawlSea.visible = !indoor && !!ya;
    if (ya) { this.yawlSea.position.set(...ya.p); this.yawlSea.rotation.set(...ya.rot); }
    // New York wharf
    this.dock.visible = id === 2;
    const [ddx, ddz] = dockShift(t); this.dock.position.set(ddx, 0, ddz);
    // ---- interiors ----
    this.dishes.forEach((d, i) => { d.visible = !dishGone(id, t, i); });
    this.clothes.forEach((m, i) => { m.rotation.z = 0.06 * Math.sin(1.1 * t + i * 1.3); m.rotation.x = 0.04 * Math.sin(0.8 * t + i); });
    const hw = holdWater(id, t);
    this.holdWaterM.visible = !!hw;
    if (hw) { this.holdWaterM.position.y = hw.y; this.holdWaterM.rotation.set(hw.tiltZ, 0, hw.tilt); if (this.hwTex) this.hwTex.offset.set(0.05 * t, 0.02 * Math.sin(t)); }
    this.sea.visible = !indoor;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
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
    void clamp01; void hh; void La; void wt; void facadeHD; void rng; void STERN; void BOW;
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.12 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  vec4 mk2 = texture2D(wNearTex, vWP.xz / 13.0 - vec2(0.2 * wTime, 0.31 * wTime) + 0.5);
  mk = max(mk, mk2 * (1.0 - smoothstep(20.0, 60.0, wd)));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export { clamp01, hh };
