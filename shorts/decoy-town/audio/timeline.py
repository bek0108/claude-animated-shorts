"""Picture timeline mirrored (read-only) from src/decoy/story.ts + timing.ts, so every sound lands on its frame.
Re-run the sound whenever timing.ts changes (scripts/make_timing.py after a new voice)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(ROOT, "src", "decoy", "timing.ts")).read()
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
XFADE_SHOTS = {3: 8, 4: 8, 10: 8, 11: 10, 12: 10}


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


GLOW_T = wt(2, "glowed")
POLES_ON0, POLES_ON1 = wt(4, "crews"), wt(4, "blackout")
BURN_T = wt(5, "burn")
DRIP_TS = []
_t = wt(6, "pipes") + 0.35
while _t < Lb(6):
    DRIP_TS.append(_t); _t += 0.62
FACADE_FALL_T = wt(8, "town") - 0.05
FLAT_UP0, FLAT_UP1 = La(3) + 0.5, wt(3, "factories", end=True)


def _mk(a, b, n, seed, zc=-6, size=1):
    return [(a + (b - a) * (i + 0.5 * hh(i, seed)) / n, -32 + 64 * hh(i, seed + 1), zc - 18 + 36 * hh(i, seed + 2), size * (0.8 + 0.5 * hh(i, seed + 3))) for i in range(n)]


BLASTS = {1: _mk(0.7, La(2) - 0.4, 7, 21), 7: _mk(wt(7, "dropped"), Lb(7) + 0.1, 9, 31), 8: [(wt(8, "town") - 0.12, 0.5, -38, 1.1)] + _mk(La(8), Lb(8), 3, 41, -42, 1.0),
          9: _mk(wt(9, "bunker") - 0.4, Lb(9), 3, 51, 18, 1.0), 12: _mk(La(12) + 0.4, DUR, 6, 61)}


def speech_spans(merge=0.3):
    words = [(a, b) for L in LINES for _, a, b in L]
    out = []
    for a, b in words:
        if out and a - out[-1][1] < merge: out[-1][1] = b
        else: out.append([a, b])
    return out
