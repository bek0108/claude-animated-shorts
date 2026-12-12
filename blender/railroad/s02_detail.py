"""Scene 2 (4-14 s) THE STRANGE DETAIL.
  A (120 f): Tom crouches at a heap of ballast, picks up a rock, stands and turns it in his hand, puzzled.
  B (105 f): slow pan along the endless gray track.
  C ( 75 f): close-up on sharp broken edges.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402  (sets sys.path)

import bmesh
import bpy
from mathutils import Euler, Quaternion, Vector

import kit
import railyard as RY
import shot
from cast import TOM
from motion import ramp, smooth
from stickman import Stickman

TOM_POS = Vector((-0.4, 0.3, 0))
TOM_YAW = -30.0


def hero_rock(name, M, size, seed, n=26):
    rng = random.Random(seed)
    bm = kit.make_rock_bm(rng, n=n, squash=(1.0, 0.78, 0.6))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.004, segments=1, affect='EDGES')
    ob = kit.mesh_obj(name, bm, None, M.rock)
    ob.scale = (size, size, size)
    ob.rotation_mode = 'XYZ'
    return ob


# ------------------------------------------------------------------ A
def build_A(samples):
    N = 120
    sc, M, L = common.yard(samples)
    tom = Stickman(TOM)
    cam, focus = common.camera(fstop=1.8)
    f_dir = Vector((math.sin(math.radians(TOM_YAW)), -math.cos(math.radians(TOM_YAW)), 0))
    s_dir = Vector((math.cos(math.radians(TOM_YAW)), math.sin(math.radians(TOM_YAW)), 0))
    # shovel planted upright in the ground at his right, behind
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')
    shovel.location = TOM_POS - s_dir * 0.55 + f_dir * 0.1 + Vector((0, 0, -0.12))
    shovel.rotation_quaternion = Quaternion((1, 0, 0), math.radians(6)) @ Quaternion((0, 0, 1), math.radians(30))
    # the heap he picks from, in front of him
    heap_c = TOM_POS + f_dir * 0.52 + s_dir * 0.05
    bm = bmesh.new()
    kit.bm_sphere(bm, (0, 0, 0), 1.0, scale=(0.42, 0.40, 0.30), seg=24, rings=12)
    heap = kit.mesh_obj('pick_heap', bm, None, M.rock_base, smooth=True)
    heap.location = heap_c
    rocks = bpy.data.collections['ROCKS']
    kit.scatter(heap, rocks, 700, 0.035, 0.06, seed=31)
    rock = hero_rock('held_rock', M, 0.095, seed=4)
    rest = heap_c + Vector((0.0, 0.0, 0.33))
    rest_rot = Euler((0.3, 0.2, 0.9))

    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        crouch = ramp(t, 0.35, 1.05) * (1 - ramp(t, 1.35, 2.05))
        lean = 4 + 34 * crouch
        hip = TOM.stand_hip - 0.30 * crouch
        P0 = {'pos': (TOM_POS.x, TOM_POS.y), 'yaw': TOM_YAW, 'lean': lean, 'hip_h': hip,
              'feet': {'L': TOM_POS + s_dir * 0.13 - f_dir * 0.02, 'R': TOM_POS - s_dir * 0.13 + f_dir * 0.04},
              'foot_yaw': {'L': 10, 'R': -10}}
        base = tom.pose(P0)
        sh = base['shoulder_R']
        # right hand: rest -> reach rock -> lift to face -> turning wiggle
        hang = sh - base['u'] * 0.56 - base['s'] * 0.05 + base['f'] * 0.05
        held_pt = base['neck'] - base['u'] * 0.14 + base['f'] * 0.32 + base['s'] * 0.09
        reach = ramp(t, 0.55, 1.1)
        lift = ramp(t, 1.35, 2.1)
        grabbed = t >= 1.15
        if not grabbed:
            hand_R = hang.lerp(rest, reach)
        else:
            hand_R = rest.lerp(held_pt, lift)
            if t > 2.1:
                hand_R = held_pt + Vector((0, 0, 0.015 * math.sin((t - 2.1) * 6)))
        # left hand: relaxed, then to chin (thinking) from 2.7 s
        chin = base['head'] - base['u'] * 0.21 + base['f'] * 0.19 + base['s'] * 0.11
        hang_L = base['shoulder_L'] - base['u'] * 0.56 + base['s'] * 0.05 + base['f'] * 0.03
        brace = base['shoulder_L'] - base['u'] * 0.5 + base['f'] * 0.25 + base['s'] * 0.08  # hand on knee
        hand_L = hang_L.lerp(brace, crouch).lerp(chin, ramp(t, 2.6, 3.1))
        look = ramp(t, 0.0, 0.3)
        head_pitch = -22 * (1 - lift) - 14 * lift * (1 - ramp(t, 2.1, 2.5)) - 24 * ramp(t, 2.1, 2.5)
        roll = 12 * ramp(t, 2.2, 2.9) - 18 * ramp(t, 3.1, 3.7)
        puzzled = ramp(t, 2.0, 2.6)
        blink = 1.0 if abs(t - 3.3) < 0.05 else 0.0
        P = dict(P0)
        P.update({
            'hands': {'R': hand_R, 'L': hand_L},
            'elbow_pole': {'R': -base['s'] * 0.6 - base['u'] * 0.5 - base['f'] * 0.3,
                           'L': base['s'] * 0.8 - base['u'] * 0.6},
            'head': (-10 * lift, head_pitch, roll),
            'gaze': (-0.10, -0.17),
            'blink': blink,
            'brows': {'tilts': {'L': 8 + 10 * puzzled, 'R': 8 - 22 * puzzled},
                      'raises': {'L': 0.02 + 0.06 * puzzled, 'R': 0.02 - 0.02 * puzzled}},
        })
        R = tom.pose(P)
        if grabbed:
            rock.location = R['hand_R'] + base['f'] * 0.045 + Vector((0, 0, 0.02))
            spin = max(0.0, t - 2.0)
            rock.rotation_euler = Euler((rest_rot.x + 2.2 * smooth(min(spin / 1.0, 1)) + 0.6 * spin,
                                         rest_rot.y + 1.4 * math.sin(spin * 2.2),
                                         rest_rot.z + 1.1 * spin))
        else:
            rock.location = rest
            rock.rotation_euler = rest_rot
        rock.keyframe_insert('location', frame=f)
        rock.keyframe_insert('rotation_euler', frame=f)
        tom.key(f)
        e = smooth(t / 4.0)
        aim = TOM_POS + Vector((0.05, -0.05, 0.9 - 0.12 * crouch))
        kit.aim_camera(cam, aim, 5.9 - 0.45 * e, 25.0, 6.0 - 4.0 * e)
        focus.location = R['head'] + base['f'] * 0.15 - base['u'] * 0.15
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ B
def build_B(samples):
    N = 105
    sc, M, L = common.yard(samples)
    cam, focus = common.camera(fstop=2.0)
    track_yaw = math.degrees(math.atan2(RY.TRACK_DIR.x, RY.TRACK_DIR.y))  # camera yaw looking along track
    for f in range(1, N + 1):
        u = (f - 1) / (N - 1)
        tt = 4.0 + 9.0 * u
        aim = RY.tp(tt, 0.0, RY.RAIL_BASE + 0.1)
        kit.aim_camera(cam, aim, 5.4, 25.0, track_yaw + 14.0)
        focus.location = aim
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ C
def build_C(samples):
    N = 75
    sc, M, L = common.yard(samples)
    cam, focus = common.camera(fstop=1.6)
    # hero rocks on the ballast shoulder between two ties, catching the light
    p0 = RY.tp(2.0, -1.1, RY.BALLAST_H + 0.02)
    heroes = []
    for k, (dt, do, s, sd) in enumerate(((0.0, 0.0, 0.085, 11), (0.16, 0.12, 0.06, 12), (-0.15, 0.09, 0.055, 13),
                                         (0.05, -0.17, 0.065, 14), (-0.2, -0.12, 0.05, 15))):
        r = hero_rock(f'hero_{k}', M, s, seed=sd, n=17)
        r.location = p0 + RY.TRACK_DIR * dt + RY.TRACK_SIDE * do
        r.rotation_euler = (0.4 * k, 0.7 * k + 0.2, 1.3 * k)
        heroes.append(r)
    # rim light to make the broken edges glint
    kit.sun('Rim', (0.6, 1.0, 0.7), 2.0, '#fff4e6', 2.0, shadow=False)
    for f in range(1, N + 1):
        u = smooth((f - 1) / (N - 1))
        aim = p0 + Vector((0, 0, 0.03))
        kit.aim_camera(cam, aim, 1.15 - 0.3 * u, 25.0, -20.0 + 18.0 * u)
        focus.location = heroes[0].location
        common.key_cam(cam, focus, f)
    cam.data.clip_start = 0.02
    common.finish()
    return sc


SHOTS = {'A': (120, build_A), 'B': (105, build_B), 'C': (75, build_C)}

if __name__ == '__main__':
    shot.main(SHOTS, 's02')
