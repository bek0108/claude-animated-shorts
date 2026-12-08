"""Original score + synthesized sound effects for "The Man Who Survived Both Atomic Bombs" (Yamaguchi). Writes audio/stem_music.wav and
audio/stem_sfx.wav (48 kHz stereo, exact video length). All synthesis is our own (dsp / instruments / sfx_gen)."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, place, widen, write_wav, make_ir, convolve_st, dbg, shape
import instruments as I
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
R = rng(1945)
m2f = I.m2f
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def nm(s):  # "C5", "Bb4", "F#3" -> midi
    k = NOTE[s[0]] + (1 if "#" in s else -1 if "b" in s[1:2] else 0)
    return 12 * (int(s[-1]) + 1) + k


CH = {"F": ["F2", "A3", "C4", "F4"], "Bb": ["Bb1", "Bb3", "D4", "F4"], "C7": ["C2", "G3", "Bb3", "E4"], "C": ["C2", "G3", "C4", "E4"],
      "Gm": ["G1", "G3", "Bb3", "D4"], "Dm": ["D2", "A3", "D4", "F4"], "A7": ["A1", "G3", "C#4", "E4"], "Gm6": ["G1", "G3", "Bb3", "E4"]}
# original 8-bar theme (F major), beats per note
THEME = [[("C5", 1), ("A4", .5), ("C5", .5), ("F5", 1), ("C5", 1)], [("D5", 1), ("C5", .5), ("Bb4", .5), ("A4", 2)],
         [("G4", 1), ("A4", .5), ("Bb4", .5), ("C5", 1), ("A4", 1)], [("G4", 1), ("F4", .5), ("G4", .5), ("A4", 2)],
         [("C5", 1), ("A4", .5), ("C5", .5), ("F5", 1), ("E5", 1)], [("D5", 1), ("E5", .5), ("F5", .5), ("G5", 1), ("D5", 1)],
         [("C5", 1), ("Bb4", .5), ("A4", .5), ("G4", 1), ("E4", 1)], [("F4", 2), ("C5", 1), ("F4", 1)]]
THEME_CH = ["F", "Bb", "C", "C7", "F", "Gm", "C7", "F"]


class Track:
    def __init__(s): s.b = np.zeros((2, N))
    def add(s, x, t, g=1.0, p=0.0):
        x = np.asarray(x, float)
        place(s.b, pan(x, p) if x.ndim == 1 else x, t, g)


def march(m, t0, t1, beat=0.52, vel=0.6, melody=True, snare=True, start_bar=0):
    """oompah tuba, after-beat plucked chords, glock theme, light snare - from t0 for as many beats as fit before t1"""
    bar = 4 * beat
    k = 0
    while True:
        tb = t0 + k * bar
        if tb >= t1: break
        bi = (start_bar + k) % 8
        ch = CH[THEME_CH[bi]]
        for j in range(4):
            tj = tb + j * beat
            if tj >= t1: break
            if j % 2 == 0:
                root = m2f(nm(ch[0])) * (1 if j == 0 else 1.5)
                m.add(I.brass(root, beat * 0.7, vel * 0.9, R, "tuba"), tj, 0.9, -0.1)
            else:
                for q in ch[1:]: m.add(I.pluck(m2f(nm(q)), vel * 0.5, R, 0.4), tj + 0.005, 0.5, 0.25)
            if snare and j in (1, 3): m.add(I.snare(vel * 0.35, R, 0.2), tj, 0.35, 0.1)
        if melody:
            tn = tb
            for n_, d in THEME[bi]:
                if tn >= t1: break
                m.add(I.glock(m2f(nm(n_)), vel * 0.75, R, 1.2), tn, 0.6, -0.2)
                m.add(I.brass(m2f(nm(n_)) / 2, d * beat * 0.85, vel * 0.45, R, "horn"), tn, 0.35, 0.15)
                tn += d * beat
        k += 1


def stab(m, t, notes, vel=0.9, dur=0.25, kind="stab", g=1.0):
    for q in notes: m.add(I.brass(m2f(nm(q)), dur, vel, R, kind), t, g / len(notes) ** 0.5)


def arp(m, t0, t1, notes, step, inst="pluck", vel=0.5, g=0.5, p=0.0):
    k = 0
    while t0 + k * step < t1:
        q = notes[k % len(notes)]
        f = m2f(nm(q))
        x = I.pluck(f, vel, R, 0.7, 0.45) if inst == "pluck" else I.musicbox(f, vel, R, 1.0) if inst == "box" else I.vibes(f, vel, R, 1.6) if inst == "vibes" else I.glock(f, vel, R, 1.2)
        m.add(x, t0 + k * step, g, p)
        k += 1



# a pentatonic (yo) colour for Japan 1945 + a minor in-scale for the bombs
PENTA = ["D4", "E4", "G4", "A4", "B4", "D5", "E5", "G5"]
SAD = ["D4", "F4", "G4", "A4", "C5", "D5", "F5"]


def TREM(rate, depth=0.22):
    return lambda t: 1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t))


def music():
    m = Track()
    S = T.SHOT
    # 1-2 the hook: a low D pad and a heartbeat, high tension swelling into the white flash
    a1, b2 = S[1][0], S[2][1]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F3", "C4"]], b2 - 0.2, 0.5, R, 1.0, 0.3, 700), 0.05, 0.85)
    for tm in np.arange(0.35, T.W2A, 0.85): m.add(I.timpani(m2f(nm("D2")), 0.32, R, 1.0), tm, 0.5); m.add(I.timpani(m2f(nm("D2")), 0.2, R, 0.8), tm + 0.22, 0.35)
    arp(m, 0.5, T.CUT1B - 0.1, ["D5", "F5", "A5", "E5"], 0.42, "box", 0.3, 0.3, 0.2)
    m.add(I.vibes(m2f(nm("A5")), 0.45, R, 2.0), T.CUT1B, 0.45, -0.2)
    stab(m, T.wt(1, "bomb"), ["D2", "A2", "D3", "F3"], 0.8, 0.5, "horn", 0.8)
    stab(m, T.wt(2, "crazy"), ["F3", "A3", "C4"], 0.5, 0.3, "horn", 0.5)
    # the swell: a rising high cluster under the window turning white
    m.add(I.pad([m2f(nm(q)) for q in ["D5", "Eb5", "A5", "D6"]], T.W2B - T.CUT2B + 0.4, 0.55, R, 1.0, 0.25, 3000, trem=TREM(7.0)), T.CUT2B, 0.8)
    # 3-4 Hiroshima, morning: a calm koto-like pentatonic, light and walking
    a3, b4 = S[3][0], S[4][1]
    m.add(I.pad([m2f(nm(q)) for q in ["G2", "D3", "B3", "E4"]], b4 - a3, 0.32, R, 1.6, 0.6, 1200), a3 + 0.3, 0.6)
    melody = ["B4", "A4", "G4", "E4", "G4", "A4", "D5", "B4", "A4", "G4", "A4", "E4", "D4", "E4", "G4", "A4"]
    tn, k = a3 + 0.5, 0
    while tn < T.STOP_T:
        m.add(I.pluck(m2f(nm(melody[k % len(melody)])), 0.55, R, 1.2, 0.35), tn, 0.5, -0.15); tn += 0.36; k += 1
    for tm in np.arange(a3 + 0.5, T.STOP_T, 0.72): m.add(I.pluck(m2f(nm(["G2", "D3"][int((tm - a3) / 0.72) % 2])), 0.5, R, 0.9, 0.3), tm, 0.5, 0.2)
    # the forgotten stamp: tiptoe plucks while he pats his pockets, a "ding" on "stamp", then off he hurries
    for k, tm in enumerate(np.arange(T.STOP_T + 0.1, T.TURN_T, 0.22)): m.add(I.pluck(m2f(nm(["E4", "G4", "E4", "D4"][k % 4])), 0.4, R, 0.6, 0.6), tm, 0.4, 0.3)
    m.add(I.glock(m2f(nm("D6")), 0.7, R, 1.4), T.wt(4, "stamp"), 0.6)
    tn, k = T.TURN_T + 0.05, 0
    while tn < b4:
        m.add(I.pluck(m2f(nm(melody[(k + 5) % len(melody)])), 0.55, R, 1.0, 0.4), tn, 0.5, -0.15); tn += 0.3; k += 1
    # 5 the plane: everything thins to one high sustained note; silence; then the bomb
    a5 = S[5][0]
    m.add(I.pad([m2f(nm(q)) for q in ["A4", "Bb4"]], T.EXPLODE_H - a5, 0.35, R, 1.5, 0.05, 2500, trem=TREM(4.5)), a5, 0.6)
    # 6 after: a slow, low lament (the world muffled), sparse notes
    a6, b6 = S[6]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "D3", "F3"]], b6 - T.BLOWN_T + 0.5, 0.45, R, 2.0, 0.8, 500), T.BLOWN_T + 0.3, 0.8)
    for k, q in enumerate(["A3", "F3", "D3", "E3", "F3", "C3"]): m.add(I.vibes(m2f(nm(q)), 0.4, R, 2.6, damp=None), a6 + 0.4 + k * 0.75, 0.45, 0.2 * (k % 2 * 2 - 1))
    # 7 the train home and the hospital: a sad pentatonic melody on vibes over a soft pad
    a7, b8 = S[7][0], S[8][1]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F3", "C4"]], T.CUT7B - a7 + 0.3, 0.38, R, 0.8, 0.6, 900), a7, 0.7)
    m.add(I.pad([m2f(nm(q)) for q in ["Bb1", "F2", "D3", "A3"]], b8 - T.CUT7B, 0.36, R, 0.8, 0.6, 900), T.CUT7B, 0.7)
    tn = a7 + 0.2
    for q, d in [("A4", 1), ("G4", .5), ("F4", .5), ("D4", 1), ("F4", 1), ("G4", 1.5), ("A4", .5), ("C5", 1), ("A4", 2), ("G4", 1), ("F4", 1), ("D4", 2)]:
        if tn > b8 - 0.3: break
        m.add(I.vibes(m2f(nm(q)), 0.5, R, 1.8), tn, 0.5, -0.1); tn += d * 0.42
    # 9 the boss scoffs: a low tense ostinato, quickening
    a9, b9 = S[9]
    beat, k = 0.34, 0
    while a9 + 0.1 + k * beat < b9:
        tm = a9 + 0.1 + k * beat
        m.add(I.brass(m2f(nm(["D2", "D2", "Eb2", "D2"][k % 4])), beat * 0.55, 0.45 + 0.3 * (tm - a9) / (b9 - a9), R, "tuba"), tm, 0.7)
        k += 1
    m.add(I.pad([m2f(nm(q)) for q in ["D4", "Eb4", "A4"]], b9 - a9, 0.35, R, 0.6, 0.1, 2500, trem=TREM(6.0)), a9, 0.45)
    # 10 the clock: silence but for the tick; then the Nagasaki bomb; a long low drone after
    a10, b10 = S[10]
    m.add(I.pad([m2f(nm(q)) for q in ["D1", "A1", "D2"]], b10 - T.EXPLODE_N + 0.5, 0.5, R, 2.5, 0.8, 300), T.EXPLODE_N + 0.4, 0.9)
    stab(m, T.wt(10, "once"), ["D2", "Ab2", "D3"], 0.6, 1.2, "horn", 0.7)
    # 11 the office blown in; then, on "survived", the first warm chord
    a11, b11 = S[11]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "D3", "F3"]], T.CUT11B - a11, 0.35, R, 0.3, 0.5, 600), a11, 0.7)
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F#3", "A3", "D4"]], b11 - T.wt(11, "survived") + 0.6, 0.45, R, 1.0, 0.6, 1400), T.wt(11, "survived") - 0.3, 0.85)
    m.add(I.vibes(m2f(nm("F#5")), 0.5, R, 2.6), T.wt(11, "survived"), 0.5)
    m.add(I.vibes(m2f(nm("A5")), 0.45, R, 2.6), T.wt(11, "again"), 0.45)
    # 12 decades later: the hopeful pentatonic theme, D major, rising to the end
    a12, b12 = S[12]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F#3", "D4"]], T.CUT12B - a12 + 0.5, 0.4, R, 1.2, 0.8, 1200), a12, 0.75)
    m.add(I.pad([m2f(nm(q)) for q in ["G2", "D3", "B3", "E4"]], b12 - T.CUT12B, 0.42, R, 1.0, 1.5, 1300), T.CUT12B, 0.75)
    tn = a12 + 0.3
    for q, d in [("F#4", 1), ("A4", 1), ("B4", 1), ("D5", 2), ("B4", 1), ("A4", 1), ("F#4", 1), ("E4", 2), ("F#4", 1), ("A4", 1), ("D5", 1), ("E5", 2), ("F#5", 1), ("E5", 1), ("D5", 3)]:
        if tn > b12 - 1.2: break
        m.add(I.vibes(m2f(nm(q)), 0.5, R, 2.2), tn, 0.5, -0.1); m.add(I.pluck(m2f(nm(q)) / 2, 0.35, R, 1.0, 0.4), tn, 0.3, 0.2); tn += d * 0.46
    arp(m, T.REL_T, b12 - 0.3, ["D5", "F#5", "A5", "D6", "A5", "F#5"], 0.16, "glock", 0.35, 0.3, 0.2)
    stab(m, b12 - 1.6, ["D2", "A2", "D3", "F#3", "A3"], 0.5, 1.4, "horn", 0.7)
    m.add(I.cymbal(0.35, R, 2.4), b12 - 1.6, 0.3)
    return m.b


def gull(r):
    d = r.uniform(0.35, 0.5); t = tt(d)
    f = 1500 * (1 - 0.35 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 22 * t))
    y = (np.sin(phase(f)) + 0.4 * np.sin(2 * phase(f)) + 0.2 * np.sin(3 * phase(f))) * np.sin(np.pi * t / d) ** 1.3
    return bp(y, 600, 5000, 1)


def roar(dur, r, lo=60, hi=900):
    """the molasses wave: heavy brown noise with a slow gloopy modulation"""
    n = ns(dur)
    y = lp(colored(n, r, 2.0), hi, 2) + 0.35 * bp(colored(n, r, 1.0), 200, 1500, 1) * (0.6 + 0.4 * smooth_noise(n, r, 3.0))
    y += 0.3 * G.bubbles(dur, r, 60, 70, 400, (0.02, 0.06), rise=(1, 3))
    return hp(y, lo, 2)


def metal_groan(dur, r, f0=40, f1=70, g=1.0):
    return G.creak(dur, r, f0, f1, [(70, 6, 1.0), (140, 8, 0.8), (230, 10, 0.6), (390, 12, 0.4), (610, 14, 0.25)], [(0, 0), (0.3, 1), (0.8, 0.9), (1, 0)], rough=0.2, noise=0.06) * g


def rivet_pop(r):
    d = 0.6; t = tt(d)
    crack = bp(r.standard_normal(len(t)), 800, 9000, 1) * np.exp(-t / 0.004) * 2.0
    ping = modal(d, [(r.uniform(1900, 2600), 0.8, 0.25), (r.uniform(4200, 5200), 0.4, 0.1)], r, glide=-0.15, glide_tau=0.3)
    boom = np.exp(-t / 0.08) * np.sin(phase(90 * (1 + 0.5 * np.exp(-t / 0.01)))) * 1.2
    return crack + 0.6 * ping + boom


def squelch(r, d=0.45):
    t = tt(d)
    y = G.bubbles(d, r, 40, 90, 500, (0.02, 0.06), np.sin(np.pi * t / d), rise=(1, 4))
    y += lp(r.standard_normal(len(t)), 500) * np.sin(np.pi * t / d) ** 2 * 0.4
    return y


def drone(dur, r, g=1.0):
    """twin-engine bomber drone: two slightly detuned engines beating (the unsynchronised throb), low-passed"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for f0, ph in [(84, 0), (87.5, 1.3)]:
        f = f0 * (1 + 0.004 * smooth_noise(n, r, 0.3))
        for k in range(1, 7): y += np.sin(k * phase(f) + ph * k) / k ** 1.2
    y = lp(y, 700, 2) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.5 * t)) + 0.15 * lp(colored(n, r, 1.5), 400)
    return y * g


def whistle_bomb(r, d=1.1):
    t = tt(d)
    f = 1400 * (1 - 0.55 * (t / d) ** 1.3)
    y = np.sin(phase(f)) * np.minimum(1, t / 0.15) * (0.4 + 0.6 * t / d)
    return bp(y, 300, 4000, 1) * 0.4


def boom(r, big=1.0, muffled=False):
    d = 2.2; t = tt(d)
    y = np.exp(-t / 0.5) * np.sin(phase(42 * (1 + 0.8 * np.exp(-t / 0.05)))) * 2.5
    y += lp(r.standard_normal(len(t)), 2500 if not muffled else 500) * np.exp(-t / 0.25) * 1.6
    y += G.bubbles(d, r, 60 * np.exp(-t / 0.4) + 3, 300, 2500, (0.003, 0.012)) * 0.4 * (0 if muffled else 1)
    if muffled: y = lp(y, 380, 2)
    return y * big


def fire_bed(dur, r, g=1.0):
    n = ns(dur)
    roar = lp(colored(n, r, 1.6), 600, 2) * (0.7 + 0.3 * smooth_noise(n, r, 1.2))
    crackle = G.bubbles(dur, r, 45, 1200, 6000, (0.0015, 0.005), rise=(0, 2)) * 0.6
    return (roar + crackle) * g


def siren(dur, r):
    t = tt(dur)
    f = 300 + 420 * (0.5 - 0.5 * np.cos(2 * np.pi * t / 4.2))
    y = np.sin(phase(f)) + 0.35 * np.sin(2 * phase(f)) + 0.15 * np.sin(3 * phase(f))
    return bp(y, 200, 3000, 1) * np.minimum(1, t / 0.6)


def fwoomp(r, g=1.0):
    d = 1.0; t = tt(d)
    y = shape(colored(ns(d), r, 0.8), lambda T_, F_: np.exp(-0.5 * (np.log2(np.maximum(F_[:, None], 20) / (300 + 900 * np.exp(-T_[None, :] / 0.3))) / 1.2) ** 2), 1024, 256)
    return y * np.minimum(1, t / 0.04) * np.exp(-t / 0.35) * 1.5 * g


def click(r):
    d = 0.08; t = tt(d)
    return (hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.004) + np.sin(phase(1800)) * np.exp(-t / 0.01) * 0.3)


def zap(r):
    d = 0.3; t = tt(d)
    y = bp(r.standard_normal(len(t)), 2000, 9000, 1) * (np.abs(np.sin(2 * np.pi * 50 * t)) ** 4) * np.exp(-t / 0.1)
    return y + np.sin(phase(100)) * np.exp(-t / 0.08) * 0.3


def sea_bed(dur, r, g=1.0):
    """open sea: slow swells (low noise breathing) + the hiss of small waves + slaps against the hull"""
    n = ns(dur); t = np.arange(n) / SR
    swell = lp(colored(n, r, 1.8), 500, 2) * (0.55 + 0.45 * np.sin(2 * np.pi * t / 6.5) ** 2)
    hiss = bp(colored(n, r, 0.6), 900, 6000, 1) * (0.3 + 0.25 * smooth_noise(n, r, 0.6)) * 0.35
    return (swell + hiss + 0.5 * G.water_bed(dur, r, 0.6, 0.5).mean(0)) * g


def ship_creak(dur, r, n_=4):
    out = np.zeros(ns(dur))
    for k in range(n_):
        d = r.uniform(0.7, 1.4); t0 = r.uniform(0, max(0.01, dur - d))
        c = G.creak(d, r, r.uniform(50, 80), r.uniform(90, 140)) * r.uniform(0.4, 0.8)
        a = ns(t0); out[a:a + len(c)] += c[:len(out) - a]
    return out


def poof(r):
    d = 0.35; t = tt(d)
    y = bp(colored(ns(d), r, 0.6), 400, 3000, 1) * np.minimum(1, t / 0.01) * np.exp(-t / 0.08)
    return y + np.sin(phase(220 * (1 + 2 * np.exp(-t / 0.02)))) * np.exp(-t / 0.05) * 0.4


def quill(dur, r):
    """pen nib scratching: bursts of high filtered noise at word-like rhythm"""
    n = ns(dur); t = np.arange(n) / SR
    gate = (np.sin(2 * np.pi * 4.5 * t + 3 * smooth_noise(n, r, 1.5)) > 0.2).astype(float)
    gate = lp(gate, 40, 1)
    return bp(r.standard_normal(n), 2500, 9000, 2) * gate * 0.5


def tick(r):
    d = 0.06; t = tt(d)
    return hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.006) * 0.6 + np.sin(phase(2400)) * np.exp(-t / 0.01) * 0.2


def oar_stroke(r):
    d = 0.8; t = tt(d)
    dip = G.bubbles(d, r, 30 * np.exp(-t / 0.2) + 2, 300, 2500, (0.004, 0.02)) * 0.6
    swish = bp(r.standard_normal(len(t)), 500, 3000, 1) * np.sin(np.pi * np.minimum(1, t / 0.5)) ** 2 * 0.25
    cr = G.creak(0.25, r, 120, 160) * 0.2
    out = dip + swish
    out[:len(cr)] += cr[:len(out)]
    return out



def cicadas(dur, r, g=1.0):
    """Japanese summer: a pulsing high buzz (two voices, slow swells)"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for f0, rate in [(5200, 0.35), (6100, 0.22)]:
        buzz = bp(r.standard_normal(n), f0 * 0.85, f0 * 1.15, 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 60 * t) ** 2)
        y += buzz * (0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t + r.uniform(0, 6)))) ** 2
    return y * g


def ringing(dur, r, f=3600, g=1.0):
    """tinnitus after the blast: a pure high tone fading slowly"""
    t = tt(dur)
    return np.sin(phase(f * (1 + 0.002 * np.sin(2 * np.pi * 0.7 * t)))) * np.exp(-t / (dur * 0.45)) * np.minimum(1, t / 0.05) * g


def shatter(r, g=1.0):
    """a window blown in: a crack, a burst of noise, dozens of glass tinkles"""
    d = 1.6; out = np.zeros(ns(d)); t = tt(d)
    out += bp(r.standard_normal(len(t)), 1500, 9000, 1) * np.exp(-t / 0.06) * 1.6
    for k in range(40):
        c = G.clink(r, r.uniform(2500, 7000), r.uniform(0.05, 0.25), 1.2) * r.uniform(0.2, 0.7)
        a = ns(r.uniform(0.0, 1.1) ** 1.6); out[a:a + len(c)] += c[:len(out) - a]
    return out * g


def chuff(r):
    d = 0.22; t = tt(d)
    return bp(colored(ns(d), r, 0.3), 300, 4000, 1) * np.minimum(1, t / 0.01) * np.exp(-t / 0.07)


def rail_clack(r):
    d = 0.12; t = tt(d)
    return hp(r.standard_normal(len(t)), 400) * np.exp(-t / 0.01) * 0.7 + np.sin(phase(180)) * np.exp(-t / 0.03) * 0.5


def rustle(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return bp(r.standard_normal(n), 1200, 7000, 1) * (0.3 + 0.7 * np.abs(np.sin(np.pi * t / max(0.1, dur)))) * (0.6 + 0.4 * smooth_noise(n, r, 6))


def clock_tick(r, tock=False):
    d = 0.07; t = tt(d)
    f = 1700 if tock else 2300
    return hp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.004) * 0.5 + np.sin(phase(f)) * np.exp(-t / 0.012) * 0.35


def big_boom(r, dur=4.5, far=False):
    """the bomb: a slam, a long rolling rumble (more delayed and darker far away)"""
    t = tt(dur); n = len(t)
    sub = np.sin(phase(32 * (1 + 1.2 * np.exp(-t / 0.08)))) * np.exp(-t / 1.1) * 2.2
    rumble = lp(colored(n, r, 2.0), 260 if far else 450, 2) * (np.exp(-t / 1.6) * (0.7 + 0.3 * smooth_noise(n, r, 3))) * 2.4
    crack = bp(r.standard_normal(n), 300, 5000, 1) * np.exp(-t / (0.08 if not far else 0.2)) * (0.4 if far else 1.6)
    debris = G.bubbles(dur, r, 80 * np.exp(-t / 0.8) + 2, 200, 3000, (0.004, 0.02)) * 0.5
    return sub + rumble + crack + debris * (0.4 if far else 1.0)


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    # 1-2 the office: room tone, the wall clock ticking, a scratch of the drafter's pencil, his boots pacing
    a1, b2 = S[1][0], S[2][1]
    s.add(lp(colored(ns(b2 - a1), r, 1.5), 400) * 0.25, a1, 0.4)
    for k, tm in enumerate(np.arange(a1 + 0.2, T.CUT2B, 0.5)): s.add(clock_tick(r, k % 2 == 1), tm, 0.45, -0.4)
    s.add(quill(T.CUT1B - 0.3, r) * 0.6, a1 + 0.3, 0.35, 0.5)
    for k in range(3): s.add(G.stroll_step(r, 0.3), S[1][0] + 0.95 + 0.4 * k, 0.35, 0.1)
    s.add(G.whoosh(0.4, r, 0.35, 500, 2500) * 0.6, T.wt(1, "one") - 0.1, 0.4)
    # the window going white: a rising hiss into the white, then a soft impact as the frame turns
    w0, w1 = T.W2A, T.W2B
    d = w1 - w0 + 0.3; tw = tt(d)
    s.add(bp(colored(ns(d), r, 0.4), 800, 9000, 1) * (tw / d) ** 2.5 * 1.4, w0, 0.7)
    s.add(boom(r, 0.6, muffled=True), S[3][0], 0.6)
    s.add(ringing(2.6, r, 4200, 0.25), S[3][0], 0.4)
    # 3-4 Hiroshima morning: cicadas, birds, footsteps on packed earth, a broom sweeping
    a3, b4 = S[3][0], S[4][1]
    s.add(cicadas(b4 - a3 + 0.3, r, 0.5), a3, 0.45, 0.2)
    s.add(G.bird_chirps(b4 - a3, r, 0.6), a3, 0.35, -0.4)
    for tm in np.arange(a3 + 0.15, T.STOP_T, 0.42): s.add(G.stroll_step(r, 0.4), tm, 0.4, -0.1)
    for tm in np.arange(a3 + 0.3, S[3][1], 0.45): s.add(I.brush(0.35, r, 0.3, True), tm, 0.25, 0.5)
    for k, tm in enumerate(np.arange(T.STOP_T + 0.1, T.STAMP_T + 0.6, 0.18)): s.add(rustle(0.12, r), tm, 0.3, 0.1 * (k % 2 * 2 - 1))
    s.add(G.whoosh(0.3, r, 0.3, 700, 3000) * 0.6, T.TURN_T, 0.4)
    for tm in np.arange(T.TURN_T + 0.1, b4, 0.36): s.add(G.stroll_step(r, 0.5), tm, 0.4, 0.1)
    # 5 the plane: a far drone overhead; a breath of silence; THE flash; the blast wave hits him
    a5, b5 = S[5]
    s.add(cicadas(T.EXPLODE_H - a5, r, 0.35), a5, 0.4)
    dd = T.EXPLODE_H - T.PLANE_T0 + 0.3
    pl = drone(dd, r, 1.0) * np.minimum(1, tt(dd) / 1.5)
    s.add(lp(pl, 400), T.PLANE_T0, 0.35, -0.3)
    s.add(boom(r, 0.9), T.EXPLODE_H, 0.9)
    s.add(G.whoosh(1.2, r, 0.5, 200, 3000), T.BLOWN_T - 0.6, 0.8)
    s.add(big_boom(r, 2.0), T.BLOWN_T - 0.05, 0.7)
    s.add(G.timber_tear(r, 0.8), T.BLOWN_T + 0.1, 0.6, 0.4)
    s.add(G.wood_crack(r), T.BLOWN_T + 0.3, 0.5, -0.4)
    # 6 after: everything muffled under a ringing ear; fires crackle low; then the still shelter
    a6, b6 = S[6]
    s.add(lp(fire_bed(T.CUT6B - a6 + 0.3, r, 1.0), 900), a6, 0.35, 0.2)
    s.add(ringing(T.CUT6B - a6 + 1.5, r, 3600, 0.3), a6 - 0.6, 0.35)
    s.add(lp(G.babble(T.CUT6B - a6, r, 150, 1.0), 500) * 0.4, a6, 0.3, -0.3)
    s.add(G.oof(r, "oof"), T.wt(6, "burned") - 0.05, 0.35)
    s.add(lp(colored(ns(b6 - T.CUT6B + 0.3), r, 1.8), 300) * 0.5, T.CUT6B, 0.45)
    for tm in np.arange(T.CUT6B + 0.4, b6, 0.9): s.add(G.bubbles(0.12, r, 5, 700, 1300, (0.02, 0.05)), tm, 0.25, 0.4)
    # 7 the train: chuffs and rail clacks; the hospital: cloth unrolling as the doctor circles
    a7, b7 = S[7]
    for k, tm in enumerate(np.arange(a7, T.CUT7B + 0.3, 0.27)): s.add(chuff(r), tm, 0.45 * (0.8 + 0.2 * (k % 4 == 0)), 0.3)
    for k, tm in enumerate(np.arange(a7 + 0.1, T.CUT7B + 0.3, 0.58)): s.add(rail_clack(r), tm, 0.4, -0.2); s.add(rail_clack(r), tm + 0.1, 0.3, -0.2)
    s.add(lp(colored(ns(T.CUT7B - a7 + 0.3), r, 1.6), 500) * 0.6, a7, 0.4)
    s.add(rustle(b7 - T.CUT7B, r) * 0.6, T.CUT7B + 0.1, 0.35)
    for k in range(4): s.add(G.stroll_step(r, 0.2), T.CUT7B + 0.2 + 0.38 * k, 0.25, -0.2 + 0.15 * k)
    # 8 Nagasaki morning: birds, his steps up to the door, papers falling, a gasp
    a8, b8 = S[8]
    s.add(G.bird_chirps(b8 - a8 + 0.3, r, 0.8), a8, 0.35, 0.3)
    s.add(cicadas(b8 - a8 + 0.3, r, 0.3), a8, 0.3)
    for tm in np.arange(a8 + 0.1, b8 - 0.4, 0.42): s.add(G.stroll_step(r, 0.4), tm, 0.4)
    s.add(rustle(0.8, r), T.wt(8, "went") - 0.05, 0.35, 0.3)
    s.add(G.whoa(r, 240) * 0.6, a8 + 0.65, 0.35, 0.3)
    # 9 the office: ticking, the boss's laugh
    a9, b9 = S[9]
    for k, tm in enumerate(np.arange(a9 + 0.1, b9, 0.5)): s.add(clock_tick(r, k % 2 == 1), tm, 0.45, -0.4)
    s.add(G.babble(0.9, r, 140, 1.0) * 0.6, T.wt(9, "bomb") + 0.05, 0.35, -0.2)
    # 10 the clock up close: tick, tick, the minute hand clunks onto 11:02; silence; the second bomb, further off
    a10, b10 = S[10]
    for k, tm in enumerate(np.arange(a10 + 0.05, T.CUT10B, 0.5)): s.add(clock_tick(r, k % 2 == 1), tm, 0.7)
    s.add(G.clink(r, 700, 0.3), T.CLOCK_TICK, 0.7)
    s.add(I.timpani(m2f(nm("A1")), 0.5, R, 1.2), T.CLOCK_TICK, 0.5)
    s.add(G.breeze(b10 - T.CUT10B, r, 0.5, 0.2, 700), T.CUT10B, 0.35)
    s.add(boom(r, 0.5), T.EXPLODE_N, 0.35)
    s.add(big_boom(r, 3.2, far=True), T.EXPLODE_N + 0.7, 0.5)
    # 11 the blast reaches the office: glass, wind, paper, debris; then the dust settling, a cough
    a11, b11 = S[11]
    s.add(G.whoosh(1.4, r, 0.6, 150, 3000), T.SHATTER_T - 0.3, 0.9)
    s.add(big_boom(r, 2.5) * 0.6, T.SHATTER_T, 0.7)
    s.add(shatter(r), T.SHATTER_T, 0.9)
    s.add(rustle(2.0, r), T.SHATTER_T + 0.1, 0.5, 0.3)
    s.add(rustle(1.2, r) * 0.7, T.TEAR_T, 0.45, -0.3)
    s.add(G.oof(r, "oof"), T.SHATTER_T + 0.5, 0.4)
    s.add(G.push_thump(r), T.SHATTER_T + 0.55, 0.6)
    s.add(ringing(3.0, r, 3900, 0.3), T.CUT11B - 0.4, 0.35)
    for k in range(3): s.add(G.bubbles(0.08, r, 30, 1500, 5000, (0.003, 0.01)), T.CUT11B + 0.3 + 0.6 * k, 0.2, 0.3)
    s.add(G.oof(r, "oof"), T.wt(11, "he") - 0.2, 0.3)
    # 12 the park: birds, children, a breeze; the cranes' paper rustling up into the sky
    a12, b12 = S[12]
    s.add(G.bird_chirps(b12 - a12, r, 0.9), a12, 0.4, -0.3)
    s.add(G.breeze(b12 - a12, r, 0.6, 0.2, 1000), a12, 0.3)
    s.add(G.hurrah(r, 330, 1.3, kid=True) * 0.35, a12 + 0.3, 0.3, 0.3)
    s.add(G.applause(1.6, r, 6) * 0.4, a12 + 0.2, 0.3, 0.2)
    for tm in np.arange(T.OLD_T + 0.2, b12, 0.62): s.add(G.stroll_step(r, 0.2), tm, 0.25)
    s.add(G.hurrah(r, 340, 1.4, kid=True) * 0.35, T.REL_T + 0.2, 0.3, -0.3)
    for k in range(5): s.add(rustle(0.4, r) * 0.5, T.REL_T + 0.1 + 0.2 * k, 0.3, 0.3 * (k % 2 * 2 - 1))
    return s.b


if __name__ == "__main__":
    mus = music()
    ir = make_ir(1.3, 7, pre=0.015)
    mus = 0.78 * mus + 0.22 * convolve_st(mus, ir)[:, :N]
    sf = sfx()
    sf = 0.88 * sf + 0.12 * convolve_st(sf, make_ir(0.8, 9))[:, :N]
    write_wav(os.path.join(HERE, "stem_music_raw.wav"), np.clip(mus * 0.2, -1, 1))
    write_wav(os.path.join(HERE, "stem_sfx_raw.wav"), np.clip(sf * 0.2, -1, 1))
    print("music peak", np.abs(mus).max(), "sfx peak", np.abs(sf).max(), "dur", N / SR)
