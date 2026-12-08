// The cast of the molasses short, shot by shot: 1919 Bostonians in winter coats, kids with sticks, a painter, lunching
// workers, a man with a newspaper, people stuck knee-deep, mourners with their hats off, an engineer with a stamp, a
// syrup vendor and one deadpan old Bostonian. Characters are lit camera-facing cards (cards.ts); effects are unlit.
import { Pen, Outfit, Expr, FrontOpts, SideOpts, SKINS, KID, fxBurst, fxCreak } from "./toon";
import { CamInfo, Stage, Who, person, blob, hh, q, lidAt, viewOf, LEAD, findSun, SUN, setLight } from "./cards";
import { fxDrip, fxThermo, fxRivet, fxBlueprint, fxPancakes, fxSyrup, fxBreath, fxGoo } from "./fx";
import {
  FPS, SHOTS, TB, V3, La, Lb, wt, smooth, clamp01, lin, Rf, rOf, molassesH, KIDS, LADDER_Z, THERMO, BENCH, ENGINEER, TABLE, STALL, CUSTOMER,
  STAMP_T, STEP_T, POPS, CUT4, TC, TR, MAN_AT, paintEdge, SWELL0, SWELL1, crest,
} from "./story";

/** brown splash crowns riding the leading edge of the wave (only where the lens can see them) */
const gooFx = (cam: CamInfo, t: number, s: number, out: Stage) => {
  const c = crest(s);
  if (c < 0.8 || s <= 0) return;
  const R = Rf(s), n = Math.max(24, Math.round((2 * Math.PI * R) / 3.2));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = TC[0] + (R - 2.2) * Math.sin(a), z = TC[2] + (R - 2.2) * Math.cos(a);
    const dx = x - cam.pos.x, dz = z - cam.pos.z, d = Math.hypot(dx, dz);
    if (d > 90 || d < 7 || z < -41 || hh(i, 6) < 0.3) continue;
    const y = molassesH(R - 2.6, s), sz = 1.6 + 0.55 * c, u = q((t * 0.9 + hh(i, 4)) % 1, 24), sd = Math.floor(hh(i, 5) * 4);
    out.fx.push({ key: `goo${u}_${sd}`, cw: 800, ch: 800, draw: (p) => fxGoo(p, u, sd), x, y: y + 0.3 * 1.5 * sz, z, w: sz * 1.5, h: sz * 1.5 });
  }
};

// ---------------- outfits (1919, January) ----------------
const COATS = ["#3b4a63", "#5a4636", "#4f5a3c", "#6b3b3b", "#3f5f66", "#4a3f5c", "#6a5a48"];
const man = (v: number, extra: Partial<Outfit> = {}): Outfit => ({
  jacket: COATS[v % 7], pants: "#34363f", boots: "#2a2024", skin: SKINS[v % 4],
  hat: v % 3 === 0 ? "bowler" : "flatcap", cap: ["#6d6458", "#4b4f5a", "#7a6a55"][v % 3],
  moustache: v % 4 === 1 ? "#4a3426" : undefined, ...extra,
});
const woman = (v: number): Outfit => ({
  jacket: ["#7a3b4a", "#3d5a7a", "#5d6a3a", "#8a5a3a"][v % 4], pants: "#3b3f52", boots: "#3a2a24", skin: SKINS[(v + 1) % 4],
  hat: "hair", hair: ["#5a3b2a", "#2a2024", "#8a5a34"][v % 3], dress: ["#4a4560", "#6a4a3a", "#3a5a5a"][v % 3],
});
const kid = (v: number): Outfit => ({ ...KID, jacket: ["#c4562f", "#3f6fb5", "#6a8a3a"][v % 3], pants: "#4a4a5a", boots: "#3a2a24",
  hat: "flatcap", cap: ["#5a5048", "#3b4a63", "#8a3b3b"][v % 3], skin: SKINS[(v * 2) % 4] });
const PAINTER: Outfit = { jacket: "#e6dfcf", pants: "#d8d0bc", boots: "#4a3426", hat: "cap", cap: "#f1ece0", skin: SKINS[1] };
const WORKER = (v: number): Outfit => ({ jacket: ["#3f5f8f", "#5a6a7a", "#4a5a3a"][v % 3], pants: "#2f3a52", boots: "#2a2024", hat: "flatcap",
  cap: ["#4b4f5a", "#6d6458", "#3a3a3a"][v % 3], skin: SKINS[(v + 2) % 4], moustache: v === 1 ? "#3a2a20" : undefined });
const ENG: Outfit = { jacket: "#454b5c", pants: "#30333d", boots: "#1e1b22", hat: "bowler", moustache: "#5a4030", skin: SKINS[0], build: "stout" };
const VENDOR: Outfit = { jacket: "#f1ece0", pants: "#3b3f52", boots: "#3a2a24", hat: "hair", hair: "#3a2a20", skin: SKINS[2] };
const OLDTIMER: Outfit = { jacket: "#6b5a4a", pants: "#3a3a44", boots: "#2a2024", hat: "flatcap", cap: "#8a8478", moustache: "#ece8e0", skin: SKINS[0] };

const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

/** a drip sliding down the tank wall at angle phi (rad from the street-facing side) */
const wallPt = (phi: number, y: number, out = 0.06): V3 => [TC[0] + (TR + out) * Math.sin(phi), y, TC[2] + (TR + out) * Math.cos(phi)];
const drips = (t: number, out: Stage, n = 9, spread = 0.2) => {
  for (let i = 0; i < n; i++) {
    const per = 1.6 + 1.4 * hh(i, 3), u = ((t + hh(i) * per) % per) / per;
    const phi = (hh(i, 1) - 0.5) * 2 * spread, y = 2.6 - 2.0 * u * u + hh(i, 2) * 0.4;
    const [x, , z] = wallPt(phi, y);
    const k = q(Math.min(1, u * 1.6), 20);
    out.fx.push({ key: `drip${k}`, cw: 120, ch: 300, draw: (p) => fxDrip(p, k), x, y, z, w: 0.16, h: 0.4 });
  }
};

// ---------------- shots ----------------
/** 1: hook (flash-forward) - three people sprinting down Commercial Street ahead of the wave */
const runners = (cam: CamInfo, t: number, s: number, out: Stage) => {
  const R = Rf(s);
  [[7.0, 0], [8.6, 1], [4.4, 2], [2.6, 3]].forEach(([z, k]) => {
    const dz = z - TC[2], x0 = Math.max(Math.sqrt(Math.max(0, R * R - dz * dz)), 6) + 2.6 + 1.7 * k;
    const o = k === 1 ? woman(k) : man(k + 2);
    const ph = q((t * 1.9 + hh(k, 4)) % 1, 60);
    const fo: FrontOpts = { mode: "run", phase: ph, expr: k === 3 ? "shock" : k === 1 ? "shock" : "nervous", look: 0, blink: 0, lift: 70, tilt: -4 };
    out.places.push(person(cam, W(10 + k, o, `run${k}`), x0, 0, z, front, fo, {}));
    blob(out, x0, 0.01, z);
  });
};

/** 2: aerial - people strolling along the street and the kids at the tank */
const strollers = (cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 ? 1 : -1, sp = 0.9 + 0.3 * hh(i), z = i % 3 === 0 ? 11.2 : i % 3 === 1 ? -4.6 : 8.4;
    const x = -40 + ((i * 13.7 + dir * sp * t * 1.0) % 80 + 80) % 80;
    const o = i % 3 === 1 ? woman(i) : man(i);
    const view = viewOf(cam, x, z, dir, 0), ph = q(((t * sp) / 1.4 + hh(i, 5)) % 1, 60);
    out.places.push(person(cam, W(30 + i, o, `st${i}`), x, 0, z, view, { mode: "stroll", phase: ph, expr: "smile", blink: lidAt(t, i) },
      { mode: "march", phase: ph, expr: "smile", stomp: 0.5, stride: 0.8 * view.fs }));
    blob(out, x, 0.01, z);
  }
  KIDS.forEach(([x, , z], i) => {
    out.places.push(person(cam, W(60 + i, kid(i), `kid${i}`), x, 0, z, front, { mode: "stand", expr: "grin", prop: ["stick", [-25, -12, 30][i]], blink: lidAt(t, 60 + i) }, {}, 0.72));
    blob(out, x, 0.01, z, 0.72);
  });
};

/** 3: the kids scooping the drips (and one licking) */
const kidsAtTank = (cam: CamInfo, t: number, out: Stage, licking = 1) => {
  const ex: Expr[] = ["grin", "lick", "smile_closed"];
  KIDS.forEach(([x, , z], i) => {
    const scoop = i === licking ? 24 : (i === 0 ? -28 : 32) + 6 * Math.sin(t * 3 + i);
    out.places.push(person(cam, W(60 + i, kid(i), `kid${i}`), x, 0, z, front,
      { mode: "stand", expr: ex[i], prop: ["stick", q(scoop, 2)], blink: ex[i] === "smile_closed" ? 0 : lidAt(t, 60 + i), look: i === 0 ? -1 : 0 }, {}, 0.72));
    blob(out, x, 0.01, z, 0.72);
  });
  drips(t, out);
};

/** 4: the painter on his ladder, brush up, the brown edge following him; then a kid licking, deadpan */
export const painterX = (t: number) => paintEdge(t) - 0.55;
const painter = (cam: CamInfo, t: number, out: Stage) => {
  const x = painterX(t), k = q(Math.sin(t * 13) * 0.5 + 0.5, 10);
  out.places.push(person(cam, W(80, PAINTER, "paint"), x, 1.55, LADDER_Z + 0.32, front, { mode: "stand", expr: "smile_closed", prop: ["brush", k], blink: 0, facing: 1 }, {}));
  drips(t, out, 6, 0.32);
};
const lickKid = (cam: CamInfo, t: number, out: Stage) => {
  const x = 3.1, z = -9.0;
  out.places.push(person(cam, W(62, kid(2), "kid2"), x, 0, z, front, { mode: "stand", expr: "lick", prop: ["stick", 24], blink: lidAt(t, 62), look: -1 }, {}, 0.72));
  blob(out, x, 0.01, z, 0.72);
  drips(t, out, 7, 0.28);
};

/** 5: the thermometer jumps; a shivering man warms up; then the tank swells (creaks) */
const thermo = (cam: CamInfo, t: number, out: Stage) => {
  const k = q(lin([[La(5) + 0.4, 0.06], [wt(5, "forty", 0, true) + 0.1, 0.92]], t), 60);
  out.fx.push({ key: `thermo${k}`, cw: 300, ch: 900, draw: (p) => fxThermo(p, k), x: THERMO[0], y: THERMO[1], z: THERMO[2], w: 0.75, h: 2.25 });
  const warm = t > wt(5, "forty") - LEAD;
  const shiver = warm ? 0 : 2.5 * Math.sin(t * 40);
  out.places.push(person(cam, W(90, man(4), "m4"), -5.25, 0, 12.6, front, { mode: "stand", expr: warm ? "relief" : "nervous", blink: lidAt(t, 90), tilt: q(shiver, 2) }, {}));
  blob(out, -5.25, 0.01, 12.6);
  out.places.push(person(cam, W(91, woman(2), "w2"), -7.0, 0, 12.8, front, { mode: "stand", expr: warm ? "smile_closed" : "nervous", blink: lidAt(t, 91), tilt: q(warm ? 0 : -shiver, 2) }, {}));
  blob(out, -7.0, 0.01, 12.8);
};
const swellFx = (t: number, out: Stage) => {
  const k = smooth((t - SWELL0) / (SWELL1 - SWELL0));
  if (k <= 0.05) return;
  for (const [phi, y] of [[0.35, 14.2], [-0.4, 13.6], [0.05, 9.0], [0.62, 5.0]] as const) {
    const [x, , z] = wallPt(phi, y, 0.5 + 0.6 * k), u = q((t * 1.3 + phi) % 1, 30);
    out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: 1.6, h: 1.6, rot: phi });
  }
};

/** 6: lunch on the bench, then the rivets go off like gunfire */
const lunch = (cam: CamInfo, t: number, out: Stage) => {
  const popped = t >= POPS[0] - LEAD;
  [-1.35, 0.05, 1.45].forEach((x, i) => {
    const ex: Expr = popped ? (i === 1 ? "shock" : "nervous") : i === 2 ? "smile_closed" : "smile";
    const jump = POPS.reduce((a, tp) => a + (t >= tp && t < tp + 0.2 ? 0.07 * Math.sin(((t - tp) / 0.2) * Math.PI) : 0), 0);
    out.places.push(person(cam, W(100 + i, WORKER(i), `wk${i}`), x, 0.33 + jump, BENCH[2] + (i === 1 ? 0.15 : 0), front,
      { mode: "sit", expr: ex, prop: popped && i === 1 ? null : "sandwich", blink: popped ? 0 : lidAt(t, 100 + i), look: popped ? (i === 0 ? 1 : -1) : 0 }, {}));
  });
  POPS.forEach((tp, i) => {
    const u = (t - tp) / 0.32;
    if (u < 0 || u >= 1) return;
    const phi = (hh(i, 8) - 0.5) * 0.28, y = 1.9 + 2.4 * hh(i, 9);
    const [x, , z] = wallPt(phi, y, 0.15);
    const uu = q(u, 30);
    out.fx.push({ key: `burst${uu}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, uu, "#ffe9a8", 9), x, y, z, w: 1.25, h: 1.25 });
    out.fx.push({ key: "rivet", cw: 100, ch: 100, draw: fxRivet, x: x + Math.sin(phi) * 3 * u, y: y + 1.6 * u - 3 * u * u, z: z + 3.5 * u, w: 0.14, h: 0.14 });
  });
};

/** 8: the man with the newspaper; the wave arrives behind him on the last word */
const newsMan = (cam: CamInfo, t: number, s: number, out: Stage) => {
  const [x, , z] = MAN_AT, L9 = La(9);
  const ex: Expr = t < wt(9, "nobody") - LEAD ? "smile" : t < wt(9, "molasses") - LEAD ? "nervous" : "shock";
  const lvl = molassesH(rOf(x, z), s);
  out.places.push(person(cam, W(120, man(0, { jacket: "#4a5470" }), "news"), x, 0, z, front,
    { mode: "stand", expr: ex, prop: ex === "shock" ? null : "paper", blink: ex === "shock" ? 0 : lidAt(t, 120, [L9]), look: ex === "nervous" ? -1 : 0, headTilt: ex === "nervous" ? -6 : 0 }, {}));
  if (lvl < 0.05) blob(out, x, 0.01, z);
};

/** 10: stuck knee-deep in cold molasses, breath puffs */
const STUCK: [number, number, Expr, number][] = [[12.2, 2.4, "pained", 0], [15.6, 4.6, "pained", 1], [9.0, 7.0, "nervous", 2], [19.6, 1.2, "shock", 3], [6.2, 3.6, "pained", 4], [22.5, 7.8, "nervous", 5]];
const stuck = (cam: CamInfo, t: number, out: Stage) => {
  STUCK.forEach(([x, z, ex, i]) => {
    const pull = Math.sin(t * (2.2 + 0.4 * hh(i)) + i * 1.7), o = i % 3 === 2 ? woman(i) : man(i + 1);
    const flail = i === 3 || i === 5;
    const fo: FrontOpts = { mode: flail ? "fall" : "stand", expr: ex, blink: ex === "pained" ? 0 : lidAt(t, 140 + i), tilt: q(7 * pull, 2), look: 0 };
    out.places.push(person(cam, W(140 + i, o, `stk${i}`), x, -0.12 + 0.05 * Math.max(0, pull), z, front, fo, {}));
    const per = 2.4 + hh(i, 2), u = ((t + hh(i, 3) * per) % per) / per;
    if (u < 0.5) {
      const uu = q(u / 0.5, 20);
      out.fx.push({ key: `breath${uu}`, cw: 300, ch: 200, draw: (p) => fxBreath(p, uu), x: x + cam.right.x * 0.25, y: 1.62 - 0.12 + 0.1 * u, z: z + cam.right.z * 0.25, w: 0.5, h: 0.33, soft: true });
    }
  });
};

/** 11: dusk, hats off */
const mourners = (cam: CamInfo, t: number, out: Stage) => {
  for (let i = 0; i < 13; i++) {
    const x = 67.5 + (i % 4) * 1.5 + hh(i) * 0.6 + Math.floor(i / 4) * 0.8, z = 6.6 + Math.floor(i / 4) * 1.3 + (i % 4) * 0.35 + hh(i, 2) * 0.4;
    const isW = i % 4 === 1, o = isW ? woman(i) : { ...man(i), hat: "hair", hair: ["#3a2a20", "#5a4030", "#2a2024", "#7a7068"][i % 4] };
    out.places.push(person(cam, W(160 + i, o, `mo${i}`), x, 0, z, front,
      { mode: "stand", expr: "sad", prop: isW ? null : "hat", blink: 0, headTilt: 8 + 4 * hh(i, 3) }, {}, i === 6 ? 0.72 : 1));
    blob(out, x, 0.01, z);
  }
};

/** 12: the engineer stamps the plans; a worker gives the nod */
/** stamp pose 0 = raised high .. 1 = pressed on the plans: resting low, wind-up 6 f, held up 8 f, down on the word */
const stampK = (t: number) => {
  const n = (t - STAMP_T) * FPS;
  if (n < -14) return 0.7;
  if (n < -8) return 0.7 * (1 - smooth((n + 14) / 6));
  if (n < 0) return 0;
  return n < 9 ? 1 : 0.55;
};
const engineer = (cam: CamInfo, t: number, out: Stage) => {
  const n = (t - STAMP_T) * FPS, k = stampK(t);
  out.places.push(person(cam, W(180, ENG, "eng"), ENGINEER[0], 0, ENGINEER[2], front,
    { mode: "stand", expr: n < 0 ? "stern" : "smile_closed", prop: ["stamp", q(k, 10)], blink: lidAt(t, 180), look: n < 0 ? 0 : 0 }, {}));
  blob(out, ENGINEER[0], 0.01, ENGINEER[2], 1.1);
  const done = n >= 4;
  out.fx.push({ key: `bp${done ? 1 : 0}`, cw: 700, ch: 500, draw: (p) => fxBlueprint(p, done), x: TABLE[0], y: 0.985, z: TABLE[2], w: 1.15, h: 0.82, flat: true, rot: Math.PI + 0.12 });
  for (const [i, x, z] of [[0, 4.4, -7.5], [1, 7.8, -7.8]] as const) {
    const fo: FrontOpts = { mode: "stand", expr: done ? "grin" : "neutral", blink: lidAt(t, 182 + i), wave: done && i === 1 ? q(Math.sin(t * 8), 20) : undefined };
    out.places.push(person(cam, W(182 + i, WORKER(i + 1), `ew${i}`), x, 0, z, front, fo, {}));
    blob(out, x, 0.01, z);
  }
  if (n >= 0 && n < 6) { const u = q(n / 6, 30); out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#fff3b0", 8, 30, 160), x: TABLE[0] - 0.15, y: 1.05, z: TABLE[2] + 0.1, w: 0.6, h: 0.6 }); }
};

/** 13: the vendor pours (very slowly); the old Bostonian waits, then looks at us and steps back */
const vendor = (cam: CamInfo, t: number, out: Stage) => {
  const vx = STALL[0] - 0.05, vz = STALL[2] + 0.35;
  out.places.push({ ...person(cam, W(200, VENDOR, "vend"), vx, 0, vz, front, { mode: "stand", expr: "smile", prop: "jug", blink: lidAt(t, 200) }, {}), mirror: true });
  const a = La(14), b = Lb(15) + 1.5, u = q(clamp01((t - a) / (b - a)) ** 1.6 * 0.85, 120);
  // the spout sits ~0.41 m to the vendor's left on screen (mirrored card) and ~1.14 m up
  const sx = vx - cam.right.x * 0.42, sz = vz - cam.right.z * 0.42;
  out.fx.push({ key: `syrup${u}`, cw: 120, ch: 400, draw: (p) => fxSyrup(p, u), x: sx, y: 1.14 - 0.06 * 0.5 - 0.11, z: sz - 0.02, w: 0.05, h: 0.17 });
  out.fx.push({ key: `cakes${q(u > 0.8 ? 1 : 0, 2)}`, cw: 400, ch: 260, draw: (p) => fxPancakes(p, u > 0.8 ? 1 : 0), x: sx, y: 0.985 + 0.07, z: sz - 0.05, w: 0.34, h: 0.22 });
  const st = smooth((t - STEP_T + 0.1) / 0.3), turned = t > wt(15, "boston") - LEAD;
  const cx = CUSTOMER[0] + 0.45 * st, cz = CUSTOMER[2] - 0.25 * st;
  out.places.push(person(cam, W(201, OLDTIMER, "old"), cx, 0, cz, front,
    { mode: "stand", expr: turned ? "neutral" : "neutral", look: turned ? 0 : 1, blink: lidAt(t, 201, [wt(15, "boston")]), headTilt: turned ? -3 : 4 }, {}));
  blob(out, cx, 0.01, cz);
  // passers-by on the far pavement
  for (let i = 0; i < 4; i++) {
    const dir = i % 2 ? 1 : -1, x = -18 + ((i * 9.3 + dir * t * 1.1) % 24 + 24) % 24, z = 12.6;
    const view = viewOf(cam, x, z, dir, 0), ph = q((t / 1.3 + hh(i, 5)) % 1, 60), o = i % 2 ? woman(i) : man(i + 3);
    if (Math.abs(x - STALL[0]) < 2.2) continue;
    out.places.push(person(cam, W(210 + i, o, `pb${i}`), x, 0, z, view, { mode: "stroll", phase: ph, expr: "smile", blink: lidAt(t, 210 + i) },
      { mode: "march", phase: ph, expr: "smile", stomp: 0.5, stride: 0.8 * view.fs }));
    blob(out, x, 0.01, z);
  }
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const sd = SHOTS[id - 1], s = sd.tau(t) - TB;
  setLight(sd.light);
  findSun(cam, SUN);
  switch (id) {
    case 1: runners(cam, t, s, out); gooFx(cam, t, s, out); break;
    case 2: strollers(cam, t, out); break;
    case 3: kidsAtTank(cam, t, out); break;
    case 4: if (t < CUT4) painter(cam, t, out); else lickKid(cam, t, out); break;
    case 5: if (t < SWELL0 - 0.1) thermo(cam, t, out); else swellFx(t, out); break;
    case 6: lunch(cam, t, out); break;
    case 7: gooFx(cam, t, s, out); break;
    case 8: newsMan(cam, t, s, out); gooFx(cam, t, s, out); break;
    case 9: gooFx(cam, t, s, out); break;
    case 10: stuck(cam, t, out); break;
    case 11: mourners(cam, t, out); break;
    case 12: engineer(cam, t, out); break;
    case 13: vendor(cam, t, out); break;
  }
  return out;
};
export { FPS };
