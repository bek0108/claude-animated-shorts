"""Forced alignment of a narration wav to the script with pocketsphinx (bundled en-us model).
usage: python3 scripts/align.py in.wav out_words.json   -> [{"word","start","end"}] in script tokens"""
import json, os, re, subprocess, sys
from pocketsphinx import Decoder
wav, out = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt = open(os.path.join(ROOT, "SCRIPT.md"), encoding="utf-8").read().split("## Script", 1)[1].split("\n", 1)[1]
toks = re.findall(r"\d+\.\d+|[A-Za-z0-9'\-]+", " ".join(l.strip() for l in txt.strip().splitlines()))
SPELL = {"1872": ["eighteen", "seventy", "two"], "1919": ["nineteen", "nineteen"], "1940": ["nineteen", "forty"], "1945": ["nineteen", "forty", "five"], "1886": ["eighteen", "eighty", "six"], "1891": ["eighteen", "ninety", "one"], "1888": ["eighteen", "eighty", "eight"], "1985": ["nineteen", "eighty", "five"], "245": ["two", "hundred", "forty", "five"], "1952": ["nineteen", "fifty", "two"], "1954": ["nineteen", "fifty", "four"], "1900": ["nineteen", "hundred"], "3000": ["three", "thousand"], "35000": ["thirty", "five", "thousand"], "1926": ["nineteen", "twenty", "six"], "75": ["seventy", "five"], "1945": ["nineteen", "forty", "five"], "660": ["six", "hundred", "sixty"], "660-ton": ["six", "hundred", "sixty", "ton"], "101": ["one", "oh", "one"], "508": ["five", "hundred", "and", "eight"], "87": ["eighty", "seven"], "92": ["ninety", "two"], "40": ["forty"], "2015": ["twenty", "fifteen"], "100": ["one", "hundred"], "800": ["eight", "hundred"], "1173": ["eleven", "seventy", "three"], "1990": ["nineteen", "ninety"], "4.5": ["four", "and", "a", "half"], "1995": ["nineteen", "ninety", "five"], "2.5": ["two", "and", "a", "half"], "44": ["forty", "four"], "1911": ["nineteen", "eleven"], "1913": ["nineteen", "thirteen"], "1942": ["nineteen", "forty", "two"], "1944": ["nineteen", "forty", "four"], "1600s": ["sixteen", "hundreds"]}
sub, owner = [], []
for i, t in enumerate(toks):
    parts = SPELL.get(t, [p for p in t.lower().split("-") if p])
    for p in parts: sub.append(p); owner.append(i)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
d = Decoder(samprate=16000, bestpath=False)
EXTRA = {"unluckily": "AH N L AH K AH L IY", "tsutomu": "T S UW T OW M UW", "yamaguchi": "Y AA M AH G UW CH IY", "eardrums": "IH R D R AH M Z", "oh": "OW", "fizzy": "F IH Z IY", "pemberton": "P EH M B ER T AH N", "candler": "K AE N D L ER", "coca": "K OW K AH", "cola": "K OW L AH", "asa": "EY S AH", "druggist": "D R AH G IH S T", "bankrupt": "B AE NG K R AH P T", "chattanooga": "CH AE T AH N UW G AH", "bottler": "B AA T L ER", "eiffel": "AY F AH L", "eiffel's": "AY F AH L Z", "gustave": "G UH S T AA V", "weirder": "W IH R D ER", "sinegal": "S IH N AH G AA L", "costco": "K AA S T K OW", "combos": "K AA M B OW Z", "havilland": "HH AE V IH L AH N D", "comets": "K AA M AH T S", "pressurized": "P R EH SH ER AY Z D", "michelin": "M IH SH L IH N", "guidebook": "G AY D B UH K", "doss": "D AA S", "desmond": "D EH Z M AH N D", "okinawa": "OW K IY N AA W AH", "hacksaw": "HH AE K S AO", "taipei": "T AY P EY", "soudelor": "S UW D EH L AO R", "typhoons": "T AY F UW N Z", "seasick": "S IY S IH K", "counterweight": "K AW N T ER W EY T", "skyscraper": "S K AY S K R EY P ER", "pisa": "P IY Z AH", "vincenzo": "V IH N CH EH N Z OW", "vincenzo's": "V IH N CH EH N Z OW Z", "peruggia": "P EH R UW JH AH", "louvre": "L UW V R AH", "picasso": "P IH K AA S OW", "mona": "M OW N AH", "lisa": "L IY S AH", "lisa's": "L IY S AH Z", "doorknob": "D AO R N AA B", "alibi": "AE L AH B AY", "handyman": "HH AE N D IY M AE N", "wojtek": "V OY T EH K", "paybook": "P EY B UH K", "monte": "M AA N T EY", "cassino": "K AH S IY N OW", "schoolchildren": "S K UW L CH IH L D R AH N", "hermit's": "HH ER M AH T S"}
for w in sorted(set(sub)):
    if d.lookup_word(w) is None:
        if w not in EXTRA: raise SystemExit(f"no pronunciation for {w}: add it to EXTRA")
        d.add_word(w, EXTRA[w], True)
d.set_align_text(" ".join(sub))
d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
segs = [(s.word, s.start_frame / 100.0, (s.end_frame + 1) / 100.0) for s in d.seg() if s.word not in ("<s>", "</s>", "<sil>", "[NOISE]")]
segs = [(re.sub(r"\(\d+\)$", "", w), a, b) for w, a, b in segs]
assert len(segs) == len(sub), (len(segs), len(sub), segs[:5])
res = []
for i, t in enumerate(toks):
    ss = [segs[k] for k in range(len(sub)) if owner[k] == i]
    res.append({"word": t, "start": round(ss[0][1], 3), "end": round(ss[-1][2], 3)})
json.dump(res, open(out, "w"), indent=0)
print(len(res), "words; first", res[:3], "last", res[-2:])
