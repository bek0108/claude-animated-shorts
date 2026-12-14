// Word captions in the reference's style: one or two words at a time, as spoken (not uppercased), Montserrat
// ExtraBold, white with a dark outline and a soft drop shadow, centred at ~70% of the frame height, with a tiny pop as
// each chunk lands. Sized for 1080 x 1920. Numbers are shown as written ("1900", "3,000", "35,000").
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "./fonts.css";
import { LINES } from "./timing";

const SHOW: Record<string, string> = {};
type Word = { w: string; a: number; b: number; end: boolean };
type Chunk = { words: Word[]; a: number; b: number };
const CHUNKS: Chunk[] = (() => {
  const all: Word[] = [];
  LINES.forEach((L) => L.forEach(([w, a, b], i) => all.push({ w: SHOW[w] ?? w, a, b, end: i === L.length - 1 })));
  // punctuation from the script: commas / full stops end a chunk too
  const out: Chunk[] = [];
  let cur: Word[] = [];
  all.forEach((wd, i) => {
    cur.push(wd);
    const next = all[i + 1], long = cur.reduce((n, x) => n + x.w.length, 0) > 11;
    if (!next || cur.length >= 2 || long || next.a - wd.b > 0.18 || wd.end) { out.push({ words: cur, a: cur[0].a, b: wd.b }); cur = []; }
  });
  return out;
})();
// the script's punctuation: line ends get a full stop (the last line trails off), plus the commas and the colon
const MARK: Record<number, Record<string, string>> = {
  1: { "it#0": ",", "it#1": "," }, 2: { France: ",", old: ".", Then: ",", ago: ",", "it#0": "." },
  3: { down: ".", idea: ".", "inside#1": "." }, 4: { "1600s": ",", chapel: ".", Then: ",", second: ",", it: ",", Room: "," },
  5: { Revolution: ",", down: ".", rulers: ".", Reason: "." }, 6: { Today: ",", standing: ",", supports: ".", stairs: "," },
  7: { lightning: ",", mob: ",", alive: "." },
};
const PUNCT: Record<string, string> = {};
LINES.forEach((L, i) => {
  const count: Record<string, number> = {};
  L.forEach(([w, a], j) => {
    const n = count[w] ?? 0; count[w] = n + 1;
    const m = MARK[i + 1]?.[`${w}#${n}`] ?? (n === 0 ? MARK[i + 1]?.[w] : undefined);
    if (m) PUNCT[`${SHOW[w] ?? w}@${a}`] = m;
    if (j === L.length - 1) PUNCT[`${SHOW[w] ?? w}@${a}`] = i === LINES.length - 1 ? "…" : ".";
  });
});

export const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / 30;
  let k = -1;
  for (let i = 0; i < CHUNKS.length; i++) {
    const c = CHUNKS[i], end = Math.min(CHUNKS[i + 1]?.a ?? c.b + 0.5, c.b + 0.5);
    if (t >= c.a - 0.05 && t < end) { k = i; break; }
  }
  if (k < 0) return null;
  const c = CHUNKS[k], age = (t - c.a) * 30, pop = age >= 0 && age < 4 ? 0.9 + 0.1 * (age / 4) + 0.06 * Math.sin((age / 4) * Math.PI) : 1;
  const text = c.words.map((w) => w.w + (PUNCT[`${w.w}@${w.a}`] ?? "")).join(" ");
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1290 }}>
      <div style={{
        fontFamily: "Montserrat", fontWeight: 800, fontSize: 76, lineHeight: 1.1, color: "#FFFFFF", textAlign: "center", maxWidth: 900,
        WebkitTextStroke: "11px #141016", paintOrder: "stroke fill", textShadow: "0 6px 14px rgba(0,0,0,0.45)", transform: `scale(${pop})`, letterSpacing: 0.5,
      }}>{text}</div>
    </AbsoluteFill>
  );
};
