"""Original score + synthesized sound effects for "Coca-Cola for $2,300". Writes audio/stem_music.wav and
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
R = rng(1886)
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
    # 1-2 the hook: a sly pizzicato over a held note; a bright "ting" + brass on "$1"; a cheeky tag as they walk off
    a1, b2 = S[1][0], S[2][1]
    arp(m, 0.1, T.DROP_T, ["F4", "A4", "C5", "A4"], 0.2, "pluck", 0.5, 0.45, -0.2)
    m.add(I.triangle(0.7, R, 1.6), T.DROP_T + 0.45, 0.5)
    stab(m, T.wt(1, "dollar"), ["F2", "C3", "F3", "A3", "C4"], 0.9, 0.5, "horn", 1.0)
    m.add(I.cymbal(0.5, R, 1.6), T.wt(1, "dollar"), 0.35)
    march(m, S[2][0] + 0.05, b2 - 0.05, beat=0.4, vel=0.5, snare=False, start_bar=4)
    # 3: 1888: a sad sagging tune (D minor), a tuba slide on "bankrupt", plinks for the slices
    a3, b3 = S[3]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "A3"]], b3 - a3, 0.35, R, 0.5, 0.4, 800), a3, 0.7)
    tn = a3 + 0.2
    for q in ["A4", "F4", "D4", "E4", "F4", "E4", "D4", "C#4"]:
        if tn > T.CUT3C: break
        m.add(I.musicbox(m2f(nm(q)), 0.45, R, 1.2), tn, 0.45, 0.15); tn += 0.6
    m.add(I.brass(m2f(nm("D2")), 0.9, 0.6, R, "tuba", fall=-7), T.BROKE_T, 0.7)
    for k, ts in enumerate(T.SLICE_T): m.add(I.glock(m2f(nm(["G5", "A5", "B5", "C6", "D6"][k])), 0.55, R, 1.0), ts, 0.45, 0.2)
    # 4-5: Candler's brisk march; dings per piece; the price arpeggio and the hit on $2,300
    march(m, S[4][0] + 0.02, T.PRICE_T0 - 0.05, beat=0.4, vel=0.6, start_bar=0)
    for k, tg in enumerate(T.GATHER_T): m.add(I.glock(m2f(nm(["C6", "D6", "E6", "F6"][k])), 0.6, R, 1.0), tg + 0.3, 0.5)
    arp(m, T.PRICE_T0, T.PRICE_T1, ["F4", "A4", "C5", "F5", "A5", "C6"], 0.09, "glock", 0.45, 0.35, 0.2)
    stab(m, T.PRICE_T1, ["F2", "C3", "F3", "A3", "C4"], 1.0, 0.7, "horn", 1.1)
    # 6-8: suspense as the Chattanooga men come in; "yes" sting; the coin toss
    a6, b8 = S[6][0], S[8][1]
    arp(m, a6 + 0.1, T.COIN_T0, ["D3", "A2", "D3", "Eb3", "D3", "A2", "E3", "F3"], 0.24, "pluck", 0.5, 0.5, -0.1)
    stab(m, T.wt(7, "yes"), ["F3", "A3", "C4", "F4"], 0.7, 0.35, "horn", 0.7)
    m.add(I.triangle(0.7, R, 1.6), T.COIN_T1 - 0.1, 0.5)
    stab(m, T.wt(8, "dollar"), ["F3", "A3", "C4"], 0.6, 0.3, "horn", 0.6)
    # 9: "a mistake": a sour trombone-ish fall
    a9 = S[9][0]
    for k, q in enumerate(["C4", "B3", "Bb3", "A3"]): m.add(I.brass(m2f(nm(q)), 0.3 if k < 3 else 0.9, 0.6, R, "horn", fall=-4 if k == 3 else 0), T.wt(9, "mistake") - 0.4 + k * 0.28, 0.6)
    # 10: the busy fountain: the old-time march, bustling
    march(m, S[10][0] + 0.02, S[10][1] - 0.05, beat=0.38, vel=0.55, start_bar=4)
    # 11: the catch: everything drops to a low suspense note; a sting on "catch"
    a11, b11 = S[11]
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "Eb3"]], b11 - a11, 0.45, R, 0.2, 0.3, 600), a11, 0.8)
    stab(m, T.CATCH_T + 0.05, ["D2", "Ab2", "D3", "F3"], 0.8, 0.5, "stab", 0.9)
    # 12-13: the reveal: the march returns big and fast; rising arpeggios on the globe; coins
    march(m, S[12][0] + 0.02, S[13][1] - 0.05, beat=0.34, vel=0.66, start_bar=0)
    arp(m, T.MONEY_T0, S[13][1], ["F5", "A5", "C6", "F6", "C6", "A5"], 0.12, "glock", 0.45, 0.35, 0.15)
    # 14: sneaky pizzicato; the safe door "dun"
    a14, b14 = S[14]
    arp(m, a14 + 0.05, T.DOOR_T, ["C4", "Eb4", "G4", "Eb4"], 0.2, "pluck", 0.45, 0.45, -0.2)
    m.add(I.timpani(m2f(nm("C2")), 0.8, R, 1.4), T.DOOR_T + 0.4, 0.7)
    stab(m, T.DOOR_T + 0.45, ["F2", "C3", "F3", "A3", "C4", "F4"], 1.0, 0.8, "horn", 1.1)
    # 15: the last chord
    m.add(I.pad([m2f(nm(q)) for q in ["F2", "C3", "A3", "F4"]], S[15][1] - S[15][0], 0.45, R, 0.3, 0.8, 1300), S[15][0], 0.75)
    stab(m, T.DUR - 1.5, ["F2", "C3", "F3", "A3", "C4"], 0.7, 1.2, "horn", 0.9)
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



def fizz(dur, r):
    """soda poured on syrup: a hiss of tiny bubbles, fading"""
    t = tt(dur); n = len(t)
    return (bp(r.standard_normal(n), 3000, 11000, 2) * 0.6 + G.bubbles(dur, r, 220, 2500, 7000, (0.002, 0.006), rise=(2, 6)) * 0.6) * np.exp(-t / (dur * 0.6))


def coin_clink(r, f0=None):
    return G.clink(r, f0 or r.uniform(2200, 3400), 0.35, 1.3)


def register(r):
    """the till: a bell ding + drawer rattle"""
    d = 1.2; t = tt(d)
    bell = modal(d, [(2093, 1.0, 0.9), (4186, 0.4, 0.5), (2637, 0.5, 0.6)], r)
    drawer = G.rattle(0.35, r, 40) * 0.5
    out = bell.copy(); out[: len(drawer)] += drawer[: len(out)]
    return out


def clank(r):
    d = 0.3; t = tt(d)
    return modal(d, [(r.uniform(300, 500), 1.0, 0.12), (r.uniform(900, 1300), 0.5, 0.08)], r) + hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.01) * 0.5


def cough(r):
    return G.oof(r, "oof") * 0.8


def scrape(dur, r):
    n = ns(dur)
    return bp(r.standard_normal(n), 300, 2500, 1) * (0.5 + 0.5 * smooth_noise(n, r, 8)) * np.sin(np.pi * np.arange(n) / n)


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    # office ticking under 1-2, 6-8, 14
    for (a, b) in [(S[1][0], S[2][1]), (S[6][0], S[8][1]), (S[14][0], S[14][1])]:
        for tm in np.arange(a + 0.1, b, 0.5): s.add(tick(r), tm, 0.35, -0.4)
    # 1: the coin bouncing in his hand, then landing in Candler's palm
    for tm in np.arange(0.2, T.DROP_T - 0.25, 0.87): s.add(G.clink(r, 3600, 0.25, 1.2) * 0.6, tm, 0.35, 0.3)
    s.add(G.whoosh(0.5, r, 0.3, 1000, 5000) * 0.6, T.DROP_T - 0.25, 0.4)
    s.add(G.clink(r, 3800, 0.8, 1.4), T.DROP_T + 0.48, 0.6, -0.1)
    # 2: steps out, bottles rattling in the crate
    for k in range(6): s.add(G.stroll_step(r, 0.3), S[2][0] + 0.15 + 0.4 * k, 0.35, 0.3)
    s.add(G.rattle(1.6, r, 18) * 0.5, S[2][0] + 0.1, 0.35, 0.3)
    # 3: bubbling kettle + coughs; coins and moths; whooshing slices
    a3 = S[3][0]
    s.add(G.bubbles(T.CUT3B - a3, r, 14, 150, 600, (0.02, 0.06), rise=(1, 3)), a3, 0.45, 0.2)
    for tc in [T.wt(3, "pemberton") + 0.35, T.wt(3, "coke") + 0.2]: s.add(cough(r), tc - 0.1, 0.45)
    for i in range(6): s.add(coin_clink(r), T.CUT3B + 0.05 + i * 0.22 + 0.3, 0.4, 0.3)
    s.add(G.flag_flutter(1.0, r) * 0.6, T.BROKE_T + 0.05, 0.35, 0.3)
    for ts in T.SLICE_T: s.add(G.whoosh(0.4, r, 0.3, 600, 3000) * 0.6, ts, 0.4, 0.3)
    # 4: the street; coins per trade
    a4, b4 = S[4]
    s.add(G.babble(b4 - a4 + 0.3, r, 160, 1.0) * 0.4, a4, 0.35, -0.3)
    for tm in np.arange(a4 + 0.1, b4, 0.38): s.add(G.stroll_step(r, 0.4), tm, 0.35, 0.1)
    for tg in T.GATHER_T: s.add(coin_clink(r), tg + 0.2, 0.45, -0.2)
    # 5: coins pouring, the till
    for tm in np.arange(T.PRICE_T0, T.PRICE_T1 + 0.4, 0.07): s.add(coin_clink(r), tm + r.uniform(0, 0.04), 0.3, r.uniform(-0.6, 0.6))
    s.add(register(r), T.PRICE_T1, 0.6)
    # 6: the lawyers' steps; 8: the toss
    for k in range(5): s.add(G.stroll_step(r, 0.3), S[6][0] + 0.2 + 0.36 * k, 0.35, 0.3)
    s.add(G.whoosh(0.6, r, 0.3, 1000, 5000) * 0.6, T.COIN_T0, 0.4)
    s.add(G.clink(r, 3800, 0.8, 1.4), T.COIN_T1 - 0.05, 0.6, -0.2)
    # 9: the street laughs
    a9, b9 = S[9]
    s.add(G.babble(b9 - a9 + 0.3, r, 200, 1.1) * 0.5, a9, 0.4)
    s.add(G.hurrah(r, 240, 1.0) * 0.4, T.wt(9, "mistake") - 0.1, 0.35, 0.3)
    # 10: the busy fountain: chatter, fizz, clinking glasses
    a10, b10 = S[10]
    s.add(G.babble(b10 - a10 + 0.3, r, 180, 1.0) * 0.45, a10, 0.35, -0.2)
    for tm in np.arange(T.wt(10, "and"), b10, 0.7): s.add(fizz(0.8, r), tm, 0.3, 0.2)
    for tm in np.arange(a10 + 0.3, b10, 0.45): s.add(G.clink(r, r.uniform(2500, 4000), 0.2, 1.0) * 0.5, tm, 0.25, r.uniform(-0.5, 0.5))
    # 11: paper slide, the magnifier
    s.add(rustle(0.6, r), S[11][0] + 0.05, 0.4)
    s.add(G.whoosh(0.4, r, 0.25, 800, 3000) * 0.5, T.CATCH_T - 0.3, 0.35)
    # 12: the bottling line: clanks, glass, drips
    a12, b12 = S[12]
    for tm in np.arange(a12, b12, 0.34): s.add(clank(r), tm, 0.4, -0.2)
    for tm in np.arange(a12 + 0.1, b12, 0.14): s.add(G.clink(r, r.uniform(2500, 4500), 0.12, 1.0) * 0.45, tm, 0.25, r.uniform(-0.5, 0.5))
    for tm in np.arange(a12 + 0.05, b12, 0.55): s.add(G.bubbles(0.12, r, 5, 700, 1400, (0.02, 0.05)), tm, 0.3, 0.2)
    # 13: dots popping, then a river of coins
    for i in range(35): s.add(poof(r) * 0.5, T.DOTS_T0 + i * 0.05, 0.3, r.uniform(-0.6, 0.6))
    for tm in np.arange(T.MONEY_T0, S[13][1] + 0.3, 0.05): s.add(coin_clink(r), tm + r.uniform(0, 0.03), 0.22, r.uniform(-0.7, 0.7))
    # 14: the crate scraped across, steps, the jug, the safe door
    s.add(scrape(0.7, r), T.PUSH_T, 0.5, -0.3)
    for k in range(3): s.add(G.stroll_step(r, 0.3), T.PUSH_T + 0.8 + 0.3 * k, 0.35, 0.3)
    s.add(G.push_thump(r) * 0.6, T.JUG_IN_T, 0.45, 0.3)
    s.add(G.creak(0.45, r, 80, 120) * 0.7, T.DOOR_T, 0.5, 0.3)
    s.add(boom(r, 0.4, muffled=True), T.DOOR_T + 0.42, 0.6, 0.3)
    for k in range(4): s.add(click(r), T.DOOR_T + 0.6 + 0.09 * k, 0.4, 0.3)
    # 15: wind and a far cheer at the top of the tower
    s.add(G.breeze(S[15][1] - S[15][0], r, 0.7, 0.2, 1000), S[15][0], 0.35)
    s.add(G.hurrah(r, 220, 1.0) * 0.4, S[15][0] + 0.2, 0.3)
    return s.b


if __name__ == "__main__":
    mus = music()
    ir = make_ir(1.1, 7, pre=0.015)
    mus = 0.8 * mus + 0.2 * convolve_st(mus, ir)[:, :N]
    sf = sfx()
    sf = 0.88 * sf + 0.12 * convolve_st(sf, make_ir(0.8, 9))[:, :N]
    write_wav(os.path.join(HERE, "stem_music_raw.wav"), np.clip(mus * 0.2, -1, 1))
    write_wav(os.path.join(HERE, "stem_sfx_raw.wav"), np.clip(sf * 0.2, -1, 1))
    print("music peak", np.abs(mus).max(), "sfx peak", np.abs(sf).max(), "dur", N / SR)
