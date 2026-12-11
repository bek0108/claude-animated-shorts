"""Original score + synthesized sound effects for the Taipei 101 damper short. Writes
audio/stem_music_raw.wav and audio/stem_sfx_raw.wav (48 kHz stereo, exact video length). All synthesis is our own
(dsp / instruments / sfx_gen). The score: a glittering rise into a warm hit as the ball is revealed; a bright pentatonic
line over the city; a dark drone and thunderous drums in the storm; woozy vibes in the seasick office; a clever ticking
pattern under the diagram; full drums for Soudelor; a heartbeat while the engineers hold their breath; a fanfare for the
cheer; the loop restarts the hook."""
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


def hook_music(m, t0, t1, reveal):
    """wonder: a rising pad and a glittering pentatonic arp climbing with the fly-in; a big warm hit on the reveal"""
    pad(m, t0, reveal, ["D2", "A2", "E3", "A3"], 0.35, 0.5, 800)
    arp(m, t0 + 0.05, reveal - 0.05, ["D4", "E4", "A4", "B4", "D5", "E5", "A5", "B5"], 0.19, "glock", 0.45, 0.32, 0.15)
    for k in range(10): m.add(I.timpani(m2f(nm("D2")), 0.3 + 0.07 * k, R, 0.8), reveal - 1.6 + k * 0.16, 0.25 + 0.05 * k)
    stab(m, reveal, ["D3", "A3", "D4", "F#4", "A4"], 1.0, 1.4, "horn", 1.0)
    m.add(I.cymbal(0.7, R, 2.6), reveal, 0.45)
    gliss(m, reveal, ["D5", "F#5", "A5", "D6", "F#6", "A6"], 0.045, "glock", 0.5, 0.4)
    pad(m, reveal, t1, ["D3", "A3", "D4", "F#4"], 0.42, 0.55, 1400)
    arp(m, reveal + 0.3, t1, ["D5", "A4", "F#5", "A4"], 0.27, "box", 0.45, 0.35, -0.1)


def music():
    m = Track()
    S = T.S
    REVEAL = T.FLY_T1 + 0.45
    # 1-2: the fly-in and the golden ball
    hook_music(m, 0.0, S[3][0], REVEAL)
    # 3-4: Taipei 101 in the sun: a bright pentatonic pluck line, a horn rising with the ruler
    pad(m, S[3][0], S[5][0], ["G2", "D3", "B3", "D4"], 0.38, 0.5, 1300)
    arp(m, S[3][0], S[5][0], ["G4", "A4", "B4", "D5", "E5", "D5", "B4", "A4"], 0.2, "pluck", 0.5, 0.42, 0.15)
    for k, q in enumerate(["G3", "B3", "D4", "G4"]): m.add(I.brass(m2f(nm(q)), 0.5, 0.6, R, "horn"), S[4][0] + 0.1 + k * 0.4, 0.5)
    stab(m, S[4][0] + 1.75, ["G3", "D4", "G4", "B4"], 0.9, 0.7, "horn", 0.8)
    # 5-7: the storm: a dark drone, timpani like thunder rolling, low brass; 6 the quake: a low tremolo
    pad(m, S[5][0], S[8][0], ["D2", "A2", "D3", "F3"], 0.45, 0.6, 600)
    drums(m, S[5][0] + 0.05, S[8][0] - 0.05, 0.4, 0.8, 0.55)
    for tm in [S[5][0], S[7][0]]: stab(m, tm, ["D2", "A2", "D3", "F3"], 1.0, 0.9, "horn", 0.8)
    for tr, vr in I.snare_roll(0.0, S[7][0] - S[6][0], 0.3, 0.7, R): m.add(I.snare(vr, R, 0.2, buzz=True), S[6][0] + tr, 0.25)
    # 8: the office: seasick, woozy vibes bending in and out of tune
    pad(m, S[8][0], S[9][0], ["D3", "F3", "A3"], 0.35, 0.45, 800)
    for k in range(int((S[9][0] - S[8][0]) / 0.33)):
        q = ["D5", "C#5", "F5", "E5", "A4", "G#4"][k % 6]
        m.add(I.vibes(m2f(nm(q)) * (1 + 0.012 * np.sin(k * 1.7)), 0.45, R, 1.2, trem=3.0, trem_depth=0.5), S[8][0] + k * 0.33, 0.38, 0.3 * np.sin(k))
    # 9-10: the engineers' answer: a steady, clever pluck pattern building, a horn on "between"
    pad(m, S[9][0], S[11][0], ["D3", "A3", "D4", "E4"], 0.38, 0.5, 1100)
    arp(m, S[9][0], S[11][0], ["D4", "A4", "E5", "A4", "F#4", "A4", "E5", "A4"], 0.18, "pluck", 0.5, 0.42, 0.1)
    for tm in np.arange(S[9][0], S[11][0], 0.72): m.add(I.timpani(m2f(nm("D2")), 0.5, R, 0.9), tm, 0.35)
    stab(m, S[10][0] + 0.25, ["A3", "E4", "A4", "C#5"], 0.85, 0.6, "horn", 0.7)
    # 11-13: the diagram: a ticking clockwork arp; one note per arrow
    pad(m, S[11][0], S[14][0], ["D3", "A3", "E4", "A4"], 0.36, 0.5, 1200)
    arp(m, S[11][0], S[14][0], ["A4", "D5", "E5", "D5"], 0.16, "box", 0.45, 0.33, -0.1)
    for tm in np.arange(S[11][0], S[14][0], 0.32): m.add(I.snare(0.25, R, 0.12, tune=1.6, snappy=0.3), tm, 0.2, 0.2)
    m.add(I.brass(m2f(nm("E3")), 0.6, 0.6, R, "horn"), S[11][0] + 0.4, 0.5)
    m.add(I.brass(m2f(nm("A2")), 0.6, 0.6, R, "horn"), S[12][0] + 0.25, 0.5)
    # 14: slow motion: everything stretches into one long chord
    pad(m, S[14][0], S[15][0], ["D3", "A3", "D4", "F#4", "A4"], 0.45, 0.6, 1000)
    m.add(I.brass(m2f(nm("D3")), S[15][0] - S[14][0], 0.55, R, "horn"), S[14][0] + 0.05, 0.45)
    # 15: the meter falls: a happy descending glock run landing on "40", a bright chord
    pad(m, S[15][0], S[16][0], ["G2", "D3", "B3", "D4"], 0.4, 0.5, 1500)
    gliss(m, T.FORTY_T - 0.45, ["D6", "B5", "G5", "E5", "D5", "B4", "G4"], 0.06, "glock", 0.5, 0.42)
    stab(m, T.FORTY_T + 0.05, ["G3", "D4", "G4", "B4", "D5"], 1.0, 0.9, "horn", 0.9)
    m.add(I.cymbal(0.5, R, 2.0), T.FORTY_T + 0.05, 0.3)
    # 16-18: Soudelor: big drums, low brass, the storm at full strength
    pad(m, S[16][0], S[19][0], ["C2", "G2", "C3", "Eb3"], 0.5, 0.65, 600)
    drums(m, S[16][0], S[19][0] - 0.05, 0.3, 0.95, 0.7, "C2")
    for tm in [S[16][0], S[17][0], S[18][0]]: stab(m, tm, ["C2", "G2", "C3", "Eb3"], 1.0, 0.9, "horn", 0.9)
    # 19: breath held: everything drops to a thin high string and a heartbeat
    pad(m, S[19][0], S[20][0] + 0.2, ["G4", "C5"], 0.3, 0.4, 2500)
    for tm in np.arange(S[19][0] + 0.2, S[20][0], 0.75):
        m.add(I.timpani(m2f(nm("C2")), 0.6, R, 0.5), tm, 0.45); m.add(I.timpani(m2f(nm("C2")), 0.4, R, 0.5), tm + 0.22, 0.3)
    # 20: the storm passes: dawn swell, then the cheer: full major chord, cymbal, fanfare
    pad(m, S[20][0], T.CHEER_T, ["C3", "G3", "C4", "E4"], 0.4, 0.55, 1400)
    for k, q in enumerate(["C4", "E4", "G4", "C5"]): stab(m, T.CHEER_T + k * 0.18, [q], 0.85, 0.3 if k < 3 else 1.1, "horn", 0.75)
    stab(m, T.CHEER_T + 0.54, ["C3", "G3", "C4", "E4", "G4"], 1.0, 1.2, "horn", 1.0)
    m.add(I.cymbal(0.8, R, 2.6), T.CHEER_T + 0.54, 0.5)
    arp(m, T.CHEER_T + 0.6, S[21][0], ["C5", "E5", "G5", "E5"], 0.15, "glock", 0.5, 0.35)
    # 21-22: not the steel, not the glass: a warm, thoughtful close, the hook's arp returning
    pad(m, S[21][0], S[23][0], ["F2", "C3", "A3", "C4"], 0.4, 0.5, 1200)
    m.add(I.brass(m2f(nm("F2")), 0.5, 0.6, R, "tuba"), S[21][0] + 0.05, 0.6)
    m.add(I.brass(m2f(nm("G2")), 0.5, 0.6, R, "tuba"), S[22][0] + 0.05, 0.6)
    arp(m, S[21][0] + 0.1, S[23][0], ["A4", "C5", "F5", "C5"], 0.22, "box", 0.45, 0.33)
    # 23: the loop: the hook again (the reveal lands where it does at the start)
    hook_music(m, S[23][0], T.DUR + 5, S[23][0] + REVEAL)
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


def sfx():
    s = Track()
    r = R
    S = T.S

    def hook(a, b, off=0.0):
        # high-altitude wind, the whoosh of the fly-in, the glass rush on the way through, the shimmer of the reveal, visitors' "whoa"
        s.add(G.breeze(min(b, T.DUR) - a, r, 1.1, 0.25, 1200), a, 0.3)
        s.add(G.whoosh(2.2, r, peak=0.75, f_lo=300, f_hi=2600, width=0.9, tail=0.3), a + 2.0, 0.55, 0.1)
        s.add(G.whoosh(0.7, r, peak=0.35, f_lo=1500, f_hi=7000, width=0.5, tail=0.2), a + 3.7, 0.5)
        s.add(shimmer(r), a + T.FLY_T1 + 0.4, 0.4)
        for k in range(3): s.add(G.whoa(r, 200 + 40 * k), a + T.FLY_T1 + 0.7 + k * 0.15, 0.22, -0.4 + 0.4 * k)
        s.add(G.babble(max(0.1, min(b, T.DUR) - a - T.FLY_T1), r, 180, 1.0) * 0.2, a + T.FLY_T1 + 0.5, 0.12)

    hook(0.0, S[3][0])
    s.add(G.babble(S[3][0] - S[2][0], r, 170, 1.0) * 0.3, S[2][0], 0.15, 0.3)
    # 3-4: the city below the tower
    s.add(city(S[5][0] - S[3][0], r), S[3][0], 0.3)
    s.add(G.breeze(S[5][0] - S[3][0], r, 0.8, 0.2, 900), S[3][0], 0.2)
    for k in range(16): s.add(tick(r), S[4][0] + 0.1 + k * 0.1, 0.25, -0.3)
    # 5-7: the storm rolls in: rain, the howl, thunder on every flash; 6 the earthquake
    s.add(rain(S[8][0] - S[5][0], r), S[5][0], 0.25)
    s.add(howl(S[8][0] - S[5][0], r), S[5][0], 0.28)
    for i, ft in enumerate(T.FLASHES[:3]): s.add(thunder(r, i % 2 == 0), ft + 0.05, 0.5, r.uniform(-0.4, 0.4))
    s.add(rumble(S[7][0] - S[6][0] + 0.3, r), S[6][0], 0.7)
    for tm in np.arange(S[6][0], S[7][0], 0.3): s.add(clank(r), tm + r.uniform(0, 0.1), 0.12, r.uniform(-0.6, 0.6))
    s.add(metal_groan(S[8][0] - S[7][0], r, 40, 60, 0.8), S[7][0], 0.3)
    # 8: the office: muffled storm, the floor creaks, papers flutter, the cup slides, workers groan
    a, b = S[8]
    s.add(rain(b - a, r, muffled=True), a, 0.3); s.add(lp(howl(b - a, r), 600, 2), a, 0.35)
    for tm in np.arange(a + 0.2, b, 0.9): s.add(G.creak(0.6, r, 70, 110) * 0.7, tm, 0.25, r.uniform(-0.5, 0.5))
    s.add(rustle(b - a, r) * 0.5, a, 0.15)
    for tm, kind in [(a + 0.5, "oof"), (a + 1.3, "oof"), (a + 2.0, "oof")]: s.add(G.oof(r, kind) * 0.6, tm, 0.25, r.uniform(-0.5, 0.5))
    s.add(scrape(1.0, r), a + 0.8, 0.15, 0.3)
    # 9: the ball lowered on its cables: a winch and the cables creaking; 10: a chime as the floors light
    a, b = S[9]
    s.add(G.chain_groan(b - a, r, 0.3, 0.8), a, 0.35)
    s.add(G.creak(b - a, r, 40, 60, rough=0.2) * 0.6, a, 0.25)
    s.add(G.breeze(b - a, r, 0.5, 0.2, 800), a, 0.15)
    s.add(clank(r), b - 0.3, 0.4)
    s.add(shimmer(r), S[10][0] + 0.3, 0.35)
    s.add(G.breeze(S[11][0] - S[10][0], r, 1.0, 0.2, 1100), S[10][0], 0.2)
    # 11-15: the diagram: a whoosh per arrow, the slow-motion whoosh, the meter's falling blips
    s.add(G.whoosh(0.6, r, peak=0.3, f_lo=600, f_hi=3500), S[11][0] + 0.3, 0.35, 0.4)
    s.add(G.whoosh(0.6, r, peak=0.3, f_lo=600, f_hi=3500), S[12][0] + 0.2, 0.35, -0.4)
    s.add(G.whoosh(2.0, r, peak=0.8, f_lo=150, f_hi=900, width=1.0, tail=0.5), S[14][0] + 0.1, 0.45)
    for k in range(8): s.add(ding(r, 1568 * 2 ** (-k / 12)) * 0.3, T.FORTY_T - 0.4 + k * 0.11, 0.18)
    s.add(poof(r), T.FORTY_T + 0.05, 0.25)
    # 16-17: Soudelor: heavy rain, the full howl, thunder; the wind gauge ticking up to 100
    a, b = S[16][0], S[18][0]
    s.add(rain(b - a, r, 1.4), a, 0.32); s.add(howl(b - a, r, 1.3, 600, 1900), a, 0.4)
    for i, ft in enumerate(T.FLASHES[3:5]): s.add(thunder(r, True), ft + 0.05, 0.7, r.uniform(-0.4, 0.4))
    for tm in np.arange(S[17][0], T.MPH_T1, 0.06): s.add(tick(r), tm, 0.18, 0.3)
    s.add(ding(r, 2637), T.MPH_T1, 0.3)
    # 18-19: inside: the storm muffled through the glass, a whoosh and a groan on every swing, the frame straining
    a, b = S[18][0], S[20][0]
    s.add(rain(b - a, r, 1.0, muffled=True), a, 0.4); s.add(lp(howl(b - a, r, 1.2), 700, 2), a, 0.5)
    s.add(thunder(r, False), T.FLASHES[5] + 0.1, 0.5)
    t18 = S[18][0]
    for k in range(int((b - t18) / (np.pi / 2.2)) + 1):
        tm = t18 + k * np.pi / 2.2
        s.add(G.whoosh(1.2, r, peak=0.5, f_lo=120, f_hi=700, width=1.0, tail=0.3), tm, 0.45, 0.4 if k % 2 == 0 else -0.4)
        s.add(metal_groan(1.0, r, 35, 55, 0.6), tm + 0.4, 0.25)
    s.add(G.whoa(r, 210) * 0.8, S[18][0] + 0.6, 0.25, -0.3)
    # 20: dawn: the storm gone, birds, the drip of the last rain; the cheer, applause
    a, b = S[20]
    s.add(G.bird_chirps(b - a, r, 0.6), a, 0.2, 0.3)
    s.add(rain(1.0, r, 0.4) * np.linspace(1, 0, ns(1.0)), a, 0.2)
    for k in range(3): s.add(G.hurrah(r, 170 + 30 * k, 1.0), T.CHEER_T + 0.05 + k * 0.1, 0.35, -0.5 + 0.5 * k)
    s.add(G.applause(b - T.CHEER_T, r, 12), T.CHEER_T + 0.2, 0.35)
    # 21: the steel: a deep clang; 22: the glass: a ring
    s.add(G.breeze(S[23][0] - S[21][0], r, 0.8, 0.2, 1100), S[21][0], 0.2)
    s.add(G.hammer_hit(r, 1.0), S[21][0] + 0.15, 0.3)
    s.add(G.clink(r, 3200, 0.8, 1.2), S[22][0] + 0.15, 0.35)
    # 23: the loop
    hook(S[23][0], T.DUR + 5)
    return s.b


if __name__ == "__main__":
    mus = music()
    ir = make_ir(1.1, 7, pre=0.015)
    mus = 0.8 * mus + 0.2 * convolve_st(mus, ir)[:, :N]
    # level the score: lift the quiet passages (hook, office, diagram, close) toward the storm sections, at most +9 dB
    from scipy import ndimage
    env = np.sqrt(ndimage.uniform_filter1d((mus ** 2).mean(0), ns(1.2)) + 1e-12)
    ref = np.percentile(env, 85)
    lift = np.clip(ref / env, 1.0, 10 ** (9 / 20)) ** 0.8
    lift = ndimage.uniform_filter1d(lift, ns(0.6))
    mus = mus * lift
    sf = sfx()
    sf = 0.88 * sf + 0.12 * convolve_st(sf, make_ir(0.8, 9))[:, :N]
    write_wav(os.path.join(HERE, "stem_music_raw.wav"), np.clip(mus * 0.2, -1, 1))
    write_wav(os.path.join(HERE, "stem_sfx_raw.wav"), np.clip(sf * 0.2, -1, 1))
    print("music peak", np.abs(mus).max(), "sfx peak", np.abs(sf).max(), "dur", N / SR)
