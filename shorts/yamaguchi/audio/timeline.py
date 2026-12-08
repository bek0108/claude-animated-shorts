"""Picture timeline mirrored (read-only) from src/yama/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "yama", "timing.ts")).read()
LINES = json.loads(re.search(r"LINES[^=]*= (.*);", _src).group(1))
TOTAL = int(re.search(r"TOTAL = (\d+)", _src).group(1))
FPS = 30
DUR = TOTAL / FPS


def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())


def wt(line, word, nth=0, end=False):
    n = 0
    for w, a, b in LINES[line - 1]:
        if norm(w) == norm(word):
            if n == nth: return b if end else a
            n += 1
    raise KeyError((line, word))


def La(i): return LINES[i - 1][0][1]
def Lb(i): return LINES[i - 1][-1][2]
def F(t, lead=0): return round(t * FPS) - lead


CUTS = [0] + [F(La(i), 3) for i in range(2, 13)] + [TOTAL]
SHOT = {i + 1: (CUTS[i] / FPS, CUTS[i + 1] / FPS) for i in range(12)}
XFADE_SHOTS = {7: 10, 8: 10, 12: 14}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


# mirrored from story.ts
CUT1B = F(wt(1, "wrapped"), 4) / FPS
CUT2B = F(wt(2, "then"), 3) / FPS
CUT5B = F(wt(5, "and"), 3) / FPS
CUT6B = F(wt(6, "he"), 3) / FPS
CUT7B = F(wt(7, "where"), 3) / FPS
CUT9B = F(wt(9, "how"), 3) / FPS
CUT10B = F(wt(10, "a"), 3) / FPS
CUT11B = F(wt(11, "and", 1), 3) / FPS
CUT12B = F(wt(12, "asking"), 4) / FPS
W2A, W2B = F(wt(2, "turns")) / FPS, (F(wt(2, "white", end=True)) + 2) / FPS
EXPLODE_H, EXPLODE_N = wt(5, "exploded") - 0.05, wt(10, "exploded") - 0.05
STOP_T, STAMP_T, TURN_T = wt(4, "realized") - 0.15, wt(4, "forgotten") - 0.1, wt(4, "so") - 0.05
PLANE_T0 = wt(5, "a") - 0.3
SHATTER_T, TEAR_T, WRAP_T = wt(11, "shattered") - 0.1, wt(11, "tore") - 0.05, wt(7, "wrapped") - 0.2
CLOCK_TICK = wt(10, "eleven-oh-two") + 0.35
OLD_T = wt(12, "he") - 0.1
REL_T = wt(12, "never") - 0.2
BLOWN_T = EXPLODE_H + 0.75


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
