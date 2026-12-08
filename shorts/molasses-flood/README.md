# The Sweetest Disaster — 1919 Boston Molasses Flood (≈60 s vertical short)

Built with the `cartoon-3d-short` skill (this repo's `SKILL.md`) from `templates/bridge/`: the same look modules
(ink, lens blur, grade, two-tone lighting, card characters), with a new story, world, cast and sound.

## Layout
| Path | What |
|---|---|
| `SCRIPT.md` | facts with sources + the approved script (`make_timing.py` reads the script from here) |
| `src/molasses/story.ts` | shots, story physics (tank, dam-break wave), cameras, kicks, lens blur, all timed to words |
| `src/molasses/world.ts` | harbour, wharf, Commercial Street, el + train, brick rows, tank panels, molasses height field, props |
| `src/molasses/cast.ts` / `cards.ts` / `fx.ts` | who is on screen per shot, card machinery, 2D effects (drips, goo, thermometer, blueprint…) |
| `src/molasses/timing.ts` | generated: word times (from `voice/words.json`, or an estimate until the voice exists) |
| `audio/` | `timeline.py` (mirrors story.ts), `sound.py` (original score + SFX), `mix.py` (voice + ducked music + SFX, -15 LUFS) |
| `scripts/` | `make_timing.py`, `stills.mjs`, `render.mjs`, `sheet.py`, `short_qa.py`, `shots_json.py` |

## Pipeline
```bash
npm install
```
```bash
python3 scripts/make_timing.py
```
```bash
node scripts/stills.mjs out/look/f 100,400,900 0.5
```
```bash
python3 audio/sound.py && python3 audio/mix.py
```
```bash
node scripts/render.mjs out/video.mp4 1 "" "" 1 3
```
```bash
ffmpeg -i out/video.mp4 -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k out/final.mp4
```
```bash
python3 scripts/shots_json.py && python3 scripts/short_qa.py out/final.mp4 out/qa out/shots.json
```

Voice: put `voice/voice.wav` and `voice/words.json` (`[{"word","start","end"}]`, seconds) in place, then re-run
`make_timing.py`, the sound and the render: every cut, reaction and sound is keyed to the word times.

Rendering here uses software WebGL (`gl: swangle`): ~3.3 s/frame at 1080x1920 with concurrency 3.
