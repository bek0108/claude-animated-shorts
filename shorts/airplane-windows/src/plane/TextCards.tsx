// The on-screen text cards of the user's script, in the top band (y ~ 190-440, clear of the platform's top UI and of
// the captions in the lower third): Anton caps, white with a thick black outline, the key words in yellow, a small pop
// in. Icons (plane, drop, check, eyes) are drawn in SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "@fontsource/anton/400.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean; red?: boolean };
type Row = { segs: Seg[]; from: number; icon?: "plane" | "drop" | "check" | "eyes"; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const HOOK: Card["rows"] = [
  { segs: [{ text: "SQUARE WINDOWS" }], from: -999, size: 100 },
  { segs: [{ text: "=" }, { text: "DANGER", red: true }], from: -999, icon: "plane", size: 100 },
];
const CARDS: Card[] = [
  { a: 0, b: CUTS[1], rows: HOOK },
  { a: CUTS[1], b: CUTS[4], rows: [
    { segs: [{ text: "WORLD'S FIRST" }], from: CUTS[1], size: 84 },
    { segs: [{ text: "JET AIRLINER", hi: true }], from: CUTS[1], icon: "plane", size: 84 },
    { segs: [{ text: "→" }, { text: "1954:" }, { text: "2 CRASHES", red: true }], from: CUTS[3], size: 84 },
  ] },
  { a: CUTS[4], b: CUTS[8], rows: [
    { segs: [{ text: "GIANT WATER" }, { text: "TANK TEST", hi: true }], from: CUTS[4], icon: "drop", size: 80 },
    { segs: [{ text: "→" }, { text: "STRESS PILES UP" }], from: CUTS[7], size: 80 },
    { segs: [{ text: "IN CORNERS", red: true }], from: CUTS[7], size: 80 },
  ] },
  { a: CUTS[8], b: CUTS[10], rows: [
    { segs: [{ text: "ROUND" }, { text: "=" }], from: CUTS[8], size: 92 },
    { segs: [{ text: "STRESS SPREADS OUT", hi: true }], from: CUTS[8], icon: "check", size: 80 },
  ] },
  { a: CUTS[10], b: CUTS[12], rows: [
    { segs: [{ text: "LOOK AT YOUR" }], from: CUTS[10], size: 100 },
    { segs: [{ text: "WINDOW", hi: true }], from: CUTS[10], icon: "eyes", size: 100 },
  ] },
  { a: CUTS[12], b: TOTAL, rows: HOOK },
];
void wt; void FPS;

const box = (s: number, w: number): React.CSSProperties => ({ marginLeft: 18, overflow: "visible", width: s * w, height: s });
const PlaneIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 140 100" style={box(s, 1.4)}>
    <g transform="rotate(-18 70 50)" stroke="#1a1418" strokeWidth={6} strokeLinejoin="round">
      <path d="M8 50 Q8 42 22 42 L112 42 Q132 44 136 50 Q132 56 112 58 L22 58 Q8 58 8 50 Z" fill="#F4F6F8" />
      <path d="M60 44 L84 8 L96 8 L84 44 Z" fill="#DDE2E8" /><path d="M60 56 L84 92 L96 92 L84 56 Z" fill="#DDE2E8" />
      <path d="M14 44 L6 22 L16 22 L30 44 Z" fill="#DDE2E8" />
    </g>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={46 + i * 16} y={40 - i * 5.2} width={8} height={9} rx={4} fill="#2f6fc8" transform="rotate(-18 70 50)" />)}
  </svg>
);
const DropIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 80 100" style={box(s, 0.8)}>
    <path d="M40 6 Q72 52 70 66 Q68 94 40 94 Q12 94 10 66 Q8 52 40 6 Z" fill="#4AA8FF" stroke="#1a1418" strokeWidth={7} strokeLinejoin="round" />
    <ellipse cx={28} cy={62} rx={7} ry={13} fill="#D8EEFF" />
  </svg>
);
const CheckIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 100 100" style={box(s, 1)}>
    <rect x={6} y={6} width={88} height={88} rx={18} fill="#2FB85A" stroke="#1a1418" strokeWidth={7} />
    <path d="M26 52 L44 70 L76 32" fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const EyesIcon: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const dx = 6 * Math.sin(f / 9);
  return (
    <svg viewBox="0 0 130 100" style={box(s, 1.3)}>
      {[36, 94].map((x) => <g key={x}><ellipse cx={x} cy={50} rx={27} ry={40} fill="#fff" stroke="#1a1418" strokeWidth={7} /><circle cx={x + dx - 6} cy={56} r={13} fill="#1a1418" /><circle cx={x + dx - 10} cy={51} r={4} fill="#fff" /></g>)}
    </svg>
  );
};

export const TextCards: React.FC = () => {
  const f = useCurrentFrame();
  const c = CARDS.find((k) => f >= k.a && f < k.b);
  if (!c) return null;
  return (
    <AbsoluteFill style={{ top: 190, height: 330, alignItems: "center", justifyContent: "flex-start" }}>
      {c.rows.map((r, i) => {
        if (f < r.from) return null;
        const age = r.from < 0 ? 99 : f - Math.max(r.from, c.a), k = age < 7 ? 0.55 + 0.45 * Math.sin(((age + 1) / 8) * Math.PI * 0.5) * 1.12 : 1;
        const size = r.size ?? 100;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.min(1.06, k)})`, marginTop: i ? -6 : 0 }}>
            {r.segs.map((sg, j) => (
              <span key={j} style={{
                fontFamily: "Anton", fontSize: size, lineHeight: 1.12, letterSpacing: 1.5, marginLeft: j ? 22 : 0,
                color: sg.red ? "#FF4A3A" : sg.hi ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: `${Math.round(size * (sg.text.includes("=") || sg.text.includes("→") ? 0.06 : 0.15))}px #000`, paintOrder: "stroke fill",
                textShadow: "0 8px 0 rgba(0,0,0,0.85)", whiteSpace: "nowrap",
              }}>{sg.text}</span>
            ))}
            {r.icon === "plane" && <PlaneIcon s={size * 0.8} />}
            {r.icon === "drop" && <DropIcon s={size * 0.8} />}
            {r.icon === "check" && <CheckIcon s={size * 0.78} />}
            {r.icon === "eyes" && <EyesIcon s={size * 0.8} f={f} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
