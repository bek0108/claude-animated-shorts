#!/bin/bash
# Renders every shot in render_queue.txt at full quality, one Blender at a time.
# Re-run after an interruption: finished frames are skipped. The queue file is re-read each pass.
cd "$(dirname "$0")"
PY=/tmp/claude-0/s/351918989581/scratchpad/bl/bin/python
export SAMPLES=${SAMPLES:-24}
while true; do
  did=0
  while read -r script shot n out; do
    [[ -z "$script" || "$script" == \#* ]] && continue
    mkdir -p "$out"
    find "$out" -name '*.png' -size 0 -delete
    have=$(find "$out" -name 'f_*.png' | wc -l)
    [[ $have -ge $n ]] && continue
    did=1
    echo "$(date +%H:%M) START $script $shot ($have/$n)"
    if [[ "$shot" == "-" ]]; then $PY "$script" anim "$out" 100; else $PY "$script" "$shot" anim "$out" 100; fi \
      > "renders/log_$(basename "$out").txt" 2>&1
    echo "$(date +%H:%M) END $script $shot exit=$? frames=$(find "$out" -name 'f_*.png' | wc -l)/$n"
    break
  done < render_queue.txt
  [[ $did -eq 0 ]] && { echo "$(date +%H:%M) QUEUE DONE"; break; }
done
