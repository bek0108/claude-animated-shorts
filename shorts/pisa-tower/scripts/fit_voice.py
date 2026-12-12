"""Fit the narration to the short: cap the pauses between words (by punctuation), then a constant tempo change
(ffmpeg atempo, pitch kept) so the last word ends at TARGET seconds. Writes voice/voice.wav (48 kHz mono) and
voice/words.json with the word times mapped through both steps.
usage: python3 scripts/fit_voice.py voice/voice_raw.wav voice/words_raw.json [TARGET=57.6]"""
import json, os, re, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio"))
from dsp import read_wav, write_wav
wav, wj = sys.argv[1], sys.argv[2]
TARGET = float(sys.argv[3]) if len(sys.argv) > 3 else 57.6
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(wj))
txt = open(os.path.join(ROOT, "SCRIPT.md"), encoding="utf-8").read().split("## Script", 1)[1].split("\n", 1)[1]
lines = [l.strip() for l in txt.strip().splitlines() if l.strip()]
punct = []
for l in lines:
    parts = re.findall(r"(?:\d+\.\d+|[A-Za-z0-9'\-]+)[^A-Za-z0-9'\-]*", l)
    for k, p in enumerate(parts):
        tail = p.strip()
        punct.append("line" if k == len(parts) - 1 else "?" if "?" in tail else "." if re.search(r"[.!]", tail) else "," if re.search(r"[,;:]", tail) else "")
assert len(punct) == len(W)
CAP = {"": 0.12, ",": 0.3, ".": 0.4, "?": 0.45, "line": 0.6}
MINGAP = {"": 0.0, ",": 0.16, ".": 0.24, "?": 0.3, "line": 0.34}
x, sr = read_wav(wav); x = x.mean(0)
pieces, tmap = [], []  # tmap: (src_t, dst_t) breakpoints
pos_src, pos_dst = 0.0, 0.0
fade = int(0.012 * sr)
def take(a, b):
    global pos_dst
    seg = x[int(a * sr):int(b * sr)].copy()
    if len(seg) > 2 * fade:
        seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
    pieces.append(seg); pos_dst += len(seg) / sr
cur = 0.0
for i, w in enumerate(W):
    if i + 1 < len(W):
        g0, g1 = w["end"], W[i + 1]["start"]
        cap = CAP[punct[i]]
        if g1 - g0 > cap:
            mid_keep = cap / 2
            tmap.append((cur, pos_dst)); take(cur, g0 + mid_keep); tmap.append((g0 + mid_keep, pos_dst))
            cur = g1 - mid_keep
        elif g1 - g0 < MINGAP[punct[i]]:
            # too tight for the punctuation: insert room tone (silence) in the middle of the gap
            mid = (g0 + g1) / 2
            tmap.append((cur, pos_dst)); take(cur, mid); tmap.append((mid, pos_dst))
            add = MINGAP[punct[i]] - (g1 - g0)
            pieces.append(np.zeros(int(add * sr))); pos_dst += int(add * sr) / sr
            cur = mid
lead = min(W[0]["start"], 0.05)
tmap.append((cur, pos_dst)); take(cur, W[-1]["end"] + 0.35); tmap.append((W[-1]["end"] + 0.35, pos_dst))
y = np.concatenate(pieces)
src = np.array([a for a, _ in tmap]); dst = np.array([b for _, b in tmap])
mapt = lambda t: float(np.interp(t, src, dst))
end_c = mapt(W[-1]["end"])
k = end_c / TARGET
print(f"raw end {W[-1]['end']:.2f} s -> pauses capped {end_c:.2f} s -> tempo x{k:.3f} -> {TARGET:.2f} s")
from scipy.signal import resample_poly
if sr != 48000: y = resample_poly(y, 48000, sr)
tmp = os.path.join(ROOT, "voice", "_capped.wav"); write_wav(tmp, y[None, :])
out = os.path.join(ROOT, "voice", "voice.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"atempo={k:.5f}", "-ar", "48000", "-ac", "1", out], check=True)
os.remove(tmp)
res = [{"word": w["word"], "start": round(mapt(w["start"]) / k, 3), "end": round(mapt(w["end"]) / k, 3)} for w in W]
json.dump(res, open(os.path.join(ROOT, "voice", "words.json"), "w"), indent=0)
print("wrote voice/voice.wav + voice/words.json; last word", res[-1])
