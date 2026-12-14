"""find one- or two-frame glitches: frames that differ from both neighbours far more than the neighbours differ
from each other (a flicker, not a cut or motion)"""
import sys, subprocess, numpy as np
W, H = 108, 192
for f in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(float)
    bad = []
    for i in range(1, len(fr) - 1):
        a, b, c = fr[i - 1], fr[i], fr[i + 1]
        dab, dbc, dac = np.abs(a - b).mean(), np.abs(b - c).mean(), np.abs(a - c).mean()
        if min(dab, dbc) > 6 and dac < 0.5 * min(dab, dbc): bad.append(i)
    for i in range(1, len(fr) - 2):
        a, d = fr[i - 1], fr[i + 2]
        if np.abs(a - d).mean() < 3 and np.abs(a - fr[i]).mean() > 8 and np.abs(a - fr[i + 1]).mean() > 8: bad.append((i, i + 1))
    print(f, len(fr), "flicker:", bad)
