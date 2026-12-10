// The on-screen text cards of the user's script, in the top band (y ~ 190-520, clear of the platform's top UI and of the
// captions at ~70%): Montserrat Black caps, white with a dark outline, the key words in yellow, a small pop in. Icons
// (plate, tyre, book, star) are SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "./fonts.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean; red?: boolean };
type Icon = "plate" | "tire" | "book" | "star";
type Row = { segs: Seg[]; from: number; icon?: Icon; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const HOOK: Row[] = [
  { segs: [{ text: "CHEF AWARD" }], from: -999, icon: "plate", size: 84 },
  { segs: [{ text: "=" }, { text: "TIRE COMPANY", hi: true }], from: -999, icon: "tire", size: 84 },
];
const F = (t: number) => Math.round(t * FPS);
const CARDS: Card[] = [
  { a: 0, b: CUTS[1], rows: HOOK },
  { a: F(wt(3, "fewer")) - 2, b: CUTS[6], rows: [
    { segs: [{ text: "FEWER THAN" }, { text: "3,000 CARS", hi: true }], from: F(wt(3, "fewer")) - 2, size: 70 },
    { segs: [{ text: "IN FRANCE" }], from: F(wt(3, "fewer")) - 2, size: 70 },
  ] },
  { a: CUTS[6], b: CUTS[12], rows: [
    { segs: [{ text: "FREE GUIDE", hi: true }], from: CUTS[6], icon: "book", size: 80 },
    { segs: [{ text: "→" }, { text: "DRIVE MORE =" }], from: CUTS[8], size: 66 },
    { segs: [{ text: "BUY MORE TIRES", hi: true }], from: CUTS[8], icon: "tire", size: 66 },
  ] },
  { a: CUTS[13], b: CUTS[18], rows: [
    { segs: [{ text: "1926:", hi: true }, { text: "FIRST" }], from: CUTS[13], size: 76 },
    { segs: [{ text: "MICHELIN STAR", hi: true }], from: CUTS[13], icon: "star", size: 76 },
  ] },
  { a: CUTS[18], b: CUTS[20], rows: [
    { segs: [{ text: "100 YEARS" }], from: CUTS[18], size: 80 },
    { segs: [{ text: "OF STARS", hi: true }], from: CUTS[18], icon: "star", size: 80 },
  ] },
  { a: CUTS[20], b: TOTAL, rows: HOOK },
];

const box = (s: number, w: number): React.CSSProperties => ({ marginLeft: 18, overflow: "visible", width: s * w, height: s });
const Plate: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 140 100" style={box(s, 1.4)}>
    <path d="M14 12 L14 40 M24 12 L24 40 M34 12 L34 40 M14 40 Q24 52 34 40 M24 48 L24 92" fill="none" stroke="#1a1418" strokeWidth={12} strokeLinecap="round" />
    <path d="M14 12 L14 40 M24 12 L24 40 M34 12 L34 40 M14 40 Q24 52 34 40 M24 48 L24 92" fill="none" stroke="#e9edf2" strokeWidth={5} strokeLinecap="round" />
    <circle cx={82} cy={52} r={34} fill="#ffffff" stroke="#1a1418" strokeWidth={7} /><circle cx={82} cy={52} r={21} fill="#eef1f5" stroke="#c8ced6" strokeWidth={3} />
    <path d="M128 10 Q142 44 128 56 L128 92" fill="none" stroke="#1a1418" strokeWidth={12} strokeLinecap="round" />
    <path d="M128 10 Q142 44 128 56 L128 92" fill="none" stroke="#e9edf2" strokeWidth={5} strokeLinecap="round" />
  </svg>
);
const Tire: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 100 100" style={box(s, 1)}>
    <circle cx={50} cy={50} r={45} fill="#2a2a30" stroke="#1a1418" strokeWidth={6} />
    {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <line key={i} x1={50 + 36 * Math.cos(a)} y1={50 + 36 * Math.sin(a)} x2={50 + 44 * Math.cos(a)} y2={50 + 44 * Math.sin(a)} stroke="#5a5a62" strokeWidth={4} />; })}
    <circle cx={50} cy={50} r={24} fill="#c8ced6" stroke="#1a1418" strokeWidth={5} /><circle cx={50} cy={50} r={8} fill="#6a6e76" />
  </svg>
);
const Book: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 80 100" style={box(s, 0.8)}>
    <rect x={8} y={6} width={64} height={88} rx={6} fill="#c8282e" stroke="#1a1418" strokeWidth={6} />
    <rect x={8} y={6} width={12} height={88} fill="#8a1a1e" /><line x1={30} y1={36} x2={62} y2={36} stroke="#e8c45a" strokeWidth={6} /><line x1={30} y1={50} x2={56} y2={50} stroke="#e8c45a" strokeWidth={4} />
  </svg>
);
const Star: React.FC<{ s: number; f: number }> = ({ s, f }) => {
  const pts = Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 19 : 46, a = -Math.PI / 2 + (k * Math.PI) / 5; return `${50 + r * Math.cos(a)},${53 + r * Math.sin(a)}`; }).join(" ");
  return (
    <svg viewBox="0 0 100 100" style={{ ...box(s, 1), transform: `rotate(${6 * Math.sin(f / 8)}deg)` }}>
      <polygon points={pts} fill="#FFC93B" stroke="#1a1418" strokeWidth={6} strokeLinejoin="round" />
      <ellipse cx={38} cy={38} rx={5} ry={9} fill="#fff" opacity={0.8} transform="rotate(30 38 38)" />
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
                color: sg.red ? "#FF4A3A" : sg.hi ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: `${Math.round(size * 0.17)}px #141016`, paintOrder: "stroke fill",
                textShadow: "0 7px 0 rgba(20,16,22,0.9)", whiteSpace: "nowrap",
              }}>{sg.text}</span>
            ))}
            {r.icon === "plate" && <Plate s={size * 0.85} />}
            {r.icon === "tire" && <Tire s={size * 0.85} />}
            {r.icon === "book" && <Book s={size * 0.85} />}
            {r.icon === "star" && <Star s={size * 0.9} f={f} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
