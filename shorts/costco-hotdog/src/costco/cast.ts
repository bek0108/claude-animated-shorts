// Cast and effects of "Why Costco's Hot Dog Still Costs $1.50", shot by shot. Everybody MOVES: the member waves his
// combo, the calendar sheds its pages 1985 -> 2026, counter staff serve, a shopper pumps mustard, a couple eats, carts roll
// by; the price tags climb (the hot dog's frosts over); a worker on a ladder reaches the $1.75 card to the board and
// freezes; the CEO walks in with his chart and Sinegal blows up; money pours into the vault; the plant rises, sausages
// run down the line, the mountain grows; the queue at the door holds up its cards.
// Characters are lit camera-facing cards (cards.ts); effects (calendar, tags, money, arrows, hearts) are unlit cards.
// Brand care: no logo anywhere.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, viewOf, findSun, SUN, setLight } from "./cards";
import { fxSmoke } from "./fx";
import {
  FPS, V3, wt, smooth, clamp01, hh, add, along, Path, T0, T1, FOOD, COUNTER_Z, EXHIBIT, PED_X, CHAIN, CHAIN_X, OFFICE, DESK, FACT, FEXT,
  MOUNT, ENTR, HOOK_GUY, CAL_T0, CAL_T1, yearAt, TAG_T0, TAG_DUR, PRICES, tagRise, GHOST_T, GHOST_T1, ASK_T, ASKED_T, KILL_T, SAID_T,
  TAPE_T, SWIPE_T, POUR_T, LINK_T, COSTS_T, BUILT_T, pileK, LOYAL_T, alias,
} from "./story";

// ---------------- outfits ----------------
const MEMBER: Outfit = { jacket: "#3f8fd2", pants: "#4a4e5a", boots: "#e8e6e0", hat: "cap", cap: "#c4161c", skin: SKINS[1] };
const STAFF = (v: number): Outfit => ({ jacket: "#c4161c", pants: "#2a2a30", boots: "#1a1820", hat: "cap", cap: "#1a1a1e", skin: SKINS[v % 4], buttons: "#1a1a1e" });
const SHOPPER = (v: number): Outfit => ({ jacket: ["#4a8a4a", "#e0a030", "#7a4a8a", "#3a6a9a", "#d86a4a", "#5a5a62"][v % 6], pants: ["#3a4a6a", "#2e2e38", "#6a5a4a"][v % 3], boots: "#2a2420",
  hat: ["hair", "cap", "hair", "bald", "hair", "hair"][v % 6], hair: ["#3a2a20", "#8a6a3a", "#1a1a1a", "#b8b4ae"][v % 4], cap: "#2f6fb5", skin: SKINS[v % 4], dress: v % 5 === 4 ? "#c8508a" : undefined, build: v % 7 === 3 ? "stout" : "adult" });
const SINEGAL: Outfit = { jacket: "#2f3a5a", pants: "#3a3a44", boots: "#1a1820", hat: "hair", hair: "#ecebe6", glasses: true, skin: SKINS[0], buttons: "#9aa0a8", build: "stout" };
const CEO: Outfit = { jacket: "#3a3a42", pants: "#2e2e36", boots: "#1a1820", hat: "hair", hair: "#a8a6a2", skin: SKINS[0], buttons: "#c9a24a" };
const CONSTRUCT = (v: number): Outfit => ({ jacket: v % 2 ? "#f28a1b" : "#e8d21b", pants: "#3a4a6a", boots: "#6a4a2a", hat: "helmet", skin: SKINS[v % 4] });
const PLANT = (v: number): Outfit => ({ jacket: "#f4f4f0", pants: "#f0f0ec", boots: "#e8e8e8", hat: "cap", cap: "#f4f4f0", skin: SKINS[(v + 2) % 4], buttons: "#c8ccd0" });
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };

// ---------------- motion helpers ----------------
type Live = { expr?: FrontOpts["expr"]; fo?: FrontOpts; stride?: number };
const walker = (out: Stage, cam: CamInfo, who: Who, path: Path, t: number, y: number, live: (t: number, moving: boolean) => Live, scale = 1) => {
  const a = along(path, t), L = live(t, a.moving);
  const stride = L.stride ?? 0.72, blink = lidAt(t, who.i);
  if (a.moving) {
    const v = viewOf(cam, a.x, a.z, a.dx, a.dz), ph = q((a.dist / (1.6 * stride)) % 1, 60), expr = L.expr ?? "neutral";
    out.places.push(person(cam, who, a.x, y, a.z, v, { mode: "stroll", phase: ph, expr, blink, ...L.fo }, { mode: "march", phase: ph, expr, blink, stomp: 0.5, stride: stride * Math.max(0.35, v.fs) }, scale));
  } else {
    out.places.push(person(cam, who, a.x, y + 0.012 * Math.max(0, Math.sin(t * 2.6 + who.i)), a.z, front,
      { mode: "stand", expr: L.expr ?? "neutral", blink, tilt: q(2.2 * Math.sin(t * 1.3 + who.i), 2), headTilt: q(3 * Math.sin(t * 1.1 + who.i * 2), 2), ...L.fo }, {}, scale));
  }
  blob(out, a.x, y + 0.01, a.z, scale);
  return a;
};
const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale));
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
const pulse = (t: number, c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);

// ---------------- effect drawings ----------------
const ANTON = "Anton, Impact, sans-serif";
/** the wall calendar (400 x 560): black binding with rings, a red header with the year, a month grid */
const calendarDraw = (year: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[20, 40], [380, 40], [380, 548], [20, 548]], "#fbfaf6", 8);
  g.fillStyle = "#1a1a1e"; g.fillRect(16, 26, 368, 30); for (let k = 0; k < 8; k++) { g.fillStyle = "#c8ccd0"; g.beginPath(); g.arc(46 + k * 44, 30, 9, 0, 7); g.fill(); }
  g.fillStyle = "#c4161c"; g.fillRect(24, 60, 352, 150);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold 128px ${ANTON}`; g.fillText(String(year), 200, 140);
  g.fillStyle = "#1a1a1e"; g.font = "bold 34px Arial"; g.fillText("JANUARY", 200, 240);
  const days = ["S", "M", "T", "W", "T", "F", "S"];
  g.font = "bold 22px Arial"; days.forEach((d, i) => { g.fillStyle = i === 0 ? "#c4161c" : "#4a4a52"; g.fillText(d, 52 + i * 49, 280); });
  const start = (new Date(year, 0, 1).getDay());
  g.font = "24px Arial";
  for (let d = 1; d <= 31; d++) { const k = start + d - 1, cx = 52 + (k % 7) * 49, cy = 320 + Math.floor(k / 7) * 42; g.fillStyle = k % 7 === 0 ? "#c4161c" : "#2a2a30"; g.fillText(String(d), cx, cy); }
  g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2; for (let r = 0; r < 6; r++) { g.beginPath(); g.moveTo(28, 298 + r * 42); g.lineTo(372, 298 + r * 42); g.stroke(); }
};
/** a torn calendar page tumbling (k = flip 0..1) */
const pageDraw = (k: number) => (p: Pen) => {
  const s = Math.max(0.12, Math.abs(Math.cos(k * Math.PI * 2)));
  p.poly([[100 - 80 * s, 20], [100 + 80 * s, 26], [100 + 76 * s, 190], [100 - 84 * s, 184]], "#fbfaf6", 5);
  p.g.fillStyle = "#c4161c"; p.g.fillRect(100 - 70 * s, 34, 140 * s, 46);
};
/** a price tag (512 x 300): white card, red rim, a hole and string, the price; frozen adds ice */
const tagDraw = (price: string, sub = "", frozen = 0, ghost = false) => (p: Pen) => {
  const g = p.g;
  if (ghost) { g.setLineDash([26, 18]); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.strokeRect(20, 40, 472, 240); g.setLineDash([]); g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(26, 46, 460, 228); }
  else { p.poly([[20, 40], [492, 40], [492, 280], [20, 280]], "#ffffff", 12); g.fillStyle = "#c4161c"; g.fillRect(32, 52, 448, 22); }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold ${price.length > 5 ? 150 : 168}px ${ANTON}`; g.lineWidth = ghost ? 14 : 0;
  if (ghost) { g.strokeStyle = "#1a1418"; g.strokeText(price, 256, 172); g.fillStyle = "#ffd43b"; } else g.fillStyle = "#1a1418";
  g.fillText(price, 256, 172);
  if (sub) { g.font = `bold 40px ${ANTON}`; g.fillStyle = ghost ? "#ffffff" : "#6a6a72"; g.fillText(sub, 256, 252); }
  if (frozen > 0) {
    g.fillStyle = `rgba(200,232,255,${(0.45 * frozen).toFixed(2)})`; g.fillRect(20, 40, 472, 240);
    g.strokeStyle = `rgba(255,255,255,${(0.9 * frozen).toFixed(2)})`; g.lineWidth = 5;
    for (let i = 0; i < 9; i++) { const x = 40 + i * 54, y = 46 + ((i * 37) % 40); g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.moveTo(x, y); g.lineTo(x + 14 * Math.cos(a), y + 14 * Math.sin(a)); } g.stroke(); }
    for (let i = 0; i < 7; i++) { const x = 50 + i * 68, L = (24 + ((i * 29) % 30)) * frozen; p.poly([[x - 12, 280], [x + 12, 280], [x, 280 + L]], "#dff2ff", 4); }
  }
};
/** a fat up arrow (red) 160 x 220 */
const upDraw = (col = "#e0302a") => (p: Pen) => p.poly([[80, 8], [152, 100], [108, 100], [108, 212], [52, 212], [52, 100], [8, 100]], col, 10);
/** a fat right arrow (yellow), 256 x 160 */
const rightDraw = (p: Pen) => p.poly([[10, 50], [150, 50], [150, 12], [246, 80], [150, 148], [150, 110], [10, 110]], "#ffd43b", 12);
const qDraw = (p: Pen) => { p.ell(128, 128, 110, 110, "#ffffff", 10); const g = p.g; g.fillStyle = "#1a1418"; g.font = `bold 170px ${ANTON}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 128, 136); };
const heartDraw = (p: Pen) => { const g = p.g; g.fillStyle = "#1a1418"; g.beginPath(); g.moveTo(64, 116); g.bezierCurveTo(-10, 66, 14, 0, 64, 34); g.bezierCurveTo(114, 0, 138, 66, 64, 116); g.fill(); g.fillStyle = "#ff3b5c"; g.beginPath(); g.moveTo(64, 104); g.bezierCurveTo(6, 64, 24, 14, 64, 44); g.bezierCurveTo(104, 14, 122, 64, 64, 104); g.fill(); };
const sweatDraw = (p: Pen) => { p.poly([[40, 8], [60, 52], [40, 76], [20, 52]], "#8fd0ff", 5); p.ell(34, 46, 5, 9, "#e6f6ff", 0); };
const angerDraw = (p: Pen) => { for (const a of [0, 90, 180, 270]) { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); p.stroke([[64 + 18 * c - 14 * s, 64 + 18 * s + 14 * c], [64 + 46 * c - 6 * s, 64 + 46 * s + 6 * c], [64 + 46 * c + 6 * s, 64 + 46 * s - 6 * c], [64 + 18 * c + 14 * s, 64 + 18 * s - 14 * c]], 12, "#e0302a"); } };
/** a dollar bill (generic, 256 x 120) spinning (w = squash) */
const billDraw = (w: number) => (p: Pen) => {
  const s = Math.max(0.15, Math.abs(w)), x0 = 128 - 116 * s, x1 = 128 + 116 * s;
  p.poly([[x0, 10], [x1, 10], [x1, 110], [x0, 110]], "#8fc47a", 6); p.ell(128, 60, 34 * s, 34, "#6aa65a", 3);
  const g = p.g; g.fillStyle = "#2f5a2a"; g.font = `bold 52px ${ANTON}`; g.textAlign = "center"; g.textBaseline = "middle"; if (s > 0.4) g.fillText("$", 128, 62);
};
/** the register receipt (300 x 600), revealed from the top (k 0..1) */
const receiptDraw = (k: number) => (p: Pen) => {
  const g = p.g, H = 40 + 540 * k;
  p.poly([[20, 20], [280, 20], [280, H], [20, H]], "#fbfaf4", 5);
  g.fillStyle = "#2a2a30"; g.font = "bold 26px monospace"; g.textAlign = "left";
  const lines: [string, string][] = [["HOT DOG", "1.50"], ["+ SODA", "0.00"], ["", ""], ["TOTAL", "1.50"], ["COST", "1.50"], ["", ""]];
  lines.forEach(([a, b], i) => { const y = 70 + i * 48; if (y < H - 10) { g.fillText(a, 40, y); g.textAlign = "right"; g.fillText(b, 262, y); g.textAlign = "left"; } });
  if (H > 400) { g.fillStyle = "#c4161c"; g.font = `bold 48px ${ANTON}`; g.fillText("PROFIT", 40, 420); g.textAlign = "right"; g.fillText("$0.00", 262, 480); }
  for (let x = 20; x < 280; x += 20) p.poly([[x, H], [x + 10, H + 12], [x + 20, H]], "#fbfaf4", 0);
};
/** big Anton text with an outline (600 x 220) */
const bigText = (txt: string, col = "#FFD43B") => (p: Pen) => {
  const g = p.g; g.font = `bold ${txt.length > 9 ? 84 : txt.length > 6 ? 110 : 150}px ${ANTON}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 20; g.strokeStyle = "#1a1418"; g.lineJoin = "round"; g.strokeText(txt, 300, 110); g.fillStyle = col; g.fillText(txt, 300, 110);
};
/** a flat hot dog sprite (for the ones falling onto the pile), 200 x 90 */
const dogSprite = (p: Pen) => { p.poly([[20, 46], [180, 46], [170, 76], [30, 76]], "#e3a65c", 5); p.poly([[8, 38], [192, 38], [192, 54], [8, 54]], "#b04a32", 5); p.stroke([[24, 44], [40, 38], [56, 46], [72, 38], [88, 46], [104, 38], [120, 46], [136, 38], [152, 46], [168, 38]], 5, "#f2c21b"); };
const glowRing = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, "rgba(255,230,120,0.0)"); gr.addColorStop(0.7, "rgba(255,220,90,0.55)"); gr.addColorStop(1, "rgba(255,210,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };

// ---------------- 1 (and 13): the hook in the food court ----------------
const shot1 = (cam: CamInfo, t: number, out: Stage) => {
  const [fx, , fz] = FOOD, yr = yearAt(t);
  // the member, combo up: he lifts it a little on "this hot dog", grins, nods along
  const lift = 0.05 * pulse(t, 0.6, 0.6);
  actor(out, cam, W(1, MEMBER, "member"), [HOOK_GUY[0], lift, HOOK_GUY[2]], t, { prop: "combo", expr: t > 4.4 ? "grin" : "smile", look: 0, headTilt: q(4 * Math.sin(t * 2.2), 2) });
  // the calendar on the steel column, its pages flying off as the years go by
  out.fx.push({ key: `cal${yr}`, cw: 400, ch: 560, draw: calendarDraw(yr), x: fx + 1.1, y: 1.75, z: COUNTER_Z - 0.94, w: 0.7, h: 0.98 });
  if (t > CAL_T0 && t < CAL_T1 + 0.8) for (let j = 0; j < 4; j++) {
    const u = ((t - CAL_T0) * 2.2 + j / 4) % 1, sd = Math.floor((t - CAL_T0) * 2.2 + j / 4);
    if (t - u / 2.2 > CAL_T1 + 0.1) continue;
    out.fx.push({ key: `page${q(u * 2.5 % 1, 10)}`, cw: 200, ch: 210, draw: pageDraw(q(u * 2.5 % 1, 10)), x: fx + 1.05 + 0.9 * u + 0.2 * hh(sd, 1), y: 1.9 + 0.35 * Math.sin(u * 3) - 1.0 * u * u, z: COUNTER_Z - 0.85 + 0.9 * u, w: 0.26, h: 0.27 });
  }
  // the counter: two staff serving (one hands a tray over, one works the register)
  actor(out, cam, W(2, STAFF(0), "staff0"), [fx - 0.5, 0, COUNTER_Z - 0.62], t, { gesture: "write", gk: q(Math.sin(t * 7), 8), expr: "smile", look: 1 });
  actor(out, cam, W(3, STAFF(1), "staff1"), [fx + 1.0, 0, COUNTER_Z - 0.62], t, (t % 3) < 1.5 ? { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 3), 8), expr: "grin", look: -1 } : { expr: "smile", look: 1 });
  // a customer at the counter, one at the condiment station pumping mustard, a couple eating, a cart going by
  actor(out, cam, W(4, SHOPPER(0), "shop0"), [fx - 1.3, 0, COUNTER_Z + 0.75], t, { expr: "smile", look: 1, prop: "paper" });
  actor(out, cam, W(5, SHOPPER(1), "shop1"), [fx - 4.0, 0, fz + 0.45], t, { gesture: "row", gk: q((t * 1.7) % 1, 8), expr: "smile_closed", look: -1 });
  for (const [k, dx] of [[0, -0.55], [1, 0.55]] as const) actor(out, cam, W(6 + k, SHOPPER(2 + k), "shop" + (2 + k)), [fx + 2.7 + dx, 0.08, fz + 1.3 - 0.35], t, { mode: "sit", prop: k ? "hotdog" : "sandwich", expr: (t + k) % 2.4 < 1.2 ? "grin" : "smile", look: k ? -1 : 1 }, 1, false);
  const cartT = ((t + 20) % 9) / 9;
  walker(out, cam, W(8, SHOPPER(4), "shop4"), [[0, fx - 6, fz - 1.3], [9, fx + 6, fz - 1.3]], cartT * 9, 0, () => ({ expr: "smile", fo: { prop: "briefcase" } }));
};

// ---------------- 2/3: the price tags ----------------
const fmt = (v: number) => "$" + v.toFixed(2);
const tagsAt = (out: Stage, t: number, frozenK: number, ghost: number) => {
  const [ex, , ez] = EXHIBIT;
  PRICES.forEach((pr, i) => {
    const k = tagRise(i, t), v = pr.from + (pr.to - pr.from) * k, y = 1.75 + 1.2 * k + 0.03 * Math.sin(t * 8 + i) * (k > 0 && k < 1 ? 1 : 0);
    const txt = fmt(Math.round(v * 100) / 100);
    out.fx.push({ key: `tag${i}_${txt}`, cw: 512, ch: 300, draw: tagDraw(txt, pr.unit ? "PER GALLON" : "", 0), x: ex + PED_X[i] - 0.12, y, z: ez - 0.15, w: 0.62, h: 0.36 });
    const ka = pop(t, TAG_T0[i] + 0.15) * (1 - smooth((t - TAG_T0[i] - TAG_DUR - 0.6) / 0.3));
    if (ka > 0.01) out.fx.push({ key: "upRed", cw: 160, ch: 220, draw: upDraw(), x: ex + PED_X[i] + 0.26, y: y + 0.08, z: ez - 0.1, w: 0.16 * ka, h: 0.22 * ka });
  });
  const fz = q(frozenK, 10);
  out.fx.push({ key: `tagHD${fz}`, cw: 512, ch: 300, draw: tagDraw("$1.50", "SINCE 1985", fz), x: ex + PED_X[3] - 0.12, y: 1.75, z: ez - 0.15, w: 0.62, h: 0.36 });
  if (ghost > 0.01) out.fx.push({ key: "tagGhost", cw: 512, ch: 300, draw: tagDraw("$4.65", "TODAY, WITH INFLATION", 0, true), x: ex + PED_X[3] + 0.36, y: 1.75 + 0.62 * ghost, z: ez + 0.15, w: 0.68, h: 0.4 });
};
const shot2 = (_cam: CamInfo, t: number, out: Stage) => tagsAt(out, t, smooth((t - TAG_T0[2] - 0.6) / 0.8), 0);
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const g = smooth((t - GHOST_T) / (GHOST_T1 - GHOST_T));
  tagsAt(out, t, 1, g);
  const [ex, , ez] = EXHIBIT;
  actor(out, cam, W(1, MEMBER, "member"), [ex + PED_X[3] + 0.9, 0, ez + 0.45], t, t > GHOST_T1 - 0.2 ? { gesture: "point", gk: q(Math.abs(Math.sin(t * 4)), 8), expr: "shock", look: -1 } : { gesture: "temple", gk: q((t * 1.4) % 1, 12), expr: "dazed", look: -1 }, 1);
};

// ---------------- 4: so why not raise it? ----------------
const shot4 = (cam: CamInfo, t: number, out: Stage) => {
  const [fx] = FOOD, x = fx - 2.75, z = COUNTER_Z - 0.72, asked = t > ASK_T;
  actor(out, cam, W(9, STAFF(2), "staff2"), [x, 1.04, z], t, { prop: "pricecard", expr: asked ? "nervous" : "smile_closed", look: asked ? 0 : -1, headTilt: q(asked ? 8 : 3 * Math.sin(t * 2), 2) }, 1, false);
  const k = pop(t, ASK_T + 0.1, 0.3);
  if (k > 0) out.fx.push({ key: "qmark", cw: 256, ch: 256, draw: qDraw, x: x + 0.45, y: 3.05, z: z + 0.2, w: 0.42 * k, h: 0.42 * k });
  actor(out, cam, W(4, SHOPPER(0), "shop0"), [fx - 0.2, 0, COUNTER_Z + 0.75], t, { expr: "smile", look: -1, headTilt: q(10, 2) });
};

// ---------------- 5/6: the office: the CEO asks; Sinegal blows up ----------------
const SIN_AT: V3 = [DESK[0] - 0.05, 0, DESK[2] - 0.72];
const CEO_AT: V3 = [DESK[0] + 1.02, 0, DESK[2] + 0.85];
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  actor(out, cam, W(20, SINEGAL, "sinegal"), [SIN_AT[0], 0.05, SIN_AT[2]], t, t > ASKED_T + 0.2 ? { mode: "sit", expr: "stern", look: 1 } : { mode: "sit", gesture: "write", gk: q(Math.sin(t * 6), 8), expr: "neutral", look: 0 }, 1, false);
  walker(out, cam, W(21, CEO, "ceo"), [[T0(5) - 0.3, OFFICE[0] + 4.2, OFFICE[2] + 1.6], [ASKED_T - 0.2, CEO_AT[0], CEO_AT[2]]], t, 0,
    (tt, mv) => (mv ? { expr: "nervous", fo: { prop: "chart" } } : { expr: tt > ASKED_T ? "nervous" : "smile", fo: { prop: "chart", look: -1 } }));
};
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const up = t > SAID_T, mad = t > KILL_T, shake = mad ? 0.02 * Math.sin(t * 60) : 0;
  if (!up) actor(out, cam, W(20, SINEGAL, "sinegal"), [SIN_AT[0], 0.05, SIN_AT[2]], t, { mode: "sit", expr: "stern", look: 1 }, 1, false);
  else actor(out, cam, W(20, SINEGAL, "sinegal"), [SIN_AT[0] + shake, 0, SIN_AT[2] + 0.12], t, { gesture: "point", gk: q(Math.abs(Math.sin(t * 9)), 8), expr: mad ? "shock" : "stern", look: 1, headTilt: q(mad ? 6 * Math.sin(t * 20) : 0, 2), tilt: q(-6, 2) }, 1);
  const back = smooth((t - KILL_T) / 0.4) * 0.14;
  actor(out, cam, W(21, CEO, "ceo"), [CEO_AT[0] + back, 0, CEO_AT[2] + back * 0.4], t, mad ? { gesture: "shrug", expr: "nervous", look: -1, tilt: q(5 * Math.sin(t * 25), 2) } : { prop: "chart", expr: "nervous", look: -1 });
  if (mad) {
    // the chart drops, sweat flies, anger marks and steam on Sinegal
    const u = clamp01((t - KILL_T) / 0.6);
    out.fx.push({ key: "chartFall", cw: 256, ch: 256, draw: (p) => { p.poly([[30, 40], [220, 30], [226, 210], [36, 220]], "#f6f3ea", 8); p.stroke([[60, 180], [110, 150], [150, 160], [200, 70]], 10, "#d8302a"); }, x: CEO_AT[0] + back - 0.25, y: 1.25 - 1.1 * u * u, z: CEO_AT[2] + 0.3, w: 0.34, h: 0.34, rot: 1.2 * u });
    for (let k = 0; k < 2; k++) { const v = ((t - KILL_T) * 1.6 + k * 0.5) % 1; out.fx.push({ key: "sweat", cw: 80, ch: 84, draw: sweatDraw, x: CEO_AT[0] + back + (k ? 0.2 : -0.18) + 0.1 * v * (k ? 1 : -1), y: 1.78 - 0.2 * v, z: CEO_AT[2] + 0.1, w: 0.08, h: 0.085 }); }
    out.fx.push({ key: "anger", cw: 128, ch: 128, draw: angerDraw, x: SIN_AT[0] + 0.25, y: 1.95, z: SIN_AT[2] + 0.3, w: 0.24 * (1 + 0.15 * Math.sin(t * 18)), h: 0.24 * (1 + 0.15 * Math.sin(t * 18)) });
    for (let j = 0; j < 3; j++) { const v = ((t - KILL_T) * 1.2 + j / 3) % 1, sd = j; out.fx.push({ key: `steam${sd}_${q(1 - v, 10)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd, 0.6 * (1 - v)), x: SIN_AT[0] + (j - 1) * 0.15, y: 2.0 + 0.6 * v, z: SIN_AT[2] + 0.2, w: 0.3 + 0.3 * v, h: 0.3 + 0.3 * v, soft: true }); }
  }
};

// ---------------- 7: the hot dog isn't there to make money ----------------
const shot7 = (cam: CamInfo, t: number, out: Stage) => {
  const [fx, , fz] = FOOD, k = smooth((t - TAPE_T) / 1.3);
  out.fx.push({ key: `receipt${q(k, 20)}`, cw: 300, ch: 600, draw: receiptDraw(q(k, 20)), x: fx - 2.78, y: 0.8 + 0.27 * (0.25 + 0.75 * k), z: fz + 1.42, w: 0.18, h: 0.36 * (0.25 + 0.75 * k) + 0.0 });
  actor(out, cam, W(1, MEMBER, "member"), [fx - 2.42, 0.08, fz + 0.62], t, { mode: "sit", expr: (t % 2) < 1 ? "lick" : "grin", look: -1 }, 1, false);
};

// ---------------- 8/9: the money chain ----------------
const moneyRain = (out: Stage, t: number, on: number) => {
  const [qx, , qz] = CHAIN, x0 = qx + CHAIN_X[2] + 0.4, x1 = qx + CHAIN_X[3];
  for (let j = 0; j < 10; j++) {
    const u = ((t - POUR_T) * 0.9 + j / 10) % 1;
    if (t < POUR_T + (j / 10) / 0.9 || on <= 0) continue;
    const x = x0 + (x1 - x0) * u, y = 1.9 + 0.7 * Math.sin(Math.PI * u) - 0.8 * u, w = Math.cos(t * 9 + j);
    out.fx.push({ key: `bill${q(w, 6)}`, cw: 256, ch: 120, draw: billDraw(q(w, 6)), x, y, z: qz + 0.2 + 0.15 * Math.sin(j), w: 0.32, h: 0.15, rot: 0.6 * Math.sin(t * 5 + j) });
  }
};
const shot8 = (cam: CamInfo, t: number, out: Stage) => {
  const [qx, , qz] = CHAIN;
  const sw = clamp01((t - SWIPE_T) / 0.45);
  if (sw > 0 && sw < 1) out.fx.push({ key: "glowRing", cw: 256, ch: 256, draw: glowRing, x: qx + CHAIN_X[2] - 0.6 + 1.2 * sw, y: 1.55, z: qz + 0.1, w: 0.9, h: 0.9, glow: 0.6, additive: true });
  moneyRain(out, t, 1);
  actor(out, cam, W(1, MEMBER, "member"), [qx + CHAIN_X[2] - 0.35, 0, qz + 1.3], t, t > SWIPE_T ? { prop: "member", expr: "grin", look: 1 } : { expr: "smile", look: 1 });
};
const shot9 = (cam: CamInfo, t: number, out: Stage) => {
  const [qx, , qz] = CHAIN;
  for (let i = 0; i < 3; i++) out.fx.push({ key: "arrowR", cw: 256, ch: 160, draw: rightDraw, x: qx + (CHAIN_X[i] + CHAIN_X[i + 1]) / 2, y: 1.55, z: qz + 0.3, w: 0.62 * (1 + 0.12 * pulse(t, LINK_T[i + 1], 0.25)), h: 0.39 * (1 + 0.12 * pulse(t, LINK_T[i + 1], 0.25)) });
  LINK_T.forEach((lt, i) => { const k = pulse(t, lt + 0.15, 0.4); if (k > 0.01) out.fx.push({ key: "glowRing", cw: 256, ch: 256, draw: glowRing, x: qx + CHAIN_X[i], y: 1.35, z: qz + 0.35, w: 1.6 * (0.6 + 0.4 * k), h: 1.6 * (0.6 + 0.4 * k), glow: 0.7 * k, additive: true }); });
  actor(out, cam, W(1, MEMBER, "member"), [qx + CHAIN_X[1], 0, qz + 0.2], t, { prop: "combo", expr: t > LINK_T[2] - 0.1 ? "laugh" : "grin", look: 0 });
  const hk = t > LINK_T[1] - 0.1;
  if (hk) for (let j = 0; j < 3; j++) { const u = ((t - LINK_T[1]) * 0.8 + j / 3) % 1; out.fx.push({ key: "heart", cw: 128, ch: 128, draw: heartDraw, x: qx + CHAIN_X[1] + (j - 1) * 0.28 + 0.06 * Math.sin(t * 3 + j), y: 2.0 + 0.6 * u, z: qz + 0.3, w: 0.2 * (1 - 0.4 * u), h: 0.2 * (1 - 0.4 * u) }); }
  moneyRain(out, t, 1);
};

// ---------------- 10: costs up -> their own plant; the sausage line ----------------
const shot10 = (cam: CamInfo, t: number, out: Stage) => {
  const inside = cam.pos.x > 2500;
  if (!inside) {
    const [gx, , gz] = FEXT, k = pop(t, COSTS_T, 0.3) * (1 - smooth((t - BUILT_T + 0.1) / 0.3));
    if (k > 0.01) { out.fx.push({ key: "costsTxt", cw: 600, ch: 220, draw: bigText("COSTS", "#ff5a4a"), x: gx - 0.2, y: 5.2, z: gz + 14, w: 4.4 * k, h: 1.6 * k }); out.fx.push({ key: "upRed", cw: 160, ch: 220, draw: upDraw(), x: gx + 2.7, y: 5.2, z: gz + 14, w: 1.15 * k, h: 1.6 * k }); }
    for (let k2 = 0; k2 < 3; k2++) walker(out, cam, W(30 + k2, CONSTRUCT(k2), "builder" + (k2 % 2)), [[T0(10) - 1, gx - 6 + k2 * 4, gz + 9 + k2], [T0(10) + 4, gx - 2 + k2 * 4, gz + 7 + k2], [T0(10) + 8, gx - 2 + k2 * 4, gz + 7 + k2]], t, 0, () => ({ expr: "whistle" }));
    return;
  }
  const [px, , pz] = FACT;
  actor(out, cam, W(40, PLANT(0), "plant0"), [px - 2.05, 0, pz + 0.3], t, { gesture: "point", gk: q(Math.abs(Math.sin(t * 2)), 8), expr: "smile", look: 1 });
  actor(out, cam, W(41, PLANT(1), "plant1"), [px - 0.95, 0, pz - 1.15], t, { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(t * 4), 8), expr: "whistle", look: -1 });
};

// ---------------- 11: the mountain ----------------
const shot11 = (cam: CamInfo, t: number, out: Stage) => {
  const [mx, , mz] = MOUNT, k = pileK(t);
  for (let j = 0; j < 14; j++) {
    const u = ((t * 1.1 + j / 14) % 1), x = mx - 0.8 + (hh(j, 1) - 0.5) * 1.2, y = 14.2 - (14.2 - 9.5 * k) * u * u;
    out.fx.push({ key: "dogSprite", cw: 200, ch: 90, draw: dogSprite, x, y, z: mz - 0.2 + (hh(j, 2) - 0.5), w: 1.2, h: 0.54, rot: t * 3 + j });
  }
  const n = Math.round(245_000_000 * Math.min(1, k * 1.02) / 7919) * 7919;
  const txt = k >= 0.999 ? "245 MILLION" : Math.min(245_000_000, n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  out.fx.push({ key: `count${txt}`, cw: 600, ch: 220, draw: bigText(txt), x: mx - 0.2, y: 5.0 + 7.6 * k, z: mz + 3, w: 5.2 + 3.3 * k, h: (5.2 + 3.3 * k) * 0.365 });
  actor(out, cam, W(50, PLANT(2), "plant2"), [mx + 3.4, 0, mz + 10.0], t, { gesture: "up", gk: q((t * 2) % 1, 8), expr: "shock", look: -1 });
  actor(out, cam, W(51, MEMBER, "member"), [mx + 4.6, 0, mz + 9.6], t, { prop: "combo", expr: "laugh", look: -1 });
};

// ---------------- 12: the queue at the door ----------------
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const [wx, , wz] = ENTR, up = t > LOYAL_T;
  for (let i = 0; i < 11; i++) {
    const x = wx + 4.6 + i * 0.95 + (hh(i, 1) - 0.5) * 0.2, z = wz + 1.5 + (hh(i, 2) - 0.5) * 0.4, shuffle = 0.08 * Math.sin(t * 1.5 + i);
    const own = up && t > LOYAL_T + i * 0.07;
    actor(out, cam, W(60 + i, i === 0 ? MEMBER : SHOPPER(i + 2), i === 0 ? "member" : "shop" + ((i + 2) % 6)), [x + shuffle, 0, z], t,
      own ? { prop: "member", expr: i % 3 ? "grin" : "laugh", look: -1 } : { expr: "smile", look: -1, headTilt: q(4 * Math.sin(t * 1.5 + i), 2) });
    if (own && i % 2 === 0) { const u = ((t - LOYAL_T) * 0.7 + i * 0.13) % 1; out.fx.push({ key: "heart", cw: 128, ch: 128, draw: heartDraw, x: x + 0.1, y: 2.05 + 0.7 * u, z: z + 0.1, w: 0.22 * (1 - 0.4 * u), h: 0.22 * (1 - 0.4 * u) }); }
  }
  actor(out, cam, W(72, STAFF(3), "staff3"), [wx + 3.7, 0, wz + 1.0], t, { wave: q(Math.sin(t * 7), 10), expr: "grin", look: 1 });
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setLight("day");
  findSun(cam, SUN);
  SHOTS_FN[alias(id).id - 1](cam, t, out);
  void FPS; void add; void T1; void OFFICE;
  return out;
};
export { FPS };
