"""Original score + synthesized sound effects for "The Sweetest Disaster". Writes audio/stem_music.wav and
audio/stem_sfx.wav (48 kHz stereo, exact video length). All synthesis is our own (dsp / instruments / sfx_gen)."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, place, widen, write_wav, make_ir, convolve_st, dbg
import instruments as I
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
R = rng(1919)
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


def music():
    m = Track()
    S = T.SHOT
    # 1 hook: timpani roll + low brass swells in D minor, hit on the flash
    for k, tm in enumerate(np.arange(0.2, T.FLASH - 0.1, 0.09)):
        m.add(I.timpani(m2f(nm("D2")), 0.12 + 0.35 * tm / T.FLASH, R, 0.6), tm, 0.6)
    stab(m, 0.25, ["D2", "A2", "D3"], 0.7, 2.6, "soft", 0.9)
    stab(m, 2.9, ["Bb1", "F2", "D3"], 0.75, 2.4, "soft", 0.9)
    stab(m, T.FLASH, ["D2", "A2", "F3", "D4"], 1.0, 0.35, "stab", 1.2)
    m.add(I.cymbal(0.7, R, 2.2), T.FLASH, 0.5)
    # 2-5a: the jaunty 1919 march (theme), with a glock run up the thermometer
    march(m, T.FLASH + 0.35, T.SWELL0 - 0.05)
    for k in range(10):
        m.add(I.glock(m2f(nm("F5") + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][k]), 0.55, R, 0.8), T.La(5) + 0.4 + k * (T.FORTY + 0.1 - T.La(5) - 0.4) / 10, 0.5)
    # 5b-6: tension - dim pad, snare roll crescendo to the split, stop dead just before it
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "Ab3", "B3"]], T.TB - T.SWELL0 - 0.3, 0.55, R, 0.8, 0.12, 1100), T.SWELL0, 0.9)
    for tm, v in I.snare_roll(T.SWELL0 + 0.5, T.TB - 0.3, 0.12, 0.7, R):
        m.add(I.snare(v, R, 0.12, buzz=True), tm, 0.5, 0.1)
    for k, tm in enumerate(np.arange(T.SWELL0, T.TB - 0.3, 0.52)):
        m.add(I.brass(m2f(nm("D2")), 0.2, 0.5 + 0.03 * k, R, "tuba"), tm, 0.8)
    # 7: the split - huge hit
    stab(m, T.TB, ["D1", "D2", "A2", "D3", "F3"], 1.0, 1.4, "stab", 1.5)
    m.add(I.timpani(m2f(nm("D2")), 1.0, R, 2.5), T.TB, 1.0)
    m.add(I.cymbal(1.0, R, 3.0), T.TB, 0.9)
    # 8: "Luckily, molasses is famously slow" - a lazy music box, two notes per second
    for k, q in enumerate(["F5", "A5", "C6", "A5", "F5"]):
        tm = T.La(8) + 0.1 + k * 0.42
        if tm < T.La(9) - 0.1: m.add(I.musicbox(m2f(nm(q)), 0.5, R, 1.0), tm, 0.55, 0.2)
    # 9: "Unluckily" - a muted brass fall, then the chase
    stab(m, T.La(9) - 0.02, ["Bb3", "D4", "F4"], 0.8, 0.9, "horn", 0.9)
    m.add(I.brass(m2f(nm("Bb3")), 0.9, 0.7, R, "horn", fall=-4), T.La(9) + 0.45, 0.6)
    beat = 0.26
    tc = T.wt(9, "molasses")
    k = 0
    while tc + k * beat < T.SHOT[9][1]:
        tm = tc + k * beat
        m.add(I.brass(m2f(nm(["D2", "D2", "F2", "D2", "G2", "D2", "Ab2", "A2"][k % 8])), beat * 0.6, 0.85, R, "tuba"), tm, 0.85)
        if k % 2: m.add(I.snare(0.55, R, 0.15), tm, 0.45, 0.1)
        k += 1
    stab(m, T.FREIGHT, ["D2", "Ab2", "D3", "F3", "B3"], 1.0, 0.8, "stab", 1.4)
    m.add(I.cymbal(0.9, R, 2.4), T.FREIGHT, 0.8)
    # 10: stuck and cold - slow dragging pizzicato in D minor, tuba lagging
    t10a, t10b = S[10]
    for k, tm in enumerate(np.arange(t10a + 0.2, t10b, 0.75)):
        q = ["D3", "A2", "F3", "A2", "E3", "A2", "D3", "C#3"][k % 8]
        m.add(I.pluck(m2f(nm(q)), 0.6, R, 1.0, 0.3), tm, 0.7, -0.15)
        if k % 2 == 0: m.add(I.brass(m2f(nm(q)) / 2, 0.6, 0.5, R, "soft"), tm + 0.06, 0.6)
    # 11: somber - soft pad, a few glock notes, nothing on the deaths line but space
    t11a, t11b = S[11]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "A3"]], (t11b - t11a) * 0.55, 0.5, R, 1.2, 1.0, 800), t11a - 0.2, 0.8)
    m.add(I.pad([m2f(nm(q)) for q in ["Bb2", "D3", "F3"]], (t11b - t11a) * 0.5, 0.5, R, 1.0, 1.2, 800), t11a + (t11b - t11a) * 0.5, 0.8)
    for k, q in enumerate(["A4", "F4", "D4", "E4"]):
        m.add(I.vibes(m2f(nm(q)), 0.4, R, 2.0), t11a + 0.6 + k * 1.0, 0.45, 0.2)
    # 12: hopeful - the theme returns, soft and in F, with a cymbal on the stamp
    march(m, S[12][0] + 0.1, S[12][1] - 0.05, beat=0.52, vel=0.45, snare=False, start_bar=4)
    m.add(I.cymbal(0.5, R, 1.5), T.STAMP_T, 0.45)
    # 13: light march, ritardando on "January", button after "better"
    march(m, S[13][0] + 0.05, T.wt(14, "january"), beat=0.5, vel=0.42, snare=False, start_bar=0)
    for k, q in enumerate(["C5", "A4", "F4"]):
        m.add(I.glock(m2f(nm(q)), 0.5, R, 1.4), T.wt(14, "january") + k * 0.38, 0.55)
    tb = T.Lb(15) + 0.18
    m.add(I.brass(m2f(nm("C2")), 0.18, 0.8, R, "tuba"), tb, 0.9)
    m.add(I.brass(m2f(nm("F1")), 0.35, 0.9, R, "tuba"), tb + 0.32, 1.0)
    m.add(I.glock(m2f(nm("F5")), 0.6, R, 1.5), tb + 0.32, 0.6)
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


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    # 1 hook: the wave roaring down the street, runners, shouts, whoosh into the flash
    d1 = S[1][1]
    s.add(widen(roar(d1 + 0.5, r) * np.linspace(0.5, 1.2, ns(d1 + 0.5)), r, 14, 0.8), 0, 0.9)
    for k, tm in enumerate(np.arange(0.4, d1 - 0.2, 0.27)): s.add(G.boot(r, 0.8) * 0.5, tm, 0.5, 0.3 if k % 2 else -0.2)
    s.add(G.whoa(r, 160), 1.3, 0.6, 0.4); s.add(G.whoa(r, 240), 2.9, 0.5, -0.3); s.add(G.whoa(r, 130), 4.4, 0.6, 0.1)
    s.add(G.whoosh(0.9, r, 0.6, 400, 3000), T.FLASH - 0.6, 0.8)
    # 2 harbour: water, gulls, a train rattling on the el, far voices
    a2, b2 = S[2]
    s.add(G.water_bed(b2 - a2 + 0.5, r, 0.35) * 0.5, a2, 0.6)
    for tm in [a2 + 0.4, a2 + 1.9, a2 + 3.6]: s.add(gull(r), tm, 0.4, r.uniform(-0.6, 0.6))
    s.add(G.rattle(b2 - a2, r, 25, None, heavy=True) * 0.4, a2, 0.35, 0.3)
    s.add(G.whoosh(1.2, r, 0.6, 300, 1500, tail=0.4), T.wt(2, "giant") - 0.6, 0.5)
    # 3 kids: drips plopping, a giggle, stick scrapes
    a3, b3 = S[3]
    for tm in np.arange(a3 + 0.2, b3, 0.55): s.add(G.bubbles(0.25, r, 6, 250, 700, (0.03, 0.06)), tm + r.uniform(0, 0.2), 0.6, r.uniform(-0.3, 0.3))
    for tm in [a3 + 0.9, a3 + 2.2]: s.add(G.vox(np.full(ns(0.5), 320.0) * (1 + 0.15 * np.sin(np.linspace(0, 18, ns(0.5)))), G.vowel_track(ns(0.5), [(0, "i"), (0.5, "i")]) if "i" in G.VOW else G.vowel_track(ns(0.5), [(0, "a"), (0.5, "a")]),
                                         np.sin(np.linspace(0, np.pi, ns(0.5))) * 0.6, r), tm, 0.35, 0.2)
    for tm in [a3 + 1.5, a3 + 2.8]: s.add(I.brush(0.5, r, 0.4, True), tm, 0.5)
    # 4 painter: brush strokes, then a lick
    a4, b4 = S[4]
    for tm in np.arange(T.PAINT0, T.PAINT1, 0.42): s.add(I.brush(0.6, r, 0.35, True), tm, 0.6, -0.1)
    s.add(squelch(r, 0.3) * 0.6, T.wt(4, "so") + 0.2, 0.6)
    # 5 thermometer slide whistle, chattering teeth; then metal groans as the tank swells
    a5 = S[5][0]
    d = T.FORTY + 0.1 - (T.La(5) + 0.4); t = tt(d)
    slide = np.sin(phase(np.linspace(450, 1500, len(t)))) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.08)
    s.add(slide * 0.5, T.La(5) + 0.4, 0.5)
    for tm in np.arange(a5 + 0.1, T.FORTY - 0.1, 0.06): s.add(G.clink(r, r.uniform(2400, 3200), 0.04) * 0.25, tm, 0.4)
    for k, tm in enumerate(np.arange(T.SWELL0, T.SWELL1 + 0.8, 0.9)): s.add(metal_groan(1.2, r, 30 + 4 * k, 50 + 6 * k, 0.8), tm, 0.7, r.uniform(-0.4, 0.4))
    # 6 lunch: chewing, then rivets like gunfire, gasps
    a6 = S[6][0]
    for tm in np.arange(a6 + 0.1, T.POPS[0] - 0.1, 0.32): s.add(lp(r.standard_normal(ns(0.12)), 1500) * np.exp(-tt(0.12) / 0.04) * 0.3, tm, 0.4)
    for p in T.POPS: s.add(rivet_pop(r), p, 0.9, r.uniform(-0.5, 0.5))
    s.add(G.oof(r, "oh", 150), T.POPS[0] + 0.15, 0.5, -0.2)
    s.add(metal_groan(T.TB - T.La(7) + 0.3, r, 25, 70, 1.2), T.La(7) - 0.3, 0.8)
    # 7 the split: tearing steel, boom, then the molasses roar
    tear = G.timber_tear(r, 0.9)
    s.add(lp(tear, 2500) * 1.2, T.TB - 0.5, 0.9)
    t = tt(2.5); boom = np.exp(-t / 0.6) * np.sin(phase(38 * (1 + 0.6 * np.exp(-t / 0.05)))) * 3
    s.add(boom, T.TB, 1.0)
    s.add(lp(G.splash_big(r), 1800) * 1.3, T.TB + 0.05, 0.8)
    s.add(widen(roar(S[7][1] - T.TB + 0.6, r) * 1.1, r, 14, 0.8), T.TB, 0.9)
    # 8: newspaper rustle, distant rumble, the roar arriving behind him
    a8, b8 = S[8]
    s.add(bp(r.standard_normal(ns(0.5)), 1500, 7000, 1) * np.abs(np.sin(np.linspace(0, 9, ns(0.5)))) ** 3 * 0.4, a8 + 0.3, 0.6, 0.1)
    s.add(widen(roar(b8 - a8, r) * np.linspace(0.25, 1.4, ns(b8 - a8)) ** 1.5, r, 14, 0.8), a8, 0.9)
    s.add(G.whoosh(1.0, r, 0.8, 200, 1500, tail=0.3), b8 - 0.8, 0.9)
    s.add(lp(G.splash_big(r), 1500), b8 - 0.05, 0.8)
    # 9 the el: groaning girders, screeching train, the crunch on "freight"
    a9, b9 = S[9]
    s.add(widen(roar(b9 - a9 + 0.3, r) * 1.2, r, 14, 0.8), a9, 0.9)
    s.add(metal_groan(T.FREIGHT - a9, r, 30, 90, 1.2), a9, 0.8, -0.3)
    d = 1.3; t = tt(d)
    screech = bp(np.sin(phase(2600 + 300 * np.sin(2 * np.pi * 7 * t))) + 0.3 * r.standard_normal(len(t)), 1500, 5000, 1) * np.minimum(1, t / 0.1) * np.exp(-t / 0.8)
    s.add(screech * 0.35, T.FREIGHT - 0.5, 0.5, 0.4)
    s.add(G.wood_crack(r) * 0.8, T.FREIGHT, 0.9)
    for k in range(6): s.add(G.clink(r, r.uniform(600, 1400), 0.3) * 0.8, T.FREIGHT + 0.05 + k * 0.07, 0.7, r.uniform(-0.6, 0.6))
    # 10 stuck: cold wind, squelches, grunts
    a10, b10 = S[10]
    s.add(G.breeze(b10 - a10 + 1, r, 0.6, 0.3, 1200), a10 - 0.3, 0.5)
    for tm in np.arange(a10 + 0.3, b10, 0.7): s.add(squelch(r), tm + r.uniform(0, 0.3), 0.7, r.uniform(-0.6, 0.6))
    for tm, kind in [(a10 + 0.8, "ugh"), (a10 + 2.4, "oof"), (a10 + 4.1, "ugh"), (a10 + 5.6, "ow")]:
        if tm < b10: s.add(G.oof(r, kind), tm, 0.45, r.uniform(-0.5, 0.5))
    # 11 dusk: soft wind, one far bell
    a11, b11 = S[11]
    s.add(G.breeze(b11 - a11 + 1, r, 0.35, 0.15, 700), a11 - 0.5, 0.4)
    bell = modal(5.0, [(220, 1.0, 2.5), (440 * 1.19, 0.5, 1.6), (220 * 2.0, 0.35, 1.2), (220 * 2.98, 0.2, 0.8), (220 * 4.2, 0.1, 0.5)], r)
    s.add(bell * 0.4, a11 + 0.5, 0.35, -0.4)
    # 12 years later: birds, far hammering, the stamp
    a12, b12 = S[12]
    s.add(G.bird_chirps(b12 - a12, r, 0.8), a12, 0.25, 0.3)
    for tm in np.arange(a12 + 0.5, b12, 1.1): s.add(G.hammer_hit(r, 0.35), tm, 0.25, -0.6)
    s.add(G.push_thump(r) * 1.4 + G.hammer_hit(r, 0.5)[: ns(0.3)], T.STAMP_T, 0.9)
    # 13 the vendor: street murmur, birds, a creaking syrup thread, the step back, one last plip
    a13, b13 = S[13]
    for k in range(3): s.add(G.babble(b13 - a13, r, r.uniform(110, 200), 1.0) * 0.15, a13, 0.3, r.uniform(-0.7, 0.7))
    s.add(G.bird_chirps(b13 - a13, r, 0.6), a13, 0.2, -0.3)
    d = T.Lb(15) - T.La(14); t = tt(d)
    thread = np.sin(phase(np.linspace(900, 520, len(t)))) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t)) * np.minimum(1, t / 0.3)
    s.add(thread, T.La(14), 0.4, -0.2)
    s.add(G.stroll_step(r, 0.8), T.STEP_T + 0.05, 0.6)
    s.add(G.whoosh(1.4, r, 0.5, 250, 1400, tail=0.5), T.Lb(15) + 0.2, 0.5)
    s.add(G.bubbles(0.4, r, 3, 500, 600, (0.04, 0.06)), T.DUR - 0.45, 0.8)
    return s.b


if __name__ == "__main__":
    mus = music()
    ir = make_ir(1.2, 7, pre=0.015)
    mus = 0.8 * mus + 0.2 * convolve_st(mus, ir)[:, :N]
    sf = sfx()
    sf = 0.88 * sf + 0.12 * convolve_st(sf, make_ir(0.8, 9))[:, :N]
    write_wav(os.path.join(HERE, "stem_music_raw.wav"), np.clip(mus * 0.2, -1, 1))
    write_wav(os.path.join(HERE, "stem_sfx_raw.wav"), np.clip(sf * 0.2, -1, 1))
    print("music peak", np.abs(mus).max(), "sfx peak", np.abs(sf).max(), "dur", N / SR)
