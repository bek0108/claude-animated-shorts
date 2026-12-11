// The on-screen text cards of the user's script, in the top band (y ~ 190-520, clear of the platform's top UI and of the
// captions at ~70%): Montserrat Black caps, white with a dark outline, the key words in yellow, a small pop in. Icons
// (plate, tyre, book, star) are SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "./fonts.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean; red?: boolean; blue?: boolean };
type Icon = "tower" | "storm" | "wow" | "scale";
type Row = { segs: Seg[]; from: number; icon?: Icon; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const HOOK: Row[] = [
  { segs: [{ text: "660-TON BALL", hi: true }], from: -999, size: 86 },
  { segs: [{ text: "INSIDE" }], from: -999, icon: "tower", size: 86 },
];
const F = (t: number) => Math.round(t * FPS);
const CARDS: Card[] = [
  { a: 0, b: CUTS[2], rows: HOOK },
  { a: CUTS[2], b: CUTS[8], rows: [
    { segs: [{ text: "508 M TALL", hi: true }], from: CUTS[2], size: 84 },
    { segs: [{ text: "TYPHOONS +" }], from: CUTS[4], icon: "storm", size: 72 },
    { segs: [{ text: "EARTHQUAKES", red: true }], from: CUTS[5], size: 72 },
  ] },
  { a: CUTS[10], b: CUTS[15], rows: [
    { segs: [{ text: "BUILDING GOES" }, { text: "→", red: true }], from: CUTS[10], size: 70 },
    { segs: [{ text: "BALL GOES" }, { text: "←", blue: true }], from: CUTS[11], size: 70 },
    { segs: [{ text: "UP TO 40% LESS SWAY", hi: true }], from: CUTS[14], size: 62 },
  ] },
  { a: CUTS[15], b: CUTS[20], rows: [
    { segs: [{ text: "2015 TYPHOON", red: true }], from: CUTS[15], icon: "storm", size: 80 },
    { segs: [{ text: "→" }, { text: "BALL SWUNG 1 M", hi: true }], from: CUTS[17], icon: "wow", size: 70 },
  ] },
  { a: CUTS[20], b: CUTS[22], rows: [
    { segs: [{ text: "A BALL HOLDS" }], from: CUTS[20], size: 84 },
    { segs: [{ text: "IT STEADY", hi: true }], from: CUTS[20], icon: "scale", size: 84 },
  ] },
  { a: CUTS[22], b: TOTAL, rows: HOOK },
];
void wt; void F;

const box = (s: number, w: number): React.CSSProperties => ({ marginLeft: 18, overflow: "visible", width: s * w, height: s });
const TowerI: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 60 100" style={box(s, 0.6)}>
    {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M${18 - 0} ${88 - k * 12} L${42} ${88 - k * 12} L${46} ${76 - k * 12} L${14} ${76 - k * 12} Z`} fill="#5fb0a8" stroke="#141016" strokeWidth={4} strokeLinejoin="round" />)}
    <line x1={30} y1={16} x2={30} y2={2} stroke="#141016" strokeWidth={6} /><line x1={30} y1={16} x2={30} y2={3} stroke="#e8eef0" strokeWidth={3} />
    <circle cx={30} cy={36} r={6} fill="#FFC93B" stroke="#141016" strokeWidth={3} />
  </svg>
);
const StormI: React.FC<{ s: number; f: number }> = ({ s, f }) => (
  <svg viewBox="0 0 100 100" style={{ ...box(s, 1), transform: `rotate(${10 * Math.sin(f / 5)}deg)` }}>
    {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={50 + (k % 2 ? 6 : -6)} cy={16 + k * 16} rx={40 - k * 7} ry={8} fill="none" stroke="#141016" strokeWidth={10} />)}
    {[0, 1, 2, 3, 4].map((k) => <ellipse key={"w" + k} cx={50 + (k % 2 ? 6 : -6)} cy={16 + k * 16} rx={40 - k * 7} ry={8} fill="none" stroke="#c8d8f0" strokeWidth={5} />)}
  </svg>
);
const WowI: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 100 100" style={box(s, 1)}>
    <circle cx={50} cy={50} r={44} fill="#FFD43B" stroke="#141016" strokeWidth={7} />
    <circle cx={34} cy={38} r={7} fill="#141016" /><circle cx={66} cy={38} r={7} fill="#141016" /><ellipse cx={50} cy={68} rx={10} ry={13} fill="#141016" />
  </svg>
);
const ScaleI: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const a = 6 * Math.sin(f / 10);
  return (
    <svg viewBox="0 0 110 100" style={box(s, 1.1)}>
      <line x1={55} y1={20} x2={55} y2={90} stroke="#141016" strokeWidth={10} /><line x1={55} y1={20} x2={55} y2={90} stroke="#E8C24A" strokeWidth={5} />
      <rect x={30} y={86} width={50} height={10} rx={4} fill="#E8C24A" stroke="#141016" strokeWidth={4} />
      <g transform={`rotate(${a} 55 24)`}><line x1={12} y1={24} x2={98} y2={24} stroke="#141016" strokeWidth={9} /><line x1={12} y1={24} x2={98} y2={24} stroke="#E8C24A" strokeWidth={4} />
        <path d="M2 50 Q14 64 26 50 Z" fill="#E8C24A" stroke="#141016" strokeWidth={4} /><path d="M84 50 Q96 64 108 50 Z" fill="#E8C24A" stroke="#141016" strokeWidth={4} />
        <line x1={14} y1={24} x2={6} y2={50} stroke="#141016" strokeWidth={3} /><line x1={14} y1={24} x2={22} y2={50} stroke="#141016" strokeWidth={3} /><line x1={96} y1={24} x2={88} y2={50} stroke="#141016" strokeWidth={3} /><line x1={96} y1={24} x2={104} y2={50} stroke="#141016" strokeWidth={3} /></g>
    </svg>
  );
};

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
                color: sg.red ? "#FF4A3A" : sg.blue ? "#4AA8FF" : sg.hi ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: `${Math.round(size * 0.17)}px #141016`, paintOrder: "stroke fill",
                textShadow: "0 7px 0 rgba(20,16,22,0.9)", whiteSpace: "nowrap",
              }}>{sg.text}</span>
            ))}
            {r.icon === "tower" && <TowerI s={size * 1.0} />}
            {r.icon === "storm" && <StormI s={size * 0.9} f={f} />}
            {r.icon === "wow" && <WowI s={size * 0.85} />}
            {r.icon === "scale" && <ScaleI s={size * 0.9} f={f} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
