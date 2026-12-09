// The on-screen text cards of the user's script, in the top band (y ~ 190-440, clear of the platform's top UI and of
// the captions in the lower third): Anton caps, white with a thick black outline, the key words in yellow, a small pop
// in. Icons (sun, bridge) are drawn in SVG, not emoji glyphs (the render browser has no colour-emoji font).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "@fontsource/anton/400.css";
import { CUTS, TOTAL, wt, FPS } from "./story";

type Seg = { text: string; hi?: boolean };
type Row = { segs: Seg[]; from: number; icon?: "sun" | "bridge" | "hotdog" | "card" | "factory"; size?: number };
type Card = { a: number; b: number; rows: Row[] };

const F = (t: number) => Math.round(t * FPS);
const CARDS: Card[] = [
  { a: 0, b: CUTS[1], rows: [{ segs: [{ text: "$1.50", hi: true }, { text: "SINCE 1985" }], from: -999, icon: "hotdog" }] },
  { a: CUTS[1], b: CUTS[3], rows: [{ segs: [{ text: "SHOULD COST:" }, { text: "~$4.65", hi: true }], from: CUTS[1] }] },
  { a: CUTS[7], b: CUTS[9], rows: [{ segs: [{ text: "MOST PROFIT =" }], from: CUTS[7], size: 92 }, { segs: [{ text: "MEMBERSHIPS", hi: true }], from: CUTS[7], icon: "card", size: 92 }] },
  { a: CUTS[9], b: CUTS[11], rows: [
    { segs: [{ text: "OWN" }, { text: "FACTORIES", hi: true }], from: CUTS[9], icon: "factory", size: 88 },
    { segs: [{ text: "→" }, { text: "245 MILLION", hi: true }, { text: "COMBOS" }], from: CUTS[10], size: 80 },
  ] },
  { a: CUTS[11], b: CUTS[12], rows: [{ segs: [{ text: "CHEAP" }, { text: "ON PURPOSE", hi: true }], from: CUTS[11] }] },
  { a: CUTS[12], b: TOTAL, rows: [{ segs: [{ text: "$1.50", hi: true }, { text: "SINCE 1985" }], from: -999, icon: "hotdog" }] },
];
void wt; void F;

const HotDogIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s * 1.6} height={s} viewBox="0 0 160 100" style={{ marginLeft: 18, overflow: "visible" }}>
    <rect x={18} y={44} width={124} height={40} rx={20} fill="#E3A65C" stroke="#1a1418" strokeWidth={7} />
    <rect x={6} y={34} width={148} height={22} rx={11} fill="#B04A32" stroke="#1a1418" strokeWidth={7} />
    <path d="M22 44 L34 36 L46 44 L58 36 L70 44 L82 36 L94 44 L106 36 L118 44 L130 36 L140 42" fill="none" stroke="#F2C21B" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    <rect x={22} y={56} width={116} height={30} rx={15} fill="#D79A52" stroke="#1a1418" strokeWidth={7} />
  </svg>
);
const CardIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s * 1.5} height={s} viewBox="0 0 150 100" style={{ marginLeft: 18, overflow: "visible" }}>
    <rect x={6} y={10} width={138} height={84} rx={10} fill="#2A62B8" stroke="#1a1418" strokeWidth={7} />
    <rect x={9} y={30} width={132} height={16} fill="#F6F4EE" />
    <rect x={20} y={56} width={26} height={20} rx={4} fill="#D9B44A" stroke="#1a1418" strokeWidth={4} />
  </svg>
);
const FactoryIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s * 1.3} height={s} viewBox="0 0 130 100" style={{ marginLeft: 18, overflow: "visible" }}>
    <path d="M8 92 L8 46 L38 30 L38 46 L68 30 L68 46 L98 30 L98 92 Z" fill="#E8E8E4" stroke="#1a1418" strokeWidth={7} strokeLinejoin="round" />
    <rect x={102} y={10} width={18} height={82} fill="#C4161C" stroke="#1a1418" strokeWidth={7} />
    {[22, 50, 78].map((x) => <rect key={x} x={x - 7} y={62} width={14} height={14} fill="#7FC0FF" stroke="#1a1418" strokeWidth={4} />)}
  </svg>
);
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
            {r.icon === "hotdog" && <HotDogIcon s={size * 0.75} />}
            {r.icon === "card" && <CardIcon s={size * 0.75} />}
            {r.icon === "factory" && <FactoryIcon s={size * 0.85} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
