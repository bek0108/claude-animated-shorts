// Cast and effects of "Why Airplane Windows Have Round Corners", shot by shot. Everybody MOVES: engineers wave their hats
// as the Comet lifts off, the 2x labels pop beside the overtaking jet, newspapers spin in, the broken Comet sheds debris and
// smoke, investigators on the tank walkway watch the cycle counter run to 3,057, bubbles rise, the skin tears underwater,
// the cabin puffs with pressure arrows, stress lines stream round the cut-outs (piling up red at a sharp corner, flowing
// evenly round a curve), the passenger sips his juice and points at the window; a glow traces its curve.
// Characters are lit camera-facing cards (cards.ts); effects are unlit cards. Brand care: no logo, no airline, no masthead.
import { Pen, Outfit, FrontOpts, SKINS } from "./toon";
import { CamInfo, Stage, Who, person, blob, q, lidAt, findSun, SUN, setLight } from "./cards";
import { fxSmoke } from "./fx";
import {
  FPS, V3, smooth, clamp01, hh, add, T0, alias, CAB_NEW, CAB_OLD, WALL_Z, WIN_Y, HANGAR, TANK, PANEL, PANEL_W, AIRFIELD, SKY, STORM,
  crackAt, CRACK_T0, BURST_T, takeoffAt, LIFT_T, COMET_V, PROP_V, HIGH_T, FAST_T, HEAD1_T, HEAD2_T, BREAK_T, FILL_T0, FILL_T1, PUMP_T0, RIP_T,
  cyclesAt, pumpPulse, PUFF_T0, HOT_T, CRACK9_T, EVEN_T, NOWEAK_T, LOOK_T, TRACE_T0, SHOTS,
} from "./story";
import { WIN_NEW, WIN_OLD } from "./world";

// ---------------- outfits ----------------
const ENGINEER = (v: number): Outfit => ({ jacket: ["#f2f0ea", "#3a4a6a", "#f2f0ea", "#6a5a4a", "#e8e4d8"][v % 5], pants: ["#3a3a44", "#4a4a52", "#5a4a3a"][v % 3], boots: "#2a2420",
  hat: ["hair", "cap", "hair", "bald", "hair"][v % 5], hair: ["#3a2a20", "#8a6a3a", "#1a1a1a", "#b8b4ae"][v % 4], cap: "#3a3a44", skin: SKINS[v % 4], buttons: "#8a8a92", moustache: v % 3 === 1 ? "#5a4030" : undefined });
const INSPECTOR = (v: number): Outfit => ({ jacket: "#f4f4f0", pants: ["#3a3a44", "#4a4a52"][v % 2], boots: "#2a2420", hat: v % 2 ? "helmet" : "hair", hair: ["#3a2a20", "#1a1a1a", "#8a6a3a"][v % 3], skin: SKINS[(v + 1) % 4], buttons: "#c8ccd0", glasses: v % 3 === 0 });
const PASSENGER: Outfit = { jacket: "#3f8fd2", pants: "#4a4e5a", boots: "#e8e6e0", hat: "hair", hair: "#3a2a20", skin: SKINS[1] };
const W = (i: number, o: Outfit, key: string): Who => ({ i, o, okey: key });
const front = { side: false, mirror: false };
const mirrored = { side: true, mirror: true };

const actor = (out: Stage, cam: CamInfo, who: Who, p: V3, t: number, fo: FrontOpts, scale = 1, shadow = true, view = front) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], view.side ? { side: false, mirror: false } : front, { mode: "stand", blink: lidAt(t, who.i), headTilt: q(3 * Math.sin(t * 1.2 + who.i), 2), tilt: q(1.6 * Math.sin(t * 1.4 + who.i * 0.7), 2), ...fo }, {}, scale));
  if (view.mirror) out.places[out.places.length - 1].mirror = true;
  if (shadow && fo.mode !== "sit") blob(out, p[0], p[1] + 0.01, p[2], scale);
};
const pop = (t: number, t0: number, d = 0.25) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u < 1 ? smooth(u) * (1 + 0.25 * Math.sin(u * Math.PI)) : 1; };
/** a point d metres in front of the camera, offset ox right and oy up */
const ahead = (cam: CamInfo, d: number, ox = 0, oy = 0): V3 => {
  const r = cam.right, fx = r.z, fz = -r.x; // forward (level) = up x right
  return [cam.pos.x + fx * d + r.x * ox, cam.pos.y + oy, cam.pos.z + fz * d + r.z * ox];
};

// ---------------- effect drawings ----------------
const ANTON = "Anton, Impact, sans-serif";
/** big Anton text with an outline (600 x 220) */
const bigText = (txt: string, col = "#FFD43B") => (p: Pen) => {
  const g = p.g; g.font = `bold ${txt.length > 10 ? 76 : txt.length > 7 ? 96 : 130}px ${ANTON}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 18; g.strokeStyle = "#1a1418"; g.lineJoin = "round"; g.strokeText(txt, 300, 110); g.fillStyle = col; g.fillText(txt, 300, 110);
};
/** a jagged crack from the corner (0,0 of the canvas = the corner), k = growth 0..1; canvas 512 x 512, corner at (60, 452) */
const crackDraw = (k: number, seed: number, glow = false, wide = 1) => (p: Pen) => {
  const g = p.g, r = (i: number) => hh(i, seed);
  const main: [number, number][] = [[60, 452]];
  let x = 60, y = 452;
  const n = Math.max(1, Math.round(9 * k));
  for (let i = 0; i < n; i++) { x += 32 + 26 * r(i); y -= 30 + 26 * r(i + 20); x += (r(i + 40) - 0.5) * 30; main.push([x, y]); }
  if (glow) { g.strokeStyle = "rgba(255,80,40,0.45)"; g.lineWidth = 26; g.lineJoin = "round"; g.beginPath(); main.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); }
  if (wide > 1) { g.strokeStyle = "#c8ccd2"; g.lineWidth = 14 * wide; g.lineJoin = "round"; g.beginPath(); main.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); }
  g.strokeStyle = "#141018"; g.lineWidth = 12 * wide; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); main.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
  g.lineWidth = 5;
  for (let i = 2; i < main.length; i += 2) { const [a, b] = main[i], s = r(i + 60) < 0.5 ? -1 : 1; g.beginPath(); g.moveTo(a, b); g.lineTo(a + s * (20 + 30 * r(i + 70)), b + 10 + 20 * r(i + 80)); g.lineTo(a + s * (34 + 30 * r(i + 90)), b + 30 * r(i + 95)); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 2.5; g.beginPath(); main.forEach(([a, b], i) => (i ? g.lineTo(a + 4, b + 3) : g.moveTo(a + 4, b + 3))); g.stroke();
};
/** a sheet of paper fluttering (k = flip 0..1), 160 x 200 */
const paperDraw = (k: number) => (p: Pen) => {
  const s = Math.max(0.15, Math.abs(Math.cos(k * Math.PI * 2)));
  p.poly([[80 - 64 * s, 20], [80 + 64 * s, 26], [80 + 60 * s, 180], [80 - 66 * s, 174]], "#fbfaf6", 4);
  for (let l = 0; l < 6; l++) p.stroke([[80 - 50 * s, 50 + l * 20], [80 + 44 * s, 52 + l * 20]], 3, "#9aa0aa");
};
/** a 1950s newspaper front page (generic: no masthead name), 700 x 900 */
const paperFront = (head: string[], date: string) => (p: Pen) => {
  const g = p.g;
  p.poly([[20, 20], [680, 20], [680, 880], [20, 880]], "#f1ece0", 8);
  g.fillStyle = "#1a1418"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold 46px Georgia, serif`; g.fillText("LATE EDITION", 350, 72);
  g.fillRect(40, 104, 620, 5); g.font = "bold 22px Georgia, serif"; g.fillText(date, 350, 126); g.fillRect(40, 142, 620, 3);
  g.font = `bold ${head[0].length > 12 ? 92 : 108}px ${ANTON}`; head.forEach((h, i) => g.fillText(h, 350, 220 + i * 112));
  const y0 = 220 + head.length * 112 - 20;
  g.fillStyle = "#6a6a70"; g.fillRect(40, y0, 300, 230);
  g.strokeStyle = "#f1ece0"; g.lineWidth = 8; g.beginPath(); g.moveTo(70, y0 + 150); g.lineTo(190, y0 + 90); g.lineTo(310, y0 + 70); g.stroke(); // a jet's silhouette line
  g.fillStyle = "#f1ece0"; g.beginPath(); g.ellipse(190, y0 + 92, 90, 12, -0.3, 0, 7); g.fill();
  g.fillStyle = "#8a8680"; for (let c = 0; c < 2; c++) for (let l = 0; l < 14; l++) g.fillRect(c ? 360 : 40, (c ? y0 : y0 + 250) + l * 18, c ? 300 : 300, 7);
};
/** a riveted counter board: "PRESSURE CYCLES" and a rolling number, 600 x 300 */
const counterDraw = (n: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[10, 10], [590, 10], [590, 290], [10, 290]], "#2a2e34", 8);
  g.fillStyle = "#d8dce0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold 44px ${ANTON}`; g.fillText("PRESSURE CYCLES", 300, 62);
  const s = String(n).padStart(4, "0");
  for (let i = 0; i < 4; i++) { g.fillStyle = "#101214"; g.fillRect(70 + i * 120, 110, 100, 150); g.fillStyle = "#ffd43b"; g.font = `bold 130px ${ANTON}`; g.fillText(s[i], 120 + i * 120, 190); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(70 + i * 120, 183, 100, 4); }
};
const bubbleDraw = (p: Pen) => { p.ell(32, 32, 26, 26, "rgba(220,250,255,0.35)", 3); p.ell(24, 22, 7, 5, "rgba(255,255,255,0.85)", 0); };
/** a fat arrow pointing up (canvas 160 x 220) */
const arrowDraw = (col: string) => (p: Pen) => p.poly([[80, 8], [152, 100], [108, 100], [108, 212], [52, 212], [52, 100], [8, 100]], col, 10);
const checkDraw = (p: Pen) => { p.ell(128, 128, 116, 116, "#2fb85a", 12); p.stroke([[70, 132], [112, 176], [190, 86]], 30, "#ffffff"); };
const xDraw = (p: Pen) => { p.ell(128, 128, 116, 116, "#e0302a", 12); p.stroke([[78, 78], [178, 178]], 30, "#ffffff"); p.stroke([[178, 78], [78, 178]], 30, "#ffffff"); };
const glowDraw = (r: number, gg: number, b: number) => (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, `rgba(${r},${gg},${b},0.95)`); gr.addColorStop(0.4, `rgba(${r},${gg},${b},0.45)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
/** a twisted piece of skin / debris (seed picks the shape), 128 x 128 */
const debrisDraw = (sd: number) => (p: Pen) => { const pts: [number, number][] = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, r = 30 + 30 * hh(k, sd); pts.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.6]); } p.poly(pts, k2(sd), 4); };
const k2 = (sd: number) => ["#c8ccd2", "#9aa0a8", "#e8e8ea", "#6a7078"][sd % 4];
/** a contrail: a long soft white streak, dense at the engine (left) and fading out (512 x 64) */
const streakDraw = (p: Pen) => { const g = p.g; for (let k = 0; k < 6; k++) { const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.03, `rgba(255,255,255,${0.16})`); gr.addColorStop(0.5, "rgba(250,252,255,0.09)"); gr.addColorStop(1, "rgba(250,252,255,0)"); g.fillStyle = gr; const hgt = 8 + k * 8; g.fillRect(0, 32 - hgt / 2, 512, hgt); } };
/** a crazed pane: a spider-web of cracks from the top-right corner (512 x 512 = the glass) */
const crazeDraw = (p: Pen) => {
  const g = p.g, ox = 470, oy = 42; g.lineCap = "round";
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.5 + (i / 8) * Math.PI * 0.5 + (hh(i, 3) - 0.5) * 0.15, L = 300 + 260 * hh(i, 4);
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * L * 0.5 + 10 * hh(i, 5), oy + Math.sin(a) * L * 0.5); g.lineTo(ox + Math.cos(a) * L, oy + Math.sin(a) * L); g.stroke(); }
  for (let r = 70; r < 520; r += 80 + 20 * hh(r, 6)) { g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.5 + (i / 8) * Math.PI * 0.5, rr = r * (0.9 + 0.2 * hh(i + r, 7)); const x = ox + Math.cos(a) * rr, y = oy + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
};
/** white condensation mist (a cluster of soft puffs), a = opacity */
const mistDraw = (a: number) => (p: Pen) => { const g = p.g; for (let i = 0; i < 9; i++) { const x = 200 + (hh(i, 1) - 0.5) * 200, y = 200 + (hh(i, 2) - 0.5) * 200, r = 60 + 70 * hh(i, 3), gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, `rgba(250,252,255,${(0.55 * a).toFixed(3)})`); gr.addColorStop(1, "rgba(250,252,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
/** a torn opening in the skin: a jagged dark gap with bent-back silver lips, k = length 0..1, wd = width (512 x 512, corner at 60,452) */
const tearDraw = (k: number, wd: number) => (p: Pen) => {
  const n = 10, L: [number, number][] = [], R: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * k, x = 60 + u * 300 + (hh(i, 11) - 0.5) * 24, y = 452 - u * 400 + (hh(i, 12) - 0.5) * 18, w = (1 - u / Math.max(0.01, k)) * wd * (0.7 + 0.6 * hh(i, 13)) + 3;
    L.push([x - w * 0.8, y - w * 0.6]); R.push([x + w * 0.8, y + w * 0.6]);
  }
  p.poly([...L.map(([x, y]) => [x - 6, y - 4] as [number, number]), ...R.slice().reverse().map(([x, y]) => [x + 6, y + 4] as [number, number])], "#d8dde4", 4);
  p.poly([...L, ...R.slice().reverse()], "#0a1216", 3);
};
const rainDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(220,230,240,0)"); gr.addColorStop(1, "rgba(220,230,240,0.55)"); g.fillStyle = gr; g.fillRect(5, 0, 6, 256); };
/** a contrail puff */
const trailDraw = (sd: number, a: number) => (p: Pen) => fxSmoke(p, sd, a);

/** stress flow lines round a cut-out, drawn over a 3.4 m panel (canvas 1024 = 3.4 m). square: kinks at the corners,
 *  lines crowd and glow red there (heat 0..1); round: smooth, evenly spread, warm orange. ph = flow phase 0..1 */
const PX = 1024 / 3.4;
const stressDraw = (square: boolean, heat: number, ph: number) => (p: Pen) => {
  const g = p.g, c = 512, hw = (square ? 0.45 : 0.39) * PX, hhh = (square ? 0.45 : 0.52) * PX, N = 15;
  g.lineCap = "round";
  for (let i = 0; i < N; i++) {
    const y0 = ((i + 0.5) / N - 0.5) * 3.0 * PX; // offset from the centre line
    const pts: [number, number][] = [];
    for (let xs = -1.6 * PX; xs <= 1.6 * PX; xs += 6) {
      let y = y0;
      const inside = Math.abs(y0) < hhh + 0.32 * PX;
      if (inside) {
        const sgn = y0 >= 0 ? 1 : -1, need = hhh + 0.03 * PX + Math.abs(y0) * (square ? 0.12 : 0.55) - Math.abs(y0) * 0;
        if (square) {
          // pushed out hard right at the corners (a sharp kink): a narrow, steep ramp
          const ramp = clamp01((hw + 0.12 * PX - Math.abs(xs)) / (0.12 * PX));
          const push = Math.max(0, need - Math.abs(y0) * 0.75) * ramp;
          y = y0 + sgn * push;
        } else {
          const span = hw + 0.9 * PX, u = clamp01(1 - Math.abs(xs) / span), bump = 0.5 - 0.5 * Math.cos(u * Math.PI);
          const push = Math.max(0, need - Math.abs(y0) * 0.75) * bump;
          y = y0 + sgn * push;
        }
      }
      pts.push([c + xs, c - y]);
    }
    // the base line, then (square) a red overlay that grows near each corner with the heat
    const path = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
    g.setLineDash([]); path(11, "rgba(30,10,10,0.5)"); path(6, "#ffb84a");
    if (square && heat > 0.01) for (let k = 1; k < pts.length; k++) {
      const [a, b] = pts[k], dx = Math.abs(a - c) - hw, dy = Math.abs(b - c) - hhh, dc = Math.hypot(dx, dy) / PX, hot = heat * Math.exp(-dc / 0.16);
      if (hot < 0.04) continue;
      g.strokeStyle = `rgba(255,${Math.round(60 * (1 - hot))},${Math.round(30 * (1 - hot))},${Math.min(1, hot * 1.4).toFixed(2)})`; g.lineWidth = 6 + 5 * hot;
      g.beginPath(); g.moveTo(pts[k - 1][0], pts[k - 1][1]); g.lineTo(a, b); g.stroke();
    }
    g.strokeStyle = "rgba(255,255,230,0.9)"; g.lineWidth = 4; g.setLineDash([22, 58]); g.lineDashOffset = -ph * 80; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.setLineDash([]);
  }
  if (square && heat > 0.01) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const gx = c + sx * hw, gy = c - sy * hhh, rad = (0.08 + 0.12 * heat) * PX, gr = g.createRadialGradient(gx, gy, 2, gx, gy, rad);
    gr.addColorStop(0, `rgba(255,40,20,${(0.85 * heat).toFixed(2)})`); gr.addColorStop(1, "rgba(255,40,20,0)"); g.fillStyle = gr; g.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
  }
};
/** a glowing partial trace of the rounded-rect window outline (k 0..1 of the perimeter), canvas 512 x 640 for w x h m */
const traceDraw = (k: number, w: number, h: number, r: number) => (p: Pen) => {
  const g = p.g, sx = 400 / w, cx = 256, cy = 320, W2 = (w / 2) * sx, H2 = (h / 2) * sx, R = r * sx;
  const path = new Path2D();
  path.moveTo(cx + W2, cy - H2 + R); path.arc(cx + W2 - R, cy - H2 + R, R, 0, -Math.PI / 2, true); path.lineTo(cx - W2 + R, cy - H2);
  path.arc(cx - W2 + R, cy - H2 + R, R, -Math.PI / 2, -Math.PI, true); path.lineTo(cx - W2, cy + H2 - R);
  path.arc(cx - W2 + R, cy + H2 - R, R, Math.PI, Math.PI / 2, true); path.lineTo(cx + W2 - R, cy + H2);
  path.arc(cx + W2 - R, cy + H2 - R, R, Math.PI / 2, 0, true); path.closePath();
  const per = 2 * (2 * W2 + 2 * H2) - (8 - 2 * Math.PI) * R;
  g.lineCap = "round"; g.setLineDash([per * k, per * 2]);
  g.strokeStyle = "rgba(255,210,60,0.35)"; g.lineWidth = 30; g.stroke(path);
  g.strokeStyle = "#ffd43b"; g.lineWidth = 12; g.stroke(path);
  g.strokeStyle = "#fffbe0"; g.lineWidth = 4; g.stroke(path);
};

// ---------------- 1 + 2: the hook (14 + 15 repeat it) ----------------
const shot1 = (_cam: CamInfo, t: number, out: Stage) => {
  // the modern window: calm; a soft glint slides across the pane now and then
  const [cx, , cz] = CAB_NEW, u = ((t * 0.35) % 1.6) - 0.3;
  if (u > 0 && u < 1) out.fx.push({ key: "glint", cw: 256, ch: 256, draw: glowDraw(255, 255, 255), x: cx - WIN_NEW.w / 2 + WIN_NEW.w * u, y: WIN_Y + 0.1 - 0.2 * u, z: cz + WALL_Z + 0.02, w: 0.14, h: 0.14, glow: 0.4, additive: true, soft: true });
};
const shot2 = (_cam: CamInfo, t: number, out: Stage) => {
  // the 1950s window: a crack runs out from the top-right corner, the cabin shakes, it bursts on "breaking"
  const [cx, , cz] = CAB_OLD, k = crackAt(t), wz = cz + WALL_Z + 0.045, crn: V3 = [cx + WIN_OLD.w / 2 - 0.01, WIN_Y + WIN_OLD.h / 2 - 0.01, wz];
  if (t > CRACK_T0 - 0.2) {
    const pulseK = 0.5 + 0.5 * Math.sin(t * 9);
    out.fx.push({ key: "hotCorner", cw: 256, ch: 256, draw: glowDraw(255, 60, 30), x: crn[0], y: crn[1], z: wz + 0.004, w: 0.14 + 0.05 * pulseK, h: 0.14 + 0.05 * pulseK, glow: 0.5, additive: true, soft: true });
    const S = 0.5; // canvas 512 = S metres; the corner sits at (60, 452)
    if (k > 0.02) out.fx.push({ key: `crack${q(k, 18)}`, cw: 512, ch: 512, draw: crackDraw(q(k, 18), 3, true), x: crn[0] + S * (0.5 - 60 / 512), y: crn[1] + S * (452 / 512 - 0.5), z: wz + 0.006, w: S, h: S });
  }
  if (t > BURST_T) {
    // decompression: the pane crazes, a fog of condensation bursts in, loose papers are sucked toward the window
    const b = t - BURST_T;
    out.fx.push({ key: "craze", cw: 512, ch: 512, draw: crazeDraw, x: cx, y: WIN_Y, z: wz + 0.004, w: WIN_OLD.w, h: WIN_OLD.h });
    out.fx.push({ key: `mist${q(clamp01(b / 1.4), 12)}`, cw: 400, ch: 400, draw: mistDraw(0.9 * (1 - clamp01(b / 1.4))), x: cx, y: WIN_Y - 0.05, z: wz + 0.25 + 0.4 * b, w: 0.4 + 1.6 * b, h: 0.4 + 1.6 * b, soft: true });
    for (let j = 0; j < 8; j++) {
      const u = clamp01((b - 0.05 * j) / 1.2); if (u <= 0 || u >= 1) continue;
      const e = u * u, sx = (hh(j, 1) - 0.5) * 0.5, sy = WIN_Y - 0.55 + hh(j, 2) * 0.3, sz = cz + WALL_Z + 1.2;
      out.fx.push({ key: `paper${q((t * 2.4 + j * 0.3) % 1, 10)}`, cw: 160, ch: 200, draw: paperDraw(q((t * 2.4 + j * 0.3) % 1, 10)), x: cx + sx + (crn[0] - cx - sx) * e, y: sy + (crn[1] - sy) * e + 0.12 * Math.sin(u * 9 + j), z: sz + (wz + 0.05 - sz) * e, w: 0.07 * (1 - 0.4 * e), h: 0.088 * (1 - 0.4 * e), rot: t * 7 + j });
    }
  }
};

// ---------------- 3: 1952, the take-off ----------------
const shot3 = (cam: CamInfo, t: number, out: Stage) => {
  const [ax, , az] = AIRFIELD, lifted = t > LIFT_T - 0.2;
  const crew: [number, number, number][] = Array.from({ length: 20 }, (_, i) => [-12 + i * 1.75 + (hh(i, 7) - 0.5) * 0.6, 36 + (hh(i, 8) - 0.5) * 1.6, i] as [number, number, number]);
  crew.forEach(([x, z, v], i) => {
    const ph = t * (lifted ? 7 : 2) + i;
    const fo: FrontOpts = lifted
      ? (i % 2 ? { gesture: "up", gk: q(Math.sin(ph), 8), expr: "laugh" } : { wave: q(Math.sin(ph), 10), expr: "grin", prop: i === 2 ? "hat" : null })
      : { expr: i % 3 ? "smile" : "grin", look: 1, prop: i === 4 ? "paper" : null, gesture: i === 1 ? "point" : undefined };
    actor(out, cam, W(10 + i, ENGINEER(v), "eng" + v + "_" + i), [ax + x, lifted ? 0.04 * Math.abs(Math.sin(ph * 0.5)) : 0, az + z], t, fo);
  });
  // a small jet blast of heat haze + dust behind the engines on the roll
  const p = takeoffAt(t);
  if (p.h < 3) for (let j = 0; j < 4; j++) {
    const v = ((t * 1.5 + j / 4) % 1);
    out.fx.push({ key: `dust${j}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (pp) => fxSmoke(pp, j, 0.35 * (1 - v)), x: ax + p.x + 19 + 10 * v, y: 0.6 + 1.2 * v, z: az - 4 + (j - 1.5) * 1.6, w: 3 + 4 * v, h: 2 + 3 * v, soft: true });
  }
  void cam;
};

// ---------------- 4: twice as high, twice as fast ----------------
const shot4 = (_cam: CamInfo, t: number, out: Stage) => {
  const tt = t - T0(4), cx = SKY[0] + 58 - COMET_V * tt, cy = SKY[1] + 12, cz = SKY[2] - 16;
  // contrails from the Comet's four engines (two each side, buried in the wing roots): streams of soft puffs behind
  for (const s of [-1, 1]) out.fx.push({ key: "streak", cw: 512, ch: 64, draw: streakDraw, x: cx + 18 + 40, y: cy - 0.2, z: cz + s * 2.2, w: 80, h: 1.6, soft: true });
  // the labels float between the two aircraft, riding with the camera
  const kh = pop(t, HIGH_T, 0.3), kf = pop(t, FAST_T, 0.3), lx = SKY[0] - PROP_V * tt + 15.5;
  if (kh > 0.01) out.fx.push({ key: "lblHigh", cw: 600, ch: 220, draw: bigText("2× HIGHER"), x: lx - 2, y: SKY[1] + 1.0, z: SKY[2] + 8, w: 12 * kh, h: 4.4 * kh });
  if (kh > 0.01) out.fx.push({ key: "upG", cw: 160, ch: 220, draw: arrowDraw("#ffd43b"), x: lx + 6.6, y: SKY[1] + 1.0, z: SKY[2] + 8, w: 1.9 * kh, h: 2.6 * kh });
  if (kf > 0.01) out.fx.push({ key: "lblFast", cw: 600, ch: 220, draw: bigText("2× FASTER"), x: lx - 2, y: SKY[1] - 2.6, z: SKY[2] + 8, w: 12 * kf, h: 4.4 * kf });
  if (kf > 0.01) out.fx.push({ key: "fwdG", cw: 160, ch: 220, draw: arrowDraw("#ffd43b"), x: lx - 10.4, y: SKY[1] - 2.6, z: SKY[2] + 8, w: 1.9 * kf, h: 2.6 * kf, rot: Math.PI / 2 });
};

// ---------------- 5: 1954, the headlines, the break-up ----------------
const shot5 = (cam: CamInfo, t: number, out: Stage) => {
  // smoke and debris from the break (the split is at x 17.2 on the Comet)
  const bb = Math.max(0, t - BREAK_T);
  const rootX = STORM[0] - 4 - 4 * bb, rootY = STORM[1] - 6 * bb * bb;
  if (bb > 0) {
    for (let j = 0; j < 10; j++) {
      const v = ((bb * 0.9 + j / 10) % 1), sd = j % 4;
      out.fx.push({ key: `smk${sd}_${q(1 - v, 8)}`, cw: 400, ch: 400, draw: (p) => fxSmoke(p, sd + 4, 0.75 * (1 - v)), x: rootX + 17.2 + 2 * bb + 4 * v, y: rootY + 1 + 5 * v - 2 * bb * bb * 0.5, z: STORM[2] + (hh(j, 2) - 0.5) * 3, w: 3 + 7 * v, h: 3 + 7 * v, soft: true });
    }
    for (let j = 0; j < 14; j++) {
      const sp = 3 + 6 * hh(j, 1), ang = hh(j, 2) * Math.PI * 2;
      out.fx.push({ key: `deb${j % 6}`, cw: 128, ch: 128, draw: debrisDraw(j % 6), x: rootX + 17.2 + Math.cos(ang) * sp * bb, y: rootY + Math.sin(ang) * sp * bb - 4.9 * bb * bb, z: STORM[2] + (hh(j, 3) - 0.5) * 6 * bb, w: 0.5 + 0.6 * hh(j, 4), h: 0.5 + 0.6 * hh(j, 4), rot: bb * (4 + 6 * hh(j, 5)) });
    }
    const fl = clamp01(1 - bb / 0.35);
    if (fl > 0) out.fx.push({ key: "flash", cw: 256, ch: 256, draw: glowDraw(255, 220, 160), x: rootX + 17.2, y: rootY, z: STORM[2] + 1, w: 14 * (0.6 + bb), h: 14 * (0.6 + bb), glow: 0.9 * fl, additive: true, soft: true });
  }
  // rain: streaks falling past the lens
  for (let j = 0; j < 26; j++) {
    const v = ((t * 1.7 + hh(j, 1)) % 1), d = 6 + 14 * hh(j, 2), p = ahead(cam, d, (hh(j, 3) - 0.5) * d * 0.6, (1 - 2 * v) * d * 0.5);
    out.fx.push({ key: "rain", cw: 16, ch: 256, draw: rainDraw, x: p[0], y: p[1], z: p[2], w: 0.012 * d, h: 0.16 * d, rot: 0.25, soft: true });
  }
  // the two newspapers spin onto the screen (in front of the camera)
  const heads: [number, string[], string, number][] = [[HEAD1_T, ["JET AIRLINER", "LOST OVER SEA"], "JANUARY 1954", -1], [HEAD2_T, ["SECOND COMET", "BREAKS UP"], "APRIL 1954", 1]];
  for (const [t0, h, d, side] of heads) {
    const u = clamp01((t - t0) / 0.45), off = clamp01((t - (BREAK_T - 0.3)) / 0.35);
    if (u <= 0 || off >= 1) continue;
    const e = 1 - (1 - u) ** 3, spin = (1 - e) * Math.PI * 4 + off * side * 1.5, sc = (0.15 + 0.85 * e) * (1 + 0.6 * off);
    const p = ahead(cam, side > 0 ? 8.4 : 9.4, side * 0.85 + side * 4.5 * off * off, (side > 0 ? -0.75 : 0.45) + 0.08 * Math.sin((t - t0) * 2));
    out.fx.push({ key: `news${side}`, cw: 700, ch: 900, draw: paperFront(h, d), x: p[0], y: p[1], z: p[2], w: 2.15 * sc, h: 2.76 * sc, rot: spin + side * 0.1 });
  }
};

// ---------------- 6: the water tank ----------------
const shot6 = (cam: CamInfo, t: number, out: Stage) => {
  const [hx, , hz] = HANGAR, wy = TANK.hgt + 0.12, wz = hz + TANK.wid / 2 + 0.9;
  const pumping = t > PUMP_T0;
  const crew: [number, number, string][] = [[-9, 0, "paper"], [-3.5, 1, "none"], [3.5, 2, "paper"], [9, 3, "none"]];
  crew.forEach(([dx, v, pr], i) => {
    const fo: FrontOpts = pumping
      ? (pr === "paper" ? { prop: "paper", expr: "stern", look: -1, gesture: "write", gk: q(Math.sin(t * 5 + i), 6) } : { gesture: i === 1 ? "point" : "cross", expr: i === 3 ? "nervous" : "stern", look: 1 })
      : { expr: "neutral", look: -1, gesture: i === 1 ? "point" : undefined, prop: pr === "paper" ? "paper" : null };
    actor(out, cam, W(30 + i, INSPECTOR(v), "insp" + v + i), [hx + dx, wy, wz + 0.2], t, fo);
  });
  actor(out, cam, W(36, INSPECTOR(4), "insp4desk"), [hx + TANK.len / 2 + 6.5, 0, hz + TANK.wid / 2 + 2.4], t, pumping ? { gesture: "row", gk: q(0.5 + 0.5 * Math.sin(((t - PUMP_T0) / 0.62) * Math.PI * 2), 6), expr: "stern" } : { expr: "neutral", look: 1 });
  // the counter board on its stand at the tank's end; bubbles once it is filled
  { const bp = ahead(cam, 5, -0.5, -1.95); out.fx.push({ key: `cnt${cyclesAt(t)}`, cw: 600, ch: 300, draw: counterDraw(Math.max(1, cyclesAt(t))), x: bp[0], y: bp[1], z: bp[2], w: 1.15, h: 0.575, glow: 1 }); }
  const fill = smooth((t - FILL_T0) / (FILL_T1 - FILL_T0));
  if (fill > 0.05) for (let j = 0; j < 14; j++) {
    const v = ((t * 0.7 + j / 14) % 1), x = hx - TANK.len / 2 + 2 + hh(j, 1) * (TANK.len - 4);
    out.fx.push({ key: "bubble", cw: 64, ch: 64, draw: bubbleDraw, x, y: 0.5 + (TANK.hgt - 1) * fill * v, z: hz + (hh(j, 2) - 0.5) * (TANK.wid - 1.5), w: 0.35, h: 0.35 });
  }
  // a splash ring of foam where the water meets the hull when it is pumped
  if (pumping) { const k = pumpPulse(t, PUMP_T0); out.fx.push({ key: "pumpGlow", cw: 256, ch: 256, draw: glowDraw(140, 220, 255), x: hx + TANK.len / 2 + 9, y: 2.2, z: hz + TANK.wid / 2 - 1, w: 3 * (0.6 + 0.4 * k), h: 3 * (0.6 + 0.4 * k), glow: 0.3 * k, additive: true, soft: true }); }
};

// ---------------- 7: underwater, the tear from the corner ----------------
const shot7 = (_cam: CamInfo, t: number, out: Stage) => {
  const [px, py, pz] = PANEL_W, crn: V3 = [px + 0.45 + 0.08, py + 0.45 + 0.08, pz + 0.07];
  const k = pumpPulse(t, PUMP_T0), rip = clamp01((t - RIP_T) / 0.7);
  out.fx.push({ key: "hotCornerW", cw: 256, ch: 256, draw: glowDraw(255, 70, 30), x: crn[0], y: crn[1], z: crn[2] + 0.01, w: 0.5 + 0.25 * k + 0.4 * rip, h: 0.5 + 0.25 * k + 0.4 * rip, glow: 0.4 + 0.3 * k, additive: true, soft: true });
  const pre = clamp01((t - (RIP_T - 1.0)) / 1.0) * 0.3;
  const S = 1.1, at = { x: crn[0] + S * (0.5 - 60 / 512) - 0.03, y: crn[1] + S * (452 / 512 - 0.5) - 0.03, z: crn[2] + 0.02, w: S, h: S };
  if (rip <= 0 && pre > 0.02) out.fx.push({ key: `crackW${q(pre, 20)}`, cw: 512, ch: 512, draw: crackDraw(q(pre, 20), 7, true), ...at });
  if (rip > 0) out.fx.push({ key: `tearW${q(rip, 20)}`, cw: 512, ch: 512, draw: tearDraw(0.2 + 0.8 * q(rip, 20), 10 + 34 * q(rip, 20)), ...at });
  for (let j = 0; j < 16; j++) {
    const v = ((t * (rip > 0 ? 0.9 : 0.35) + j / 16) % 1), x = px - 1.6 + hh(j, 1) * 3.6;
    out.fx.push({ key: "bubble", cw: 64, ch: 64, draw: bubbleDraw, x: rip > 0 && j < 8 ? crn[0] + 0.3 * hh(j, 3) + 0.2 * v : x, y: py - 1.6 + 3.4 * v, z: pz + 0.3 + hh(j, 2) * 1.2, w: 0.08 + 0.06 * hh(j, 4), h: 0.08 + 0.06 * hh(j, 4) });
  }
};

// ---------------- 8: every flight the cabin puffs up ----------------
const shot8 = (_cam: CamInfo, t: number, out: Stage) => {
  const tt = t - T0(8), rx = SKY[0] - COMET_V * tt, ry = SKY[1], pk = pumpPulse(t, PUFF_T0, 0.9);
  for (const x of [5.5, 9.5, 13.5, 17.5, 21.5]) for (const s of [1, -1]) {
    const d = 2.6 + 1.2 * pk;
    out.fx.push({ key: s > 0 ? "upR" : "dnR", cw: 160, ch: 220, draw: arrowDraw("#ff5a3a"), x: rx + x, y: ry + s * d, z: SKY[2] + 1.8, w: 1.5 * (0.6 + 0.6 * pk), h: 2.0 * (0.6 + 0.6 * pk), rot: s > 0 ? 0 : Math.PI });
  }
};

// ---------------- 9 + 10: the stress flow round the cut-outs ----------------
const shot9 = (_cam: CamInfo, t: number, out: Stage) => {
  const heat = smooth((t - HOT_T) / 1.6), ph = q((t * 0.9) % 1, 24);
  out.fx.push({ key: `stS${q(heat, 12)}_${ph}`, cw: 1024, ch: 1024, draw: stressDraw(true, q(heat, 12), ph), x: PANEL[0], y: PANEL[1], z: PANEL[2] + 0.09, w: 3.4, h: 3.4 });
  const ck = clamp01((t - CRACK9_T) / 0.6);
  if (ck > 0.01) { const S = 1.3; for (const [sx, sy, sd] of [[1, 1, 2], [-1, -1, 5]] as const) out.fx.push({ key: `crack9_${sd}_${q(ck, 14)}`, cw: 512, ch: 512, draw: crackDraw(q(ck, 14), sd, true), x: PANEL[0] + sx * (0.45 + S * (0.5 - 60 / 512)), y: PANEL[1] + sy * (0.45 + S * (452 / 512 - 0.5)), z: PANEL[2] + 0.1, w: S * sx, h: S * sy }); }
  if (ck > 0.3) { const k = pop(t, CRACK9_T + 0.4, 0.3); out.fx.push({ key: "xMark", cw: 256, ch: 256, draw: xDraw, x: PANEL[0] + 0.6, y: PANEL[1] + 0.56, z: PANEL[2] + 0.14, w: 0.42 * k, h: 0.42 * k }); }
};
const shot10 = (_cam: CamInfo, t: number, out: Stage) => {
  const ph = q((t * 0.9) % 1, 24), on = smooth((t - EVEN_T + 1.2) / 0.5);
  out.fx.push({ key: `stR_${ph}`, cw: 1024, ch: 1024, draw: stressDraw(false, 0, ph), x: PANEL[0], y: PANEL[1], z: PANEL[2] + 0.09, w: 3.4 * (0.98 + 0.02 * on), h: 3.4 * (0.98 + 0.02 * on) });
  const k = pop(t, NOWEAK_T, 0.3);
  if (k > 0.01) out.fx.push({ key: "check", cw: 256, ch: 256, draw: checkDraw, x: PANEL[0] + 0.56, y: PANEL[1] + 0.6, z: PANEL[2] + 0.14, w: 0.42 * k, h: 0.42 * k });
};

// ---------------- 11: every passenger plane since ----------------
const shot11 = (_cam: CamInfo, t: number, out: Stage) => {
  const tt = t - T0(11);
  [[0, 0, 0], [-30, 14, -80], [34, -9, -40]].forEach(([dx, dy, dz], i) => {
    const x = SKY[0] - 40 * tt - 6 + dx, y = SKY[1] + dy + Math.sin(t * 0.8 + i) * 0.6, z = SKY[2] + dz;
    for (const s of [-1, 1]) out.fx.push({ key: "streak", cw: 512, ch: 64, draw: streakDraw, x: x + 17 + 50, y: y - 2.25, z: z + s * 5.75, w: 100, h: 2.2, soft: true });
  });
};

// ---------------- 12: the passenger by the window ----------------
const shot12 = (cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAB_NEW, look = t > LOOK_T;
  const ph = t % 4.2, sipK = ph > 2.8 ? Math.sin(clamp01((ph - 2.8) / 1.2) * Math.PI) : 0, sip = sipK > 0.5;
  actor(out, cam, W(50, PASSENGER, "pax"), [cx + 0.4, 0.36, cz + WALL_Z + 0.42], t,
    look ? { mode: "sit", gesture: "point", expr: "smile", look: -1, facing: -1 } : { mode: "sit", prop: "drink", gk: q(sipK, 6), expr: sip ? "smile_closed" : "relief", look: -1, headTilt: q(4 * Math.sin(t * 0.8), 2) }, 0.9, false, look ? mirrored : front);
};

// ---------------- 13: the curve ----------------
const shot13 = (_cam: CamInfo, t: number, out: Stage) => {
  const [cx, , cz] = CAB_NEW, k = clamp01((t - TRACE_T0) / 1.3), m = 0.018;
  if (k > 0.01) out.fx.push({ key: `trace${q(k, 30)}`, cw: 512, ch: 640, draw: traceDraw(q(k, 30), WIN_NEW.w + 2 * m, WIN_NEW.h + 2 * m, WIN_NEW.r + m), x: cx, y: WIN_Y, z: cz + WALL_Z + 0.085, w: (WIN_NEW.w + 2 * m) * 512 / 400, h: (WIN_NEW.w + 2 * m) * 640 / 400, glow: 0.6 });
};

const SHOTS_FN = [shot1, shot2, shot3, shot4, shot5, shot6, shot7, shot8, shot9, shot10, shot11, shot12, shot13];
/** everything with a face or a puff in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const al = alias(id);
  setLight(SHOTS[al.id - 1].light);
  findSun(cam, SUN);
  SHOTS_FN[al.id - 1](cam, t + al.df / FPS, out);
  void add; void BURST_T;
  return out;
};
export { FPS };
