"""Picture timeline mirrored (read-only) from src/costco/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "costco", "timing.ts")).read()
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


CUTS = [0] + [F(La(i), 3) for i in range(2, 14)] + [TOTAL]
SHOT = {i + 1: (CUTS[i] / FPS, CUTS[i + 1] / FPS) for i in range(13)}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


CAL_T0, CAL_T1 = wt(1, "1985") + 0.35, wt(1, "change") + 0.1
TAG_T0 = [wt(2, "everything") + 0.1, wt(2, "else") + 0.05, wt(2, "got") + 0.05]
GHOST_T, GHOST_T1 = wt(3, "kept") - 0.1, wt(3, "four") + 0.1
ASK_T = wt(4, "raise") - 0.15
ASKED_T, KILL_T, SAID_T = wt(5, "asked") - 0.1, wt(6, "kill") - 0.12, wt(6, "said") - 0.2
TAPE_T = wt(7, "make") - 0.1
SWIPE_T, POUR_T = wt(8, "membership") - 0.25, wt(8, "fees") - 0.2
LINK_T = [wt(9, w) - 0.05 for w in ["hot", "people", "loving", "membership"]]
COSTS_T, BUILT_T, CUT10B = wt(10, "costs") - 0.05, wt(10, "built") - 0.15, F(wt(10, "factories"), 3) / FPS
PILE_T0, PILE_T1 = SHOT[11][0] + 0.1, wt(11, "combos", end=True)
LOYAL_T = wt(12, "loyal") - 0.1


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
