"""Picture timeline mirrored (read-only) from src/pisa/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "pisa", "timing.ts")).read()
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


# cut times (seconds) mirroring story.ts CUT_T; S[k] = the span of picture shot k (1..22)
CUT_T = [0, wt(1, "even"), La(2), wt(2, "five"), La(3), wt(3, "then"), wt(3, "a", 0), La(4), wt(4, "and", 0), wt(4, "if"), La(5),
         wt(5, "by"), wt(5, "italy"), La(6), wt(6, "it", 0), La(7), wt(7, "don't"), wt(7, "dig"), wt(7, "and", 0), wt(7, "the", 3), La(8),
         wt(8, "pisa")]
_B = [0] + [max(0, F(t, 3)) / FPS for t in CUT_T[1:]] + [DUR]
S = {i + 1: (_B[i], _B[i + 1]) for i in range(len(CUT_T))}
T0 = {k: v[0] for k, v in S.items()}
FLASHES = [T0[14] + 0.4, T0[14] + 1.5]
SQUISH_T = T0[4] + 0.4
FALL_T = T0[10] + 0.35 + 1.4
SLAM_T = T0[13] + 0.35
JUMP_T = T0[15] + 0.6
CHEER_T = wt(7, "straightened") - 0.1


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
XFADE_SHOTS = {}
