"""Picture timeline mirrored (read-only) from src/tower/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "tower", "timing.ts")).read()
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


CUTS = [0] + [F(La(i), 3) for i in range(2, len(LINES) + 1)] + [TOTAL]
# SHOT[k] = the span of voice line k (picture: line 1 hook, 2 take-off, 3 overtaking, 4 storm, 5 tank, 6 underwater, 7 puff, 8 square, 9 round, 10 fleet, 11 passenger, 12 curve, 13 loop)
SHOT = {i + 1: (CUTS[i] / FPS, CUTS[i + 1] / FPS) for i in range(len(LINES))}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


# cut times (seconds) mirroring story.ts CUT_T; S[k] = the span of picture shot k (1..23)
CUT_T = [0, wt(1, "it's"), La(2), wt(2, "508"), wt(2, "and"), wt(2, "earthquakes"), La(3), wt(3, "sometimes"), La(4), wt(4, "between"),
         La(5), wt(5, "the", 1), wt(5, "pulling"), La(6), wt(6, "and"), La(7), wt(7, "winds"), La(8), wt(8, "its"), wt(8, "and"), La(9), wt(9, "or"), La(10)]
_B = [0] + [max(0, F(t, 3)) / FPS for t in CUT_T[1:]] + [DUR]
S = {i + 1: (_B[i], _B[i + 1]) for i in range(23)}
T0 = {k: v[0] for k, v in S.items()}
FLY_T1 = wt(1, "inside") + 0.1
FLASHES = [T0[5] + 0.5, T0[5] + 1.3, T0[7] + 0.9, T0[16] + 0.4, T0[17] + 1.1, T0[18] + 0.8]
CHEER_T = wt(8, "standing") - 0.2
FORTY_T = wt(6, "40")
MPH_T1 = wt(7, "100") + 0.15


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
XFADE_SHOTS = {}
