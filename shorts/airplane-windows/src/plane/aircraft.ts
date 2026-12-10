// Three aircraft built as real shapes (metres, nose toward +x, up +y, left wing toward -z):
//  - the de Havilland Comet 1 (1952): slim lathe-turned fuselage with an ogive nose and an upswept tail cone, low swept
//    wing with its four jet engines BURIED in the wing roots (intakes in the leading edge, nozzles at the trailing edge),
//    swept fin, tailplane; squarish cabin windows and a blue cheatline painted onto the curved skin;
//  - a four-engine piston airliner of the same era (generic, DC-6-like): straight tapered wing, radial-engine nacelles,
//    spinning propellers;
//  - a modern twinjet (generic, A320-like): blunt nose, swept wing with winglets, two underwing turbofans, oval windows.
// No airline logos, no real registrations. Every part is smooth geometry (lathe, lofted airfoils), not boxes.
import * as THREE from "three";
import { Batch, lam } from "./build";
import { ctex } from "./paint";

type V2 = [number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- shape builders ----------------
/** a lathe-turned body along +x: profile [x, r][] from nose to tail; optional upsweep (y offset by x) */
export const bodyGeo = (prof: V2[], seg = 40, upsweep?: (x: number) => number) => {
  const pts = prof.map(([x, r]) => new THREE.Vector2(Math.max(r, 0.0005), x));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(-Math.PI / 2); // lathe axis y -> x; lathe radial x -> -y, z stays
  // three's rotateZ(-90) maps (x,y,z) -> (y,-x,z): the profile's y (our x) becomes +x
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    if (upsweep) p.setY(i, p.getY(i) + upsweep(x));
  }
  g.computeVertexNormals();
  return g;
};
/** NACA 4-digit-like symmetric thickness at chord fraction s (0..1) for thickness ratio t */
const naca = (s: number, t: number) => 5 * t * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1015 * s ** 4);
/** a lofted lifting surface: sections [{x (leading edge), y, z, c (chord), t (thickness ratio)}], spanning along the given axis.
 *  vertical = true makes the thickness go along z (a fin) instead of y. */
export const surfaceGeo = (secs: { x: number; y: number; z: number; c: number; t: number }[], vertical = false, N = 14) => {
  const ring: V2[] = [];
  for (let i = 0; i <= N; i++) { const s = (1 - Math.cos((i / N) * Math.PI)) / 2; ring.push([s, naca(s, 1)]); }
  const loop: V2[] = [...ring.map(([s, h]) => [s, h] as V2), ...ring.slice(1, -1).reverse().map(([s, h]) => [s, -h] as V2)];
  const M = loop.length, pos: number[] = [], idx: number[] = [], uv: number[] = [];
  secs.forEach((sc, j) => {
    for (let k = 0; k < M; k++) {
      const [s, h] = loop[k], th = h * sc.t * sc.c;
      const x = sc.x + s * sc.c; // leading edge at sc.x (toward the nose), chord toward the tail (+x)
      if (vertical) pos.push(x, sc.y, sc.z + th); else pos.push(x, sc.y + th, sc.z);
      uv.push(s, j / (secs.length - 1));
    }
  });
  for (let j = 0; j + 1 < secs.length; j++) for (let k = 0; k < M; k++) {
    const a = j * M + k, b = j * M + ((k + 1) % M), c = (j + 1) * M + ((k + 1) % M), d = (j + 1) * M + k;
    idx.push(a, b, c, a, c, d);
  }
  // tip cap (fan from the tip section's leading edge)
  const t0 = (secs.length - 1) * M; for (let k = 1; k + 1 < M; k++) idx.push(t0, t0 + k + 1, t0 + k);
  const r0 = 0; for (let k = 1; k + 1 < M; k++) idx.push(r0, r0 + k, r0 + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // make it double-sided-safe: the winding of mirrored halves differs, so materials use DoubleSide
  return g;
};
const mirrorZ = (g: THREE.BufferGeometry) => { const m = g.clone(); m.scale(1, 1, -1); const ix = m.index!.array as Uint16Array | Uint32Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } m.index!.needsUpdate = true; m.computeVertexNormals(); return m; };

// ---------------- liveries (painted on the lathe skin: u around, v along the length) ----------------
/** paint a fuselage skin. Canvas x = around (u), canvas y = along (nose at the bottom row since v=0 is the nose).
 *  up(u) = -sin(2 pi u) is the height on the body (+1 top, -1 bottom); the sides are u = 0 (+z) and u = 0.5 (-z). */
type Livery = { key: string; top: string; low: string; stripe: string; stripe2?: string; band: [number, number]; windows: { x: number; w: number; h: number; r: number }[]; winUp: [number, number];
  len: number; cockpit: [number, number]; doors?: number[]; tail?: string };
const skinTex = (L: Livery) => ctex("skin" + L.key, 2048, 2048, (g) => {
  const W = 2048, H = 2048, up = (u: number) => -Math.sin(2 * Math.PI * u), Y = (x: number) => H * (1 - x / L.len);
  // base: top colour above the line, low colour below, the stripe(s)
  for (let px = 0; px < W; px++) {
    const u = px / W, h = up(u);
    g.fillStyle = h > L.band[1] ? L.top : h < L.band[0] ? L.low : L.stripe;
    g.fillRect(px, 0, 1, H);
    if (L.stripe2 && h < L.band[0] && h > L.band[0] - 0.08) { g.fillStyle = L.stripe2; g.fillRect(px, 0, 1, H); }
  }
  // panel lines (frames every 0.5 m) and a lap line
  g.fillStyle = "rgba(0,0,0,0.07)"; for (let x = 0; x < L.len; x += 0.5) g.fillRect(0, Y(x), W, 2);
  // windows on both sides: centred at heights winUp, at stations x (metres)
  const sideU = [0.0, 0.5]; // +z side, -z side
  const angOf = (hgt: number, side: number) => { const a = Math.asin(Math.max(-1, Math.min(1, hgt))); return side === 0 ? (1 - a / (2 * Math.PI)) % 1 : 0.5 + a / (2 * Math.PI); };
  for (const side of [0, 1]) for (const w of L.windows) {
    const u0 = angOf(L.winUp[0], side), u1 = angOf(L.winUp[1], side), ua = Math.min(u0, u1), ub = Math.max(u0, u1);
    const xa = ua * W, xb = ub * W, ya = Y(w.x + w.w / 2), yb = Y(w.x - w.w / 2), rr = Math.min(w.r * (yb - ya), (xb - xa) / 2);
    for (const off of side === 0 && ua < 0.02 ? [0, W] : [0]) {
      g.fillStyle = "#3a4250"; g.beginPath(); g.roundRect(xa - off, ya, xb - xa, yb - ya, rr); g.fill();
      g.fillStyle = "rgba(160,200,230,0.35)"; g.beginPath(); g.roundRect(xa - off + (xb - xa) * 0.15, ya + (yb - ya) * 0.12, (xb - xa) * 0.3, (yb - ya) * 0.55, rr * 0.5); g.fill();
      g.strokeStyle = "#9aa2ac"; g.lineWidth = 3; g.beginPath(); g.roundRect(xa - off - 3, ya - 3, xb - xa + 6, yb - ya + 6, rr + 3); g.stroke();
    }
  }
  // doors: outlines just ahead of the first window and at the rear
  for (const dx of L.doors ?? []) for (const side of [0, 1]) {
    const u0 = angOf(-0.35, side), u1 = angOf(0.62, side), xa = Math.min(u0, u1) * W, xb = Math.max(u0, u1) * W;
    g.strokeStyle = "rgba(60,64,72,0.7)"; g.lineWidth = 4; g.beginPath(); g.roundRect(xa, Y(dx + 0.45), xb - xa, Y(dx - 0.45) - Y(dx + 0.45), 18); g.stroke();
  }
  // cockpit glazing near the nose: dark panes on the upper front
  const [c0, c1] = L.cockpit;
  for (const side of [0, 1]) {
    const ua = angOf(0.35, side), ub = angOf(0.78, side), xa = Math.min(ua, ub) * W, xb = Math.max(ua, ub) * W;
    g.fillStyle = "#2a3240"; g.beginPath(); g.moveTo(xa, Y(c1)); g.lineTo(xb, Y(c1 - 0.25)); g.lineTo(xb, Y(c0)); g.lineTo(xa, Y(c0 + 0.3)); g.closePath(); g.fill();
  }
  const um0 = 0.66 * W, um1 = 0.84 * W; g.fillStyle = "#2a3240"; g.beginPath(); g.moveTo(um0, Y(c1 - 0.05)); g.lineTo(um1, Y(c1 - 0.05)); g.lineTo(um1 - 30, Y(c0 + 0.25)); g.lineTo(um0 + 30, Y(c0 + 0.25)); g.closePath(); g.fill();
});

// ---------------- the Comet 1 ----------------
export type Craft = { root: THREE.Group; gear: THREE.Group; props: THREE.Object3D[]; body: THREE.Group; front?: THREE.Group; rear?: THREE.Group; len: number };
const COMET_LEN = 28.4, COMET_R = 1.52;
const cometProfile = (): V2[] => {
  const p: V2[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = (i / 80) * COMET_LEN;
    let r: number;
    if (x < 5.2) r = COMET_R * Math.pow(Math.sin((x / 5.2) * Math.PI / 2), 0.62);
    else if (x < 19.6) r = COMET_R;
    else r = COMET_R * Math.max(0.08, 1 - Math.pow((x - 19.6) / (COMET_LEN - 19.6), 1.35) * 0.93);
    p.push([x, r]);
  }
  return p;
};
export const cometSkin = (): Livery => ({
  key: "comet", top: "#f4f4f2", low: "#c9ced4", stripe: "#1f4f9a", band: [-0.12, 0.06], winUp: [0.1, 0.42], len: COMET_LEN, cockpit: [1.6, 3.1], doors: [5.6, 21.4],
  windows: Array.from({ length: 11 }, (_, k) => ({ x: 7.0 + k * 1.15, w: 0.52, h: 0.5, r: 0.12 })),
});
/** the Comet: split = build the fuselage as two groups (front up to station xs, rear after) for the break-up */
export const buildComet = (split = false): Craft => {
  const root = new THREE.Group(), body = new THREE.Group(), gear = new THREE.Group();
  const skin = lam("cometSkin", () => ({ map: skinTex(cometSkin()) }));
  const metal = lam("cometMetal", () => ({ color: "#d4d8dc", side: THREE.DoubleSide }));
  const dark = lam("intakeDark", () => ({ color: "#1e2026", side: THREE.DoubleSide }));
  const up = (x: number) => (x > 20 ? 0.034 * (x - 20) ** 1.6 : 0);
  const prof = cometProfile();
  const XS = 17.2;
  const mk = (a: number, b: number) => bodyGeo(prof.filter(([x]) => x >= a - 1e-6 && x <= b + 1e-6), 48, up);
  const fb = new Batch(), rb = new Batch();
  if (split) { fb.add(mk(0, XS), skin); rb.add(mk(XS, COMET_LEN), skin); } else fb.add(mk(0, COMET_LEN), skin);
  // the wing: root chord 7.6 m at the body side, tip 1.7 m, 35 m span, leading-edge sweep ~20 deg, slight dihedral; thick roots hold the engines
  const wingSecs = (side: number) => [
    { x: 9.3, y: -0.85, z: side * 0.0, c: 8.2, t: 0.14 }, { x: 9.6, y: -0.82, z: side * 1.4, c: 7.8, t: 0.15 },
    { x: 10.6, y: -0.72, z: side * 3.6, c: 6.6, t: 0.12 }, { x: 12.1, y: -0.55, z: side * 7.5, c: 4.6, t: 0.1 },
    { x: 14.2, y: -0.25, z: side * 13.0, c: 2.6, t: 0.09 }, { x: 15.9, y: -0.05, z: side * 17.5, c: 1.6, t: 0.08 },
  ];
  const wl = surfaceGeo(wingSecs(-1)), wr = mirrorZ(surfaceGeo(wingSecs(-1)));
  fb.add(wl, metal); fb.add(wr, metal);
  // engine intakes (two each side, oval, in the root leading edge) and the four jet nozzles at the trailing edge
  for (const s of [-1, 1]) for (const zz of [1.95, 3.0]) {
    const le = 9.6 + (zz - 1.4) * 0.46;
    fb.add(new THREE.CircleGeometry(0.42, 20).scale(1, 0.62, 1).rotateY(-Math.PI / 2).translate(le - 0.02, -0.76, s * zz), dark);
    fb.add(new THREE.CylinderGeometry(0.34, 0.38, 0.7, 18, 1, true).rotateZ(Math.PI / 2).translate(17.55, -0.8, s * zz), metal);
    fb.add(new THREE.CircleGeometry(0.33, 18).rotateY(Math.PI / 2).translate(17.9, -0.8, s * zz), dark);
  }
  // tail: swept fin + tailplane (on the rear group when split)
  const tb = split ? rb : fb;
  tb.add(surfaceGeo([{ x: 22.8, y: up(24) + 0.9, z: 0, c: 4.8, t: 0.1 }, { x: 25.0, y: up(26) + 3.4, z: 0, c: 2.8, t: 0.1 }, { x: 26.6, y: up(27) + 5.0, z: 0, c: 1.5, t: 0.09 }], true), metal);
  const tp = (side: number) => [{ x: 24.9, y: up(26) + 0.5, z: side * 0.4, c: 2.9, t: 0.09 }, { x: 26.0, y: up(26) + 0.85, z: side * 3.0, c: 2.0, t: 0.08 }, { x: 26.9, y: up(26) + 1.05, z: side * 5.1, c: 1.1, t: 0.08 }];
  tb.add(surfaceGeo(tp(-1)), metal); tb.add(mirrorZ(surfaceGeo(tp(-1))), metal);
  // landing gear: two four-wheel bogies under the wings, a twin nose wheel
  const gb = new Batch(), tyre = lam("tyre", () => ({ color: "#1c1c20" })), strut = lam("strut", () => ({ color: "#a8aeb6" }));
  for (const s of [-1, 1]) {
    gb.add(new THREE.CylinderGeometry(0.11, 0.11, 2.3, 10).translate(13.6, -1.95, s * 3.9), strut);
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.28, 0.28]) gb.add(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 18).rotateX(Math.PI / 2).translate(13.6 + dx, -3.1, s * 3.9 + dz), tyre);
    gb.add(new THREE.BoxGeometry(1.5, 0.14, 0.14).translate(13.6, -3.1, s * 3.9), strut);
  }
  gb.add(new THREE.CylinderGeometry(0.09, 0.09, 1.9, 10).translate(3.4, -2.0, 0), strut);
  for (const dz of [-0.2, 0.2]) gb.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16).rotateX(Math.PI / 2).translate(3.4, -3.0, dz), tyre);
  gb.build(gear);
  if (split) {
    const front = new THREE.Group(), rear = new THREE.Group();
    fb.build(front); rb.build(rear); body.add(front, rear);
    // the rear group pivots at the break station
    rear.position.set(XS, 0, 0); rear.children.forEach((c) => c.position.set(-XS, 0, 0));
    root.add(body, gear);
    return { root, gear, props: [], body, front, rear, len: COMET_LEN };
  }
  fb.build(body); root.add(body, gear);
  return { root, gear, props: [], body, len: COMET_LEN };
};

// ---------------- the piston airliner (generic, 1950s) ----------------
export const buildProp = (): Craft => {
  const root = new THREE.Group(), body = new THREE.Group(), gear = new THREE.Group(), props: THREE.Object3D[] = [];
  const LEN = 31.5, R = 1.6;
  const prof: V2[] = [];
  for (let i = 0; i <= 70; i++) { const x = (i / 70) * LEN; const r = x < 4.0 ? R * Math.pow(Math.sin((x / 4.0) * Math.PI / 2), 0.55) : x < 21 ? R : R * Math.max(0.1, 1 - Math.pow((x - 21) / (LEN - 21), 1.25) * 0.9); prof.push([x, r]); }
  const liv: Livery = { key: "prop", top: "#f2f2ef", low: "#c4c9cf", stripe: "#b8302a", band: [-0.1, 0.05], winUp: [0.12, 0.4], len: LEN, cockpit: [1.4, 2.7], doors: [24.5],
    windows: Array.from({ length: 13 }, (_, k) => ({ x: 6.2 + k * 1.2, w: 0.5, h: 0.46, r: 0.15 })) };
  const b = new Batch(), skin = lam("propSkin", () => ({ map: skinTex(liv) })), metal = lam("propMetal", () => ({ color: "#cfd3d8", side: THREE.DoubleSide }));
  const up = (x: number) => (x > 22 ? 0.02 * (x - 22) ** 1.5 : 0);
  b.add(bodyGeo(prof, 48, up), skin);
  const ws = (side: number) => [{ x: 11.0, y: -0.95, z: 0, c: 5.6, t: 0.16 }, { x: 11.2, y: -0.9, z: side * 2, c: 5.2, t: 0.15 }, { x: 12.0, y: -0.6, z: side * 10, c: 3.6, t: 0.12 }, { x: 12.6, y: -0.3, z: side * 17.8, c: 1.9, t: 0.1 }];
  b.add(surfaceGeo(ws(-1)), metal); b.add(mirrorZ(surfaceGeo(ws(-1))), metal);
  // four radial-engine nacelles on the leading edge, cowlings dark at the front, propellers (posed per frame)
  const cowl = lam("cowl", () => ({ color: "#3a3e46" }));
  for (const s of [-1, 1]) for (const zz of [4.6, 8.8]) {
    const le = 11.2 + (zz - 2) * 0.1, nx = le - 1.3, ny = -0.9 + zz * 0.035;
    b.add(bodyGeo([[0, 0.3], [0.3, 0.64], [1.0, 0.74], [2.6, 0.72], [4.6, 0.46], [5.8, 0.12]] as V2[], 24).translate(nx, ny, s * zz), metal);
    b.add(new THREE.CylinderGeometry(0.7, 0.66, 0.55, 24, 1, true).rotateZ(Math.PI / 2).translate(nx + 0.32, ny, s * zz), cowl);
    const pg = new THREE.Group(), pb = new Batch(), blade = lam("blade", () => ({ color: "#26282c" }));
    pb.add(new THREE.SphereGeometry(0.28, 16, 10).scale(1.4, 1, 1), lam("spinner", () => ({ color: "#d8dce0" })));
    for (let k = 0; k < 3; k++) pb.add(new THREE.BoxGeometry(0.06, 2.0, 0.22).translate(0, 1.0, 0).rotateX((k * Math.PI * 2) / 3), blade);
    pb.build(pg); pg.position.set(nx - 0.12, ny, s * zz); body.add(pg); props.push(pg);
  }
  b.add(surfaceGeo([{ x: 25.6, y: up(27) + 0.8, z: 0, c: 5.2, t: 0.11 }, { x: 26.8, y: up(29) + 3.6, z: 0, c: 3.4, t: 0.1 }, { x: 27.8, y: up(30) + 5.0, z: 0, c: 1.8, t: 0.1 }], true), metal);
  const tp = (side: number) => [{ x: 27.4, y: up(29) + 0.5, z: side * 0.4, c: 3.0, t: 0.1 }, { x: 28.2, y: up(29) + 0.55, z: side * 6.2, c: 1.6, t: 0.09 }];
  b.add(surfaceGeo(tp(-1)), metal); b.add(mirrorZ(surfaceGeo(tp(-1))), metal);
  b.build(body); root.add(body, gear);
  return { root, gear, props, body, len: LEN };
};

// ---------------- the modern twinjet (generic) ----------------
export const buildModern = (key = "modern", tailCol = "#1f3f7a"): Craft => {
  const root = new THREE.Group(), body = new THREE.Group(), gear = new THREE.Group();
  const LEN = 37.6, R = 1.98;
  const prof: V2[] = [];
  for (let i = 0; i <= 90; i++) { const x = (i / 90) * LEN; const r = x < 5.6 ? R * Math.pow(Math.sin((x / 5.6) * Math.PI / 2), 0.5) : x < 26 ? R : R * Math.max(0.1, 1 - Math.pow((x - 26) / (LEN - 26), 1.3) * 0.9); prof.push([x, r]); }
  const liv: Livery = { key, top: "#f8f8f6", low: "#f0f0ee", stripe: "#f8f8f6", stripe2: tailCol, band: [-0.42, -0.4], winUp: [0.12, 0.3], len: LEN, cockpit: [1.4, 2.9], doors: [4.4, 33.5],
    windows: Array.from({ length: 28 }, (_, k) => ({ x: 6.6 + k * 0.94, w: 0.27, h: 0.36, r: 0.5 })) };
  const b = new Batch(), skin = lam("skin" + key, () => ({ map: skinTex(liv) })), white = lam("modernWhite", () => ({ color: "#eef0f2", side: THREE.DoubleSide })), grey = lam("modernGrey", () => ({ color: "#b8bec6", side: THREE.DoubleSide }));
  const tailM = lam("tail" + key, () => ({ color: tailCol, side: THREE.DoubleSide }));
  const up = (x: number) => (x > 27 ? 0.03 * (x - 27) ** 1.55 : 0);
  b.add(bodyGeo(prof, 56, up), skin);
  // the wing: 25-27 deg sweep, dihedral, a belly fairing; sharklet winglets
  const ws = (side: number) => [{ x: 13.0, y: -1.2, z: 0, c: 7.4, t: 0.13 }, { x: 13.6, y: -1.15, z: side * 2, c: 6.6, t: 0.13 }, { x: 16.6, y: -0.7, z: side * 7.5, c: 3.8, t: 0.11 }, { x: 21.0, y: 0.05, z: side * 16.6, c: 1.6, t: 0.1 }];
  b.add(surfaceGeo(ws(-1)), grey); b.add(mirrorZ(surfaceGeo(ws(-1))), grey);
  for (const s of [-1, 1]) b.add(surfaceGeo([{ x: 21.0, y: 0.05, z: s * 16.6, c: 1.6, t: 0.08 }, { x: 21.5, y: 0.6, z: s * 16.9, c: 1.05, t: 0.08 }, { x: 22.2, y: 2.2, z: s * 17.1, c: 0.6, t: 0.07 }], true), tailM);
  b.add(new THREE.SphereGeometry(1, 24, 12).scale(5.2, 0.9, 2.1).translate(16.4, -1.75, 0), white);
  // turbofans under the wings: nacelle, fan face, pylon
  const fan = lam("fanFace", () => ({ color: "#2a2c32", side: THREE.DoubleSide })), cowl = lam("fanCowl", () => ({ color: "#f2f2f0", side: THREE.DoubleSide }));
  for (const s of [-1, 1]) {
    const nz = s * 5.75, nx = 12.7, ny = -2.25;
    b.add(bodyGeo([[0, 0.95], [0.3, 1.08], [1.4, 1.1], [3.2, 0.95], [4.2, 0.62], [4.8, 0.3]] as V2[], 28).translate(nx, ny, nz), cowl);
    b.add(new THREE.CircleGeometry(0.93, 28).rotateY(-Math.PI / 2).translate(nx + 0.05, ny, nz), fan);
    b.add(new THREE.ConeGeometry(0.3, 0.6, 18).rotateZ(Math.PI / 2).translate(nx + 0.2, ny, nz), lam("spinnerM", () => ({ color: "#c8ccd2" })));
    b.add(surfaceGeo([{ x: nx + 1.2, y: ny + 0.9, z: nz, c: 3.4, t: 0.12 }, { x: nx + 2.4, y: -0.95, z: nz, c: 3.0, t: 0.12 }], true), grey);
  }
  b.add(surfaceGeo([{ x: 30.4, y: up(32) + 1.4, z: 0, c: 5.8, t: 0.1 }, { x: 33.0, y: up(34) + 4.6, z: 0, c: 3.6, t: 0.1 }, { x: 34.8, y: up(35) + 6.6, z: 0, c: 2.0, t: 0.09 }], true), tailM);
  const tp = (side: number) => [{ x: 32.0, y: up(33) + 0.7, z: side * 0.5, c: 3.6, t: 0.09 }, { x: 33.8, y: up(34) + 1.1, z: side * 3.5, c: 2.4, t: 0.08 }, { x: 35.6, y: up(35) + 1.4, z: side * 6.2, c: 1.2, t: 0.08 }];
  b.add(surfaceGeo(tp(-1)), grey); b.add(mirrorZ(surfaceGeo(tp(-1))), grey);
  b.build(body); root.add(body, gear);
  void V;
  return { root, gear, props: [], body, len: LEN };
};
