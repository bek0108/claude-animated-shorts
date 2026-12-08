"""Original score + synthesized sound effects for "The Ship With Nobody Aboard" (Mary Celeste). Writes audio/stem_music.wav and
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
R = rng(1872)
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


def music():
    m = Track()
    S = T.SHOT
    # 1 hook: an eerie D-minor pad over a slow timpani heartbeat; a sting on "nobody"; the hit on the flash
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F3", "C4"]], T.FLASH - 0.1, 0.55, R, 1.2, 0.3, 700), 0.05, 0.9)
    for tm in np.arange(0.4, T.FLASH - 0.3, 0.95): m.add(I.timpani(m2f(nm("D2")), 0.35, R, 1.0), tm, 0.5)
    arp(m, 0.6, T.CUT1B - 0.1, ["D5", "F5", "A5", "E5"], 0.48, "box", 0.35, 0.35, 0.2)
    m.add(I.vibes(m2f(nm("A5")), 0.5, R, 2.4), T.CUT1B, 0.5, -0.2)
    m.add(I.vibes(m2f(nm("Bb5")), 0.45, R, 2.4), T.CUT1B + 0.55, 0.45, 0.2)
    stab(m, T.wt(1, "nobody"), ["D2", "Ab2", "D3", "F3", "B3"], 0.95, 0.6, "stab", 1.2)
    m.add(I.cymbal(0.6, R, 2.0), T.wt(1, "nobody"), 0.45)
    stab(m, T.FLASH, ["D2", "A2", "F3", "D4"], 1.0, 0.4, "horn", 1.0)
    m.add(I.timpani(m2f(nm("D2")), 0.9, R, 1.8), T.FLASH, 0.8)
    # 2-3 New York and the voyage out: the hopeful sea theme (F major), light then full
    march(m, S[2][0] + 0.15, S[2][1] - 0.05, beat=0.5, vel=0.45, snare=False)
    march(m, S[3][0] + 0.05, S[3][1] - 0.1, beat=0.5, vel=0.58, start_bar=4)
    # 4 the search: a creeping pizzicato in D minor, a glock sting on each find
    a4, b4 = S[4]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "A3"]], b4 - a4, 0.35, R, 0.8, 0.4, 800), a4, 0.7)
    arp(m, a4 + 0.2, b4, ["D3", "A2", "D3", "F3", "E3", "A2", "C#3", "A2"], 0.3, "pluck", 0.55, 0.55, -0.1)
    for w, l in [("six", 4), ("dry", 4), ("pipes", 4)]: m.add(I.glock(m2f(nm("A5")), 0.6, R, 1.4), T.wt(l, w), 0.5, 0.2)
    m.add(I.glock(m2f(nm("D6")), 0.6, R, 1.6), T.wt(4, "pipes") + 0.18, 0.45, -0.2)
    # 5 the hold: low pad, slow timpani steps
    a5, b5 = S[5]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "D3", "F3"]], b5 - a5, 0.5, R, 0.6, 0.5, 600), a5, 0.8)
    for tm in np.arange(a5 + 0.2, b5, 0.72): m.add(I.timpani(m2f(nm("A1")), 0.3, R, 0.9), tm, 0.45)
    # 6 the lifeboat is gone: a rising pad, the stab on "lifeboat"
    a6, b6 = S[6]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "G3", "Bb3", "Eb4"]], b6 - a6, 0.5, R, 1.5, 0.2, 1100), a6, 0.8)
    stab(m, T.wt(6, "lifeboat"), ["D2", "D3", "F3", "Ab3", "C4"], 1.0, 0.9, "stab", 1.3)
    m.add(I.cymbal(0.85, R, 2.6), T.wt(6, "lifeboat"), 0.6)
    m.add(I.timpani(m2f(nm("D2")), 0.9, R, 2.0), T.wt(6, "lifeboat"), 0.8)
    # 7 the twist: everything stops on "twist", a tiptoe pizzicato, a plink per vanishing dish
    a7, b7 = S[7]
    m.add(I.brass(m2f(nm("D3")), 0.5, 0.6, R, "horn", fall=-5), T.wt(7, "twist") - 0.05, 0.6)
    arp(m, T.wt(7, "twist") + 0.5, T.VANISH_T0 - 0.05, ["A3", "C4", "E4", "C4"], 0.24, "pluck", 0.45, 0.45, 0.2)
    for k, td in enumerate(T.DISH_T): m.add(I.musicbox(m2f(nm(["C6", "B5", "A5", "G5", "F5", "E5", "D5"][k])), 0.55, R, 0.8), td, 0.45, 0.3 * (k % 2 * 2 - 1))
    # 8 Conan Doyle: a sly music-box waltz in D minor turning to F major on his name
    a8, b8 = S[8]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "A3"]], T.DOYLE_TURN_T - a8, 0.3, R, 0.6, 0.5, 900), a8, 0.6)
    waltz = ["D5", "F5", "A5", "D6", "A5", "F5", "E5", "G5", "C#6", "E5", "A5", "C#6"]
    arp(m, a8 + 0.3, T.DOYLE_TURN_T, waltz, 0.33, "box", 0.5, 0.5, 0.2)
    for tm in np.arange(a8 + 0.3, T.DOYLE_TURN_T, 0.99): m.add(I.pluck(m2f(nm("D3")), 0.5, R, 0.6), tm, 0.5, -0.2)
    m.add(I.glock(m2f(nm("F6")), 0.6, R, 1.4), T.THOUGHT_T, 0.55)
    stab(m, T.wt(8, "arthur"), ["F3", "A3", "C4", "F4"], 0.8, 0.6, "horn", 0.9)
    m.add(I.triangle(0.6, R, 1.6), T.wt(8, "doyle"), 0.5)
    arp(m, T.wt(8, "doyle") + 0.3, b8, ["F5", "A5", "C6", "A5"], 0.25, "glock", 0.4, 0.35)
    # 9 the readers: the theme, bright and quick
    march(m, S[9][0] + 0.05, S[9][1] - 0.05, beat=0.42, vel=0.55, start_bar=0)
    # 10 the real clue: dark pad, slow drips of pluck, a low hit on "pump"
    a10, b10 = S[10]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "C3", "F3"]], b10 - a10, 0.45, R, 0.8, 0.5, 650), a10, 0.85)
    arp(m, a10 + 0.4, b10, ["A4", "F4", "D4", "E4"], 0.6, "pluck", 0.4, 0.35, 0.3)
    m.add(I.timpani(m2f(nm("D2")), 0.8, R, 1.8), T.wt(10, "pump"), 0.7)
    # 11 the order to abandon ship: a driving low-brass ostinato, building
    a11, b11 = S[11]
    beat, k = 0.3, 0
    while a11 + 0.1 + k * beat < b11:
        tm = a11 + 0.1 + k * beat
        m.add(I.brass(m2f(nm(["D2", "D2", "F2", "D2", "G2", "D2", "A2", "Bb2"][k % 8])), beat * 0.6, 0.55 + 0.35 * (tm - a11) / (b11 - a11), R, "tuba"), tm, 0.75)
        if k % 2: m.add(I.snare(0.35, R, 0.15), tm, 0.35, 0.1)
        k += 1
    stab(m, T.wt(11, "lifeboat"), ["D2", "A2", "D3", "F3", "A3"], 1.0, 0.8, "horn", 1.1)
    # 12 alone: the theme slow on vibes over a wide pad (D minor -> F), a final unresolved chord
    a12, b12 = S[12]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F3", "A3"]], T.CUT12B - a12, 0.45, R, 1.0, 0.8, 900), a12, 0.8)
    m.add(I.pad([m2f(nm(q)) for q in ["Bb1", "F2", "D3", "A3"]], b12 - T.CUT12B, 0.45, R, 1.0, 1.5, 900), T.CUT12B, 0.8)
    tn = a12 + 0.3
    for bar in THEME[:4]:
        for n_, d in bar:
            if tn > T.CUT12B + 2.5: break
            m.add(I.vibes(m2f(nm(n_)), 0.5, R, 2.0), tn, 0.5, -0.15)
            tn += d * 0.62
    for k, q in enumerate(["A4", "F4", "D4", "E4"]): m.add(I.vibes(m2f(nm(q)), 0.45, R, 2.6), T.wt(12, "never", 1) + k * 0.6, 0.45, 0.15)
    stab(m, T.DUR - 2.4, ["D2", "A2", "E3", "A3", "D4"], 0.55, 2.0, "horn", 0.8)
    m.add(I.cymbal(0.4, R, 3.0), T.DUR - 2.4, 0.35)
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


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    sea_shots = [1, 3, 6, 11, 12]
    for sid in sea_shots:
        a, b = S[sid]
        if sid == 1: b = T.CUT1B
        s.add(widen(sea_bed(b - a + 0.4, r), r, 12, 0.8), a, 0.85)
        s.add(ship_creak(b - a, r, max(1, int((b - a) / 1.3))), a, 0.45, r.uniform(-0.4, 0.4))
        s.add(G.breeze(b - a + 0.3, r, 0.5, 0.2, 1100), a, 0.3)
        for tm in np.arange(a + r.uniform(0.3, 1.2), b, r.uniform(1.6, 2.6)): s.add(gull(r), tm, 0.35, r.uniform(-0.7, 0.7))
    # 1: the ladder, the boots on deck; then the quiet saloon (a clock); then the sea again over the empty deck
    for c0, c1 in T.CLIMB:
        for tm in np.arange(c0, c1, 0.4): s.add(G.creak(0.3, r, 140, 200) * 0.5, tm, 0.5, 0.3)
        for k in range(4): s.add(G.boot(r, 0.7), c1 + 0.35 + 0.45 * k, 0.45, 0.2)
    for tm in np.arange(T.CUT1B + 0.1, T.CUT1C, 0.5): s.add(tick(r), tm, 0.5, -0.4)
    for k in range(3): s.add(G.boot(r, 0.8), T.CUT1B + 0.2 + 0.45 * k, 0.5)
    a, b = T.CUT1C, S[1][1]
    s.add(widen(sea_bed(b - a + 0.3, r), r, 12, 0.8), a, 0.8)
    for k in range(10): s.add(G.boot(r, 0.9), a + 0.1 + 0.18 * k, 0.4, r.uniform(-0.5, 0.5))
    s.add(G.whoosh(0.9, r, 0.6, 400, 3000), T.FLASH - 0.6, 0.8)
    # 2 New York: harbour bustle, gulls, footsteps on the gangway, a bell when she sails
    a2, b2 = S[2]
    s.add(G.water_bed(b2 - a2 + 0.3, r, 0.5, 0.6) * 0.7, a2, 0.5)
    s.add(G.babble(b2 - a2, r, 160, 1.0) * 0.25, a2, 0.4, 0.4)
    for tm in np.arange(a2 + 0.4, b2, 1.3): s.add(gull(r), tm, 0.35, r.uniform(-0.6, 0.6))
    for tm in np.arange(a2 + 0.2, T.SAIL_T, 0.42): s.add(G.stroll_step(r, 0.3), tm, 0.35, 0.2)
    for k in range(3): s.add(G.clink(r, 1250, 1.2) * 0.8, T.SAIL_T + 0.1 + k * 0.5, 0.5, -0.3)
    s.add(G.creak(1.5, r, 50, 80) * 0.6, T.SAIL_T, 0.5)
    # 3 at sea: sails flapping, ropes, the girl's laugh
    a3, b3 = S[3]
    s.add(G.flag_flutter(b3 - a3, r) * 0.4, a3, 0.4, -0.3)
    for tm in np.arange(T.CUT3B - 0.6, b3, 0.35): s.add(G.creak(0.25, r, 160, 220) * 0.35, tm, 0.4, 0.4)
    s.add(G.hurrah(r, 330, 1.3, kid=True) * 0.35, T.wt(3, "daughter") + 0.1, 0.35, 0.2)
    # 4 crew quarters: boots on boards, clothes rustle, a chest lid, the pipe picked up
    a4, b4 = S[4]
    for tm in np.arange(a4 + 0.1, T.PIPES_T, 0.42): s.add(G.boot(r, 0.6), tm, 0.45, -0.2 + 0.4 * (tm - a4) / (b4 - a4))
    s.add(ship_creak(b4 - a4, r, 3), a4, 0.35)
    s.add(G.clink(r, 900, 0.15) * 0.6, T.PIPES_T + 0.15, 0.5, 0.3)
    for tm in np.arange(a4 + 0.5, b4, 0.9): s.add(G.rattle(0.3, r, 20) * 0.2, tm, 0.3, 0.6)
    # 5 the hold: a deep creak, boots, knuckles on barrels
    a5, b5 = S[5]
    s.add(ship_creak(b5 - a5, r, 3) * 1.3, a5, 0.5)
    for tm in np.arange(a5 + 0.1, b5, 0.45): s.add(G.boot(r, 0.6), tm, 0.4)
    for tm in np.arange(a5 + 0.4, b5, 0.33): s.add(G.push_thump(r) * 0.35, tm, 0.35, -0.4)
    # 6 the empty chocks: running boots, the cut rope swinging
    a6, b6 = S[6]
    for k in range(10): s.add(G.boot(r, 1.0), a6 + 0.1 + 0.2 * k, 0.45, r.uniform(-0.4, 0.4))
    s.add(G.creak(1.2, r, 90, 130) * 0.5, T.CUT6B, 0.5)
    # 7 the dinner vanishes: a "poof" per dish
    a7, b7 = S[7]
    for tm in np.arange(a7 + 0.1, b7, 0.5): s.add(tick(r), tm, 0.45, -0.4)
    for k, td in enumerate(T.DISH_T): s.add(poof(r), td, 0.6, 0.3 * (k % 2 * 2 - 1))
    s.add(G.whoosh(0.5, r, 0.4, 600, 3000) * 0.5, T.wt(7, "twist") - 0.2, 0.4)
    # 8 Conan Doyle: the clock, the pen scratching, a chuckle
    a8, b8 = S[8]
    for tm in np.arange(a8 + 0.2, b8, 0.5): s.add(tick(r), tm, 0.5, -0.5)
    s.add(quill(T.DOYLE_TURN_T - a8, r), a8 + 0.2, 0.45, 0.2)
    s.add(G.babble(0.6, r, 120, 1.0) * 0.5, T.wt(8, "doyle") + 0.5, 0.35)
    # 9 the street: crowd, hooves, a newsboy, a gasp
    a9, b9 = S[9]
    s.add(G.babble(b9 - a9 + 0.3, r, 150, 1.0) * 0.5, a9, 0.45, -0.3)
    for tm in np.arange(a9 + 0.1, b9, 0.36): s.add(G.clink(r, r.uniform(300, 500), 0.08) * 0.6, tm, 0.3, 0.6)
    s.add(G.whoa(r, 260) * 0.6, a9 + 1.0, 0.4, 0.4)
    for tm in np.arange(a9, b9, 0.5): s.add(G.stroll_step(r, 0.3), tm, 0.3, -0.2)
    # 10 the flooded hold: sloshing water, drips, wading steps, the pump parts clanking
    a10, b10 = S[10]
    s.add(G.water_bed(b10 - a10 + 0.3, r, 1.0, 1.1), a10, 0.8)
    for tm in np.arange(a10 + 0.2, b10, 0.55): s.add(G.bubbles(0.15, r, 5, 700, 1400, (0.02, 0.05)), tm + r.uniform(0, 0.2), 0.4, r.uniform(-0.6, 0.6))
    for tm in np.arange(a10 + 0.2, T.CUT10B, 0.6): s.add(G.splash_big(r) * 0.25, tm, 0.4)
    for k in range(3): s.add(G.clink(r, r.uniform(500, 900), 0.4) * 0.7, T.wt(10, "pump") + 0.05 + k * 0.22, 0.45, 0.3)
    s.add(ship_creak(b10 - a10, r, 3) * 1.2, a10, 0.45)
    # 11 abandon ship: shouts, ropes, the yawl splashing down, oars
    a11, b11 = S[11]
    s.add(G.babble(T.CUT11B - a11, r, 140, 1.0) * 0.4, a11, 0.4, 0.3)
    for tm in np.arange(T.YAWL_LOWER0, T.YAWL_LOWER1, 0.3): s.add(G.creak(0.25, r, 150, 210) * 0.5, tm, 0.45, 0.3)
    s.add(G.splash_big(r) * 0.8, T.YAWL_LOWER1 - 0.1, 0.6, 0.3)
    for tm in np.arange(T.CUT11B + 0.1, b11 + 0.4, 1.3): s.add(oar_stroke(r), tm, 0.55, 0.2)
    # 12: wind and sea; distant oars that fade away
    a12, b12 = S[12]
    s.add(G.breeze(b12 - a12, r, 0.8, 0.25, 900), a12, 0.4)
    for k, tm in enumerate(np.arange(T.CUT12B + 0.2, b12 - 0.5, 1.3)): s.add(oar_stroke(r) * (0.6 - 0.12 * k), tm, 0.4, -0.2)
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
