"""Scene 3 (14-24 s) THE QUESTION.
  A (120 f): Tom walks up to the Boss and asks, hands sweeping flat ("why not just pour concrete?").
  B ( 90 f): the Boss laughs, raises a 'wait' finger, turns and walks away along the track.
  C ( 90 f): timelapse spring -> blazing midsummer sun; Tom wipes his brow.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402

import bpy
from mathutils import Quaternion, Vector

import kit
import railyard as RY
import shot
from cast import BOSS, TOM
from motion import ramp, smooth, swing_hands, walk, yaw_of
from stickman import Stickman

BOSS_POS = Vector((0.45, 1.3, 0))
TOM_START = Vector((-0.8, 0.15, 0))
TOM_STOP = Vector((-0.5, 0.95, 0))
CHEAT = 52.0   # turn faces toward camera


def _yaw_to(a, b):
    return yaw_of((b.x - a.x, b.y - a.y))


def _hang(P, side, sg, fwd=0.04):
    return P[f'shoulder_{side}'] - P['u'] * 0.56 + P['s'] * sg * 0.06 + P['f'] * fwd


def boss_cross_arms(boss, P0):
    base = boss.pose(P0)
    c = base['neck'] - base['u'] * 0.30 + base['f'] * 0.22
    P = dict(P0)
    P['hands'] = {'L': c - base['s'] * 0.11, 'R': c + base['s'] * 0.11 + base['u'] * 0.03}
    P['elbow_pole'] = {'L': base['s'] * 0.7 - base['u'] * 0.6, 'R': -base['s'] * 0.7 - base['u'] * 0.6}
    return boss.pose(P)


def tom_ask_hands(base, t):
    """Open palms, then a flat sweeping 'pour it smooth' gesture."""
    g = ramp(t, 1.6, 2.0)
    sweep = math.sin(max(0.0, t - 2.0) * 3.2)
    hands = {}
    for side, sg in (('L', 1), ('R', -1)):
        rest = _hang(base, side, sg)
        open_ = base[f'shoulder_{side}'] - base['u'] * 0.30 + base['f'] * 0.30 + base['s'] * sg * 0.18
        flat = open_ + base['s'] * sg * 0.12 * sweep - base['u'] * 0.05
        hands[side] = rest.lerp(flat, g)
    return hands


# ------------------------------------------------------------------ A
def build_A(samples):
    N = 120
    sc, M, L = common.yard(samples)
    tom, boss = Stickman(TOM), Stickman(BOSS)
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')   # left planted by the pile
    shovel.location = Vector((-1.15, 0.2, -0.12))
    shovel.rotation_quaternion = Quaternion((1, 0, 0), math.radians(8)) @ Quaternion((0, 0, 1), math.radians(20))
    cam, focus = common.camera()
    walk_dir = TOM_STOP - TOM_START
    walk_len = walk_dir.length
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        # Tom walks 0.2 -> 1.5 s then asks
        wu = ramp(t, 0.2, 1.5)
        w = walk(TOM_START, walk_dir, walk_len * wu, stride=0.3)
        if wu >= 1.0:
            w['bob'] = 0.0
        yaw_walk = yaw_of(walk_dir)
        yaw_face = _yaw_to(TOM_STOP, BOSS_POS) - CHEAT
        yaw = yaw_walk + (yaw_face - yaw_walk) * ramp(t, 1.2, 1.7)
        P0 = {'pos': (w['pos'].x, w['pos'].y), 'yaw': yaw, 'lean': 5, 'pel_off': (0, 0, w['bob']),
              'feet': w['feet']}
        base = tom.pose(P0)
        hands = swing_hands(base, w) if wu < 1.0 else None
        if t > 1.5:
            hands = tom_ask_hands(base, t)
        elif t > 1.2:
            hs = swing_hands(base, w)
            ha = tom_ask_hands(base, t)
            k = ramp(t, 1.2, 1.5)
            hands = {s_: hs[s_].lerp(ha[s_], k) for s_ in 'LR'}
        talk = 0.5 + 0.5 * math.sin(t * 9) if 1.7 < t < 3.3 else 0.0
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 0.6 - base['u'] * 0.7 - base['f'] * 0.3,
                                 'R': -base['s'] * 0.6 - base['u'] * 0.7 - base['f'] * 0.3},
                  'head': (0, 6 + 4 * talk * 0.3, 4 * math.sin(t * 2.0) if t > 1.6 else 0),
                  'gaze': (0.0, 0.06),
                  'brows': {'tilt': 10 + 6 * ramp(t, 1.6, 2.0), 'raise': 0.03 + 0.04 * ramp(t, 1.6, 2.0)}})
        R = tom.pose(P)
        # Boss: arms crossed, listening, slight nod / skeptical brow
        by = _yaw_to(BOSS_POS, R['pel']) + 20.0
        boss_cross_arms(boss, {'pos': (BOSS_POS.x, BOSS_POS.y), 'yaw': by, 'lean': -4,
                               'head': (0, -4 + 3 * math.sin(t * 1.5), 6 * ramp(t, 2.2, 2.8)),
                               'gaze': (0, -0.03),
                               'brows': {'tilts': {'L': -4, 'R': 6 * ramp(t, 2.0, 2.6)},
                                         'raises': {'L': 0.0, 'R': 0.06 * ramp(t, 2.0, 2.6)}},
                               'feet': {'L': BOSS_POS + Vector((0.12, 0.0, 0)),
                                        'R': BOSS_POS + Vector((-0.12, 0.05, 0))}})
        tom.key(f)
        boss.key(f)
        e = smooth(t / 4.0)
        mid = R['pel'].lerp(BOSS_POS, 0.45)
        kit.aim_camera(cam, Vector((mid.x - 0.05, mid.y - 0.1, 0.98)), 7.1 - 0.4 * e, 25.0, -6 + 6 * e)
        focus.location = R['head'] - Vector((0, 0, 0.2))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ B
def build_B(samples):
    N = 90
    sc, M, L = common.yard(samples)
    tom, boss = Stickman(TOM), Stickman(BOSS)
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')
    shovel.location = Vector((-1.15, 0.2, -0.12))
    shovel.rotation_quaternion = Quaternion((1, 0, 0), math.radians(8)) @ Quaternion((0, 0, 1), math.radians(20))
    cam, focus = common.camera()
    face_tom = _yaw_to(BOSS_POS, TOM_STOP) + 20.0
    away = RY.TRACK_DIR.copy()
    yaw_away = yaw_of(away)
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        # ---- Boss
        laugh = ramp(t, 0.0, 0.25) * (1 - ramp(t, 1.25, 1.5))
        shake = math.sin(t * 38) * laugh
        turn = ramp(t, 1.85, 2.25)
        wu = max(0.0, t - 2.15) * 1.05
        w = walk(BOSS_POS, away, wu, stride=0.32)
        if wu == 0:
            w['bob'] = 0
            w['feet'] = {'L': BOSS_POS + Vector((0.12, 0.0, 0)), 'R': BOSS_POS + Vector((-0.12, 0.05, 0))}
        dyaw = (yaw_away - face_tom + 180) % 360 - 180
        yaw = face_tom + dyaw * turn
        P0 = {'pos': (w['pos'].x, w['pos'].y), 'yaw': yaw, 'lean': -10 * laugh + 3 * turn,
              'pel_off': (0, 0, 0.012 * shake + w['bob']), 'feet': w['feet']}
        base = boss.pose(P0)
        belly = base['pel'] + base['u'] * 0.25 + base['f'] * 0.24
        hands = {'L': belly + base['s'] * 0.1, 'R': belly - base['s'] * 0.1}
        wait = ramp(t, 1.3, 1.55) * (1 - ramp(t, 1.95, 2.2))
        up = base['shoulder_L'] + base['u'] * 0.22 + base['f'] * 0.18 + base['s'] * 0.12 \
            + base['s'] * 0.04 * math.sin(t * 16)
        hands['L'] = hands['L'].lerp(up, wait)
        hands['R'] = hands['R'].lerp(_hang(base, 'R', -1), ramp(t, 1.3, 1.6))
        if wu > 0:
            sw = swing_hands(base, w)
            k = ramp(t, 2.15, 2.4)
            hands = {s_: hands[s_].lerp(sw[s_], k) for s_ in 'LR'}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 0.6 - base['u'] * 0.5, 'R': -base['s'] * 0.6 - base['u'] * 0.5},
                  'head': (0, 22 * laugh - 4 * wait, 5 * shake),
                  'blink': 0.85 * laugh,
                  'brows': {'tilt': 14 * laugh - 8 * wait, 'raise': 0.07 * laugh}})
        boss.pose(P)
        # ---- Tom: puzzled, scratches his hat, watches the Boss leave
        P0 = {'pos': (TOM_STOP.x, TOM_STOP.y), 'yaw': _yaw_to(TOM_STOP, BOSS_POS) - CHEAT + 10 * turn, 'lean': 3,
              'feet': {'L': TOM_STOP + Vector((0.1, -0.06, 0)), 'R': TOM_STOP + Vector((-0.1, 0.06, 0))}}
        tb = tom.pose(P0)
        scratch = ramp(t, 0.9, 1.3)
        hat = tb['head'] + tb['u'] * 0.2 - tb['s'] * 0.18 + Vector((0, 0, 0.03 * math.sin(t * 14) * scratch))
        hands = {'L': _hang(tb, 'L', 1), 'R': _hang(tb, 'R', -1).lerp(hat, scratch)}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': tb['s'] * 0.6 - tb['u'] * 0.5,
                                 'R': -tb['s'] * 1.0 + tb['u'] * 0.3 - tb['f'] * 0.2},
                  'head': (14 * turn, 4, -10 * scratch),
                  'gaze': (0.12 * turn, 0.05),
                  'brows': {'tilts': {'L': 16, 'R': -6}, 'raises': {'L': 0.07, 'R': 0.0}}})
        tom.pose(P)
        tom.key(f)
        boss.key(f)
        e = smooth(t / 3.0)
        mid = TOM_STOP.lerp(BOSS_POS, 0.5)
        kit.aim_camera(cam, Vector((mid.x, mid.y - 0.05, 0.98)), 6.7 - 0.25 * e, 25.0, 2 * e)
        focus.location = TOM_STOP.lerp(BOSS_POS, 0.5) + Vector((0, 0, 1.6))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ C
def build_C(samples):
    N = 90
    sc, M, L = common.yard(samples)
    tom = Stickman(TOM)
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')
    cam, focus = common.camera(fstop=2.4)
    pos = Vector((-0.35, -0.1, 0))
    tip = pos + Vector((-0.45, -0.12, 0.0))
    sdir = Vector((0.12, -0.02, 1.0)).normalized()
    shovel.location = tip
    shovel.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(sdir) @ Quaternion((0, 0, 1), math.radians(-15))
    on = lambda s_: tip + sdir * s_
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        u = ramp(t, 0.2, 2.3)
        common.set_season(u, frame=f)
        common.summer_light(L, u, frame=f)
        wipe = ramp(t, 2.2, 2.5) * (1 - ramp(t, 2.85, 2.98)) if t < 3.0 else 0.0
        P0 = {'pos': (pos.x, pos.y), 'yaw': -50, 'lean': 4 - 3 * u,
              'feet': {'L': pos + Vector((-0.12, -0.2, 0)), 'R': pos + Vector((0.16, 0.10, 0))},
              'foot_yaw': {'L': -12, 'R': 18}}
        base = tom.pose(P0)
        brow = base['head'] + base['f'] * 0.24 + base['u'] * 0.1 + base['s'] * (0.12 - 0.24 * smooth(
            (t - 2.45) / 0.4 if t > 2.45 else 0))
        hand_L = on(1.10).lerp(brow, wipe)
        P = dict(P0)
        P.update({'hands': {'R': on(1.30), 'L': hand_L},
                  'elbow_pole': {'R': Vector((0.3, 1.0, -0.6)),
                                 'L': Vector((0.4, -1.0, -0.5)).lerp(base['s'] * 1.0 + Vector((0, 0, -0.2)), wipe)},
                  'head': (20, 14 * u - 6 * wipe, 0),
                  'gaze': (-0.05, 0.12 * u),
                  'blink': 0.45 * u,
                  'brows': {'tilt': 6 + 14 * u, 'raise': 0.02}})
        tom.pose(P)
        tom.key(f)
        e = smooth(t / 3.0)
        kit.aim_camera(cam, Vector((-0.1, 0.6, 1.0)), 8.4 - 0.7 * e, 25.0, -8 + 6 * e)
        focus.location = pos + Vector((0, 0, 1.6))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


SHOTS = {'A': (120, build_A), 'B': (90, build_B), 'C': (90, build_C)}

if __name__ == '__main__':
    shot.main(SHOTS, 's03')
