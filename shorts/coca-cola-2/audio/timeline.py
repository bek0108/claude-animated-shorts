"""Picture timeline mirrored (read-only) from src/cola/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "cola", "timing.ts")).read()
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


CUTS = [0] + [F(La(i), 3) for i in range(2, 16)] + [TOTAL]
SHOT = {i + 1: (CUTS[i] / FPS, CUTS[i + 1] / FPS) for i in range(15)}
XFADE_SHOTS = {3: 10, 5: 8, 15: 10}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


CUT3B = F(wt(3, "sick"), 3) / FPS
CUT3C = F(wt(3, "so"), 3) / FPS
BROKE_T = wt(3, "bankrupt") - 0.1
SLICE_T = [wt(3, "sold") + 0.1 + k * 0.28 for k in range(5)]
_g0, _g1 = wt(4, "named"), wt(4, "up", end=True)
GATHER_T = [_g0 + k * ((_g1 - _g0) / 3.6) for k in range(4)]
PRICE_T0, PRICE_T1 = wt(5, "two") - 0.1, wt(5, "dollars", end=True)
DROP_T = wt(1, "one") - 0.35
COIN_T0, COIN_T1 = wt(8, "one") - 0.55, wt(8, "dollar", end=True) + 0.05
CATCH_T = wt(11, "catch") - 0.05
DOTS_T0, MONEY_T0 = wt(13, "spread") - 0.1, wt(13, "every", 1) - 0.1
PUSH_T, LOCK_T, DOOR_T = wt(14, "gave") - 0.1, wt(14, "kept") - 0.25, wt(14, "make") - 0.2
JUG_IN_T = LOCK_T + 0.5


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
