"""Picture timeline mirrored (read-only) from src/celeste/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "celeste", "timing.ts")).read()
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
FLASH = CUTS[1] / FPS
XFADE_SHOTS = {3: 8, 8: 10, 9: 8, 11: 10, 12: 12}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


# mirrored from story.ts
CUT1B, CUT1C = F(wt(1, "dinner"), 3) / FPS, F(wt(1, "and"), 3) / FPS
CUT3B = F(wt(3, "seven"), 4) / FPS
CUT6B = F(wt(6, "lifeboat"), 3) / FPS
CUT10B = F(wt(10, "pump"), 4) / FPS
CUT11B = F(wt(11, "tiny"), 4) / FPS
CUT12B = F(wt(12, "the", 1), 3) / FPS
CLIMB = [(SHOT[1][0] + 0.75 + k * 1.15, SHOT[1][0] + 0.75 + k * 1.15 + 1.35) for k in range(3)]
SAIL_T = wt(2, "sailed") - 0.1
DISHES = 7
VANISH_T0, VANISH_T1 = wt(7, "never") - 0.1, wt(7, "existed", end=True)
DISH_T = [VANISH_T0 + (VANISH_T1 - VANISH_T0) * i / (DISHES - 1) for i in range(DISHES)]
THOUGHT_T = wt(8, "made") - 0.15
DOYLE_TURN_T = wt(8, "his") - 0.1
PIPES_T = wt(4, "pipes") - 0.25
YAWL_LOWER0, YAWL_LOWER1 = wt(11, "put"), wt(11, "into") + 0.2


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
