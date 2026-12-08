"""Picture timeline mirrored (read-only) from src/molasses/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "molasses", "timing.ts")).read()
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


CUTS = [0] + [F(La(i), 3) for i in [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14]] + [TOTAL]
SHOT = {i + 1: (CUTS[i] / FPS, CUTS[i + 1] / FPS) for i in range(13)}
FLASH = CUTS[1] / FPS
TB = wt(7, "splits") - 0.05
SWELL0, SWELL1 = wt(5, "and"), Lb(5)
_a, _b = wt(6, "rivets"), Lb(6) - 0.05
POPS = [_a + (_b - _a) * (i + (i % 2) * 0.35) / 7 for i in range(7)]
STAMP_T = wt(13, "signing")
STEP_T = wt(15, "knows")
FREIGHT = wt(10, "freight")
FORTY = wt(5, "forty")
PAINT0, PAINT1 = La(4), wt(4, "so") - 0.1


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
