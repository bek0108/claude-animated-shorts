"""Picture timeline mirrored (read-only) from src/tire/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "tire", "timing.ts")).read()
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


# cut times (seconds) mirroring story.ts CUT_T; S[k] = the span of picture shot k (1..21)
CUT_T = [0, La(2), wt(2, "sold"), La(3), wt(3, "cars"), La(4), La(5), wt(5, "full"), La(6), wt(6, "the", 1), wt(6, "and"), La(7), La(8), La(9),
         wt(9, "awarded") - 0.2, wt(9, "stars") - 0.1, La(10), wt(10, "and"), La(11), wt(11, "theyre"), La(12)]
_B = [0] + [F(t, 3) / FPS for t in CUT_T[1:]] + [DUR]
S = {i + 1: (_B[i], _B[i + 1]) for i in range(21)}
PULL_T0, GLANCE_T = wt(1, "invented") - 0.25, wt(1, "tire") - 0.05
LONE_T0 = S[5][0] - 0.6
BULB_T, BOOKUP_T = wt(5, "made") - 0.15, wt(5, "free") - 0.1
ICON_T = [wt(5, w) - 0.08 for w in ["gas", "garages", "hotels", "restaurants"]]
DRIVE_T, RING_T = wt(6, "drove") - 0.2, wt(6, "bought") - 0.05
COPY_T0, COPY_T1 = wt(7, "gave"), wt(7, "copies") + 0.2
TASTE_T, STAR_T = wt(9, "1926") + 0.25, wt(9, "stars")
RING2_T, WIN_T, ROLL_T = wt(10, "tires") - 0.1, wt(11, "star") - 0.15, wt(11, "tire") - 0.35


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
