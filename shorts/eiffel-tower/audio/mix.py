"""Mix: voice (gain only, placed at the timing LEAD) + music ducked under speech + sfx, master limiter, -15 LUFS.
Without voice/voice.wav it writes a preview mix (music + sfx at their final levels against a nominal voice).
Outputs audio/mix.wav, audio/stem_{voice,music,sfx}.wav and prints a loudness report."""
import os, sys
import numpy as np
from scipy import signal, ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, true_peak, momentary_max
import timeline as T

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
N = ns(T.DUR)
LEAD = 0.25               # the voice starts 0.25 s into the picture (scripts/make_timing.py)
VOICE_REF = -16.0         # nominal voice loudness before the master gain
MUSIC_REL, SFX_REL = -10.5, -13.5   # music / sfx integrated loudness relative to the voice (standard mix)
DUCK_DB = -4.0
TARGET_LUFS, CEIL_DBTP = -15.0, -1.2


def load(path):
    x, sr = read_wav(path)
    if sr != SR: x = signal.resample_poly(x, SR, sr, axis=-1)
    x = st(x)
    out = np.zeros((2, N)); out[:, : min(N, x.shape[1])] = x[:, :N]
    return out


def load_voice():
    p = os.path.join(ROOT, "voice", "voice.wav")
    if not os.path.exists(p): return None
    x, sr = read_wav(p)
    if sr != SR: x = signal.resample_poly(x, SR, sr, axis=-1)
    v = x.mean(0)
    out = np.zeros(N); i = ns(LEAD); k = min(N - i, len(v)); out[i:i + k] = v[:k]
    return st(out)


def duck_curve(spans, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000; nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for a, b in spans: va[max(0, int((a - pre) * ctrl)): int((b + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return dbg(np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env))


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    kr = 1 - np.exp(-1 / (rel * SR))
    out = g.copy(); cur = 1.0
    if (g < 1.0).any():
        for k in range(n):
            cur = min(g[k], cur + (1 - cur) * kr); out[k] = cur
    out = np.minimum(ndimage.uniform_filter1d(out, 2 * La + 1, mode="nearest"), 1.0)
    return x * out[None, :], out


def main():
    v = load_voice()
    mus, sfx = load(os.path.join(HERE, "stem_music_raw.wav")), load(os.path.join(HERE, "stem_sfx_raw.wav"))
    Lv = integrated(v) if v is not None else VOICE_REF
    if v is not None: v = v * dbg(VOICE_REF - Lv)   # gain only
    mus = mus * dbg(VOICE_REF + MUSIC_REL - integrated(mus))
    sfx = sfx * dbg(VOICE_REF + SFX_REL - integrated(sfx))
    mus = mus * duck_curve(T.speech_spans())[None, :]
    mix = mus + sfx + (v if v is not None else 0)
    g = dbg(TARGET_LUFS - integrated(mix))
    mix, gc = limiter(mix * g)
    g2 = dbg(TARGET_LUFS - integrated(mix)); mix, gc = limiter(mix * g2)
    G = g * g2
    name = "mix.wav" if v is not None else "mix_preview.wav"
    write_wav(os.path.join(HERE, name), mix)
    for nm_, x in [("voice", v), ("music", mus), ("sfx", sfx)]:
        if x is not None: write_wav(os.path.join(HERE, f"stem_{nm_}.wav"), np.clip(x * G, -1, 1))
    print(f"{name}: {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, max momentary {momentary_max(mix):.1f}, "
          f"limiter max GR {-20 * np.log10(gc.min()):.2f} dB, samples {mix.shape[1]} = {mix.shape[1] / SR:.3f} s, voice {'yes' if v is not None else 'no (preview)'}")


if __name__ == "__main__":
    main()
