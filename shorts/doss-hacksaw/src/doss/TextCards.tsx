// The on-screen text cards of the user's script, in the top band (y ~ 190-520, clear of the platform's top UI and of the
// captions at ~70%): Montserrat Black caps, white with a dark outline, the key words in yellow, a small pop in. Icons
// (plate, tyre, book, star) are SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "./fonts.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean; red?: boolean };
type Icon = "medal" | "rope";
type Row = { segs: Seg[]; from: number; icon?: Icon; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const HOOK: Row[] = [
  { segs: [{ text: "NO GUN.", red: true }], from: -999, size: 88 },
  { segs: [{ text: "~75 LIVES SAVED.", hi: true }], from: -999, icon: "medal", size: 80 },
];
const F = (t: number) => Math.round(t * FPS);
const CARDS: Card[] = [
  { a: 0, b: CUTS[3], rows: HOOK },
  { a: CUTS[4], b: CUTS[9], rows: [
    { segs: [{ text: "DESMOND DOSS", hi: true }], from: CUTS[4], size: 86 },
    { segs: [{ text: "→" }, { text: "\u201cCOWARD\u201d", red: true }], from: CUTS[8], size: 80 },
  ] },
  { a: CUTS[9], b: CUTS[15], rows: [
    { segs: [{ text: "HACKSAW RIDGE,", hi: true }], from: CUTS[9], size: 80 },
    { segs: [{ text: "OKINAWA 1945" }], from: CUTS[9], size: 72 },
    { segs: [{ text: "→" }, { text: "HE STAYED.", red: true }], from: CUTS[14], size: 80 },
  ] },
  { a: CUTS[16], b: CUTS[20], rows: [
    { segs: [{ text: "ONE BY ONE", hi: true }], from: CUTS[16], icon: "rope", size: 84 },
    { segs: [{ text: "→" }, { text: "~75 MEN SAVED", hi: true }], from: CUTS[19], size: 76 },
  ] },
  { a: CUTS[20], b: CUTS[22], rows: [
    { segs: [{ text: "MEDAL" }], from: CUTS[20], size: 88 },
    { segs: [{ text: "OF HONOR", hi: true }], from: CUTS[20], icon: "medal", size: 88 },
  ] },
  { a: CUTS[22], b: TOTAL, rows: HOOK },
];
void wt; void F;

const box = (s: number, w: number): React.CSSProperties => ({ marginLeft: 18, overflow: "visible", width: s * w, height: s });
const Medal: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const pts = Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 15 : 34, a = -Math.PI / 2 + (k * Math.PI) / 5; return `${50 + r * Math.cos(a)},${66 + r * Math.sin(a)}`; }).join(" ");
  return (
    <svg viewBox="0 0 100 100" style={{ ...box(s, 1), transform: `rotate(${5 * Math.sin(f / 9)}deg)` }}>
      <path d="M22 4 L50 34 L78 4" fill="none" stroke="#1a1418" strokeWidth={16} strokeLinejoin="round" /><path d="M22 4 L50 34 L78 4" fill="none" stroke="#7ab4e8" strokeWidth={9} strokeLinejoin="round" />
      <polygon points={pts} fill="#E8C24A" stroke="#1a1418" strokeWidth={5} strokeLinejoin="round" /><circle cx={50} cy={66} r={7} fill="#3a6ab8" />
    </svg>
  );
};
const Rope: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 110 100" style={box(s, 1.1)}>
    <path d="M10 80 Q30 20 55 50 Q80 80 70 40 Q60 10 40 30 Q25 45 50 60 Q75 75 100 20" fill="none" stroke="#1a1418" strokeWidth={17} strokeLinecap="round" />
    <path d="M10 80 Q30 20 55 50 Q80 80 70 40 Q60 10 40 30 Q25 45 50 60 Q75 75 100 20" fill="none" stroke="#D8C49A" strokeWidth={9} strokeLinecap="round" />
  </svg>
);

export const TextCards: React.FC = () => {
  const f = useCurrentFrame();
  const c = CARDS.find((k) => f >= k.a && f < k.b);
  if (!c) return null;
  return (
    <AbsoluteFill style={{ top: 196, height: 340, alignItems: "center", justifyContent: "flex-start" }}>
      {c.rows.map((r, i) => {
        if (f < r.from) return null;
        const age = r.from < 0 ? 99 : f - Math.max(r.from, c.a), k = age < 7 ? 0.55 + 0.45 * Math.sin(((age + 1) / 8) * Math.PI * 0.5) * 1.12 : 1;
        const size = r.size ?? 80;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.min(1.06, k)})`, marginTop: i ? 2 : 0 }}>
            {r.segs.map((sg, j) => (
              <span key={j} style={{
                fontFamily: "Montserrat", fontWeight: 900, fontSize: size, lineHeight: 1.14, letterSpacing: 0.5, marginLeft: j ? 20 : 0,
                color: sg.red ? "#FF4A3A" : sg.hi ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: `${Math.round(size * 0.17)}px #141016`, paintOrder: "stroke fill",
                textShadow: "0 7px 0 rgba(20,16,22,0.9)", whiteSpace: "nowrap",
              }}>{sg.text}</span>
            ))}
            {r.icon === "medal" && <Medal s={size * 0.95} f={f} />}
            {r.icon === "rope" && <Rope s={size * 0.85} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
