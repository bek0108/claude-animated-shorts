"""Shared farm setup for the headless chicken short: render settings, lights, the farm, camera helpers."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (os.path.join(HERE, '..', 'lib'), HERE):
    if p not in sys.path:
        sys.path.insert(0, p)

import bpy
from mathutils import Vector

import kit
import farm as FM


class Light:
    pass


def farm(samples=48, detail=1.0, sky=('#7fb6e6', '#eef0e4'), sky_strength=1.05):
    kit.reset()
    sc = bpy.context.scene
    kit.setup_render(sc, samples=samples)
    L = Light()
    L.world = kit.world_sky(sc, top=sky[0], horizon=sky[1], strength=sky_strength)
    # soft warm key from upper left (wide sun = soft shadow edges) + soft cool fill
    L.key = kit.sun('Key', (-1.0, -0.55, 1.25), 4.2, '#ffe2b8', 10.0)
    L.fill = kit.sun('Fill', (1.0, -1.0, 0.45), 1.6, '#d2e0ff', 35, shadow=False)
    M = FM.build(detail=detail)
    return sc, M, L


def finish():
    """Call once after characters/props are built: applies the colourful, glossy series look."""
    kit.stylize()


def camera(fstop=2.0, lens=50):
    cam = kit.camera('Cam', lens=lens)
    focus = kit.empty('Focus', size=0.1)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = fstop
    cam.data.dof.aperture_blades = 7
    return cam, focus


def key_cam(cam, focus, f):
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)
    focus.keyframe_insert('location', frame=f)


def spin_windmill(f, rate=0.06):
    w = bpy.data.objects.get('windmill_wheel')
    if w:
        w.rotation_euler = (math.radians(90), f * rate, 0)
        w.keyframe_insert('rotation_euler', frame=f)


def blink_at(t, times, dur=0.13):
    for b in times:
        if abs(t - b) < dur / 2:
            return 1.0 - abs(t - b) / (dur / 2)
    return 0.0


def push_dist(f, d0, d1, d2, n, tau=9.0):
    """Camera distance with the series' opening move: a fast push-in in the first second (exponential, from
    d0 to about d1 by frame 31) on top of a steady slow drift from d1 to d2 over the shot. Never zero speed."""
    import math
    return d1 + (d0 - d1) * math.exp(-(f - 1) / tau) + (d2 - d1) * (f - 1) / max(1, n - 1)
