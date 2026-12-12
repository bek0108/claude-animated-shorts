"""Scene 1 (0-4 s) HOOK: close on Tom with his shovel, staring at the huge rock pile;
the Boss points at the track.

  python s01_hook.py still <frame> <out.png> [scale%]
  python s01_hook.py anim  <outdir>  [scale%]
  python s01_hook.py frames <f1,f2,..> <outdir> [scale%]   (spot-check frames)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'lib'), HERE]

import bpy
from mathutils import Quaternion, Vector

import kit
import railyard as RY
from cast import BOSS, TOM
from stickman import Stickman

FRAMES = 120  # 4 s @ 30 fps

TOM_POS = Vector((-0.35, -0.1, 0))
BOSS_POS = Vector((0.45, 1.3, 0))


def build(detail=1.0, samples=48):
    kit.reset()
    sc = bpy.context.scene
    kit.setup_render(sc, samples=samples)
    sc.frame_start, sc.frame_end = 1, FRAMES
    kit.world_sky(sc, top='#93b9d8', horizon='#e3e7df', strength=0.85)
    # soft warm key from upper left (camera-left, a little in front), soft cool fill from right
    kit.sun('Key', (-1.0, -0.55, 1.25), 4.2, '#ffe6c4', 4.0)
    kit.sun('Fill', (1.0, -1.0, 0.45), 0.9, '#d6e2ff', 25, shadow=False)
    M = RY.build(detail=detail)

    tom = Stickman(TOM)
    boss = Stickman(BOSS)
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')

    cam = kit.camera('Cam', lens=50)
    focus = kit.empty('Focus', size=0.1)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = 1.8
    cam.data.dof.aperture_blades = 7

    for f in range(1, FRAMES + 1):
        sc.frame_set(f)
        u = (f - 1) / (FRAMES - 1)
        e = u * u * (3 - 2 * u)
        pose_frame(f, u, tom, boss, shovel, focus)
        # slow push-in + slight drift right
        kit.aim_camera(cam, (-0.22 + 0.06 * e, 0.15, 0.98), 7.25 - 0.55 * e, 25.0, -2.0 + 2.5 * e)
        for ob in (cam, focus, shovel):
            ob.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)
        shovel.keyframe_insert('rotation_quaternion', frame=f)
    return sc


def pose_frame(f, u, tom, boss, shovel, focus):
    t = (f - 1) / 30.0
    # ---------------- Tom: leaning on the shovel, staring left/up at the pile, slow breathing
    breath = math.sin(t * 2.4) * 0.012
    e = u * u * (3 - 2 * u)
    tip = TOM_POS + Vector((-0.45, -0.12, 0.0))
    sdir = Vector((0.12, -0.02, 1.0)).normalized()
    shovel.location = tip
    shovel.rotation_quaternion = (Quaternion((0, 0, 1), math.radians(-95)) @ Quaternion((1, 0, 0), 0)).copy()
    q = Vector((0, 0, 1)).rotation_difference(sdir) @ Quaternion((0, 0, 1), math.radians(-15))
    shovel.rotation_quaternion = q
    on = lambda s: tip + sdir * s
    # slow head drift up the pile (staring), small blink at ~2.3 s
    blink = max(0.0, 1 - abs(t - 2.3) / 0.08) if abs(t - 2.3) < 0.08 else 0.0
    P = tom.pose({
        'pos': (TOM_POS.x, TOM_POS.y), 'yaw': -58 - 4 * e, 'lean': 4 - 6 * e,
        'pel_off': (0, 0, breath),
        'head': (28 + 4 * e, 3 + 11 * e, -3 - 2 * e),
        'gaze': (-0.15, 0.08),
        'blink': blink,
        'brows': {'tilt': 16 + 4 * u, 'raise': 0.03 + 0.03 * u},
        'hands': {'R': on(1.30), 'L': on(1.10)},
        'elbow_pole': {'R': Vector((0.3, 1.0, -0.6)), 'L': Vector((0.4, -1.0, -0.5))},
        'feet': {'L': TOM_POS + Vector((-0.12, -0.20, 0)), 'R': TOM_POS + Vector((0.16, 0.10, 0))},
        'foot_yaw': {'L': -12, 'R': 18},
    })
    focus.location = P['head'] + Vector((0, 0, -0.25))
    # ---------------- Boss: pointing firmly at the track, other hand on hip, little jab rhythm
    jab = max(0.0, math.sin(t * 4.6)) ** 2 * (1.0 if t < 2.8 else 0.35)
    nod = -6 + 7 * jab
    yaw = -32
    B = boss.pose({'pos': (BOSS_POS.x, BOSS_POS.y), 'yaw': yaw, 'lean': -3, 'side_lean': 3,
                   'head': (-8, nod, 3), 'gaze': (-0.05, -0.04),
                   'brows': {'tilts': {'L': -6, 'R': -14}, 'raises': {'L': 0.05, 'R': 0.0}},
                   'feet': {'L': BOSS_POS + Vector((0.12, -0.05, 0)), 'R': BOSS_POS + Vector((-0.14, 0.06, 0))},
                   'foot_yaw': {'L': 15, 'R': -8}})
    # recompute with hands now that we know the shoulders
    sh = B['shoulder_L']
    target = RY.tp(1.6, -0.2, 0.45)
    point = sh + (target - sh).normalized() * (0.565 + 0.05 * jab)
    s_ = B['s']
    hip_hand = B['pel'] - s_ * 0.21 + B['f'] * 0.02 + Vector((0, 0, 0.04))
    boss.pose({'pos': (BOSS_POS.x, BOSS_POS.y), 'yaw': yaw, 'lean': -3, 'side_lean': 3,
               'head': (-8, nod, 3), 'gaze': (-0.05, -0.04),
               'brows': {'tilts': {'L': -6, 'R': -14}, 'raises': {'L': 0.05, 'R': 0.0}},
               'feet': {'L': BOSS_POS + Vector((0.12, -0.05, 0)), 'R': BOSS_POS + Vector((-0.14, 0.06, 0))},
               'foot_yaw': {'L': 15, 'R': -8},
               'hands': {'L': point, 'R': hip_hand},
               'elbow_pole': {'L': Vector((0, 0, -1)), 'R': -s_ * 1.0 + Vector((0, 0, -0.2))}})
    tom.key(f)
    boss.key(f)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    mode = args[0]
    nargs = {'still': 3, 'frames': 3, 'anim': 2}[mode]
    scale = int(args[nargs]) if len(args) > nargs else 100
    sc = build(samples=int(os.environ.get('SAMPLES', 48)))
    sc.render.resolution_percentage = scale
    if mode == 'still':
        sc.frame_set(int(args[1]))
        sc.render.filepath = args[2]
        bpy.ops.render.render(write_still=True)
    elif mode == 'frames':
        for fr in [int(x) for x in args[1].split(',')]:
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(args[2], f'chk_{fr:03d}.png')
            bpy.ops.render.render(write_still=True)
    else:
        sc.render.filepath = os.path.join(args[1], 'f_')
        sc.render.use_overwrite = False      # resume: skip frames already on disk
        sc.render.use_placeholder = True
        bpy.ops.render.render(animation=True)
