// Cast and effects of "The Town Built to Burn", shot by shot: the decoy fires (hot flame cards + glow + smoke), falling
// bombs and blasts, tram sparks, the air-raid warden, Colonel Turner, the film-studio set builders, the bunker crew,
// and the dawn craters. Characters are lit camera-facing cards (cards.ts); effects are unlit.
import * as THREE from "three";
import { Pen, Outfit, Expr, FrontOpts, SKINS, fxBurst } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxFlame, fxSmoke, fxSpark, fxDrop, fxDust, fxBomb, fxCrater } from "./fx";
import {
  FPS, SHOTS, V3, La, Lb, wt, smooth, clamp01, hh, FIRES, POLES, BOILER, DOOR, HILL, CITY_Z, LONE_WINDOW, GLOW_T, fireAmt, poleOn,
  flareAt, DRIP_TS, bomberPos, BLASTS, BUNKER_HITS, TURNER_STUDIO, PLANE_STUDIO, FLAT_STUDIO, CREW_DOOR, STUDIO_X, FLAT_UP1,
} from "./story";

// ---------------- outfits (1940) ----------------
const TURNER: Outfit = { jacket: "#55657f", pants: "#4a5872", boots: "#1e1b22", hat: "cap", cap: "#2b3448", buttons: "#e8c45a",
  moustache: "#d8d0c0", skin: SKINS[0], build: "stout" };
const crew = (v: number): Outfit => ({ jacket: ["#7a7250", "#5d6a4a", "#6b5a44"][v % 3], pants: "#4a4a3e", boots: "#2a2024",
  hat: "helmet", cap: "#5c6340", skin: SKINS[(v + 1) % 4], moustache: v === 1 ? "#4a3426" : undefined });
const WARDEN: Outfit = { jacket: "#2e3446", pants: "#2a2e3a", boots: "#1a1820", hat: "helmet", cap: "#2a2a2e", skin: SKINS[2], moustache: "#3a2a20" };
const builder = (v: number): Outfit => ({ jacket: ["#4a6fa5", "#d8d0bc", "#6a7a5a"][v % 3], pants: "#3b3f52", boots: "#3a2a24", hat: "flatcap",
  cap: ["#5a5048", "#3b4a63", "#7a6a55"][v % 3], skin: SKINS[(v * 3) % 4] });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

// ---------------- effects ----------------
const glowOrange = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,170,80,1)"); gr.addColorStop(0.3, "rgba(255,110,40,0.45)"); gr.addColorStop(1, "rgba(255,80,20,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
const glowWhite = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,240,210,1)"); gr.addColorStop(0.35, "rgba(255,200,140,0.4)"); gr.addColorStop(1, "rgba(255,160,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
/** one fire: flame (hot cut-out), halo (additive), ground glow, smoke */
const fire = (out: Stage, cam: CamInfo, t: number, x: number, y: number, z: number, size: number, seed: number, smoke = true) => {
  if (size <= 0.03) return;
  const ph = q((t * 2.2 + hh(seed, 4)) % 1, 12), sd = seed % 3, w = 1.7 * size, h = 2.6 * size;
  out.fx.push({ key: `flame${ph}_${sd}`, cw: 400, ch: 600, draw: (p) => fxFlame(p, ph, sd), x, y: y + h * 0.48, z, w, h, glow: 2.4 });
  out.fx.push({ key: "glowO", cw: 256, ch: 256, draw: glowOrange, x, y: y + h * 0.4, z, w: 7 * size, h: 7 * size, glow: 0.5 + 0.12 * Math.sin(t * 9 + seed), additive: true });
  out.fx.push({ key: "glowO", cw: 256, ch: 256, draw: glowOrange, x, y: y + 0.05, z, w: 9 * size, h: 9 * size, glow: 0.45, additive: true, flat: true });
  if (smoke && cam.pos.distanceTo(new THREE.Vector3(x, y, z)) < 160) {
    for (let k = 0; k < 2; k++) {
      const u = (t * 0.16 + hh(seed, 7) + k * 0.5) % 1, s = (2.5 + 6 * u) * size;
      out.fx.push({ key: `smoke${(seed + k) % 4}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, (seed + k) % 4, 0.9), x: x + 2 * u, y: y + h + 1 + 9 * u * size, z, w: s, h: s, soft: true });
    }
  }
};
/** bombs falling onto blast points, blasts, and the fires they leave */
const blasts = (out: Stage, cam: CamInfo, id: number, t: number) => {
  (BLASTS[id] ?? []).forEach(([tb, x, z, s], i) => {
    const fall = 1.1, u = (t - (tb - fall)) / fall;
    if (u >= 0 && u < 1) {
      const y = 70 * (1 - u * u);
      out.fx.push({ key: "bomb", cw: 120, ch: 300, draw: fxBomb, x: x - 6 * (1 - u), y, z, w: 0.7, h: 1.75 });
    }
    const a = (t - tb) / 0.5;
    if (a >= 0 && a < 1) {
      const uu = q(a, 30);
      out.fx.push({ key: `burst${uu}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, uu, "#fff1a8", 12, 40, 240), x, y: 3 * s, z, w: 11 * s, h: 11 * s, glow: 2.6 });
      out.fx.push({ key: "glowW", cw: 256, ch: 256, draw: glowWhite, x, y: 4 * s, z, w: 36 * s, h: 36 * s, glow: 1.6 * (1 - a), additive: true });
    }
    if (t >= tb) fire(out, cam, t, x, 0, z, Math.min(1.5, 0.6 + (t - tb) * 1.5) * s, 100 + i);
  });
};
const decoyFires = (out: Stage, cam: CamInfo, id: number, t: number) =>
  FIRES.forEach(([x, , z], i) => fire(out, cam, t, x, 0.7, z, fireAmt(id, t, i) * (0.8 + 0.4 * hh(i, 9)), i));
const tramSparks = (out: Stage, id: number, t: number) => {
  POLES.forEach(({ p, kind }, i) => {
    if (kind !== "tram" || poleOn(id, t, i) <= 0) return;
    const per = 1.3 + hh(i, 3), u = ((t + hh(i, 4) * per) % per) / 0.25;
    if (u < 1) { const uu = q(u, 12); out.fx.push({ key: `spark${uu}`, cw: 300, ch: 300, draw: (pn) => fxSpark(pn, uu), x: p[0] + 6, y: 3.1, z: p[2], w: 1.4, h: 1.4, glow: 3 }); }
  });
};

// ---------------- shots ----------------
const warden = (cam: CamInfo, t: number, out: Stage) => {
  const x = 2.6, z = LONE_WINDOW[2] + 3.4, shout = t > GLOW_T - LEAD;
  out.places.push(person(cam, W(10, WARDEN, "warden"), x, 0, z, front, { mode: "stand", expr: shout ? "shock" : "stern", wave: shout ? q(Math.sin(t * 10), 20) : undefined, blink: lidAt(t, 10), look: -1 }, {}));
  blob(out, x, 0.01, z);
};
const studio = (cam: CamInfo, t: number, out: Stage) => {
  const [tx, , tz] = TURNER_STUDIO, walk = smooth((t - La(3)) / 1.6);
  const x = tx + 2.2 * (1 - walk), ph = q((t / 1.1) % 1, 60);
  const fo: FrontOpts = walk < 1 ? { mode: "stroll", phase: ph, expr: "smile", blink: lidAt(t, 20) } : { mode: "stand", expr: t > wt(3, "fake") - LEAD ? "grin" : "smile", blink: lidAt(t, 20), look: -1 };
  out.places.push(person(cam, W(20, TURNER, "turner"), x, 0, tz, front, fo, {}));
  blob(out, x, 0.01, tz, 1.1);
  // two builders hauling the factory front up (arms up while it rises), one painting the plywood fighter, one with a plank
  const hauling = t < FLAT_UP1 + 0.2;
  [[FLAT_STUDIO[0] + 4.5, 2.5], [FLAT_STUDIO[0] + 6.2, 3.4]].forEach(([x2, z2], i) => {
    out.places.push(person(cam, W(30 + i, builder(i), `b${i}`), x2, 0, z2, front, { mode: hauling ? "fall" : "stand", expr: hauling ? "pained" : "grin", tilt: hauling ? -12 : 0, blink: lidAt(t, 30 + i) }, {}));
    blob(out, x2, 0.01, z2);
  });
  const px = PLANE_STUDIO[0] - 1.6, pz = PLANE_STUDIO[2] + 2.6;
  out.places.push(person(cam, W(33, builder(2), "b2"), px, 0, pz, front, { mode: "stand", expr: "smile_closed", prop: ["brush", q(Math.sin(t * 11) * 0.5 + 0.5, 10)], blink: 0 }, {}));
  blob(out, px, 0.01, pz);
};
const layingCrew = (cam: CamInfo, t: number, out: Stage) => {
  [[6, 22], [-8, 26], [16, 14], [-18, 12]].forEach(([x, z], i) => {
    const dir = i % 2 ? 1 : -1, ph = q(((t * 0.9) / 1.2 + hh(i, 2)) % 1, 60), xx = x + dir * 0.8 * (t - La(4));
    const view = viewOf(cam, xx, z, dir, 0);
    out.places.push(person(cam, W(40 + i, crew(i), `c${i}`), xx, 0, z, view, { mode: "stroll", phase: ph, expr: "smile", blink: lidAt(t, 40 + i) },
      { mode: "march", phase: ph, expr: "smile", stomp: 0.5, stride: 0.8 * view.fs }));
  });
};
const boiler = (out: Stage, cam: CamInfo, t: number) => {
  const fl = flareAt(t);
  fire(out, cam, t, BOILER[0], 0.6, BOILER[2], 0.9 * (1 + 1.1 * fl), 7);
  if (fl > 0.2) out.fx.push({ key: "glowW", cw: 256, ch: 256, draw: glowWhite, x: BOILER[0], y: 3, z: BOILER[2], w: 16 * fl, h: 16 * fl, glow: 1.2 * fl, additive: true });
  DRIP_TS.forEach((td, i) => {
    const u = (t - (td - 0.32)) / 0.32;
    if (u >= 0 && u < 1) out.fx.push({ key: "drop", cw: 100, ch: 160, draw: fxDrop, x: BOILER[0] + 0.05 * (i % 2), y: 3.15 - 2.4 * u * u, z: BOILER[2], w: 0.16, h: 0.26 });
  });
};
const bunkerCrew = (cam: CamInfo, t: number, out: Stage) => {
  const hit = BUNKER_HITS.some((tb) => t >= tb - LEAD && t < tb + 0.9);
  const after = t > BUNKER_HITS[0] - LEAD;
  CREW_DOOR.forEach(([x, , z], i) => {
    const ex: Expr = !after ? (i === 1 ? "smile" : "neutral") : hit ? "shock" : "nervous";
    const jump = BUNKER_HITS.reduce((a, tb) => a + (t >= tb && t < tb + 0.2 ? 0.08 * Math.sin(((t - tb) / 0.2) * Math.PI) : 0), 0);
    out.places.push(person(cam, W(50 + i, crew(i), `c${i}`), x, jump, z, front, { mode: "stand", expr: ex, blink: after ? 0 : lidAt(t, 50 + i), look: after ? 1 : 0, headTilt: hit ? -5 : 0 }, {}));
    blob(out, x, 0.01, z);
  });
  for (const tb of BUNKER_HITS) {
    const u = (t - tb) / 1.2;
    if (u >= 0 && u < 1) {
      const uu = q(u, 20);
      out.fx.push({ key: `dust${uu}`, cw: 300, ch: 300, draw: (p) => fxDust(p, uu), x: DOOR[0] - 0.4, y: 1.4, z: DOOR[2], w: 2.6, h: 2.6, soft: true });
      out.fx.push({ key: "glowW", cw: 256, ch: 256, draw: glowWhite, x: DOOR[0] - 8, y: 3, z: DOOR[2] - 6, w: 30, h: 30, glow: 1.4 * (1 - u) ** 2, additive: true });
    }
  }
};
const dawn = (cam: CamInfo, t: number, out: Stage) => {
  for (const id of [1, 7, 8]) (BLASTS[id] ?? []).forEach(([, x, z, s], i) => {
    out.fx.push({ key: "crater", cw: 256, ch: 256, draw: fxCrater, x, y: 0.03, z, w: 4.5 * s, h: 4.5 * s, flat: true, rot: i });
    if (i % 2 === 0) for (let k = 0; k < 2; k++) {
      const u = (t * 0.1 + hh(i + id * 10, 7) + k * 0.5) % 1, sz = 3 + 7 * u;
      out.fx.push({ key: `smoke${(i + k) % 4}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, (i + k) % 4, 0.55), x: x + 3 * u, y: 1 + 14 * u, z, w: sz, h: sz, soft: true });
    }
  });
  const t0 = La(11);
  [[30.5, 23.5], [31.5, 28.8], [33.6, 21.0]].forEach(([x, z], i) => {
    out.places.push(person(cam, W(60 + i, crew(i), `c${i}`), x, 0, z, front, { mode: "stand", expr: i === 1 ? "grin" : "relief", blink: lidAt(t, 60 + i) }, {}));
    blob(out, x, 0.01, z);
  });
  const tx = 27.5, tz = 25.5;
  out.places.push(person(cam, W(20, TURNER, "turner"), tx, 0, tz, front, { mode: "stand", expr: t > t0 + 2 ? "smile_closed" : "smile", prop: "paper", blink: lidAt(t, 20) }, {}));
  blob(out, tx, 0.01, tz, 1.1);
};
const turnerHill = (cam: CamInfo, t: number, out: Stage) => {
  const [x, , z] = HILL;
  out.places.push(person(cam, W(20, TURNER, "turner"), x, 0, z, front, { mode: "stand", expr: t > wt(12, "destroyed") - LEAD ? "smile_closed" : "smile", blink: lidAt(t, 20), headTilt: 3 }, {}));
  blob(out, x, 0.01, z, 1.1);
};

/** everything with a face or a flame in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const sd = SHOTS[id - 1];
  setLight(sd.light);
  findSun(cam, SUN);
  switch (id) {
    case 1: decoyFires(out, cam, id, t); blasts(out, cam, id, t); tramSparks(out, id, t); break;
    case 2: if (t > SHOTS[1].a / FPS + 0.5) warden(cam, t, out); break;
    case 3: studio(cam, t, out); break;
    case 4: layingCrew(cam, t, out); tramSparks(out, id, t); break;
    case 5: decoyFires(out, cam, id, t); tramSparks(out, id, t); break;
    case 6: decoyFires(out, cam, id, t); boiler(out, cam, t); break;
    case 7: decoyFires(out, cam, id, t); blasts(out, cam, id, t); boiler(out, cam, t); break;
    case 8: decoyFires(out, cam, id, t); blasts(out, cam, id, t); break;
    case 9: bunkerCrew(cam, t, out); break;
    case 10: decoyFires(out, cam, id, t); break;
    case 11: dawn(cam, t, out); decoyFires(out, cam, id, t); break;
    case 12: turnerHill(cam, t, out); decoyFires(out, cam, id, t); blasts(out, cam, id, t); break;
  }
  void bomberPos; void clamp01; void Lb; void CITY_Z; void STUDIO_X;
  return out;
};
export { FPS };
