"""find render glitch frames where the picture repeats as a small grid (vertical period ~0.198 H)"""
import sys, subprocess, numpy as np
W, H = 108, 192
for f in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(float)
    p = round(0.198 * H)
    bad = []
    for i, x in enumerate(fr):
        d = np.abs(x[0:3 * p] - x[p:4 * p]).mean()
        e = np.abs(x[0:3 * p] - x[0:3 * p].mean()).mean()
        if e > 4 and d < 0.25 * e: bad.append(i)
    print(f, len(fr), "bad:", bad)
