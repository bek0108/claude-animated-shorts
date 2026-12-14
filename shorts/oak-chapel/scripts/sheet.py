"""python scripts/sheet.py out.jpg img1 img2 ... -> grid (5 per row), each scaled to 270x480, frame number labelled"""
import sys, subprocess, os, re
out, imgs = sys.argv[1], sys.argv[2:]
cols = 5; rows = (len(imgs) + cols - 1) // cols
inputs, filt = [], []
for i, p in enumerate(imgs):
    inputs += ["-i", p]
    lab = re.findall(r"(\d+)\.jpg$", p)[0]
    filt.append(f"[{i}:v]scale=270:480,drawtext=text='{lab}':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v{i}]")
n = rows * cols
for i in range(len(imgs), n):
    inputs += ["-f", "lavfi", "-i", "color=c=black:s=270x480"]; filt.append(f"[{i}:v]null[v{i}]")
layout = "|".join(f"{(i % cols) * 270}_{(i // cols) * 480}" for i in range(n))
filt.append("".join(f"[v{i}]" for i in range(n)) + f"xstack=inputs={n}:layout={layout}[o]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[o]", "-frames:v", "1", out], check=True)
