"""Original score + synthesized sound effects for "The Chapel Oak" (Allouville-Bellefosse). Writes
audio/stem_music_raw.wav and audio/stem_sfx_raw.wav (48 kHz stereo, exact video length). All synthesis is our own
(dsp / instruments / sfx_gen): the series' shuffling work song, an uneasy descent into the shaft, a slow-motion fall into
a long echoing clang, a comic stab for "HEY!", a bright resolve for the circle, the round cover wobbling and rolling."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, place, widen, write_wav, make_ir, convolve_st, dbg, shape
import instruments as I
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
R = rng(1985)
m2f = I.m2f
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def nm(s):  # "C5", "Bb4", "F#3" -> midi
    k = NOTE[s[0]] + (1 if "#" in s else -1 if "b" in s[1:2] else 0)
    return 12 * (int(s[-1]) + 1) + k


CH = {"C": ["C2", "E3", "G3", "C4"], "G7": ["G1", "F3", "B3", "D4"], "F": ["F1", "F3", "A3", "C4"], "Am": ["A1", "E3", "A3", "C4"],
      "D7": ["D2", "F#3", "A3", "C4"], "Dm": ["D2", "F3", "A3", "D4"]}
# original 8-bar waltz theme (C major, 3/4), beats per note
THEME = [[("E5", 1), ("G5", 1), ("E5", 1)], [("D5", 2), ("C5", 1)], [("D5", 1), ("F5", 1), ("D5", 1)], [("C5", 2), ("B4", 1)],
         [("C5", 1), ("E5", 1), ("G5", 1)], [("A5", 2), ("G5", 1)], [("F5", 1), ("E5", 1), ("D5", 1)], [("C5", 3)]]
THEME_CH = ["C", "G7", "G7", "C", "C", "F", "G7", "C"]
MARCH_CH = {"C": ["C2", "E3", "G3", "C4"], "G7": ["G1", "F3", "B3", "D4"], "F": ["F1", "F3", "A3", "C4"]}


class Track:
    def __init__(s): s.b = np.zeros((2, N))
    def add(s, x, t, g=1.0, p=0.0):
        if t < 0 or t >= T.DUR: return
        x = np.asarray(x, float)
        place(s.b, pan(x, p) if x.ndim == 1 else x, t, g)


def waltz(m, t0, t1, beat=0.4, vel=0.55, melody=True, start_bar=0, heavy=1.0, horn=0.35):
    """oom-pah-pah: tuba on 1, plucked chord on 2 and 3, glock theme (+ soft horn doubling)"""
    bar = 3 * beat
    k = 0
    while True:
        tb = t0 + k * bar
        if tb >= t1: break
        bi = (start_bar + k) % 8
        ch = CH[THEME_CH[bi]]
        for j in range(3):
            tj = tb + j * beat
            if tj >= t1: break
            if j == 0: m.add(I.brass(m2f(nm(ch[0])) * (1 if k % 2 == 0 else 1.5), beat * 0.75, vel * 0.9, R, "tuba"), tj, 0.85 * heavy, -0.1)
            else:
                for q in ch[1:]: m.add(I.pluck(m2f(nm(q)), vel * 0.5, R, 0.35), tj + 0.004, 0.45, 0.25)
        if melody:
            tn = tb
            for n_, d in THEME[bi]:
                if tn >= t1: break
                m.add(I.glock(m2f(nm(n_)), vel * 0.75, R, 1.1), tn, 0.6, -0.2)
                if horn: m.add(I.brass(m2f(nm(n_)) / 2, d * beat * 0.85, vel * 0.45, R, "horn"), tn, horn, 0.15)
                tn += d * beat
        k += 1


def march(m, t0, t1, beat=0.46, vel=0.6):
    """the bridge short's feel: oompah in 2/4 with a snare, a fife-like glock line"""
    prog = ["C", "G7", "C", "F", "C", "G7", "C", "C"]
    mel = [["G5", "E5"], ["F5", "D5"], ["E5", "C5"], ["F5", "A5"], ["G5", "E5"], ["D5", "B4"], ["C5", "E5"], ["C5", "G4"]]
    k = 0
    while t0 + k * 2 * beat < t1:
        tb = t0 + k * 2 * beat
        ch = MARCH_CH[prog[k % 8]]
        m.add(I.brass(m2f(nm(ch[0])), beat * 0.7, vel * 0.9, R, "tuba"), tb, 0.9, -0.1)
        for q in ch[1:]: m.add(I.pluck(m2f(nm(q)), vel * 0.5, R, 0.35), tb + beat, 0.45, 0.25)
        m.add(I.snare(vel * 0.4, R, 0.2), tb + beat, 0.4, 0.1)
        for j, q in enumerate(mel[k % 8]): m.add(I.glock(m2f(nm(q)), vel * 0.7, R, 0.9), tb + j * beat, 0.5, -0.2)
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


def gliss(m, t, notes, step=0.05, inst="glock", vel=0.5, g=0.45):
    for k, q in enumerate(notes): m.add(I.glock(m2f(nm(q)), vel, R, 0.8) if inst == "glock" else I.pluck(m2f(nm(q)), vel, R, 0.5), t + k * step, g)




def gliss(m, t, notes, step=0.05, inst="glock", vel=0.5, g=0.45):
    for k, q in enumerate(notes): m.add(I.glock(m2f(nm(q)), vel, R, 0.8) if inst == "glock" else I.pluck(m2f(nm(q)), vel, R, 0.5), t + k * step, g)


def pad(m, t0, t1, notes, vel=0.35, g=0.5, warm=1000):
    if t1 - t0 > 0.1: m.add(I.pad([m2f(nm(q)) for q in notes], t1 - t0, vel, R, 0.5, 0.6, warm), t0, g)


def drums(m, t0, t1, step=0.36, vel=0.9, g=0.7, note="D2"):
    """war drums: a heavy timpani pulse with a snare roll ghost between"""
    k = 0
    while t0 + k * step < t1:
        tm = t0 + k * step
        m.add(I.timpani(m2f(nm(note)), vel * (1.0 if k % 4 == 0 else 0.75), R, 1.2), tm, g)
        if k % 2: m.add(I.snare(vel * 0.35, R, 0.18), tm, g * 0.5, 0.2)
        k += 1


def hymn(m, t0, t1, beat=0.5, inst="box"):
    """a simple, gentle original hymn-like line in G major"""
    mel = [("B4", 2), ("A4", 1), ("G4", 1), ("A4", 2), ("B4", 2), ("D5", 2), ("C5", 1), ("B4", 1), ("A4", 4)]
    t = t0
    for q, d in mel * 2:
        if t >= t1: break
        f = m2f(nm(q))
        m.add(I.musicbox(f, 0.55, R, 1.4) if inst == "box" else I.glock(f, 0.5, R, 1.4), t, 0.5, 0.1)
        t += d * beat


# the work song: an original shuffle in G (plucked bass and chords, brushes on the off-beats, a fife tune)
SONG_CH = ["G", "G", "C", "G", "D7", "C", "G", "D7"]
CHG = {"G": ["G1", "D3", "G3", "B3"], "C": ["C2", "E3", "G3", "C4"], "D7": ["D2", "F#3", "A3", "C4"]}
TUNE = [[("D5", 1), ("B4", 1), ("D5", 1), ("G5", 1)], [("E5", 2), ("D5", 2)], [("E5", 1), ("G5", 1), ("E5", 1), ("C5", 1)], [("D5", 3), ("B4", 1)],
        [("A4", 1), ("C5", 1), ("F#5", 1), ("A5", 1)], [("G5", 1), ("E5", 1), ("C5", 2)], [("B4", 1), ("D5", 1), ("G5", 2)], [("A4", 2), ("F#4", 1), ("A4", 1)]]


def song(m, t0, t1, beat=0.3, vel=0.6, tune=True, start_bar=0, g=1.0):
    """4/4 shuffle: bass on 1 and 3, chord plucks on 2 and 4 (swung 8ths), brushes; the fife plays the tune"""
    bar = 4 * beat
    k = 0
    while t0 + k * bar < t1:
        tb = t0 + k * bar; bi = (start_bar + k) % 8; ch = CHG[SONG_CH[bi]]
        for j in range(4):
            tj = tb + j * beat
            if tj >= t1: break
            if j % 2 == 0: m.add(I.pluck(m2f(nm(ch[0])) * (1 if j == 0 else 1.5), vel * 0.9, R, 0.5, 0.3), tj, 0.9 * g, -0.1)
            else:
                for q in ch[1:]: m.add(I.pluck(m2f(nm(q)), vel * 0.45, R, 0.3, 0.55), tj + 0.004, 0.42 * g, 0.25)
            m.add(I.brush(vel * (0.55 if j % 2 else 0.35), R, 0.2, swish=j % 2 == 1), tj, 0.35 * g, 0.15)
            m.add(I.brush(vel * 0.25, R, 0.12), tj + beat * 0.66, 0.25 * g, 0.2)
        if tune:
            tn = tb
            for n_, d in TUNE[bi]:
                if tn >= t1: break
                m.add(I.fife(m2f(nm(n_)), d * beat * 0.85, vel * 0.55, R), tn, 0.42 * g, -0.15)
                tn += d * beat
        k += 1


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


def gunshot(r, far=1.0):
    """a rifle crack: a sharp broadband snap and a short boom tail (darker when far)"""
    d = 0.5; t = tt(d)
    y = bp(r.standard_normal(len(t)), 300, 9000, 1) * np.exp(-t / (0.012 + 0.02 * far)) * 1.6 + np.sin(phase(120 * (1 + np.exp(-t / 0.01)))) * np.exp(-t / 0.08) * 0.8
    return lp(y, 9000 - 6000 * min(1, far - 1) if far > 1 else 9000, 2)


def mg_burst(r, n=6, rate=9.0, far=1.5):
    out = np.zeros(ns(n / rate + 0.6))
    for k in range(n):
        x = gunshot(r, far); a = ns(k / rate + r.uniform(0, 0.01)); out[a:a + len(x)] += x[:len(out) - a] * r.uniform(0.7, 1.0)
    return out


def zip_(r):
    """a bullet whizzing past"""
    d = 0.25; t = tt(d)
    f = 3200 * (1 - 0.45 * t / d)
    return bp(r.standard_normal(len(t)), 1500, 7000, 1) * np.sin(np.pi * t / d) ** 2 * 0.5 + np.sin(phase(f)) * np.sin(np.pi * t / d) ** 3 * 0.15


def thud(r):
    d = 0.3; t = tt(d)
    return lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.04) * 0.9 + G.bubbles(d, r, 40, 800, 3000, (0.002, 0.006)) * 0.3


def ding(r, f=2093):
    return modal(1.4, [(f, 1.0, 0.9), (f * 2.01, 0.4, 0.5), (f * 2.76, 0.25, 0.3)], r)


def battle_bed(s, r, a, b, g=1.0):
    """gunfire all round, machine-gun bursts, shells, bullets zipping, distant shouting"""
    for tm in np.arange(a, b, 0.13): s.add(gunshot(r, r.uniform(1.0, 2.6)), tm + r.uniform(0, 0.1), 0.22 * g, r.uniform(-0.8, 0.8))
    for tm in np.arange(a + 0.3, b, 1.1): s.add(mg_burst(r, int(r.integers(4, 9)), 10, 2.0), tm + r.uniform(0, 0.3), 0.2 * g, r.uniform(-0.7, 0.7))
    for tm in np.arange(a + 0.2, b, 0.9): s.add(big_boom(r, 2.5, far=r.uniform(0, 1) < 0.5), tm + r.uniform(0, 0.4), 0.35 * g, r.uniform(-0.5, 0.5))
    for tm in np.arange(a + 0.1, b, 0.45): s.add(zip_(r), tm + r.uniform(0, 0.2), 0.25 * g, r.uniform(-0.8, 0.8))
    s.add(G.babble(b - a, r, 150, 1.0) * 0.25, a, 0.2 * g)


def howl(dur, r, g=1.0, f0=500, f1=1400):
    """typhoon wind: band-passed noise whose centre sweeps up and down in gusts, plus a whistling resonance"""
    n = ns(dur); t = np.arange(n) / SR
    gust = 0.5 + 0.5 * smooth_noise(n, r, 0.5)
    body = lp(colored(n, r, 1.4), 900, 2) * (0.5 + 0.5 * gust)
    fc = f0 + (f1 - f0) * gust
    whistle = np.sin(phase(fc)) * (bp(r.standard_normal(n), 300, 3000, 1) * 0.3 + 0.7) * gust ** 2 * 0.12
    hiss = bp(r.standard_normal(n), 1500, 6000, 1) * gust * 0.25
    return (body + whistle + hiss) * g * np.minimum(1, t / 0.4)


def rain(dur, r, g=1.0, muffled=False):
    n = ns(dur); t = np.arange(n) / SR
    y = bp(colored(n, r, 0.4), 1200, 9000, 1) * 0.5 + G.bubbles(dur, r, 400, 2500, 8000, (0.001, 0.004), rise=(0, 2)) * 0.5
    if muffled: y = lp(y, 900, 2)
    return y * g * np.minimum(1, t / 0.3)


def thunder(r, near=True):
    d = 4.0; t = tt(d); n = len(t)
    crack = bp(r.standard_normal(n), 400, 8000, 1) * np.exp(-t / 0.05) * (2.0 if near else 0.5)
    roll = lp(colored(n, r, 2.0), 500 if near else 280, 2) * np.exp(-t / 1.4) * (0.6 + 0.4 * smooth_noise(n, r, 4)) * 2.5
    sub = np.sin(phase(38 * (1 + 0.6 * np.exp(-t / 0.1)))) * np.exp(-t / 0.9) * 1.4
    return crack + roll + sub


def rumble(dur, r, g=1.0):
    n = ns(dur); t = np.arange(n) / SR
    return (lp(colored(n, r, 2.0), 180, 2) * 2.2 + G.rattle(dur, r, 40) * 0.3) * g * np.sin(np.pi * np.minimum(1, t / dur)) ** 0.5


def shimmer(r, g=1.0):
    out = np.zeros(ns(1.6))
    for k, f in enumerate([2093, 2637, 3136, 4186, 5274]):
        x = modal(1.2, [(f, 1.0, 0.8), (f * 2.01, 0.3, 0.4)], r); a = ns(k * 0.05); out[a:a + len(x)] += x[:len(out) - a] * (0.6 - 0.08 * k)
    return out * g


def heartbeat(r):
    d = 0.5; t = tt(d)
    return lp(np.sin(phase(55)) * np.exp(-t / 0.08), 200, 2) * 1.2


def city(dur, r, g=1.0):
    """distant traffic: a low hum, passing cars, an occasional horn far away"""
    n = ns(dur); t = np.arange(n) / SR
    y = lp(colored(n, r, 1.6), 500, 2) * 0.6
    for k in range(int(dur / 1.5)):
        d = 2.0; tc = tt(d); car = bp(r.standard_normal(len(tc)), 200, 1500, 1) * np.sin(np.pi * tc / d) ** 3 * 0.5
        a = ns(k * 1.5 + r.uniform(0, 0.8)); y[a:a + len(car)] += car[:max(0, n - a)]
    return y * g


def crunch(r, g=1.0, d=0.28):
    """a shovel biting into the stone pile: a gritty burst of clicks and filtered noise"""
    t = tt(d); n = len(t)
    y = bp(r.standard_normal(n), 600, 6000, 1) * np.exp(-t / 0.07) * 0.7
    y += G.bubbles(d, r, 260, 1500, 7000, (0.0015, 0.005), rise=(0, 1)) * np.exp(-t / 0.1)
    return y * g


def clatter(r, g=1.0, d=0.5):
    """a shovelful of stones landing on the bed: a spray of stony clicks"""
    out = np.zeros(ns(d))
    for k in range(26):
        c = G.clink(r, r.uniform(1800, 5200), r.uniform(0.02, 0.06), 1.0) * r.uniform(0.2, 0.7)
        a = ns(r.uniform(0, 0.25) ** 1.3); out[a:a + len(c)] += c[:len(out) - a]
    t = tt(d); out += bp(r.standard_normal(len(t)), 800, 5000, 1) * np.exp(-t / 0.08) * 0.4
    return out * g


def horn(dur, r, g=1.0, far=False):
    """a diesel horn: five reed tones in a chord, a little pitch sag, slow swell"""
    t = tt(dur); n = len(t)
    y = np.zeros(n)
    for f in [311, 370, 415, 494, 622]:
        ff = f * (1 - 0.004 * np.exp(-t / 0.1)) * (1 + 0.002 * smooth_noise(n, r, 2))
        ph = phase(ff); y += (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.2 * np.sin(4 * ph)) / 5
    env = np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / 0.2)
    y = bp(y, 200, 2600 if far else 5000, 1) * env
    if far: y = lp(y, 1200, 2) * 0.6
    return y * g


def train_pass(dur, r, g=1.0):
    """a freight train going by: a heavy rumble, the diesel's growl, wheels clacking over the joints"""
    t = tt(dur); n = len(t)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    y = lp(colored(n, r, 1.8), 500, 2) * 1.4 + 0.5 * bp(colored(n, r, 1.0), 300, 3000, 1)
    y += 0.4 * np.sin(phase(42 * (1 + 0.03 * smooth_noise(n, r, 4))))
    out = y * env
    for k in range(int(dur / 0.13)):
        c = rail_clack(r) * r.uniform(0.6, 1.0); a = ns(k * 0.13 + (0.04 if k % 2 else 0)); out[a:a + len(c)] += c[:len(out) - a] * env[min(a, n - 1)]
    return out * g


def trickle(dur, r, g=1.0):
    """water running down through stones: small bubbly drips and a thin flow"""
    t = tt(dur); n = len(t)
    return (G.bubbles(dur, r, 90, 900, 4000, (0.004, 0.012), rise=(1, 6)) * 0.7 + bp(r.standard_normal(n), 1200, 5000, 1) * 0.08 * (0.6 + 0.4 * smooth_noise(n, r, 3))) * np.minimum(1, t / 0.3) * g


def breath(r, g=1.0, d=0.9):
    t = tt(d)
    return bp(r.standard_normal(len(t)), 300, 2500, 1) * np.sin(np.pi * t / d) ** 2 * 0.5 * g


def clang(r, g=1.0, d=4.0):
    """a heavy steel plate hitting stone in a brick tunnel: a hard strike, ringing metal modes, a long echo"""
    t = tt(d); n = len(t)
    strike = bp(r.standard_normal(n), 800, 9000, 1) * np.exp(-t / 0.01) * 2.2
    ring = modal(d, [(310, 1.0, 1.4), (523, 0.7, 1.1), (877, 0.5, 0.9), (1340, 0.35, 0.7), (2120, 0.25, 0.5)], r)
    y = strike + ring * 1.4 + lp(r.standard_normal(n), 300) * np.exp(-t / 0.08) * 0.8
    out = y.copy()
    for k, (dl, a) in enumerate([(0.11, 0.55), (0.23, 0.4), (0.37, 0.3), (0.55, 0.22), (0.8, 0.15)]):
        i = ns(dl); out[i:] += lp(y[:n - i], 3000 - k * 400) * a
    return out * g


def wobble(dur, r, g=1.0):
    """a round iron cover spinning on its rim and settling: a rattle whose rate rises as it wobbles down"""
    out = np.zeros(ns(dur)); t = 0.0; k = 0
    while t < dur:
        rate = 6 + 22 * (t / dur) ** 2
        c = G.clink(r, r.uniform(500, 900), 0.06, 0.8) * (0.5 + 0.5 * (t / dur)); a = ns(t); out[a:a + len(c)] += c[:len(out) - a]
        t += 1.0 / rate; k += 1
    return out * g


def roll(dur, r, g=1.0):
    n = ns(dur)
    return (lp(colored(n, r, 1.6), 400, 2) * 0.8 + bp(r.standard_normal(n), 600, 3000, 1) * 0.2 * (0.6 + 0.4 * smooth_noise(n, r, 10))) * g


def drip(r):
    d = 0.4; t = tt(d)
    return np.sin(phase(900 * (1 + 1.5 * np.exp(-t / 0.02)))) * np.exp(-t / 0.05) * 0.5


def snore(r, d=1.6, g=1.0):
    t = tt(d); n = len(t)
    env = np.sin(np.pi * np.clip(t / (d * 0.55), 0, 1)) ** 2 * (t < d * 0.55)
    rasp = 1 + 0.8 * np.sin(phase(38 + 6 * np.sin(t * 3)))
    y = lp(r.standard_normal(n), 900, 2) * rasp * env
    ex = np.sin(np.pi * np.clip((t - d * 0.6) / (d * 0.35), 0, 1)) ** 2 * (t > d * 0.6)
    y += bp(r.standard_normal(n), 500, 3000, 1) * ex * 0.3
    return y * g


def knock(r, g=1.0):
    d = 0.25; t = tt(d)
    y = modal(d, [(r.uniform(140, 170), 1.0, 0.06), (r.uniform(320, 380), 0.6, 0.04), (r.uniform(700, 820), 0.3, 0.02)], r)
    y += lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.008) * 0.8
    return y * g


def creak_door(r, d=0.9, g=1.0):
    return G.creak(d, r, 70, 140) * g


def put(buf, x, t):
    a = ns(t); x = x[:max(0, len(buf) - a)]; buf[a:a + len(x)] += x
    return buf


def latch(r, g=1.0):
    b = np.zeros(ns(0.2)); put(b, G.clink(r, 2400, 0.06, 1.0) * 0.6, 0); put(b, G.clink(r, 1800, 0.06, 1.0) * 0.8, 0.05)
    return b * g


def keys(r, g=1.0, d=0.6):
    out = np.zeros(ns(d))
    for k in range(9):
        c = G.clink(r, r.uniform(3000, 6000), 0.05, 1.2) * r.uniform(0.3, 0.8); a = ns(r.uniform(0, d - 0.1)); out[a:a + len(c)] += c[:len(out) - a]
    return out * g


def paper_slap(r, g=1.0):
    b = np.zeros(ns(0.55)); put(b, G.whoosh(0.35, r, peak=0.6, f_lo=600, f_hi=4000) * 0.6, 0)
    put(b, bp(r.standard_normal(ns(0.2)), 800, 6000, 1) * np.exp(-tt(0.2) / 0.02) * 0.9, 0.3)
    return b * g


def shutter(r, g=1.0):
    b = np.zeros(ns(0.12)); t = tt(0.06)
    put(b, hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.004) * 0.7, 0); put(b, hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.005) * 0.6, 0.05)
    return b * g


def police_whistle(r, d=0.9, g=1.0):
    t = tt(d); n = len(t)
    f = 2900 * (1 + 0.03 * np.sign(np.sin(2 * np.pi * 28 * t)))
    y = np.sin(phase(f)) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * t)) + bp(r.standard_normal(n), 2400, 3600, 1) * 0.2
    return y * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08) * g


def steps(s, r, t0, t1, rate, g, p=0.0, stone=False):
    k = 0
    while t0 + k / rate < t1:
        x = G.stroll_step(r, 0.4)
        if stone: x = hp(x, 300) * 0.8
        s.add(x, t0 + k / rate, g * r.uniform(0.75, 1.0), p); k += 1


def room(dur, r, g=1.0):
    n = ns(dur)
    return lp(colored(n, r, 1.8), 400, 2) * 0.5 * g


def sfx():
    s = Track()
    r = R
    S = T.S
    square = lambda a, b, g=0.15: (s.add(G.bird_chirps(b - a, r, 0.6), a, g * 0.6, 0.3), s.add(G.breeze(b - a, r, 0.5), a, g, -0.2))
    # 1: the square: birds, a breeze, the tourist's camera click
    square(0, S[2][0]); s.add(shutter(r), 2.4, 0.3, 0.3)
    # 2: leaves rustling, a peasant's steps
    square(S[2][0], S[3][0], 0.12); s.add(rustle(S[3][0] - S[2][0], r), S[2][0], 0.12)
    # 3: the storm: rain, wind, the lightning crack and the thunder
    s.add(rain(S[5][0] - S[3][0], r), S[3][0], 0.3); s.add(howl(S[5][0] - S[3][0], r, 0.6), S[3][0], 0.15)
    s.add(thunder(r, near=True), T.STRIKE_T, 0.6); s.add(shatter(r, 0.6), T.STRIKE_T, 0.25)
    # 4: the slow fire: a low crackle
    s.add(fire_bed(S[5][0] - S[4][0], r), S[4][0], 0.3)
    # 5: dawn: birds, a last drip of smoke
    square(S[5][0], S[6][0], 0.12)
    # 6-9: the square again; children's laughter and steps as they squeeze in; a cheer for forty
    square(S[6][0], S[10][0], 0.12)
    for k in range(int((S[9][0] - S[8][0]) / 0.22)): s.add(G.stroll_step(r, 0.3) * 0.5, S[8][0] + k * 0.22, 0.18, r.uniform(-0.3, 0.3))
    s.add(G.babble(S[9][0] - S[8][0], r, 280, 0.8, rate=6) * 0.4, S[8][0], 0.15)
    s.add(G.hurrah(r, 300, 0.8, kid=True) * 0.6, S[9][0] + 0.1, 0.3)
    # 10-13: hammering, sawing, the bustle of the build
    for sh_, rate in [(10, 0.32), (12, 0.4), (13, 0.25)]:
        a, b = S[sh_]
        for k in range(int((b - a) / rate)): s.add(G.hammer_hit(r, 0.7), a + 0.1 + k * rate, 0.25, r.uniform(-0.4, 0.4))
    s.add(scrape(0.8, r), S[13][0] + 0.4, 0.2)
    # 11: inside: a match struck, the candles
    s.add(fizz(0.4, r), S[11][0] + 0.35, 0.3)
    # 14-18: night: the mob's tramping feet and angry murmur, torches crackling; the run; the nail; quiet
    s.add(fire_bed(S[19][0] - S[14][0], r) * 0.5, S[14][0], 0.15, 0.3)
    s.add(G.babble(S[16][0] - S[14][0], r, 140, 1.1, rate=5.5) * 0.6, S[14][0], 0.22)
    for k in range(int((S[16][0] - S[14][0]) / 0.3)): s.add(G.boot(r, 0.6), S[14][0] + k * 0.3, 0.15, r.uniform(-0.4, 0.4))
    for k in range(4): s.add(G.stroll_step(r, 0.6), S[16][0] + k * 0.2, 0.3, -0.3)
    s.add(G.whoa(r, 150) * 0.5, S[16][0] + 0.8, 0.3)
    for k in range(3): s.add(G.hammer_hit(r, 1.0), T.NAIL_T - 0.4 + k * 0.2, 0.35, 0.1)
    s.add(G.babble(S[19][0] - S[18][0], r, 140, 1.0, rate=3.5) * 0.3, S[18][0], 0.12)
    # 19-20: today: birds, visitors' steps on the wooden stair
    square(S[19][0], S[21][0], 0.14)
    for k in range(int((S[21][0] - S[20][0]) / 0.28)): s.add(knock(r, 0.5), S[20][0] + k * 0.28, 0.18, 0.2)
    # 21: inside: a hush, a small bell
    s.add(ding(r, 1568), S[21][0] + 0.3, 0.25); s.add(ding(r, 1568), S[21][0] + 1.0, 0.18)
    # 22-23: the square
    square(S[22][0], T.DUR + 1)
    return s.b


SNEAK = [["D2", "A2", "D3", "A2"], ["Bb1", "F2", "Bb2", "F2"], ["G1", "D2", "G2", "D2"], ["A1", "E2", "A2", "C#3"]]
WHISTLE = [(0, 1, "A4"), (1, 1, "D5"), (2, 1, "F5"), (3, 2, "E5"), (5, 1, "D5"), (6, 2, "C5"), (8, 1, "A4"), (9, 1, "C5"), (10, 1, "D5"),
           (11, 2, "F5"), (13, 1, "E5"), (14, 2, "D5")]


def sneak(m, t0, t1, beat=0.32, vel=0.5, g=1.0, brush=True, start=0):
    """tiptoe pizzicato: walking eighths on the bass, a short chord pluck on the off-beat, brushes"""
    k = 0
    while t0 + k * beat < t1:
        tb = t0 + k * beat; bar = SNEAK[((k + start) // 4) % 4]; q = bar[(k + start) % 4]
        m.add(I.pluck(m2f(nm(q)), vel * (1.0 if k % 2 == 0 else 0.7), R, 0.25, 0.25), tb, 0.85 * g, -0.1)
        if k % 2 == 1: m.add(I.pluck(m2f(nm(bar[0])) * 4, vel * 0.35, R, 0.15, 0.6), tb + 0.01, 0.3 * g, 0.3)
        if brush: m.add(I.brush(vel * (0.5 if k % 2 else 0.25), R, 0.12, swish=k % 2 == 1), tb, 0.28 * g, 0.15)
        k += 1


def whistle_tune(m, t0, beat=0.32, g=0.42, t1=None):
    notes = [(t0 + b * beat, d * beat * 0.95, nm(q), 0.75) for b, d, q in WHISTLE if t1 is None or t0 + b * beat < t1 - 0.1]
    if not notes: return
    st, y = I.whistle(notes, R, vib_depth=12.0)
    if t1 is not None: y = y[:max(1, ns(t1 - st))]; y[-ns(0.05):] *= np.linspace(1, 0, ns(0.05))
    m.add(y, st, g, 0.1)


def shimmer_chord(m, t, dur, g=1.0):
    pad(m, t, t + dur, ["D3", "A3", "E4", "F#4", "A4"], 0.4, 0.5 * g, 2200)
    gliss(m, t + 0.05, ["D5", "F#5", "A5", "D6", "E6", "F#6", "A6"], 0.07, "glock", 0.45, 0.35 * g)


def tremolo(m, t0, t1, notes, step=0.065, g=0.5):
    """a mandolin line: each note a fast run of plucks"""
    t = t0
    for q, d in notes:
        if t >= t1: break
        k = 0
        while k * step < d - 0.02 and t + k * step < t1:
            m.add(I.pluck(m2f(nm(q)), 0.45 + 0.1 * (k % 2), R, 0.12, 0.7), t + k * step, g, -0.25); k += 1
        t += d


def growl(r, d=0.7, f0=110, g=1.0):
    """a bear's huff and grumble: a low rasping voiced noise with a formant near 400 Hz"""
    t = tt(d); n = len(t)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    src = np.sin(phase(f0 * (1 + 0.15 * np.sin(2 * np.pi * 9 * t)))) * (1 + 0.8 * np.sin(phase(31 + 8 * np.sin(t * 5))))
    y = bp(src + 0.6 * r.standard_normal(n), 200, 900, 1) * env
    return y * g


def squeak(r, d=0.35, f0=900, g=1.0):
    """the cub's little bleat: a rising wavering whistle with breath"""
    t = tt(d); n = len(t)
    f = f0 * (1 + 0.35 * np.sin(np.pi * t / d)) * (1 + 0.03 * np.sin(2 * np.pi * 13 * t))
    y = (np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f))) * np.sin(np.pi * t / d) ** 0.8 + bp(r.standard_normal(n), 1500, 5000, 1) * 0.1
    return y * g


def engine(dur, r, g=1.0):
    t = tt(dur); n = len(t)
    y = np.sin(phase(38 * (1 + 0.04 * smooth_noise(n, r, 3)))) * (1 + 0.5 * np.sin(phase(76)))
    y = lp(y + 0.4 * colored(n, r, 1.5), 500, 2) + 0.15 * bp(r.standard_normal(n), 800, 2500, 1)
    return y * np.minimum(1, t / 0.2) * g


def music():
    m = Track()
    S = T.S
    # 1: wonder: a soft pad, a music-box line climbing with the tilt up the tree
    pad(m, 0.0, S[2][0], ["D3", "A3", "D4", "F#4"], 0.32, 0.45, 1500)
    arp(m, 0.2, S[2][0], ["D5", "F#5", "A5", "D6", "A5", "F#5"], 0.3, "box", 0.45, 0.32, 0.1)
    # 2: centuries back: a warm old-world hymn on plucked strings
    pad(m, S[2][0], S[3][0], ["G2", "D3", "G3", "B3"], 0.35, 0.45, 1200)
    hymn(m, S[2][0] + 0.1, S[3][0], 0.33, "box")
    # 3-5: the storm: a low dark drone; a cymbal swell into the strike; a slow burn; a pale dawn chord
    pad(m, S[3][0], S[5][0], ["D2", "A2", "Eb3"], 0.45, 0.55, 600)
    m.add(I.cymbal(0.5, R, 2.0, 0.8), T.STRIKE_T - 0.3, 0.3)
    stab(m, T.STRIKE_T, ["D2", "D3", "A3"], 1.0, 0.5, "stab", 0.9)
    pad(m, S[5][0], S[6][0], ["F2", "C3", "F3", "A3"], 0.35, 0.45, 1400)
    # 6-9: the priest's idea: a light, playful pizzicato; a glock tick for every child; a fanfare for forty
    sneak(m, S[6][0], S[10][0], 0.3, 0.45, 0.8)
    for k in range(39): m.add(I.glock(m2f(nm(["C6", "D6", "E6", "G6"][k % 4])), 0.35, R, 0.4), S[8][0] + k * (S[9][0] - S[8][0]) / 39, 0.18, 0.2)
    for k, q in enumerate([["C4", "E4", "G4"], ["C4", "E4", "G4"], ["F4", "A4", "C5"], ["E4", "G4", "C5"]]): stab(m, S[9][0] + 0.05 + [0, 0.15, 0.3, 0.5][k], q, 0.85, 0.15 if k < 3 else 0.5, "horn", 0.6)
    # 10-13: the build: a bustling waltz, sparkles as the pieces appear, a rising gliss as the roof goes on
    waltz(m, S[10][0], S[14][0], 0.27, 0.55, True, 0, 1.0, 0.3)
    gliss(m, S[13][1] - 0.5, ["C5", "E5", "G5", "C6", "E6", "G6"], 0.06, "glock", 0.5, 0.4)
    # 14-18: the mob: drums and a dark pad; a stab as the man steps in; the nail; the tension lets go
    pad(m, S[14][0], S[18][0], ["D2", "A2", "D3", "F3"], 0.45, 0.55, 700)
    drums(m, S[14][0], S[16][0] + 0.3, 0.42, 0.75, 0.45, "D2")
    stab(m, S[16][0] + 0.75, ["D3", "F3", "Ab3", "D4"], 1.0, 0.35, "stab", 0.8)
    pad(m, S[18][0], S[19][0], ["F2", "C3", "F3", "A3"], 0.35, 0.45, 1300)
    for k, q in enumerate(["A4", "G4", "F4", "C4"]): m.add(I.vibes(m2f(nm(q)), 0.5, R, 1.4), S[18][0] + 0.45 + k * 0.18, 0.3)
    # 19-21: today: the warm theme back, a soft organ-like pad in the chapel
    pad(m, S[19][0], S[22][0], ["D3", "A3", "D4", "F#4", "A4"], 0.4, 0.5, 1700)
    arp(m, S[19][0], S[21][0], ["D5", "A5", "F#5", "A5"], 0.25, "glock", 0.38, 0.25, 0.1)
    hymn(m, S[21][0], S[22][0], 0.3, "box")
    # 22-23: the tourist: the wonder pad again, on into the loop
    pad(m, S[22][0], T.DUR, ["D3", "A3", "D4", "F#4"], 0.32, 0.45, 1500)
    arp(m, S[22][0] + 0.2, T.DUR, ["D5", "F#5", "A5", "D6", "A5", "F#5"], 0.3, "box", 0.45, 0.32, 0.1)
    return m.b


if __name__ == "__main__":
    mus = music()
    ir = make_ir(1.1, 7, pre=0.015)
    mus = 0.8 * mus + 0.2 * convolve_st(mus, ir)[:, :N]
    from scipy import ndimage
    env = np.sqrt(ndimage.uniform_filter1d((mus ** 2).mean(0), ns(1.2)) + 1e-12)
    ref = np.percentile(env, 85)
    lift = ndimage.uniform_filter1d(np.clip(ref / env, 1.0, 10 ** (8 / 20)) ** 0.8, ns(0.6))
    mus = mus * lift
    sf = sfx()
    sf = 0.88 * sf + 0.12 * convolve_st(sf, make_ir(0.8, 9))[:, :N]
    write_wav(os.path.join(HERE, "stem_music_raw.wav"), np.clip(mus * 0.2, -1, 1))
    write_wav(os.path.join(HERE, "stem_sfx_raw.wav"), np.clip(sf * 0.2, -1, 1))
    print("music peak", np.abs(mus).max(), "sfx peak", np.abs(sf).max(), "dur", N / SR)
