"""Shot runner shared by every scene script.

A scene module defines SHOTS = {'A': (nframes, build_fn), ...}; build_fn(samples) builds the
scene and keys frames 1..nframes. Usage:

  python sNN_x.py <shot> still  <frame> <out.png> [scale%]
  python sNN_x.py <shot> frames <f1,f2,..> <outdir> [scale%]
  python sNN_x.py <shot> anim   <outdir> [scale%]      (resumes: skips frames already on disk)
  python sNN_x.py <shot> check  <f1,f2,..|all>            (frame check, no render: framecheck.py)
"""
import os
import sys

import bpy


def main(SHOTS, prefix):
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    shot, mode = args[0], args[1]
    nframes, build = SHOTS[shot]
    if mode == 'check':
        import framecheck
        sc = build(1)
        sc.frame_start, sc.frame_end = 1, nframes
        frames = list(range(1, nframes + 1)) if args[2] == 'all' else [int(x) for x in args[2].split(',')]
        framecheck.run(sc, frames, f'{prefix}{shot}')
        return
    nargs = {'still': 4, 'frames': 4, 'anim': 3}[mode]
    scale = int(args[nargs]) if len(args) > nargs else 100
    sc = build(int(os.environ.get('SAMPLES', 48)))
    sc.frame_start, sc.frame_end = 1, nframes
    sc.render.resolution_percentage = scale
    if mode == 'still':
        sc.frame_set(int(args[2]))
        sc.render.filepath = args[3]
        bpy.ops.render.render(write_still=True)
    elif mode == 'frames':
        os.makedirs(args[3], exist_ok=True)
        for fr in [int(x) for x in args[2].split(',')]:
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(args[3], f'{prefix}{shot}_chk_{fr:03d}.png')
            bpy.ops.render.render(write_still=True)
    else:
        os.makedirs(args[2], exist_ok=True)
        # drop zero-byte placeholders left by an interrupted run
        for fn in os.listdir(args[2]):
            p = os.path.join(args[2], fn)
            if fn.endswith('.png') and os.path.getsize(p) == 0:
                os.remove(p)
        sc.render.filepath = os.path.join(args[2], 'f_')
        sc.render.use_overwrite = False
        sc.render.use_placeholder = True
        bpy.ops.render.render(animation=True)
