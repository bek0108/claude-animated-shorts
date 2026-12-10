// Tyres and early motor cars, built from primitives (no kit models, no brands): a tyre with a moulded tread, wooden-
// spoke and wire wheels, a 1900 voiturette (high wheels, open tufted bench, brass lamps, a little bonnet) and a 1920s
// tourer-saloon (long bonnet, chrome radiator, sweeping wings into running boards, closed cabin, spare wheel).
// Car convention: forward = +x, ground at y = 0, axles along z. wheels[] spin about their local z.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "./build";
import { ctex } from "./paint";

/** a tyre's rubber: tread blocks on the crown (v ~ 0.5 of the torus tube), plain sidewalls; worn = 0..1 smooths it */
export const treadTex = (worn = 0) => ctex(`tread${worn.toFixed(2)}`, 1024, 128, (g) => {
  // the crown is the canvas middle row (the texture is offset by half so it lands on the torus' outer equator):
  // chunky tread blocks with deep black grooves; worn smooths them into a pale, shiny bald band
  g.fillStyle = "#3a3a42"; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#4c4c55"; g.fillRect(0, 34, 1024, 60);
  const depth = 1 - worn;
  for (let x = 0; x < 1024; x += 24) {
    g.fillStyle = `rgba(6,6,8,${(0.95 * depth).toFixed(2)})`;
    g.fillRect(x, 40, 9, 48);                          // the cross grooves
    g.fillRect(x + 12, 34, 7, 14); g.fillRect(x + 12, 80, 7, 14);
  }
  g.fillStyle = `rgba(6,6,8,${(0.9 * depth).toFixed(2)})`; g.fillRect(0, 61, 1024, 6); // the centre rib groove
  if (worn > 0.05) { g.fillStyle = `rgba(150,146,140,${(0.75 * worn).toFixed(2)})`; g.fillRect(0, 38, 1024, 52); g.fillStyle = `rgba(230,226,220,${(0.35 * worn).toFixed(2)})`; g.fillRect(0, 56, 1024, 10); }
});
const rubber = (worn = 0) => lam(`rubber${worn.toFixed(2)}`, () => ({ map: (() => { const t = treadTex(worn); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.offset.y = 0.5; t.repeat.x = 2; return t; })(), color: "#ffffff" }));
export const rubberMat = rubber;

/** a tyre lying in the XY plane (axis z): outer radius R, section width w, slightly squared section */
export const tyreGeo = (R = 0.36, w = 0.2, seg = 36) => {
  const r = w / 2, g = new THREE.TorusGeometry(R - r, r, 12, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setZ(i, z * 1.25); }
  g.computeVertexNormals();
  return g;
};

const brass = () => lam("brass", () => ({ color: "#d8a84a" }));
const chrome = () => lam("chrome", () => ({ color: "#dfe3e8" }));
const black = () => lam("carBlack", () => ({ color: "#202024" }));
const glass = () => lam("carGlass", () => ({ color: "#3a4a60" }));

export type Wheel = { g: THREE.Group; tyre: THREE.Mesh; r: number };
/** a wheel (axis z): tyre + rim + spokes. kind: "wood" (12 varnished spokes) or "wire" (many thin spokes) or "disc" */
export const wheel = (R: number, w: number, kind: "wood" | "wire" | "disc", hub = "#c8a060", worn = 0): Wheel => {
  const g = new THREE.Group(), b = new Batch();
  const tyre = new THREE.Mesh(tyreGeo(R, w), rubber(worn)); tyre.castShadow = true; g.add(tyre);
  const rimR = R - w * 0.95;
  b.add(new THREE.TorusGeometry(rimR, 0.022, 6, 32), kind === "wood" ? lam("felloe", () => ({ color: "#9a6a3a" })) : chrome());
  if (kind === "disc") b.add(new THREE.CylinderGeometry(rimR, rimR, 0.04, 28).rotateX(Math.PI / 2), lam("discCol" + hub, () => ({ color: hub })));
  else {
    const n = kind === "wood" ? 12 : 32, th = kind === "wood" ? 0.028 : 0.006;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, z = kind === "wire" ? (k % 2 ? 0.03 : -0.03) : 0;
      const sp = new THREE.CylinderGeometry(th, th * (kind === "wood" ? 1.4 : 1), rimR, 6);
      sp.translate(0, rimR / 2, z); sp.rotateZ(a);
      b.add(sp, kind === "wood" ? lam("spoke", () => ({ color: "#b88450" })) : chrome());
    }
  }
  b.add(new THREE.CylinderGeometry(R * 0.16, R * 0.18, w * 0.9, 16).rotateX(Math.PI / 2), lam("hub" + hub, () => ({ color: hub })));
  b.add(new THREE.CylinderGeometry(R * 0.07, R * 0.07, w * 1.1, 10).rotateX(Math.PI / 2), brass());
  b.build(g);
  return { g, tyre, r: R };
};

export type Car = { root: THREE.Group; wheels: Wheel[]; body: THREE.Group; len: number; seatY: number; seatX: number };

/** a 1900 voiturette, painted `col` (body) with `trim` (chassis and wings) */
export const buildCar1900 = (col = "#7a1f22", trim = "#1e1e22"): Car => {
  const root = new THREE.Group(), body = new THREE.Group(), b = new Batch();
  const paint = lam("paint" + col, () => ({ color: col })), dark = lam("paint" + trim, () => ({ color: trim }));
  const leather = lam("leatherRed", () => ({ color: "#8a2a1e" })), wood = lam("dashWood", () => ({ color: "#8a5a32" }));
  // chassis rails and floor
  for (const z of [-0.5, 0.5]) b.add(boxGeo(V(-1.0, 0.42, z - 0.04), V(1.05, 0.5, z + 0.04)), dark);
  b.add(boxGeo(V(-0.95, 0.5, -0.55), V(0.6, 0.56, 0.55)), wood);
  // the tonneau body: a deep tub behind, the bench in front of it
  b.add(boxGeo(V(-1.0, 0.56, -0.55), V(-0.35, 1.05, 0.55)), paint);
  b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.49, 18, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(0.5, 1, 1).translate(-1.0, 0.805, 0), paint);
  b.add(boxGeo(V(-0.35, 0.56, -0.55), V(0.25, 0.78, 0.55)), paint);
  // tufted bench + backrest
  b.add(boxGeo(V(-0.3, 0.78, -0.5), V(0.15, 0.9, 0.5)), leather);
  b.add(boxGeo(V(-0.4, 0.88, -0.52), V(-0.28, 1.3, 0.52)), leather);
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 1.04, 10).rotateX(Math.PI / 2).translate(-0.34, 1.3, 0), leather);
  for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(0.014, 6, 4).translate(-0.275, 1.0 + (k % 2) * 0.15, -0.3 + k * 0.2), lam("button", () => ({ color: "#4a1810" })));
  // dashboard board, bonnet (with louvres) and the brass radiator front
  b.add(boxGeo(V(0.25, 0.56, -0.5), V(0.3, 1.05, 0.5)), wood);
  b.add(boxGeo(V(0.3, 0.56, -0.38), V(0.95, 0.95, 0.38)), paint);
  for (let k = 0; k < 5; k++) for (const z of [-0.385, 0.385]) b.add(boxGeo(V(0.45 + k * 0.09, 0.7, z - 0.005), V(0.49 + k * 0.09, 0.86, z + 0.005)), dark);
  b.add(boxGeo(V(0.95, 0.54, -0.4), V(1.02, 0.98, 0.4)), brass());
  for (let k = 0; k < 7; k++) b.add(boxGeo(V(1.02, 0.6, -0.34 + k * 0.11), V(1.03, 0.92, -0.31 + k * 0.11)), dark);
  // steering column + wheel, a brass bulb horn, carriage lamps
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8).rotateZ(-0.6).translate(0.1, 1.0, -0.22), dark);
  const sw = new THREE.TorusGeometry(0.17, 0.016, 6, 24).rotateY(Math.PI / 2).rotateZ(-0.6); sw.translate(-0.05, 1.22, -0.22); b.add(sw, dark);
  b.add(new THREE.CylinderGeometry(0.01, 0.05, 0.35, 10).rotateZ(Math.PI / 2).translate(0.48, 1.12, 0.36), brass());
  b.add(new THREE.SphereGeometry(0.05, 10, 8).translate(0.3, 1.12, 0.36), black());
  for (const z of [-0.56, 0.56]) { b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12).translate(0.3, 1.0, z), brass()); b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12).rotateZ(Math.PI / 2).translate(0.385, 1.0, z), lam("lampGlass", () => ({ color: "#fff2c0", emissive: "#5a4a20" }))); }
  // wings over each wheel (thin arcs)
  for (const [x, R] of [[0.78, 0.38], [-0.78, 0.45]] as const) for (const z of [-0.66, 0.66]) {
    b.add(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.14, 18, 1, true, -Math.PI / 2 - 1.1, 2.2).rotateX(Math.PI / 2).translate(x, R, z), dark);
  }
  b.build(body); root.add(body);
  const wheels: Wheel[] = [];
  for (const [x, R] of [[0.78, 0.38], [-0.78, 0.45]] as const) for (const z of [-0.66, 0.66]) {
    const w = wheel(R, 0.1, "wood", "#c8a060"); w.g.position.set(x, R, z); root.add(w.g); wheels.push(w);
  }
  return { root, wheels, body, len: 2.2, seatY: 0.9, seatX: -0.08 };
};

/** a 1920s saloon, painted `col`, black wings and running boards, chrome radiator and lamps, disc wheels */
export const buildCar1920 = (col = "#2f4a6e", disc = "#d8c8a0"): Car => {
  const root = new THREE.Group(), body = new THREE.Group(), b = new Batch();
  const paint = lam("paint" + col, () => ({ color: col })), wing = black();
  // chassis, running boards
  b.add(boxGeo(V(-1.9, 0.36, -0.62), V(1.9, 0.5, 0.62)), wing);
  for (const z of [-0.86, 0.86]) b.add(boxGeo(V(-1.05, 0.34, z - 0.16), V(0.95, 0.38, z + 0.16)), wing);
  // bonnet (rounded top), scuttle, the cabin with its windows and roof, the boot
  b.add(boxGeo(V(0.75, 0.5, -0.46), V(2.0, 1.02, 0.46)), paint);
  b.add(new THREE.CylinderGeometry(0.46, 0.46, 1.25, 20, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(1.375, 1.02, 0), paint);
  for (let k = 0; k < 6; k++) for (const z of [-0.465, 0.465]) b.add(boxGeo(V(1.2 + k * 0.1, 0.66, z - 0.005), V(1.24 + k * 0.1, 0.92, z + 0.005)), wing);
  b.add(boxGeo(V(-1.6, 0.5, -0.66), V(0.75, 1.15, 0.66)), paint);
  b.add(boxGeo(V(-1.55, 1.15, -0.64), V(0.55, 1.75, 0.64)), paint);
  b.add(boxGeo(V(-1.62, 1.75, -0.68), V(0.6, 1.83, 0.68)), lam("roofBlack", () => ({ color: "#1a1a1e" })));
  for (const z of [-0.645, 0.645]) for (const [x0, x1] of [[-1.4, -0.55], [-0.45, 0.4]]) b.add(boxGeo(V(x0, 1.22, z - 0.01), V(x1, 1.68, z + 0.01)), glass());
  b.add(boxGeo(V(0.555, 1.2, -0.58), V(0.565, 1.7, 0.58)), glass());
  b.add(boxGeo(V(-1.95, 0.55, -0.55), V(-1.6, 1.05, 0.55)), paint);
  // radiator shell + grille, headlamps on a bar, bumpers, a spare wheel on the back
  b.add(boxGeo(V(2.0, 0.48, -0.42), V(2.1, 1.12, 0.42)), chrome());
  b.add(boxGeo(V(2.1, 0.56, -0.34), V(2.11, 1.04, 0.34)), lam("grille", () => ({ color: "#3a3a40" })));
  for (let k = 0; k < 9; k++) b.add(boxGeo(V(2.11, 0.58, -0.32 + k * 0.08), V(2.12, 1.02, -0.3 + k * 0.08)), chrome());
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8).rotateX(Math.PI / 2).translate(2.18, 0.9, 0), chrome());
  for (const z of [-0.55, 0.55]) {
    b.add(new THREE.SphereGeometry(0.15, 16, 10).scale(0.75, 1, 1).translate(2.22, 0.98, z), chrome());
    b.add(new THREE.CircleGeometry(0.12, 16).rotateY(Math.PI / 2).translate(2.335, 0.98, z), lam("headGlass", () => ({ color: "#fff6d8", emissive: "#4a4020" })));
  }
  for (const x of [2.3, -2.08]) b.add(boxGeo(V(x - 0.04, 0.36, -0.75), V(x + 0.04, 0.46, 0.75)), chrome());
  // wings: front ones sweep from above the wheel down to the running board; rear ones are arcs
  for (const z of [-0.8, 0.8]) {
    b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 18, 1, true, -Math.PI / 2 - 1.4, 2.6).rotateX(Math.PI / 2).translate(1.45, 0.4, z), wing);
    b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 18, 1, true, -Math.PI / 2 - 1.3, 2.6).rotateX(Math.PI / 2).translate(-1.45, 0.4, z), wing);
  }
  b.add(new THREE.TorusGeometry(0.3, 0.1, 8, 24).rotateY(Math.PI / 2).translate(-2.05, 0.85, 0), black());
  // door handles, a windscreen frame
  for (const z of [-0.67, 0.67]) for (const x of [-0.6, 0.3]) b.add(boxGeo(V(x, 1.05, z - 0.01), V(x + 0.1, 1.08, z + 0.01)), chrome());
  b.build(body); root.add(body);
  const wheels: Wheel[] = [];
  for (const x of [1.45, -1.45]) for (const z of [-0.74, 0.74]) { const w = wheel(0.4, 0.16, "disc", disc); w.g.position.set(x, 0.4, z); root.add(w.g); wheels.push(w); }
  return { root, wheels, body, len: 4.4, seatY: 1.0, seatX: -0.2 };
};

/** pose a car: position (x, z on the ground), heading (radians, 0 = +x), distance travelled (spins the wheels) */
export const driveCar = (c: Car, x: number, z: number, heading: number, dist: number, y = 0, bob = 0) => {
  c.root.position.set(x, y, z); c.root.rotation.set(0, heading, 0); c.root.visible = true;
  for (const w of c.wheels) w.g.rotation.z = -dist / w.r;
  c.body.position.y = bob;
};
