"""Original score + synthesized sound effects for "The Tire Company Behind the Michelin Star". Writes
audio/stem_music_raw.wav and audio/stem_sfx_raw.wav (48 kHz stereo, exact video length). All synthesis is our own
(dsp / instruments / sfx_gen). The score: an original French musette waltz in C (oom-pah-pah tuba, plucked chords,
glockenspiel theme with a soft horn) for 1900, a lonely minor plink when nobody needs tyres, a tiptoe pizzicato for the
secret inspector, fanfares for the star; comic brass reveals on the tyre mountain; the loop restarts the hook."""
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


def tiptoe(m, t0, t1, step=0.24):
    """the inspector's sneaky pizzicato: low staccato steps in D minor, a brushed snare tick on the offbeat"""
    seq = ["D3", "F3", "A3", "F3", "E3", "G3", "Bb3", "A3"]
    k = 0
    while t0 + k * step < t1:
        m.add(I.pluck(m2f(nm(seq[k % 8])), 0.6, R, 0.25, 0.35), t0 + k * step, 0.55, -0.1)
        if k % 2: m.add(I.brush(0.35, R, 0.12), t0 + k * step, 0.3, 0.2)
        k += 1


def reveal(m, t):
    """the comic reveal: a low brass 'dun-dun-DUN' and a cymbal swell"""
    for k, (q, d) in enumerate([("G2", 0.18), ("G2", 0.18), ("C2", 0.7)]): stab(m, t + [0, 0.22, 0.48][k], [q, q.replace("2", "3")], 0.95, d, "horn", 0.9)
    m.add(I.cymbal(0.6, R, 2.0), t + 0.48, 0.4)
    m.add(I.timpani(m2f(nm("C2")), 0.9, R, 1.6), t + 0.48, 0.6)


def hook_music(m, t0, t1):
    """bright pizzicato bounce with a glock twinkle on the star"""
    arp(m, t0 + 0.02, t1, ["C4", "E4", "G4", "E4", "C4", "E4", "A4", "G4"], 0.21, "pluck", 0.55, 0.45, 0.15)
    for k in range(int((t1 - t0) / 0.42) + 1): m.add(I.brass(m2f(nm(["C2", "G1"][k % 2])), 0.28, 0.6, R, "tuba"), t0 + k * 0.42, 0.65)


def music():
    m = Track()
    S = T.S
    UP = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"]
    # 1: the chef and his star; the comic reveal of the tyre mountain on "invented"
    hook_music(m, 0.0, T.PULL_T0)
    gliss(m, 0.3, UP[:6], 0.06, "glock", 0.5, 0.4)
    reveal(m, T.PULL_T0 + 0.1)
    pad(m, T.PULL_T0 + 0.6, S[1][1], ["C3", "G3", "E4"], 0.3, 0.45, 900)
    # 2-3: 1900: the musette waltz
    waltz(m, S[2][0] + 0.02, S[4][0] - 0.05, beat=0.38, vel=0.55)
    # 4: "Problem:" a comic deflating horn, then sparse plinks
    for k, q in enumerate(["G3", "F#3", "F3", "E3"]): m.add(I.brass(m2f(nm(q)), 0.26 if k < 3 else 0.9, 0.6, R, "horn", fall=-4 if k == 3 else 0), S[4][0] + 0.05 + k * 0.26, 0.6)
    # 5-6: lonely: a minor music-box line over a soft pad
    a, b = S[5][0] + 1.0, S[7][0]
    arp(m, a, b, ["A4", "C5", "E5", "C5", "B4", "D5", "A4", "E4"], 0.42, "box", 0.45, 0.4, 0.2)
    pad(m, S[5][0], b, ["A2", "E3", "C4"], 0.3, 0.45, 800)
    # 7: the idea: a glock run up on the bulb, the waltz returns, brighter and quicker, through the handing out (7-12)
    gliss(m, T.BULB_T, UP, 0.045, "glock", 0.6, 0.5)
    waltz(m, T.BOOKUP_T, S[13][0] - 0.05, beat=0.34, vel=0.6, start_bar=4)
    for ti in T.ICON_T: m.add(I.glock(m2f(nm("G6")), 0.6, R, 0.8), ti + 0.02, 0.4, 0.2)
    gliss(m, T.COPY_T0, ["C5", "E5", "G5", "C6", "E6", "G6", "C7"], 0.18, "glock", 0.5, 0.42)
    stab(m, T.COPY_T1 - 0.2, ["C3", "G3", "C4", "E4", "G4"], 0.9, 0.5, "horn", 0.85)
    # 13-15: the secret inspector: tiptoe pizzicato; an "ooh" sting on the taste
    tiptoe(m, S[13][0] + 0.02, S[16][0] - 0.05)
    pad(m, S[13][0], S[16][0], ["D3", "A3", "F4"], 0.22, 0.35, 700)
    stab(m, T.TASTE_T, ["F3", "A3", "C4", "E4"], 0.8, 0.5, "horn", 0.7)
    gliss(m, T.TASTE_T + 0.05, ["C6", "E6", "G6", "B6"], 0.06, "glock", 0.5, 0.4)
    # 16: the star: a fanfare
    stab(m, T.STAR_T, ["C3", "G3", "C4", "E4", "G4", "C5"], 1.0, 0.9, "horn", 1.1)
    m.add(I.cymbal(0.8, R, 2.6), T.STAR_T, 0.5)
    gliss(m, T.STAR_T, UP, 0.05, "glock", 0.6, 0.5)
    # 17-18: the waltz, full and warm
    waltz(m, S[17][0] + 0.02, S[19][0] - 0.05, beat=0.36, vel=0.62, heavy=1.1, horn=0.45)
    # 19: today: a fanfare on "star"
    pad(m, S[19][0], S[20][0], ["C3", "G3", "E4"], 0.3, 0.45, 1200)
    hook_music(m, S[19][0] + 0.02, T.WIN_T)
    stab(m, T.WIN_T + 0.2, ["C3", "G3", "C4", "E4", "G4", "C5"], 1.0, 0.8, "horn", 1.05)
    m.add(I.cymbal(0.8, R, 2.4), T.WIN_T + 0.2, 0.5)
    # 20: close on the chef, then the same reveal as the hook
    hook_music(m, S[20][0] + 0.02, T.ROLL_T)
    reveal(m, T.ROLL_T)
    # 21: the loop: the hook's music again, from its start
    hook_music(m, S[21][0], T.DUR)
    gliss(m, S[21][0] + 0.3, UP[:6], 0.06, "glock", 0.5, 0.4)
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


def putter(dur, r, rate=11.0, g=1.0):
    """an early single-cylinder motor car: a chugging low thump train with a rattling body"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for tm in np.arange(0, dur, 1 / rate):
        k = max(0, ns(tm + r.uniform(-0.004, 0.004))); d = ns(0.06)
        if k + d < n: y[k:k + d] += np.sin(2 * np.pi * 55 * np.arange(d) / SR) * np.exp(-np.arange(d) / SR / 0.018) * r.uniform(0.7, 1.0)
    y = lp(y, 500, 2) * 1.6 + G.rattle(dur, r, 26) * 0.35 + lp(colored(n, r, 1.2), 900) * 0.15
    return y * g


def honk(r, f=330):
    """a rubber bulb horn: a nasal two-tone squawk"""
    d = 0.45; t = tt(d)
    ff = f * (1 + 0.06 * np.sin(2 * np.pi * 18 * t)) * np.where(t < 0.2, 1.0, 0.84)
    y = np.sign(np.sin(phase(ff))) * 0.5 + np.sin(phase(ff * 2)) * 0.3
    return bp(y, 300, 3000, 1) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.06) * 0.6


def sizzle(dur, r, g=1.0):
    n = ns(dur)
    return (bp(colored(n, r, 0.1), 2500, 9000, 1) * (0.7 + 0.3 * smooth_noise(n, r, 4)) * 0.5 + G.bubbles(dur, r, 60, 2000, 7000, (0.001, 0.004), rise=(0, 1)) * 0.3) * g


def buzz(dur, r):
    """a house fly circling: a fluttering ~210 Hz drone that swells as it passes"""
    t = tt(dur); f = 210 * (1 + 0.05 * np.sin(2 * np.pi * 1.3 * t))
    y = sum(np.sin(k * phase(f)) / k for k in range(1, 6)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.6 * t) ** 2)
    return bp(y, 150, 3000, 1) * 0.4


def slurp(r):
    d = 0.6; t = tt(d)
    y = bp(r.standard_normal(len(t)), 600, 3000, 1) * np.sin(np.pi * t / d) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t))
    return y * 0.7 + squelch(r, 0.4)[: len(t)].copy() if False else y * 0.7


def ding(r, f=2093):
    return modal(1.4, [(f, 1.0, 0.9), (f * 2.01, 0.4, 0.5), (f * 2.76, 0.25, 0.3)], r)


def sfx():
    s = Track()
    r = R
    S = T.S
    # 1 / 19-21: the kitchen: sizzle, pans, a twinkle on the star; a whoosh on the pull-backs
    for a, b in [S[1], S[19], S[20], S[21]]:
        s.add(sizzle(b - a + 0.1, r), a, 0.18, -0.4)
        for tm in np.arange(a + 0.5, b, 1.3): s.add(G.clink(r, r.uniform(1800, 3200), 0.15, 1.0) * 0.5, tm + r.uniform(0, 0.3), 0.12, r.uniform(-0.5, 0.5))
    s.add(ding(r, 3136) * 0.6, 0.35, 0.22, 0.3); s.add(ding(r, 3136) * 0.6, S[21][0] + 0.35, 0.22, 0.3)
    for tw in [T.PULL_T0, T.ROLL_T]: s.add(G.whoosh(1.4, r, 0.4, 200, 2500, tail=0.5) * 0.9, tw, 0.45)
    # 2: the 1900 street: footsteps on cobbles, birds, a distant murmur
    for a, b in [S[2], S[5], S[9], S[12]]:
        s.add(G.bird_chirps(b - a, r, 0.4), a, 0.12, 0.3)
        s.add(G.babble(b - a + 0.2, r, 180, 1.0) * 0.25, a, 0.2, -0.2)
        for tm in np.arange(a + 0.2, b, 0.45): s.add(G.stroll_step(r, 0.4), tm, 0.12, r.uniform(-0.4, 0.4))
    # 3: the shop: the tyre set down on the stack
    s.add(G.push_thump(r) * 0.7, S[3][0] + 1.6, 0.35, -0.2)
    # 4: the "?" pop
    s.add(poof(r), S[4][0] + 0.5, 0.25)
    # 5: the lonely car chugs past (left to right), a bulb-horn toot
    a, b = S[5]
    s.add(putter(b - a + 0.3, r) * np.linspace(0.3, 1.0, ns(b - a + 0.3)), a, 0.45, -0.3)
    s.add(honk(r), a + 1.6, 0.4, 0.2)
    # 6: the fly, the sigh, the clock
    a, b = S[6]
    s.add(buzz(b - a, r), a, 0.25, 0.2)
    s.add(G.oof(r, "oof") * 0.6, a + 0.9, 0.3, -0.2)
    for k, tm in enumerate(np.arange(a, b, 0.5)): s.add(clock_tick(r, k % 2 == 1), tm, 0.25, 0.4)
    # 7: the bulb, a clap
    s.add(ding(r, 2637), T.BULB_T, 0.35)
    s.add(G.applause(1.0, r, 3) * 0.7, T.BOOKUP_T + 0.1, 0.25, 0.3)
    # 8: pages riffle, pops for the icons
    for tm in np.arange(S[8][0] + 0.1, S[8][1], 0.7): s.add(rustle(0.3, r), tm, 0.25, -0.2)
    for ti in T.ICON_T: s.add(poof(r), ti, 0.3, 0.1)
    # 9: engines start, toots, cars pull away
    a, b = S[9]
    s.add(putter(b - a, r, 12), a, 0.4, 0.2); s.add(putter(b - a, r, 9), a, 0.3, 0.5)
    s.add(honk(r, 360), T.DRIVE_T + 0.1, 0.35, 0.3); s.add(honk(r, 300), T.DRIVE_T + 0.5, 0.3, 0.5)
    # 10: the wheel on gravel, the motor
    a, b = S[10]
    s.add(putter(b - a, r, 14), a, 0.4); s.add(bp(colored(ns(b - a), r, 0.6), 400, 4000, 1) * (0.6 + 0.4 * smooth_noise(ns(b - a), r, 12)) * 0.5, a, 0.35, -0.2)
    # 11 / 18: the register: keys, bell, drawer, coins
    for t0 in [T.RING_T, T.RING2_T]:
        for k in range(3): s.add(click(r), t0 - 0.3 + k * 0.08, 0.3, 0.3)
        s.add(register(r), t0, 0.5, 0.3)
        for k in range(6): s.add(coin_clink(r), t0 + 0.15 + k * 0.08, 0.25, r.uniform(0, 0.6))
    s.add(G.babble(S[18][1] - S[18][0], r, 190, 1.0) * 0.3, S[18][0], 0.22)
    # 12: the queue: chatter, books rustling, a ticking count
    a, b = S[12]
    for tm in np.arange(T.COPY_T0, T.COPY_T1, 0.09): s.add(tick(r), tm, 0.15, 0.2)
    for tm in np.arange(a + 0.2, b, 0.6): s.add(rustle(0.3, r), tm, 0.2, 0.3)
    # 13: tiptoe footsteps on the terrace, birds
    a, b = S[13]
    s.add(G.bird_chirps(b - a, r, 0.6), a, 0.15, -0.3)
    for tm in np.arange(a + 0.1, a + 3.0, 0.46): s.add(G.stroll_step(r, 0.2), tm, 0.2, 0.1)
    # 14-15: the dining room murmur, the slurp, the pencil
    a, b = S[14][0], S[15][1]
    s.add(G.babble(b - a, r, 200, 1.0) * 0.25, a, 0.2)
    s.add(slurp(r), T.TASTE_T - 0.3, 0.4)
    s.add(quill(S[15][1] - S[15][0] - 0.2, r), S[15][0] + 0.15, 0.4)
    # 16: the star bursts: a shimmering chime, the terrace cheers
    s.add(ding(r, 1568), T.STAR_T, 0.4); s.add(ding(r, 2349), T.STAR_T + 0.08, 0.3)
    s.add(G.hurrah(r, 200, 1.0) * 0.6, T.STAR_T + 0.25, 0.35, -0.2); s.add(G.applause(1.5, r, 10) * 0.6, T.STAR_T + 0.3, 0.3)
    # 17: cars idling in line, toots, birds
    a, b = S[17]
    for k in range(3): s.add(putter(b - a, r, 8 + 2 * k) * 0.6, a, 0.25, -0.5 + 0.5 * k)
    s.add(honk(r, 310), a + 0.8, 0.3, -0.3); s.add(honk(r, 380), a + 2.0, 0.25, 0.4)
    s.add(G.bird_chirps(b - a, r, 0.5), a, 0.12)
    # 19: the cooks cheer the star
    s.add(G.hurrah(r, 190, 1.0) * 0.7, T.WIN_T + 0.3, 0.4, -0.2); s.add(G.hurrah(r, 240, 1.0) * 0.6, T.WIN_T + 0.4, 0.35, 0.3)
    s.add(G.applause(2.0, r, 12) * 0.7, T.WIN_T + 0.3, 0.35)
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
