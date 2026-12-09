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


CUTS = [0] + [F(La(i), 3) for i in range(2, 13)] + [TOTAL]
# shot -> (start s, end s); 1 = the hook split (1 and 2 together), 3..12 one per line, 13 = the hook again (loop)
SHOT = {1: (0, CUTS[1] / FPS)}
for i in range(2, 12): SHOT[i + 1] = (CUTS[i - 1] / FPS, CUTS[i] / FPS)
SHOT[13] = (CUTS[11] / FPS, DUR)


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


GROW1_T = wt(1, "taller") - 0.1
HOT_T, GROWS_T = wt(3, "hot") - 0.1, wt(3, "grows") - 0.08
HEAT_T, FAST_T, APART_T = wt(4, "heat") - 0.1, wt(4, "faster") - 0.1, wt(4, "push") - 0.05
CUT6B = F(wt(5, "but"), 3) / FPS
STACK_T, ADDS_T = wt(5, "stack") - 0.1, wt(5, "adds") - 0.1
STEP_T = [wt(6, w) - 0.12 for w in ["hot", "tower", "up", "about", "fifteen"]]
SUN_T0, SUN_T1 = wt(8, "the") - 0.3, wt(8, "day") + 0.4
FLEX_T, SAFE_T = wt(9, "flex") - 0.1, wt(9, "safe") - 0.12
GAPS_T = wt(10, "gaps") - 0.1


def riveter_hits(t0, t1):
    """times the two riveters' hammers land (cast.ts: ph = (t*2.6 + k*0.45) % 1, hit at 0.55)"""
    out = []
    for k in range(2):
        n = math.ceil(t0 * 2.6 - 0.55 + k * 0.45)
        while True:
            t = (n + 0.55 - k * 0.45) / 2.6
            if t >= t1: break
            if t >= t0: out.append((t, k))
            n += 1
    return sorted(out)


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
