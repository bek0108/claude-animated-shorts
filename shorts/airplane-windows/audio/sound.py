"""Original score + synthesized sound effects for "Why Airplane Windows Have Round Corners". Writes
audio/stem_music_raw.wav and audio/stem_sfx_raw.wav (48 kHz stereo, exact video length). All synthesis is our own
(dsp / instruments / sfx_gen). The score: a tense D-minor pulse for the hook, a proud D-major fanfare for the 1952
take-off, a soaring climb, a storm with hits on the headlines and the break-up, an investigative ostinato locked to the
tank's pump cycle (0.62 s), and a warm resolution in D major for the round window; the loop restarts the hook pulse."""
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


class Track:
    def __init__(s): s.b = np.zeros((2, N))
    def add(s, x, t, g=1.0, p=0.0):
        if t < 0 or t >= T.DUR: return
        x = np.asarray(x, float)
        place(s.b, pan(x, p) if x.ndim == 1 else x, t, g)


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


def pad(m, t0, t1, notes, vel=0.35, g=0.5, warm=1000):
    if t1 - t0 > 0.1: m.add(I.pad([m2f(nm(q)) for q in notes], t1 - t0, vel, R, 0.5, 0.6, warm), t0, g)


def pulse(m, t0, t1, step, note="D2", vel=0.7, g=0.6):
    """a low heartbeat: soft timpani on every step"""
    k = 0
    while t0 + k * step < t1:
        m.add(I.timpani(m2f(nm(note)), vel * (1.0 if k % 2 == 0 else 0.7), R, 1.0), t0 + k * step, g)
        k += 1


def melody(m, t0, notes, beat, inst="glock", vel=0.6, g=0.5, horn=0.0):
    t = t0
    for q, d in notes:
        if q: m.add(I.glock(m2f(nm(q)), vel, R, 1.2) if inst == "glock" else I.vibes(m2f(nm(q)), vel, R, 1.6), t, g, -0.15)
        if q and horn: m.add(I.brass(m2f(nm(q)) / 2, d * beat * 0.9, vel * 0.5, R, "horn"), t, horn, 0.15)
        t += d * beat


def hook_music(m, t0, t1):
    """D minor: timpani heartbeat + a nervous pluck ostinato; it tightens toward the burst"""
    pulse(m, t0, t1, 0.5, "D2", 0.65, 0.55)
    arp(m, t0 + 0.02, t1, ["D4", "F4", "A4", "F4", "D4", "F4", "Bb4", "F4"], 0.25, "pluck", 0.5, 0.42, 0.15)
    pad(m, t0, t1, ["D3", "A3", "F4"], 0.28, 0.45, 800)


def music():
    m = Track()
    S = T.SHOT
    # line 1: the hook; the burst hits a stab + cymbal
    a, b = S[1]
    hook_music(m, a, T.BURST_T - 0.05)
    stab(m, T.BURST_T, ["D2", "A2", "D3", "F3", "Ab3"], 1.0, 0.8, "stab", 1.1)
    m.add(I.cymbal(0.8, R, 2.2), T.BURST_T, 0.5)
    m.add(I.timpani(m2f(nm("D2")), 1.0, R, 2.0), T.BURST_T, 0.8)
    arp(m, T.BURST_T + 0.5, b, ["D4", "F4", "A4", "F4"], 0.25, "pluck", 0.45, 0.32, 0.15)
    # line 2: 1952, the take-off: a proud fanfare in D major, pluck drive, cymbal at lift-off
    a, b = S[2]
    arp(m, a + 0.02, b, ["D3", "A3", "D4", "F#4", "A4", "F#4", "D4", "A3"], 0.19, "pluck", 0.55, 0.45, -0.1)
    stab(m, a + 0.05, ["D3", "A3", "D4", "F#4"], 0.85, 0.5, "horn", 0.8)
    melody(m, a + 0.8, [("A4", 1), ("D5", 1), ("F#5", 2), ("E5", 1), ("D5", 1), ("E5", 2), ("A5", 3)], 0.38, "glock", 0.6, 0.5, 0.4)
    stab(m, T.LIFT_T, ["D3", "A3", "D4", "F#4", "A4"], 1.0, 0.9, "horn", 1.0)
    m.add(I.cymbal(0.7, R, 2.4), T.LIFT_T, 0.45)
    pad(m, T.LIFT_T, b, ["D3", "A3", "F#4", "A4"], 0.35, 0.5, 1400)
    # line 3: twice as high, twice as fast: soaring pad, glock arp climbing, stings on "high" and "fast"
    a, b = S[3]
    pad(m, a, b, ["G2", "D3", "B3", "D4"], 0.4, 0.55, 1600)
    arp(m, a + 0.02, b, ["D5", "G5", "B5", "D6", "B5", "G5"], 0.16, "glock", 0.45, 0.3, 0.2)
    stab(m, T.HIGH_T, ["G3", "D4", "G4", "B4"], 0.85, 0.4, "horn", 0.75)
    stab(m, T.FAST_T, ["A3", "E4", "A4", "C#5"], 0.9, 0.5, "horn", 0.8)
    # line 4: 1954: the music drops into D minor, low pulse, hits on each headline, the break-up
    a, b = S[4]
    pad(m, a, b, ["D2", "A2", "F3"], 0.4, 0.55, 600)
    pulse(m, a + 0.05, T.BREAK_T - 0.1, 0.42, "D2", 0.7, 0.5)
    for th in [T.HEAD1_T, T.HEAD2_T]: stab(m, th + 0.12, ["D2", "D3", "F3", "A3"], 0.95, 0.45, "stab", 0.9)
    stab(m, T.BREAK_T, ["D2", "A2", "D3", "Eb3", "Ab3"], 1.0, 1.4, "stab", 1.2)
    m.add(I.cymbal(0.9, R, 3.0), T.BREAK_T, 0.55)
    m.add(I.timpani(m2f(nm("D2")), 1.0, R, 2.6), T.BREAK_T, 0.9)
    # lines 5-8: the investigation: a pluck ostinato on the pump cycle (0.62 s, 4 notes a cycle), rising harmony
    a5, b8 = S[5][0], S[8][1]
    step = 0.62 / 4
    prog = [(S[5][0], ["D3", "F3", "A3", "D4"], ["D2", "A2", "F3"]), (S[6][0], ["Bb2", "F3", "Bb3", "D4"], ["Bb1", "F2", "D3"]),
            (S[7][0], ["G2", "D3", "G3", "Bb3"], ["G1", "D2", "Bb2"]), (S[8][0], ["A2", "E3", "A3", "C#4"], ["A1", "E2", "C#3"])]
    for k, (t0, ar, pd) in enumerate(prog):
        t1 = prog[k + 1][0] if k + 1 < len(prog) else b8
        arp(m, t0 + 0.01, t1, ar, step, "pluck", 0.45 + 0.04 * k, 0.4, 0.1 * (-1) ** k)
        pad(m, t0, t1, pd, 0.3 + 0.04 * k, 0.45, 700 + 150 * k)
    for tm in np.arange(T.PUMP_T0, S[6][1], 0.62): m.add(I.timpani(m2f(nm("D2")), 0.55, R, 0.9), tm, 0.35)
    stab(m, T.RIP_T + 0.05, ["D2", "A2", "D3", "Eb3"], 1.0, 0.7, "stab", 1.0)
    m.add(I.cymbal(0.6, R, 1.8), T.RIP_T + 0.05, 0.35)
    stab(m, T.CRACK9_T + 0.05, ["A1", "A2", "E3", "Bb3"], 1.0, 0.8, "stab", 1.0)
    m.add(I.timpani(m2f(nm("A1")), 1.0, R, 2.0), T.CRACK9_T + 0.05, 0.8)
    # lines 9-10: the round window: resolution to D major, warm pad, a glock melody; a fanfare for every plane since
    a, b = S[9][0], S[10][1]
    pad(m, a, S[10][0], ["D3", "A3", "D4", "F#4"], 0.4, 0.55, 1500)
    pad(m, S[10][0], b, ["G2", "D3", "B3", "D4"], 0.42, 0.55, 1700)
    arp(m, a + 0.02, b, ["D4", "A4", "D5", "F#5", "A5", "F#5", "D5", "A4"], 0.19, "pluck", 0.45, 0.38, 0.1)
    melody(m, a + 0.3, [("F#5", 2), ("E5", 1), ("D5", 1), ("A5", 3), ("", 1), ("G5", 2), ("F#5", 1), ("E5", 1), ("D5", 3)], 0.38, "glock", 0.6, 0.5, 0.3)
    m.add(I.glock(m2f(nm("A6")), 0.7, R, 1.4), T.NOWEAK_T + 0.05, 0.4)
    stab(m, S[10][0] + 0.05, ["G3", "D4", "G4", "B4", "D5"], 0.9, 0.8, "horn", 0.9)
    m.add(I.cymbal(0.5, R, 2.4), S[10][0] + 0.05, 0.35)
    # lines 11-12: the passenger: light, warm; a sparkle as the glow traces the curve
    a, b = S[11][0], S[12][1]
    pad(m, a, b, ["D3", "A3", "F#4"], 0.32, 0.45, 1300)
    arp(m, a + 0.02, b, ["D5", "F#5", "A5", "F#5"], 0.24, "box", 0.45, 0.35, 0.2)
    for k, q in enumerate(["D6", "E6", "F#6", "A6", "B6", "D7"]): m.add(I.glock(m2f(nm(q)), 0.5, R, 1.0), T.TRACE_T0 + 0.2 * k, 0.32, 0.2)
    # line 13: the loop: the hook pulse returns, so the end runs into the start
    a, b = S[13]
    hook_music(m, a, b)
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


def cabin_hum(dur, r, g=1.0):
    """an airliner cabin at cruise: broadband air rush, a low engine hum"""
    n = ns(dur); t = np.arange(n) / SR
    air = lp(colored(n, r, 1.2), 1800, 2) * (0.85 + 0.15 * smooth_noise(n, r, 0.4))
    hum = sum(np.sin(k * phase(np.full(n, 61.0))) / k for k in range(1, 5)) * 0.25
    return (air + hum) * g


def jet(dur, r, f0=900, f1=2400, g=1.0):
    """a turbojet: a roaring noise bed and a whine rising from f0 to f1"""
    n = ns(dur); t = np.arange(n) / SR; u = t / dur
    f = f0 + (f1 - f0) * u ** 0.7
    whine = (np.sin(phase(f)) + 0.4 * np.sin(phase(f * 1.52))) * 0.25
    roar = lp(colored(n, r, 1.4), 2500, 2) + 0.5 * bp(colored(n, r, 0.5), 600, 4000, 1)
    return (roar + whine) * g


def wind(dur, r, g=1.0, bright=1200):
    return G.breeze(dur, r, 1.2, 0.3, bright) * g


def thunder(r, d=3.5):
    return big_boom(r, d, far=True) * 0.8


def tear(r, d=1.0, muffle=0):
    """metal skin tearing: a screech of torn aluminium over a groan"""
    t = tt(d); n = len(t)
    scr = bp(r.standard_normal(n), 1500, 6000, 2) * (0.5 + 0.5 * smooth_noise(n, r, 30)) * np.exp(-t / (d * 0.5)) * 1.3
    y = scr + metal_groan(d, r, 50, 90, 1.0) * 0.8 + G.timber_tear(r, d) * 0.5
    return lp(y, muffle, 2) if muffle else y


def sfx():
    s = Track()
    r = R
    S = T.SHOT
    # line 1: the cabins hum; the square window creaks as the crack runs, the cabin rattles, then the burst:
    # a crack, glass, the roar of decompression, papers whipping toward the window
    a, b = S[1]
    s.add(cabin_hum(b - a + 0.1, r), a, 0.35)
    for k, tm in enumerate(np.arange(T.CRACK_T0, T.BURST_T, 0.45)): s.add(metal_groan(0.5, r, 60 + 10 * k, 90 + 10 * k, 0.7), tm, 0.35, 0.4)
    s.add(G.rattle(T.BURST_T - T.SHAKE_T, r, 30) * 0.6, T.SHAKE_T, 0.35, 0.3)
    s.add(rivet_pop(r), T.BURST_T - 0.03, 0.6, 0.4)
    s.add(shatter(r, 0.8), T.BURST_T, 0.5, 0.4)
    s.add(G.whoosh(1.8, r, 0.25, 200, 3000, tail=0.6) * 1.2, T.BURST_T, 0.6, 0.3)
    s.add(wind(b - T.BURST_T, r, 1.0, 2500), T.BURST_T + 0.1, 0.45, 0.3)
    s.add(rustle(1.2, r), T.BURST_T + 0.1, 0.4, 0.2)
    # line 2: the jet rolls past and climbs; the crowd cheers at lift-off; a breeze
    a, b = S[2]
    s.add(wind(b - a, r, 0.6, 900), a, 0.25)
    s.add(jet(T.LIFT_T - a + 0.4, r, 700, 1900), a, 0.45, 0.4)
    s.add(G.whoosh(2.2, r, 0.5, 120, 1500, tail=0.8) * 1.2, T.LIFT_T - 0.9, 0.55, -0.2)
    s.add(jet(b - T.LIFT_T, r, 1900, 1400) * np.linspace(1, 0.25, ns(b - T.LIFT_T)), T.LIFT_T, 0.45, -0.4)
    s.add(G.applause(b - T.LIFT_T + 0.3, r, 30) * 0.7, T.LIFT_T - 0.1, 0.3, 0.2)
    s.add(G.hurrah(r, 160, 1.0) * 0.7, T.LIFT_T + 0.1, 0.4, -0.1)
    s.add(G.hurrah(r, 210, 1.0) * 0.6, T.LIFT_T + 0.5, 0.35, 0.3)
    s.add(click(r) * 0.4 + 0, T.GEAR_T + 0.3, 0.25)
    # line 3: high altitude wind, the piston airliner's drone, the jet sweeping past, whooshes for the labels
    a, b = S[3]
    s.add(wind(b - a, r, 0.8, 1500), a, 0.3)
    s.add(drone(b - a, r, 1.0), a, 0.4, 0.1)
    s.add(jet(2.6, r, 1500, 1100), T.HIGH_T - 0.6, 0.35, -0.3)
    s.add(G.whoosh(1.0, r, 0.3, 500, 3000) * 0.6, T.HIGH_T, 0.35)
    s.add(G.whoosh(1.0, r, 0.3, 700, 4000) * 0.6, T.FAST_T, 0.35, -0.4)
    # line 4: the storm: rain, wind, thunder; two newspaper whooshes; the break-up: a bang, tearing metal, debris
    a, b = S[4]
    s.add(G.breeze(b - a, r, 1.4, 0.6, 2000) * 0.8, a, 0.35)
    s.add(bp(colored(ns(b - a), r, 0.2), 1500, 9000, 1) * 0.5, a, 0.25, 0.1)
    s.add(thunder(r), a + 0.2, 0.35, -0.3)
    for th in [T.HEAD1_T, T.HEAD2_T]: s.add(G.whoosh(0.6, r, 0.2, 800, 5000) * 0.8, th, 0.45, 0.2); s.add(rustle(0.4, r), th + 0.3, 0.3)
    s.add(big_boom(r, 3.5), T.BREAK_T, 0.6)
    s.add(tear(r, 1.3), T.BREAK_T + 0.05, 0.5, 0.3)
    for k in range(6): s.add(clank(r), T.BREAK_T + 0.2 + 0.18 * k + r.uniform(0, 0.1), 0.3, r.uniform(-0.6, 0.6))
    # line 5: the hangar: room tone, the crane motor while lowering, water filling, the pump thumping each cycle
    a, b = S[5]
    s.add(lp(colored(ns(b - a), r, 1.6), 500, 2) * 0.5, a, 0.25)
    s.add(drone(T.LOWER_T1 - T.LOWER_T0, r, 0.6), T.LOWER_T0, 0.3, -0.2)
    s.add(G.chain_groan(T.LOWER_T1 - T.LOWER_T0, r) * 0.5, T.LOWER_T0, 0.3, 0.2)
    s.add(G.water_bed(b - T.FILL_T0, r, 1.0, 1.2), T.FILL_T0, 0.35)
    for tm in np.arange(T.PUMP_T0, S[6][1], 0.62): s.add(G.push_thump(r), tm, 0.45, 0.3); s.add(tick(r), tm + 0.05, 0.25, -0.3)
    # line 6: underwater: everything muffled, bubbles; the rip: a muffled tearing, a burst of bubbles
    a, b = S[6]
    s.add(lp(G.bubbles(b - a, r, 8, 200, 1500, (0.02, 0.05)), 1500), a, 0.35)
    s.add(lp(colored(ns(b - a), r, 2.0), 300, 2) * 0.6, a, 0.35)
    s.add(tear(r, 1.4, 1400), T.RIP_T, 0.6)
    s.add(G.bubbles(1.6, r, 60, 300, 2500, (0.01, 0.04)) * 0.8, T.RIP_T + 0.1, 0.4)
    # line 7: the cabin breathes: an inflate swell every 0.9 s, the wind outside
    a, b = S[7]
    s.add(wind(b - a, r, 0.8, 1500), a, 0.3)
    for tm in np.arange(T.PUFF_T0, b, 0.9): s.add(G.whoosh(0.85, r, 0.45, 150, 900, tail=0.3) * 0.7, tm, 0.3); s.add(metal_groan(0.4, r, 70, 100, 0.4), tm + 0.4, 0.2)
    # line 8: the stress flowing (a hiss), creaks building to the crack
    a, b = S[8]
    s.add(bp(colored(ns(b - a), r, 0.3), 2000, 7000, 1) * 0.35, a, 0.2)
    for k, tm in enumerate(np.arange(T.HOT_T, T.CRACK9_T, 0.55)): s.add(metal_groan(0.45, r, 60 + 8 * k, 90 + 8 * k, 0.6 + 0.08 * k), tm, 0.3, 0.3)
    s.add(rivet_pop(r), T.CRACK9_T, 0.55, 0.3); s.add(tear(r, 0.6), T.CRACK9_T + 0.05, 0.4, -0.3)
    s.add(G.whoosh(0.4, r, 0.15, 900, 4000), T.CRACK9_T + 0.4, 0.3)
    # line 9: the flow smooth and calm; a soft ding for the check
    a, b = S[9]
    s.add(bp(colored(ns(b - a), r, 0.3), 1500, 5000, 1) * 0.25, a, 0.18)
    s.add(G.clink(r, 2637, 0.9, 1.2), T.NOWEAK_T + 0.05, 0.35)
    # line 10: the fleet: jets whooshing past high above
    a, b = S[10]
    s.add(wind(b - a, r, 0.7, 1500), a, 0.3)
    s.add(jet(b - a, r, 1300, 1000), a, 0.3, 0.2)
    # lines 11-12: the cabin: hum, ice in the cup, the seat-belt chime on "look"
    a, b = S[11][0], S[12][1]
    s.add(cabin_hum(b - a, r), a, 0.35)
    s.add(G.clink(r, 3400, 0.15, 1.0) * 0.5, a + 1.0, 0.25, 0.3)
    s.add(modal(1.4, [(1175, 1.0, 0.9), (2350, 0.3, 0.5)], r), T.LOOK_T, 0.3, -0.2)
    # line 13: the loop: back in the two cabins
    a, b = S[13]
    s.add(cabin_hum(b - a, r), a, 0.35)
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
