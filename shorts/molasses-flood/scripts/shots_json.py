"""write out/shots.json for short_qa.py from audio/timeline.py (same cuts as story.ts)"""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio"))
import timeline as T
C = T.CUTS
meta = {"shots": [{"id": i + 1, "a": C[i], "b": C[i + 1]} for i in range(13)], "flash": [C[1], C[1] + 4],
        "xfade": [[C[9] - 4, C[9] + 4], [C[10] - 5, C[10] + 5], [C[11] - 5, C[11] + 5]]}
os.makedirs("out", exist_ok=True); json.dump(meta, open("out/shots.json", "w")); print(meta)
