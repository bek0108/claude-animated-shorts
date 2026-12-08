#!/bin/bash
# resumable full render: chunks of N frames into out/chunks/, skipping finished ones, then concat -> out/video.mp4
cd "$(dirname "$0")/.." || exit 1
TOTAL=$(grep -o 'TOTAL = [0-9]*' src/molasses/timing.ts | grep -o '[0-9]*'); N=${N:-200}
mkdir -p out/chunks; : > out/chunks/list.txt
for ((a=0; a<TOTAL; a+=N)); do
  b=$((a+N-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "out/chunks/c_%04d_%04d.mp4" $a $b)
  if [ ! -s "$f" ]; then
    node scripts/render.mjs "$f.tmp.mp4" 1 "" "$a-$b" 1 ${CONC:-1} >> out/chunks/render.log 2>&1 && mv "$f.tmp.mp4" "$f" || { echo "CHUNK_FAILED $a-$b"; exit 1; }
    echo "chunk $a-$b done $(date +%T)"
  fi
  echo "file '$(basename "$f")'" >> out/chunks/list.txt
done
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/list.txt -c copy out/video.mp4 && echo RENDER_OK
