"""Original score + synthesized sound effects for "The Town Built to Burn". Writes audio/stem_music.wav and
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
R = rng(1940)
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
    # 1 hook: low D-minor drone + timpani rumble, a stab on "exist", the hit on the flash
    for tm in np.arange(0.2, T.FLASH - 0.1, 0.1):
        m.add(I.timpani(m2f(nm("D2")), 0.1 + 0.3 * tm / T.FLASH, R, 0.6), tm, 0.55)
    m.add(I.pad([m2f(nm(q)) for q in ["D2", "A2", "F3"]], T.FLASH - 0.2, 0.6, R, 0.8, 0.3, 700), 0.1, 0.9)
    stab(m, T.wt(1, "exist"), ["D2", "F3", "Ab3", "D4"], 0.85, 0.5, "stab", 1.0)
    stab(m, T.FLASH, ["D2", "A2", "F3", "D4"], 1.0, 0.4, "stab", 1.2)
    m.add(I.cymbal(0.7, R, 2.2), T.FLASH, 0.5)
    # 2 the Blitz: nervous pizzicato ostinato in D minor
    a2, b2 = S[2]
    for k, tm in enumerate(np.arange(a2 + 0.3, b2, 0.25)):
        q = ["D3", "A2", "D3", "F3", "D3", "A2", "E3", "A2"][k % 8]
        m.add(I.pluck(m2f(nm(q)), 0.55, R, 0.6, 0.4), tm, 0.6, -0.1)
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "A3"]], b2 - a2, 0.4, R, 0.8, 0.5, 800), a2, 0.7)
    # 3 the studio: the jaunty theme, light
    march(m, S[3][0] + 0.2, S[3][1] - 0.05, beat=0.5, vel=0.5)
    # 4 the lights: a glock arpeggio climbing as the poles come on, over a soft pad
    a4, b4 = S[4]
    m.add(I.pad([m2f(nm(q)) for q in ["F3", "A3", "C4", "E4"]], b4 - a4, 0.45, R, 1.0, 0.6, 900), a4, 0.7)
    notes = ["F4", "A4", "C5", "E5", "F5", "A5", "C6", "E6"]
    for k, tm in enumerate(np.arange(T.POLES_ON0, T.POLES_ON1 + 0.2, 0.3)):
        m.add(I.glock(m2f(nm(notes[k % 8])), 0.5, R, 1.2), tm, 0.45, 0.2 * ((k % 2) * 2 - 1))
    # 5 the build to "burn": dim pad + snare roll, the hit on "burn"
    a5 = S[5][0]
    m.add(I.pad([m2f(nm(q)) for q in ["D3", "F3", "Ab3", "B3"]], T.BURN_T - a5, 0.55, R, 0.6, 0.12, 1100), a5, 0.9)
    for tm, v in I.snare_roll(a5 + 0.3, T.BURN_T - 0.05, 0.12, 0.7, R):
        m.add(I.snare(v, R, 0.12, buzz=True), tm, 0.5, 0.1)
    stab(m, T.BURN_T, ["D1", "D2", "A2", "D3", "F3"], 1.0, 1.0, "stab", 1.4)
    m.add(I.timpani(m2f(nm("D2")), 1.0, R, 2.0), T.BURN_T, 0.9)
    m.add(I.cymbal(0.9, R, 2.6), T.BURN_T, 0.7)
    # 6-7: the driving low-brass ostinato under the fire and the bombers, a hit on "empty field"
    beat = 0.27
    k = 0
    t0, t1 = S[6][0] + 0.1, S[7][1]
    while t0 + k * beat < t1:
        tm = t0 + k * beat
        m.add(I.brass(m2f(nm(["D2", "D2", "F2", "D2", "G2", "D2", "Ab2", "A2"][k % 8])), beat * 0.6, 0.8, R, "tuba"), tm, 0.8)
        if k % 2: m.add(I.snare(0.5, R, 0.15), tm, 0.4, 0.1)
        k += 1
    te = T.wt(7, "empty")
    stab(m, te, ["D2", "Ab2", "D3", "F3", "B3"], 1.0, 0.7, "stab", 1.3)
    m.add(I.cymbal(0.9, R, 2.4), te, 0.75)
    # 8 "Luckily": a lazy music box. 9 "Unluckily": a muted brass fall and a tuba bump on "next door"
    for k, q in enumerate(["F5", "A5", "C6", "A5", "F5"]):
        tm = T.La(8) + 0.05 + k * 0.4
        if tm < T.La(9) - 0.1: m.add(I.musicbox(m2f(nm(q)), 0.5, R, 1.0), tm, 0.55, 0.2)
    stab(m, T.La(9) - 0.02, ["Bb3", "D4", "F4"], 0.8, 0.9, "horn", 0.9)
    m.add(I.brass(m2f(nm("Bb3")), 0.9, 0.7, R, "horn", fall=-4), T.La(9) + 0.45, 0.6)
    tn = T.wt(9, "next")
    m.add(I.brass(m2f(nm("F1")), 0.25, 0.9, R, "tuba"), tn, 1.0)
    m.add(I.brass(m2f(nm("Bb0")), 0.45, 0.9, R, "tuba"), tn + 0.32, 1.0)
    # 10 the pattern: wonder - pad and vibes
    a10, b10 = S[10]
    m.add(I.pad([m2f(nm(q)) for q in ["F3", "A3", "C4", "G4"]], b10 - a10, 0.5, R, 1.0, 0.8, 900), a10 - 0.1, 0.8)
    for k, q in enumerate(["C5", "A4", "F5", "E5", "C5", "G5"]):
        m.add(I.vibes(m2f(nm(q)), 0.4, R, 2.0), a10 + 0.4 + k * 0.8, 0.45, 0.2)
    # 11 dawn: the theme returns, soft. 12: full, a cymbal on "destroyed", a final chord
    march(m, S[11][0] + 0.1, S[11][1] - 0.05, beat=0.5, vel=0.42, snare=False, start_bar=4)
    march(m, S[12][0] + 0.05, T.DUR - 1.2, beat=0.5, vel=0.6, start_bar=0)
    td = T.wt(12, "destroyed")
    m.add(I.cymbal(0.8, R, 2.5), td, 0.6)
    stab(m, T.DUR - 1.15, ["F2", "C3", "F3", "A3", "C4"], 0.9, 1.0, "horn", 1.2)
    m.add(I.timpani(m2f(nm("F2")), 0.8, R, 1.5), T.DUR - 1.15, 0.8)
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


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    # 1 hook: fire, drone, whistles + booms
    d1 = S[1][1]
    s.add(widen(fire_bed(d1 + 0.5, r), r, 14, 0.8), 0, 0.7)
    s.add(widen(drone(d1 + 0.5, r), r, 9, 0.6), 0, 0.6)
    s.add(G.whoosh(0.9, r, 0.6, 400, 3000), T.FLASH - 0.6, 0.8)
    # 2 the Blitz: siren, distant drone, the warden's whistle
    a2, b2 = S[2]
    s.add(siren(b2 - a2 + 0.4, r) * 0.5, a2, 0.6, -0.3)
    s.add(drone(b2 - a2, r) * 0.4, a2, 0.4, 0.3)
    for k in range(3):
        tm = T.GLOW_T - 0.3 + k * 0.28
        dd = tt(0.22); s.add(np.sin(phase(2600 + 400 * (k % 2))) * np.sin(np.pi * dd / 0.22) * 0.35, tm, 0.5, 0.2)
    # 3 the studio: hammering, a saw, rope creak, birds, the brush
    a3, b3 = S[3]
    s.add(G.bird_chirps(b3 - a3, r, 0.8), a3, 0.25, 0.3)
    for tm in np.arange(a3 + 0.4, b3, 0.7): s.add(G.hammer_hit(r, 0.45), tm, 0.35, -0.5)
    for tm in np.arange(a3 + 1.1, b3, 1.6):
        dd = tt(0.5); s.add(bp(r.standard_normal(len(dd)), 1500, 6000, 1) * np.abs(np.sin(np.pi * dd / 0.25)) * 0.3, tm, 0.35, 0.5)
    s.add(G.creak(T.FLAT_UP1 - T.FLAT_UP0, r, 60, 110) * 0.6, T.FLAT_UP0, 0.6, -0.3)
    for tm in np.arange(T.wt(3, "plywood") - 0.3, b3, 0.45): s.add(I.brush(0.5, r, 0.35, True), tm, 0.5, 0.3)
    # 4 night field: crickets, a click for every light, tram zaps
    a4, b4 = S[4]
    s.add(G.crickets(b4 - a4 + 0.4, r) * 0.5, a4, 0.4)
    n_ = 18
    for k in range(n_): s.add(click(r), T.POLES_ON0 + (T.POLES_ON1 - T.POLES_ON0) * k / n_, 0.5, r.uniform(-0.6, 0.6))
    for tm in np.arange(T.POLES_ON1, b4, 1.1): s.add(zap(r), tm, 0.35, 0.4)
    # 5: night, then the fires going up one after another on "burn"
    a5, b5 = S[5]
    s.add(G.crickets(T.BURN_T - a5, r) * 0.4, a5, 0.35)
    for k in range(8): s.add(fwoomp(r, 0.8), T.BURN_T - 0.15 + k * 0.11, 0.6, r.uniform(-0.7, 0.7))
    s.add(widen(fire_bed(b5 - T.BURN_T + 0.3, r) * np.linspace(0.2, 1, ns(b5 - T.BURN_T + 0.3)), r, 14, 0.8), T.BURN_T, 0.7)
    # 6 the boiler: roaring fire, a drip then a flare-up every time
    a6, b6 = S[6]
    s.add(widen(fire_bed(b6 - a6 + 0.3, r), r, 14, 0.8), a6, 0.8)
    for td in T.DRIP_TS:
        s.add(G.bubbles(0.2, r, 4, 600, 900, (0.02, 0.04)), td - 0.02, 0.5)
        s.add(fwoomp(r, 1.0), td, 0.8, r.uniform(-0.3, 0.3))
    # 7-9 + 1 + 12: bombs - whistle, then boom (muffled from inside the bunker)
    for sid, lst in T.BLASTS.items():
        for tb, x, z, sz in lst:
            if sid != 9: s.add(whistle_bomb(r), tb - 1.1, 0.5, np.clip(x / 40, -0.8, 0.8))
            s.add(boom(r, 0.9 * sz, muffled=(sid == 9)), tb, 0.9, np.clip(x / 40, -0.8, 0.8))
    for sid in (7, 8):
        a, b = S[sid]
        s.add(widen(fire_bed(b - a + 0.3, r), r, 14, 0.8), a, 0.7)
    a7, b7 = S[7]
    s.add(widen(drone(b7 - a7 + 0.3, r) * 1.3, r, 9, 0.6), a7, 0.8)
    s.add(G.wood_crack(r) * 0.8, T.FACADE_FALL_T + 0.25, 0.8)
    s.add(G.push_thump(r) * 1.5, T.FACADE_FALL_T + 0.5, 0.8)
    # 9 the bunker: dust trickling, cups rattling, a grunt
    for tb, *_ in T.BLASTS[9]:
        for k in range(5): s.add(G.clink(r, r.uniform(2000, 3500), 0.1) * 0.4, tb + 0.05 + k * 0.05, 0.5, r.uniform(-0.4, 0.4))
        dd = tt(1.0); s.add(hp(r.standard_normal(len(dd)), 3000) * np.exp(-dd / 0.4) * 0.08, tb + 0.1, 0.5)
    s.add(G.oof(r, "oh", 140), T.BLASTS[9][0][0] + 0.15, 0.5, 0.2)
    # 10 high up: wind and a far drone
    a10, b10 = S[10]
    s.add(G.breeze(b10 - a10 + 0.5, r, 0.6, 0.2, 900), a10 - 0.2, 0.45)
    s.add(drone(b10 - a10, r) * 0.25, a10, 0.3)
    # 11 dawn: birds, smouldering crackle
    a11, b11 = S[11]
    s.add(G.bird_chirps(b11 - a11, r, 1.0), a11, 0.3, -0.2)
    s.add(fire_bed(b11 - a11, r) * 0.25, a11, 0.4)
    # 12 again: fire, drone, a whoosh into the crane
    a12, b12 = S[12]
    s.add(widen(fire_bed(b12 - a12 + 0.3, r), r, 14, 0.8), a12, 0.6)
    s.add(widen(drone(b12 - a12 + 0.3, r), r, 9, 0.6), a12, 0.6)
    s.add(G.whoosh(1.4, r, 0.5, 250, 1400, tail=0.5), T.wt(12, "destroyed") - 0.3, 0.5)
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
