// The whole place as one three.js scene, every set far from the others. Indoors (x >= 3000): a modern cabin and a 1950s
// cabin (each a sidewall with its window, seats, bins/racks, the sky outside the window), the Farnborough hangar with the
// water tank, the crane and the walkway, and the skin-panel studio (dry, and underwater). Outdoors: the 1952 airfield,
// the sky above a carpet of cloud, the stormy sky over the sea.
// Aircraft (aircraft.ts) are real shapes: the Comet (four of them: taking off, cruising, breaking up, in the tank), a
// piston airliner and three modern twinjets.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, setSight, quad } from "./build";
import { ctex, cloudHD, grassHD, rep, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import { buildComet, buildProp, buildModern, Craft } from "./aircraft";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, segAt, hh, add, alias, CAB_NEW, CAB_OLD, WALL_Z, WIN_Y, HANGAR, TANK, PANEL, PANEL_W,
  AIRFIELD, SKY, STORM, takeoffAt, GEAR_T, COMET_V, PROP_V, T0, BREAK_T, LOWER_T0, LOWER_T1, FILL_T0, FILL_T1, PUMP_T0, RIP_T, pumpPulse, PUFF_T0,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const concreteTex = (key = "concrete6", base = "#b9b8b2") => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,118,112" : "220,218,210"},${(0.04 + r() * 0.06).toFixed(3)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 160, 30 + r() * 120, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,88,84,${(0.1 + r() * 0.2).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5 + r() * 2, 1.5 + r() * 2); }
  g.fillStyle = "rgba(60,58,56,0.6)"; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 0, 3, 1024);
});
const ribWallTex = (key: string, base: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, 0, 6, 512); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 8, 0, 4, 512); }
});
/** the runway: concrete slabs, a centre line of dashes, edge lines, tyre marks (one 60 m length per tile) */
const runwayTex = () => ctex("runway", 1024, 512, (g, r) => {
  g.fillStyle = "#a9a8a2"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "80,78,74" : "200,198,190"},${(0.08 + r() * 0.12).toFixed(2)})`; g.fillRect(r() * 1024, r() * 512, 2 + r() * 6, 2 + r() * 3); }
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = "rgba(60,58,54,0.5)"; g.fillRect(x, 0, 3, 512); }
  g.fillStyle = "rgba(60,58,54,0.4)"; g.fillRect(0, 128, 1024, 3); g.fillRect(0, 384, 1024, 3);
  g.fillStyle = "#f2f0ea"; for (let x = 0; x < 1024; x += 256) g.fillRect(x + 40, 248, 150, 16);
  g.fillRect(0, 24, 1024, 10); g.fillRect(0, 478, 1024, 10);
  g.fillStyle = "rgba(40,40,40,0.18)"; for (let k = 0; k < 6; k++) g.fillRect(0, 180 + k * 30 + r() * 10, 1024, 6);
});
/** a carpet of cumulus seen from above, tiling */
const cloudCarpetTex = (key: string, top: string, low: string, shade: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = low; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 30 + r() * 90;
    for (const [dx, dy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) {
      const gr = g.createRadialGradient(x + dx - rad * 0.3, y + dy - rad * 0.3, rad * 0.1, x + dx, y + dy, rad);
      gr.addColorStop(0, top); gr.addColorStop(0.7, top); gr.addColorStop(1, shade);
      g.fillStyle = gr; g.globalAlpha = 0.85; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, 7); g.fill(); g.globalAlpha = 1;
    }
  }
});
/** mown airfield grass: muted green, mowing stripes, clover and dry patches (one 20 m tile) */
const mownTex = () => ctex("mown", 1024, 1024, (g, r) => {
  g.fillStyle = "#6f8f4a"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 128) { g.fillStyle = (x / 128) % 2 ? "rgba(255,255,220,0.06)" : "rgba(20,40,10,0.06)"; g.fillRect(x, 0, 128, 1024); }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,140,80" : "60,90,40"},${(0.06 + r() * 0.1).toFixed(2)})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 80, 14 + r() * 50, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,70,25" : "140,160,90"},${(0.15 + r() * 0.25).toFixed(2)})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 3 + r() * 4); }
});
const seaTex = () => ctex("stormSea", 1024, 1024, (g, r) => {
  g.fillStyle = "#3a4c5c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(220,232,240,${(0.1 + r() * 0.3).toFixed(2)})`; g.lineWidth = 2; const x = r() * 1024, y = r() * 1024, w = 10 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke(); }
});
/** the outside of a cabin window: sky (deep blue overhead to pale at the horizon), cloud tops below; scrolls in x */
const outsideTex = (key: string, top: string, hor: string) => ctex(key, 2048, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(0.62, "#eef3f8"); gr.addColorStop(1, "#c8d4e2");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 160; i++) {
    const x = r() * 2048, y = 600 + r() * 420, rad = 30 + r() * 70;
    for (const dx of [0, 2048, -2048]) { const cg = g.createRadialGradient(x + dx - rad * 0.3, y - rad * 0.4, rad * 0.1, x + dx, y, rad); cg.addColorStop(0, "#ffffff"); cg.addColorStop(0.75, "#f2f6fa"); cg.addColorStop(1, "rgba(200,212,226,0)"); g.fillStyle = cg; g.beginPath(); g.arc(x + dx, y, rad, 0, 7); g.fill(); }
  }
});
/** cabin plastics/fabrics */
const fabricTex = (key: string, base: string, fleck: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { g.fillStyle = fleck; g.globalAlpha = 0.15 + r() * 0.25; g.fillRect(r() * 256, r() * 256, 2, 2); } g.globalAlpha = 1;
});
const veneerTex = () => ctex("veneer", 512, 512, (g, r) => {
  g.fillStyle = "#8a5a32"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(60,34,18,${(0.1 + r() * 0.2).toFixed(2)})`; g.lineWidth = 2 + r() * 3; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 40, 340, y + (r() - 0.5) * 40, 512, y); g.stroke(); }
});
/** aluminium skin with rivet rows and lap seams (1 m per 256 px) */
const skinPanelTex = () => ctex("skinPanel", 1024, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 1024, 1024); gr.addColorStop(0, "#d6dae0"); gr.addColorStop(0.5, "#c4c9d0"); gr.addColorStop(1, "#d2d6dc");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${(r() * 0.08).toFixed(3)})`; g.fillRect(0, r() * 1024, 1024, 1); }
  g.fillStyle = "rgba(70,74,82,0.55)"; for (const y of [0, 512]) g.fillRect(0, y, 1024, 4); for (const x of [0, 512]) g.fillRect(x, 0, 4, 1024);
  g.fillStyle = "#8c929a";
  for (const y of [14, 498, 526]) for (let x = 8; x < 1024; x += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
  for (const x of [14, 498, 526]) for (let y = 8; y < 1024; y += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
});
const blueprintTex = () => ctex("studioBack", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 460, 80, 512, 512, 760); gr.addColorStop(0, "#2a4a7a"); gr.addColorStop(1, "#0e1a30"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(160,200,255,0.12)"; g.lineWidth = 2; for (let k = 0; k <= 1024; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
});
const waterTex = () => ctex("tankWater", 512, 512, (g, r) => {
  g.fillStyle = "#3f7e8a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(200,240,240,${(0.12 + r() * 0.2).toFixed(2)})`; g.lineWidth = 3; const x = r() * 512, y = r() * 512, w = 20 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
});
const plateTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,40,40" : "220,220,220"},${(r() * 0.06).toFixed(3)})`; g.fillRect(r() * 512, r() * 512, 6 + r() * 30, 2); }
  g.fillStyle = "rgba(30,30,34,0.5)"; for (const v of [0, 256]) { g.fillRect(0, v, 512, 4); g.fillRect(v, 0, 4, 512); }
  g.fillStyle = "rgba(40,40,44,0.7)"; for (const v of [10, 246, 266, 502]) for (let k = 6; k < 512; k += 20) { g.beginPath(); g.arc(k, v, 3, 0, 7); g.fill(); g.beginPath(); g.arc(v, k, 3, 0, 7); g.fill(); }
});

// ---------------- geometry helpers ----------------
const rod = (a: V3, b: V3, r0: number, r1 = r0, seg = 8) => {
  const A = V(...a), Bv = V(...b), g = new THREE.CylinderGeometry(r1, r0, Math.max(1e-3, A.distanceTo(Bv)), seg, 1, true);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const bar = (a: V3, b: V3, w: number, d = w) => {
  const A = V(...a), Bv = V(...b), L = Math.max(1e-3, A.distanceTo(Bv)), g = new THREE.BoxGeometry(w, L, d);
  return g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()), V(1, 1, 1)));
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const wallZ = (x0: number, x1: number, y0: number, y1: number, z: number, u: number, v: number) => quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), u, v);
const wallX = (z0: number, z1: number, y0: number, y1: number, x: number, u: number, v: number, flip = false) =>
  flip ? quad(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), u, v) : quad(V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1), u, v);
const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });
/** a rounded rectangle path (centre 0,0) */
const rrShape = <T extends THREE.Path = THREE.Shape>(w: number, h: number, r: number, shape: T = new THREE.Shape() as unknown as T): T => {
  const x = -w / 2, y = -h / 2, rr = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + rr, y); shape.lineTo(x + w - rr, y); shape.absarc(x + w - rr, y + rr, rr, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + h - rr); shape.absarc(x + w - rr, y + h - rr, rr, 0, Math.PI / 2, false);
  shape.lineTo(x + rr, y + h); shape.absarc(x + rr, y + h - rr, rr, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + rr); shape.absarc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5, false);
  return shape;
};
/** a flat panel w x h with a rounded-rect hole (ww x wh, corner r) centred at (hx, hy) */
const panelWithHole = (w: number, h: number, ww: number, wh: number, r: number, hx = 0, hy = 0) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  const hole = rrShape(ww, wh, r, new THREE.Path()); s.holes.push(hole);
  const g = new THREE.ShapeGeometry(s, 24); g.translate(-hx, -hy, 0);
  const p = g.attributes.position, uv: number[] = []; for (let i = 0; i < p.count; i++) uv.push((p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
/** a window bezel: a rounded-rect ring (outer grown by m) extruded depth d toward +z */
const bezel = (ww: number, wh: number, r: number, m: number, d: number) => {
  const s = rrShape(ww + 2 * m, wh + 2 * m, r + m); s.holes.push(rrShape(ww, wh, r, new THREE.Path()));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 });
};

/** window shapes: modern (oval-ish rounded rectangle) and 1950s (squarish, small corner radius) */
export const WIN_NEW = { w: 0.27, h: 0.38, r: 0.12 }, WIN_OLD = { w: 0.42, h: 0.42, r: 0.035 };

// ---------------- the cabins ----------------
const cabin = (b: Batch, R: THREE.Object3D, c: V3, old: boolean, outside: THREE.MeshBasicMaterial) => {
  const [cx, , cz] = c, W = old ? WIN_OLD : WIN_NEW, wz = cz + WALL_Z;
  const wallM = old ? lam("oldWall", () => ({ color: "#ece2c8" })) : lam("newWall", () => ({ color: "#eceef0" }));
  // the sidewall (with the hole), floor, ceiling, the far wall behind the camera's sides
  const wall = new THREE.Mesh(panelWithHole(6, 2.4, W.w, W.h, W.r, 0, WIN_Y - 1.2), wallM); wall.position.set(cx, 1.2, wz); R.add(wall);
  b.add(quadUp(cx - 3, cx + 3, wz, cz + 3, 6, 4, 0), old ? lam("oldCarpet", () => ({ map: fabricTex("oldCarpet", "#7a2a2a", "#3a1010") })) : lam("newCarpet", () => ({ map: fabricTex("newCarpet", "#3a4a66", "#1a2236") })));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6).rotateX(Math.PI / 2).translate(cx, 2.35, wz + 1.8), new THREE.MeshBasicMaterial({ color: old ? new THREE.Color(0.84, 0.8, 0.7) : new THREE.Color(0.86, 0.88, 0.9) })); R.add(ceil);
  // the bezel round the window; the pulled-up shade inside it (modern)
  const bz = new THREE.Mesh(bezel(W.w, W.h, W.r, old ? 0.04 : 0.07, old ? 0.03 : 0.07), old ? lam("oldFrame", () => ({ color: "#b8a888" })) : lam("newBezel", () => ({ color: "#f4f5f6" })));
  bz.position.set(cx, WIN_Y, wz); R.add(bz);
  if (!old) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(W.w, 0.04), lam("shadeEdge", () => ({ color: "#c8ccd0" }))); sh.position.set(cx, WIN_Y + W.h / 2 - 0.03, wz + 0.035); R.add(sh); }
  // outside: the sky backdrop (scrolls) and the wing below the window
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), outside); sky.position.set(cx + 8, WIN_Y - 2, wz - 28); sky.layers.set(NOINK); R.add(sky);
  const wing = new THREE.Mesh(new THREE.PlaneGeometry(9, 3).rotateX(-Math.PI / 2 + 0.06).rotateY(0.35), old ? lam("oldWingOut", () => ({ color: "#c8ccd2" })) : lam("newWingOut", () => ({ color: "#d8dce2" }))); wing.position.set(cx + 3.6, WIN_Y - 1.5, wz - 3.5); R.add(wing);
  // dado / lower panel; bins (modern) or a luggage rack (old); reading lights
  if (old) {
    b.add(wallZ(cx - 3, cx + 3, 0, 0.75, wz + 0.005, 4, 1), lam("veneer", () => ({ map: veneerTex() })));
    for (const y of [1.95, 2.05]) b.add(rod([cx - 3, y, wz + 0.35], [cx + 3, y, wz + 0.35], 0.012), lam("brassRail", () => ({ color: "#c9a24a" })));
    for (let x = cx - 2.9; x < cx + 3; x += 0.15) b.add(rod([x, 1.95, wz + 0.05], [x, 1.95, wz + 0.35], 0.004), lam("rackNet", () => ({ color: "#8a7a5a" })));
    // curtains either side of the window, tied back
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.1, 0.9, 10).scale(1, 1, 0.45).translate(cx + s * 0.38, WIN_Y + 0.05, wz + 0.06), lam("curtain", () => ({ color: "#9a2a2e" })));
    b.add(rod([cx - 0.5, WIN_Y + 0.5, wz + 0.05], [cx + 0.5, WIN_Y + 0.5, wz + 0.05], 0.012), lam("brassRail", () => ({ color: "#c9a24a" })));
  } else {
    b.add(boxGeo(V(cx - 3, 1.78, wz), V(cx + 3, 2.2, wz + 0.5)), lam("binWhite", () => ({ color: "#f2f3f4" })));
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 6, 16, 1, false, 0, Math.PI / 2).rotateZ(Math.PI / 2).translate(cx, 1.98, wz + 0.5), lam("binWhite", () => ({ color: "#f2f3f4" })));
    b.add(boxGeo(V(cx - 3, 1.76, wz + 0.68), V(cx + 3, 1.78, wz + 0.72)), lam("binLine", () => ({ color: "#b8bec6" })));
    for (const x of [-0.6, 0.45, 1.5]) { const lm = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12).rotateX(Math.PI / 2), glowMat(1.6, 1.55, 1.4)); lm.position.set(cx + x, 1.765, wz + 0.45); lm.layers.set(NOINK); R.add(lm); }
    b.add(wallZ(cx - 3, cx + 3, 0, 0.32, wz + 0.006, 4, 1), lam("newDado", () => ({ color: "#b8bec6" })));
  }
  // seats: the window seat (passenger) and the rows in front/behind (seen from the side), armrests
  const fab = old ? lam("oldSeat", () => ({ map: fabricTex("oldSeat", "#8a2a2e", "#3a0a10") })) : lam("newSeat", () => ({ map: fabricTex("newSeat", "#2a3a5a", "#101828") }));
  const cover = old ? lam("antimac", () => ({ color: "#f4f0e6" })) : lam("headCover", () => ({ color: "#e8eaec" }));
  for (const sx of [-1.25, -0.25, 0.75, 1.75]) {
    const x = cx + sx;
    b.add(boxGeo(V(x - 0.62, 0.36, wz + 0.08), V(x - 0.1, 0.5, wz + 0.62)), fab);                    // seat pan
    b.add(boxGeo(V(x - 0.1, 0.42, wz + 0.08), V(x + 0.04, old ? 1.12 : 1.22, wz + 0.62)).rotateZ(0), fab); // back
    b.add(boxGeo(V(x - 0.115, old ? 0.98 : 1.06, wz + 0.15), V(x + 0.055, old ? 1.14 : 1.24, wz + 0.55)), cover);
    b.add(boxGeo(V(x - 0.6, 0.55, wz + 0.6), V(x - 0.1, 0.6, wz + 0.66)), old ? lam("oldArm", () => ({ color: "#6a4a32" })) : lam("newArm", () => ({ color: "#4a4e56" })));
    for (const lx of [-0.55, -0.15]) b.add(bar([x + lx, 0, wz + 0.5], [x + lx, 0.36, wz + 0.5], 0.03), lam("seatLeg", () => ({ color: "#5a5e66" })));
  }
};

// ---------------- the skin-panel studio ----------------
const skinPanel = (R: THREE.Object3D, c: V3, square: boolean) => {
  const g = new THREE.Group(), W = square ? { w: 0.9, h: 0.9, r: 0.03 } : { w: 0.78, h: 1.04, r: 0.36 };
  const pm = lam("skinPanel", () => ({ map: skinPanelTex() }));
  const p = new THREE.Mesh(panelWithHole(3.4, 3.4, W.w, W.h, W.r), pm); g.add(p);
  const fr = new THREE.Mesh(bezel(W.w, W.h, W.r, 0.08, 0.06), lam("winFrame", () => ({ color: "#9aa0a8" }))); fr.position.z = -0.02; g.add(fr);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(W.w, W.h, W.r), 20), lam("darkGlass", () => ({ color: "#26324a" }))); glass.position.z = -0.12; g.add(glass);
  g.position.set(...c); R.add(g);
  return g;
};

const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 150, el: 50 }, 2: { az: 150, el: 50 }, 3: { az: 130, el: 40 }, 4: { az: 140, el: 45 }, 5: { az: 120, el: 30 }, 6: { az: 150, el: 60 },
  7: { az: 150, el: 60 }, 8: { az: 140, el: 45 }, 9: { az: 160, el: 35 }, 10: { az: 160, el: 35 }, 11: { az: 135, el: 40 }, 12: { az: 150, el: 50 }, 13: { az: 150, el: 50 },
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
  private outNew: THREE.MeshBasicMaterial; private outOld: THREE.MeshBasicMaterial;
  private cometT!: Craft; private cometS!: Craft; private cometB!: Craft; private cometH!: Craft; private prop!: Craft; private fleet: Craft[] = [];
  private carpet: THREE.Mesh; private storm: THREE.Mesh;
  private water!: THREE.Mesh; private hook = new THREE.Group(); private bridge = new THREE.Group();
  private panelSq!: THREE.Group; private panelRd!: THREE.Group; private panelW!: THREE.Group;
  private veil: THREE.Mesh;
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
    const names: LightName[] = ["day", "golden", "night", "fire", "winter"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const ob = new Batch(), gb = new Batch();

    // ================= the cabins =================
    const mkOut = (key: string, top: string, hor: string) => { const tx = outsideTex(key, top, hor); tx.wrapS = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: tx, fog: false }); };
    this.outNew = mkOut("outNew", "#2f6fc8", "#a8c8ec"); this.outOld = mkOut("outOld", "#3a74c4", "#b0cbe8");
    cabin(ob, R, CAB_NEW, false, this.outNew); cabin(ob, R, CAB_OLD, true, this.outOld);

    // ================= the 1952 airfield =================
    {
      const [ax, , az] = AIRFIELD;
      gb.add(quadUp(ax - 1500, ax + 1500, az - 1500, az + 1500, 150, 150, 0), lam("airGrass", () => ({ map: mownTex() })));
      gb.add(quadUp(ax - 900, ax + 900, az - 22, az + 22, 30, 1, 0.03), lam("runway", () => ({ map: runwayTex() })));
      gb.add(quadUp(ax - 900, ax + 900, az - 60, az - 48, 60, 1, 0.025), lam("taxiway", () => ({ map: concreteTex("taxi", "#a4a29c") })));
      // the control tower (1950s: a brick block, a glazed cab, a balcony), hangars with curved roofs, a windsock, a fence
      const brick = lam("towerBrick", () => ({ color: "#b8a68a" })), glass = lam("towerGlass", () => ({ color: "#3a5070" })), white = lam("airWhite", () => ({ color: "#eeeeea" }));
      const tx = ax - 70, tz = az - 120;
      gb.add(boxGeo(V(tx - 8, 0, tz - 6), V(tx + 8, 9, tz + 6)), brick); gb.add(boxGeo(V(tx - 4, 9, tz - 4), V(tx + 4, 12.5, tz + 4)), brick);
      gb.add(boxGeo(V(tx - 4.3, 12.5, tz - 4.3), V(tx + 4.3, 15.2, tz + 4.3)), glass); gb.add(boxGeo(V(tx - 4.8, 15.2, tz - 4.8), V(tx + 4.8, 15.7, tz + 4.8)), white);
      gb.add(boxGeo(V(tx - 9, 9, tz - 7), V(tx + 9, 9.3, tz + 7)), white);
      for (let k = 0; k < 7; k++) gb.add(boxGeo(V(tx - 7.5 + k * 2.4, 3, tz + 6.01), V(tx - 6.3 + k * 2.4, 6.5, tz + 6.05)), glass);
      for (const hx of [ax + 40, ax + 110, ax - 160]) {
        const hz = az - 150;
        gb.add(new THREE.CylinderGeometry(16, 16, 50, 32, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.62, 1).translate(hx, 6, hz), lam("hangarRoof", () => ({ map: ribWallTex("hangarRoof", "#9aa0a6") })));
        gb.add(boxGeo(V(hx - 16, 0, hz - 25), V(hx + 16, 6, hz + 25)), lam("hangarWall", () => ({ map: ribWallTex("hangarWall", "#c8ccd0") })));
        gb.add(boxGeo(V(hx - 13, 0, hz + 25), V(hx + 13, 5.6, hz + 25.2)), lam("hangarDoor", () => ({ color: "#5a6068" })));
      }
      gb.add(rod([ax - 30, 0, az + 40], [ax - 30, 7, az + 40], 0.08), white);
      gb.add(new THREE.ConeGeometry(0.5, 2.6, 12, 1, true).rotateZ(Math.PI / 2).translate(ax - 31.3, 6.8, az + 40), lam("windsock", () => ({ color: "#f07a1b", side: THREE.DoubleSide })));
      for (let x = ax - 400; x < ax + 400; x += 3) gb.add(rod([x, 0, az + 70], [x, 1.4, az + 70], 0.03), lam("fence", () => ({ color: "#6a6e74" })));
      gb.add(boxGeo(V(ax - 400, 1.3, az + 69.97), V(ax + 400, 1.34, az + 70.03)), lam("fence", () => ({ color: "#6a6e74" })));
      for (let k = 0; k < 30; k++) { const x = ax - 600 + k * 40 + hh(k, 1) * 15, z = az - 260 - hh(k, 2) * 80; gb.add(rod([x, 0, z], [x, 4, z], 0.3, 0.2), lam("trunk", () => ({ color: "#5a4030" }))); gb.add(new THREE.SphereGeometry(4 + hh(k, 3) * 2, 12, 8).translate(x, 7, z), lam("treeLeaf", () => ({ color: "#5f9a4a" }))); }
      this.cometT = buildComet(); R.add(this.cometT.root);
    }

    // ================= the sky above the clouds =================
    this.carpet = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: (() => { const t = cloudCarpetTex("carpet", "#ffffff", "#c8d6e8", "#aebfd6"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); return t; })(), fog: true }));
    this.carpet.position.set(SKY[0], SKY[1] - 520, SKY[2]); this.carpet.layers.set(NOINK); R.add(this.carpet);
    this.cometS = buildComet(); this.cometS.gear.visible = false; R.add(this.cometS.root);
    this.prop = buildProp(); R.add(this.prop.root);
    for (const [k, col] of [["modernA", "#1f3f7a"], ["modernB", "#2a7a6a"], ["modernC", "#8a2a3a"]] as const) { const m = buildModern(k, col); m.gear.visible = false; R.add(m.root); this.fleet.push(m); }

    // ================= the stormy sky over the sea (1954) =================
    gb.add(quadUp(STORM[0] - 4000, STORM[0] + 4000, STORM[2] - 4000, STORM[2] + 4000, 200, 200, 0), lam("stormSea", () => ({ map: seaTex() })));
    this.storm = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: (() => { const t = cloudCarpetTex("stormDeck", "#8a929e", "#5a6270", "#6a7280"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); return t; })(), fog: true, side: THREE.DoubleSide }));
    this.storm.position.set(STORM[0], STORM[1] + 260, STORM[2]); this.storm.layers.set(NOINK); R.add(this.storm);
    this.cometB = buildComet(true); this.cometB.gear.visible = false; R.add(this.cometB.root);

    // ================= the hangar and the water tank =================
    {
      const [hx, , hz] = HANGAR;
      ob.add(quadUp(hx - 40, hx + 40, hz - 30, hz + 45, 13, 12, 0), lam("hangarFloor", () => ({ map: concreteTex() })));
      const wallM = lam("hangarIn", () => ({ map: ribWallTex("hangarIn", "#c4c8cc") }));
      ob.add(boxGeo(V(hx - 40, 0, hz - 31), V(hx + 40, 24, hz - 30)), wallM); ob.add(boxGeo(V(hx - 41, 0, hz - 31), V(hx - 40, 24, hz + 46)), wallM); ob.add(boxGeo(V(hx + 40, 0, hz - 31), V(hx + 41, 24, hz + 46)), wallM); ob.add(boxGeo(V(hx - 41, 0, hz + 45), V(hx + 41, 24, hz + 46)), wallM);
      // arched roof trusses
      const st = lam("truss", () => ({ color: "#6a7078" }));
      for (let x = hx - 36; x <= hx + 36; x += 8) for (let k = 0; k < 16; k++) {
        const a0 = (k / 16) * Math.PI, a1 = ((k + 1) / 16) * Math.PI, r0 = 37, r1 = 33;
        ob.add(bar([x, 14 + Math.sin(a0) * 9, hz + 7.5 - Math.cos(a0) * r0], [x, 14 + Math.sin(a1) * 9, hz + 7.5 - Math.cos(a1) * r0], 0.35), st);
        ob.add(bar([x, 14 + Math.sin(a0) * 8, hz + 7.5 - Math.cos(a0) * r1], [x, 14 + Math.sin(a1) * 8, hz + 7.5 - Math.cos(a1) * r1], 0.25), st);
      }
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(37, 37, 80, 32, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 9 / 37, 1).translate(hx, 14, hz + 7.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.72, 0.74), side: THREE.DoubleSide })); R.add(roof);
      for (let k = 0; k < 6; k++) { const lm = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16).rotateX(Math.PI / 2), glowMat(1.7, 1.7, 1.6)); lm.position.set(hx - 25 + k * 10, 18, hz + 4); lm.layers.set(NOINK); R.add(lm); }
      // the tank: riveted steel walls with slots where the wings pass, a walkway with a railing round the top
      const { len, wid, hgt } = TANK, plate = lam("tankPlate", () => ({ map: plateTex("tankPlate", "#5a6a74") })), x0 = hx - len / 2, x1 = hx + len / 2, z0 = hz - wid / 2, z1 = hz + wid / 2;
      const slot0 = hx - 6.6, slot1 = hx + 2.4; // the wing slots (x range), open from the top down to the wing
      for (const zz of [z0, z1]) {
        ob.add(boxGeo(V(x0, 0, zz - 0.15), V(slot0, hgt, zz + 0.15)), plate); ob.add(boxGeo(V(slot1, 0, zz - 0.15), V(x1, hgt, zz + 0.15)), plate);
        ob.add(boxGeo(V(slot0, 0, zz - 0.15), V(slot1, 2.4, zz + 0.15)), plate);
        ob.add(boxGeo(V(slot0, 2.4, zz - 0.3), V(slot1, 3.0, zz + 0.3)), lam("sealRubber", () => ({ color: "#2a2a2e" })));
      }
      for (const xx of [x0, x1]) ob.add(boxGeo(V(xx - 0.15, 0, z0), V(xx + 0.15, hgt, z1)), plate);
      for (let x = x0; x <= x1; x += 2.2) for (const zz of [z0 - 0.2, z1 + 0.2]) if (x < slot0 - 0.3 || x > slot1 + 0.3) ob.add(boxGeo(V(x - 0.12, 0, zz - 0.12), V(x + 0.12, hgt, zz + 0.12)), lam("tankRib", () => ({ color: "#4a5862" })));
      ob.add(boxGeo(V(x0 - 1.2, hgt, z1 + 0.15), V(x1 + 1.2, hgt + 0.12, z1 + 1.6)), lam("grating", () => ({ color: "#7a8088" })));
      for (let x = x0 - 1.2; x <= x1 + 1.2; x += 1.5) ob.add(rod([x, hgt, z1 + 1.55], [x, hgt + 1.05, z1 + 1.55], 0.03), lam("railY", () => ({ color: "#e8c21b" })));
      ob.add(rod([x0 - 1.2, hgt + 1.05, z1 + 1.55], [x1 + 1.2, hgt + 1.05, z1 + 1.55], 0.035), lam("railY", () => ({ color: "#e8c21b" })));
      for (let k = 0; k < 10; k++) ob.add(boxGeo(V(x1 + 1.3 + k * 0.32, k * 0.66, z1 + 0.2), V(x1 + 1.62 + k * 0.32, k * 0.66 + 0.06, z1 + 1.6)), lam("grating", () => ({ color: "#7a8088" })));
      // the water inside (rises), pipes and the pump with its control desk
      this.water = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.4, wid - 0.4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: (() => { const t = waterTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2); return t; })(), color: "#ffffff", transparent: true, opacity: 0.72, depthWrite: false }));
      this.water.position.set(hx, 0.3, hz); R.add(this.water);
      for (const y of [0.6, 1.0]) ob.add(rod([x1, y, z1 - 1], [x1 + 8, y, z1 - 1], 0.2), lam("pipeBlue", () => ({ color: "#2f5f9a" })));
      ob.add(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 20).rotateZ(Math.PI / 2).translate(x1 + 9, 1.0, z1 - 1), lam("pumpGreen", () => ({ color: "#3a6a4a" })));
      ob.add(boxGeo(V(x1 + 5, 0, z1 + 3), V(x1 + 8, 1.1, z1 + 4.2)), lam("deskGrey", () => ({ color: "#8a9098" })));
      ob.add(boxGeo(V(x1 + 5, 1.1, z1 + 3.0), V(x1 + 8, 1.9, z1 + 3.3)), lam("deskPanel", () => ({ color: "#4a5058" })));
      // the overhead crane: two rails on columns, the bridge (moves), the hoist with its cables (posed)
      for (const zz of [hz - 12, hz + 12]) { ob.add(boxGeo(V(hx - 30, 15.6, zz - 0.4), V(hx + 30, 16.4, zz + 0.4)), lam("craneYellow", () => ({ color: "#e8b81b" }))); for (const xx of [hx - 28, hx + 28]) ob.add(boxGeo(V(xx - 0.4, 0, zz - 0.4), V(xx + 0.4, 15.6, zz + 0.4)), lam("craneYellow", () => ({ color: "#e8b81b" }))); }
      const bb = new Batch(); bb.add(boxGeo(V(-0.7, -0.6, -12.4), V(0.7, 0.6, 12.4)), lam("craneYellow", () => ({ color: "#e8b81b" }))); bb.add(boxGeo(V(-1.0, -1.4, -1.0), V(1.0, -0.6, 1.0)), lam("hoistGrey", () => ({ color: "#5a6068" }))); bb.build(this.bridge); this.bridge.position.set(hx, 16, hz); R.add(this.bridge);
      R.add(this.hook);
      this.cometH = buildComet(); this.cometH.gear.visible = false; R.add(this.cometH.root);
    }

    // ================= the skin-panel studio (dry + underwater) =================
    {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: blueprintTex() })); back.position.set(PANEL[0], 0, PANEL[2] - 4); back.layers.set(NOINK); R.add(back);
      this.panelSq = skinPanel(R, PANEL, true); this.panelRd = skinPanel(R, add(PANEL, [0, 0, 0.001]), false);
      const wback = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 0.26, 0.32) })); wback.position.set(PANEL_W[0], 0, PANEL_W[2] - 5); wback.layers.set(NOINK); R.add(wback);
      this.panelW = skinPanel(R, PANEL_W, true);
    }

    // the underwater veil: a blue wash just in front of the lens in shot 7
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.32, 0.42), transparent: true, opacity: 0.38, depthTest: false, depthWrite: false, fog: false }));
    this.veil.renderOrder = 10; this.veil.layers.set(NOINK); R.add(this.veil);
    ob.build(R); gb.build(R);
    void rng; void rep;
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

  private poseCraft(c: Craft, x: number, y: number, z: number, pitch = 0, roll = 0, yaw = 0) {
    c.root.position.set(x, y, z); c.root.rotation.set(roll, yaw, pitch, "YXZ"); c.root.visible = true;
  }

  update(id0: number, f0: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const al = alias(id0), id = al.id, f = f0 + al.df;
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.03; cam.far = 9000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const indoor = c.pos[0] > 2500;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 110);
    if (!indoor) Rr = Math.max(Rr, 40);
    if (id === 6) Rr = 45;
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
    const aloft = id === 4 || id === 8 || id === 11;
    this.fog.near = indoor ? 60 : aloft ? 600 : Math.max(L.fogNear, dist * 0.6); this.fog.far = indoor ? 400 : aloft ? 6000 : Math.max(L.fogFar, dist * 1.8, 900);
    if (id === 7) { this.fog.color.setRGB(0.05, 0.2, 0.27); this.fog.near = 0.0; this.fog.far = 6.5; }
    if (id === 5) {
      this.fog.color.setRGB(0.2, 0.22, 0.27); this.fog.near = 80; this.fog.far = 900;
      ["#7d838c", "#777d86", "#70767f", "#686e77", "#60666f"].forEach((h, i) => untone(h, su["c" + i].value));
      this.hemi.intensity = L.hemiI * 0.75; this.sun.intensity = L.sunI * 0.45;
    }
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / 12) * Math.PI * 2 + 0.3 + (aloft ? t * 0.01 : 0), d = 2600 + (i % 3) * 200, w = 500 + (i % 4) * 120;
      m.position.set(cam.position.x + Math.cos(a) * d, cam.position.y + (aloft ? -300 : 160) + (i % 4) * 60, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !indoor && id !== 5;
    }

    // ---- the outside of the cabin windows scrolls past ----
    (this.outNew.map as THREE.Texture).offset.x = (t * 0.02) % 1; (this.outOld.map as THREE.Texture).offset.x = (t * 0.016) % 1;
    // ---- aircraft ----
    const all = [this.cometT, this.cometS, this.cometB, this.cometH, this.prop, ...this.fleet];
    all.forEach((cc) => (cc.root.visible = false));
    if (id === 3) {
      const p = takeoffAt(t);
      this.poseCraft(this.cometT, AIRFIELD[0] + p.x, 3.15 + p.h, AIRFIELD[2] - 4, p.pitch);
      this.cometT.gear.visible = t < GEAR_T + 0.6; this.cometT.gear.scale.y = 1 - smooth((t - GEAR_T) / 0.6) * 0.9;
    }
    if (id === 4) {
      const tt = t - T0(4);
      this.poseCraft(this.prop, SKY[0] - PROP_V * tt, SKY[1] - 8 + 0.3 * Math.sin(t * 0.9), SKY[2], 0, Math.sin(t * 0.7) * 0.01);
      this.prop.props.forEach((pp, i) => { pp.rotation.x = t * 41 + i; });
      this.poseCraft(this.cometS, SKY[0] + 52 - COMET_V * tt, SKY[1] + 6, SKY[2] - 14, 0.01, 0.0);
    }
    if (id === 5) {
      const b = smooth((t - BREAK_T) / 2.2), bb = Math.max(0, t - BREAK_T);
      this.poseCraft(this.cometB, STORM[0] - 4 - 4 * bb, STORM[1] - 6 * bb * bb, STORM[2], -0.05 - 0.4 * b, 0.1 * Math.sin(t * 2) + 0.5 * b);
      const rear = this.cometB.rear!, front = this.cometB.front!;
      rear.position.set(17.2 + 3.5 * bb, -2.2 * bb * bb, 1.2 * bb); rear.rotation.set(0.6 * bb, 0.3 * bb, 0.9 * bb * bb);
      front.rotation.set(0, 0, -0.15 * bb);
    }
    if (id === 6) {
      const lw = smooth((t - LOWER_T0) / (LOWER_T1 - LOWER_T0)), y = 13.5 - (13.5 - TANK.axisY) * lw;
      this.poseCraft(this.cometH, HANGAR[0] - 14.2, y, HANGAR[2], 0);
      this.cometH.body.scale.set(1, 1 + 0.012 * pumpPulse(t, PUMP_T0), 1 + 0.012 * pumpPulse(t, PUMP_T0));
      this.bridge.position.set(HANGAR[0], 16, HANGAR[2]);
      // the hoist cables to two slings round the fuselage
      this.hook.clear();
      if (lw < 0.999 || t < FILL_T0 + 0.6) {
        const cb = new Batch(), wire = lam("wire", () => ({ color: "#2a2a2e" }));
        for (const dx of [-6, 6]) { cb.add(rod([HANGAR[0] + dx * 0.25, 14.6, HANGAR[2]], [HANGAR[0] + dx, y + 1.5, HANGAR[2]], 0.04), wire); cb.add(new THREE.TorusGeometry(1.6, 0.06, 6, 24).rotateY(Math.PI / 2).translate(HANGAR[0] + dx, y, HANGAR[2]), lam("sling", () => ({ color: "#d8a21b" }))); }
        cb.build(this.hook, false);
      }
      const fill = smooth((t - FILL_T0) / (FILL_T1 - FILL_T0));
      this.water.position.y = 0.3 + (TANK.hgt - 0.5 - 0.3) * fill + 0.06 * pumpPulse(t, PUMP_T0) * fill;
      (this.water.material as THREE.MeshLambertMaterial).map!.offset.set((t * 0.05) % 1, (t * 0.03) % 1);
    }
    if (id === 8) {
      const tt = t - T0(8), pk = pumpPulse(t, PUFF_T0, 0.9);
      this.poseCraft(this.cometS, SKY[0] - COMET_V * tt, SKY[1], SKY[2], 0.0);
      this.cometS.body.scale.set(1, 1 + 0.06 * pk, 1 + 0.06 * pk);
    } else this.cometS.body.scale.set(1, 1, 1);
    if (id === 11) {
      const tt = t - T0(11), V0 = 40;
      [[0, 0, 0, 1.0], [-30, 14, -80, 1.0], [34, -9, -40, 1.0]].forEach(([dx, dy, dz, sc2], i) => { const m = this.fleet[i]; this.poseCraft(m, SKY[0] - V0 * tt - 6 + dx, SKY[1] + dy + Math.sin(t * 0.8 + i) * 0.6, SKY[2] + dz, 0, Math.sin(t * 0.6 + i) * 0.01); m.root.scale.setScalar(sc2); });
    }
    this.veil.visible = id === 7;
    if (id === 7) { this.veil.position.copy(cam.position).add(V(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(0.2)); this.veil.quaternion.copy(cam.quaternion); }
    this.panelSq.visible = id === 9; this.panelRd.visible = id === 10; this.panelW.visible = id === 7;
    void RIP_T; void clamp01;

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
    void hh; void CAB_OLD; void WALL_Z; void WIN_Y;
    return focus;
  }
}
export { clamp01, hh };
