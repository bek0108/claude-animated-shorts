"""Find torn / garbage single frames in a render (paired frame-diff spikes). usage: python3 scripts/torn_check.py video.mp4"""
import subprocess, sys, numpy as np
v=sys.argv[1]; W,H=90,160
raw=subprocess.run(["ffmpeg","-v","error","-i",v,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.int16)
d=np.abs(np.diff(F,axis=0)).mean((1,2,3))
bad=[i for i in range(1,len(d)) if d[i-1]>3*np.median(d)+5 and d[i]>3*np.median(d)+5]
print(len(F),"frames, bad:",bad)
