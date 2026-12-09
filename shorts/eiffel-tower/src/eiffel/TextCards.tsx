// The on-screen text cards of the user's script, in the top band (y ~ 190-440, clear of the platform's top UI and of
// the captions in the lower third): Anton caps, white with a thick black outline, the key words in yellow, a small pop
// in. Icons (sun, bridge) are drawn in SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "@fontsource/anton/400.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean };
type Row = { segs: Seg[]; from: number; icon?: "sun" | "bridge"; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const F = (t: number) => Math.round(t * FPS);
const CARDS: Card[] = [
  { a: 0, b: CUTS[1], rows: [{ segs: [{ text: "SUMMER:" }, { text: "TALLER", hi: true }], from: -999, icon: "sun" }] },
  { a: CUTS[1], b: CUTS[3], rows: [{ segs: [{ text: "7,000+ TONS", hi: true }, { text: "OF IRON" }], from: CUTS[1] }] },
  { a: CUTS[3], b: CUTS[6], rows: [
    { segs: [{ text: "HEAT", hi: true }], from: F(wt(4, "heat")) - 2, size: 92 },
    { segs: [{ text: "→ METAL" }, { text: "EXPANDS", hi: true }], from: F(wt(4, "push")) - 2, size: 80 },
    { segs: [{ text: "→ UP TO" }, { text: "~15 CM", hi: true }, { text: "TALLER" }], from: F(wt(6, "fifteen")) - 2, size: 80 },
  ] },
  { a: CUTS[6], b: CUTS[9], rows: [{ segs: [{ text: "IT LEANS" }, { text: "AWAY", hi: true }], from: CUTS[6], size: 92 }, { segs: [{ text: "FROM THE" }, { text: "SUN", hi: true }], from: CUTS[6], icon: "sun", size: 92 }] },
  { a: CUTS[9], b: CUTS[11], rows: [{ segs: [{ text: "SAME REASON AS" }], from: CUTS[9], size: 84 }, { segs: [{ text: "THIS" }, { text: "BRIDGE", hi: true }], from: CUTS[9], icon: "bridge", size: 92 }] },
  { a: CUTS[11], b: TOTAL, rows: [{ segs: [{ text: "SUMMER:" }, { text: "TALLER", hi: true }], from: -999, icon: "sun" }] },
];

const Sun: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ marginLeft: 18, overflow: "visible" }}>
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <line key={i} x1={50 + 30 * Math.cos(a)} y1={50 + 30 * Math.sin(a)} x2={50 + 47 * Math.cos(a)} y2={50 + 47 * Math.sin(a)} stroke="#1a1418" strokeWidth={13} strokeLinecap="round" />; })}
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <line key={"y" + i} x1={50 + 30 * Math.cos(a)} y1={50 + 30 * Math.sin(a)} x2={50 + 46 * Math.cos(a)} y2={50 + 46 * Math.sin(a)} stroke="#FFB52E" strokeWidth={6} strokeLinecap="round" />; })}
    <circle cx={50} cy={50} r={27} fill="#FFD43B" stroke="#1a1418" strokeWidth={7} />
  </svg>
);
const BridgeIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s * 1.5} height={s} viewBox="0 0 150 100" style={{ marginLeft: 18, overflow: "visible" }}>
    <path d="M6 70 L144 70" stroke="#1a1418" strokeWidth={16} strokeLinecap="round" />
    <path d="M6 70 L144 70" stroke="#7fc0ff" strokeWidth={7} strokeLinecap="round" />
    {[38, 112].map((x) => <g key={x}><rect x={x - 7} y={14} width={14} height={72} fill="#e8d6b4" stroke="#1a1418" strokeWidth={6} /></g>)}
    <path d="M8 36 Q38 8 38 14 Q75 62 112 14 Q112 8 142 36" fill="none" stroke="#1a1418" strokeWidth={10} />
    <path d="M8 36 Q38 8 38 14 Q75 62 112 14 Q112 8 142 36" fill="none" stroke="#FFD43B" strokeWidth={4} />
  </svg>
);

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
                color: sg.hi ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: `${Math.round(size * 0.15)}px #000`, paintOrder: "stroke fill",
                textShadow: "0 8px 0 rgba(0,0,0,0.85)", whiteSpace: "nowrap",
              }}>{sg.text}</span>
            ))}
            {r.icon === "sun" && <Sun s={size * 0.95} />}
            {r.icon === "bridge" && <BridgeIcon s={size * 0.8} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
