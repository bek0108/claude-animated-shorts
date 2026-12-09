// Word-by-word captions from the voice timing (timing.ts): chunks of up to 3 words (a pause > 0.22 s also breaks a
// chunk), Anton caps, white with a black outline, the spoken word in yellow with a small pop. Sized for 1080 x 1920.
// Placed in the lower third (top 1290 px), clear of the platform's bottom UI.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import "@fontsource/anton/400.css";
import { LINES } from "./timing";

type Word = { w: string; a: number; b: number };
type Chunk = { words: Word[]; a: number; b: number };
const CHUNKS: Chunk[] = (() => {
  const all: Word[] = LINES.flat().map(([w, a, b]) => ({ w, a, b }));
  const out: Chunk[] = [];
  let cur: Word[] = [];
  all.forEach((wd, i) => {
    cur.push(wd);
    const next = all[i + 1];
    const lineEnd = LINES.some((L) => L[L.length - 1][1] === wd.a && L[L.length - 1][0] === wd.w);
    if (!next || cur.length >= 3 || next.a - wd.b > 0.22 || lineEnd) { out.push({ words: cur, a: cur[0].a, b: wd.b }); cur = []; }
  });
  return out;
})();

export const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / 30;
  let k = -1;
  for (let i = 0; i < CHUNKS.length; i++) {
    const c = CHUNKS[i], end = Math.min(CHUNKS[i + 1]?.a ?? c.b + 0.6, c.b + 0.6);
    if (t >= c.a - 0.06 && t < end) { k = i; break; }
  }
  if (k < 0) return null;
  const c = CHUNKS[k];
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: 1290 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 26px", maxWidth: 940, textAlign: "center" }}>
        {c.words.map((wd, i) => {
          const on = t >= wd.a - 0.03 && (t < wd.b + 0.05 || (i === c.words.length - 1 && t >= wd.a));
          const age = (t - wd.a) * 30, pop = on && age >= 0 && age < 5 ? 1 + 0.12 * (1 - age / 5) : 1;
          return (
            <span key={i} style={{
              fontFamily: "Anton", fontSize: 104, lineHeight: 1.08, letterSpacing: 1, textTransform: "uppercase",
              color: on ? "#FFD43B" : "#FFFFFF", WebkitTextStroke: "14px #000", paintOrder: "stroke fill",
              textShadow: "0 8px 0 rgba(0,0,0,0.85)", transform: `scale(${pop})`, display: "inline-block",
            }}>{wd.w}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
