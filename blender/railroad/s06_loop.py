"""Scene 6 (52-60 s) THE LOOP: years later. Tom (now with a mustache) is the boss. A nervous new kid walks up,
Tom hands him the shovel and points at the track; the kid looks at the rock pile. The last frame matches the
first frame of scene 1 (kid in Tom's place, Tom in the Boss's place, same camera) so the video loops.

  A (240 f)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402

from mathutils import Quaternion, Vector

import kit
import railyard as RY
import shot
from cast import KID, TOM_OLD
from motion import ramp, smooth, swing_hands, walk, yaw_of
from stickman import Stickman

N = 240
T_END = (N - 1) / 30.0
KID_POS = Vector((-0.35, -0.1, 0))      # = Tom's spot in scene 1
TOM_POS = Vector((0.45, 1.3, 0))        # = the Boss's spot in scene 1
KID_START = Vector((-1.45, -0.75, 0))
S1_TIP = KID_POS + Vector((-0.45, -0.12, 0.0))
S1_DIR = Vector((0.12, -0.02, 1.0)).normalized()
S1_Q = Vector((0, 0, 1)).rotation_difference(S1_DIR) @ Quaternion((0, 0, 1), math.radians(-15))
KID_FEET = {'L': KID_POS + Vector((-0.12, -0.20, 0)), 'R': KID_POS + Vector((0.16, 0.10, 0))}
TOM_FEET = {'L': TOM_POS + Vector((0.12, -0.05, 0)), 'R': TOM_POS + Vector((-0.14, 0.06, 0))}


def _yaw_to(a, b):
    return yaw_of((b.x - a.x, b.y - a.y))


def _hang(P, side, sg, fwd=0.04):
    return P[f'shoulder_{side}'] - P['u'] * 0.56 + P['s'] * sg * 0.06 + P['f'] * fwd


def _along(loc, q, s):
    return loc + (q @ Vector((0, 0, 1))) * s


def build_A(samples):
    sc, M, L = common.yard(samples)
    tom, kid = Stickman(TOM_OLD), Stickman(KID)
    shovel = RY.shovel(M, tom.coll, 'tom_shovel')
    shovel.rotation_mode = 'QUATERNION'
    cam, focus = common.camera(fstop=1.8)
    walk_dir = KID_POS - KID_START
    walk_len = walk_dir.length
    # shovel states: held upright by Tom at his right side -> offered across -> planted, kid leaning on it
    q_hold = Quaternion((0, 0, 1), math.radians(-30)) @ Vector((0, 0, 1)).rotation_difference(
        Vector((0.05, 0.08, 1.0)).normalized())
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        k_end = ramp(t, 4.4, 5.4)      # kid settles into the scene-1 pose
        offer = ramp(t, 2.3, 3.0)      # Tom offers the shovel
        take = ramp(t, 3.1, 3.5)       # kid grabs it
        point = ramp(t, 4.0, 4.6)      # Tom points at the track
        # ---------------- Tom (old) base pose
        tyaw_kid = _yaw_to(TOM_POS, KID_POS) + 25
        tyaw = tyaw_kid + (-32 - tyaw_kid) * point
        nod_talk = math.sin(t * 8.5) * ramp(t, 4.6, 4.8) * (1 - ramp(t, 6.3, 6.6))
        P0t = {'pos': (TOM_POS.x, TOM_POS.y), 'yaw': tyaw, 'lean': -3, 'side_lean': 3 * point,
               'feet': TOM_FEET, 'foot_yaw': {'L': 15, 'R': -8}}
        Bt = tom.pose(P0t)
        # ---------------- the shovel
        hold_tip = TOM_POS - Bt['s'] * 0.3 + Bt['f'] * 0.12
        hold_tip.z = 0.0
        mid = Bt['pel'].lerp(KID_POS + Vector((0, 0, 0.9)), 0.42)
        off_q = Quaternion((0, 0, 1), math.radians(tyaw + 90)) @ Quaternion((0, 1, 0), math.radians(70))
        off_tip = mid - (off_q @ Vector((0, 0, 1))) * 0.75
        if t < 3.5:
            loc = hold_tip.lerp(off_tip, offer)
            q = q_hold.slerp(off_q, offer)
        else:
            u = ramp(t, 3.5, 4.5)
            loc = off_tip.lerp(S1_TIP, u)
            q = off_q.slerp(S1_Q, u)
            loc.z += 0.12 * math.sin(math.pi * u)
        shovel.location = loc
        shovel.rotation_quaternion = q
        shovel.keyframe_insert('location', frame=f)
        shovel.keyframe_insert('rotation_quaternion', frame=f)
        # ---------------- Tom hands
        jab = max(0.0, math.sin((t - T_END) * 4.6)) ** 2 * point * (1 - ramp(t, 6.8, 7.4))
        sh = Bt['shoulder_L']
        target = RY.tp(1.6, -0.2, 0.45)
        point_hand = sh + (target - sh).normalized() * (0.565 + 0.05 * jab)
        hip_hand = Bt['pel'] - Bt['s'] * 0.21 + Bt['f'] * 0.02 + Vector((0, 0, 0.04))
        grip_t = _along(loc, q, 1.25)
        release = ramp(t, 3.45, 3.8)
        hand_R = grip_t.lerp(hip_hand, release)
        hand_L = _hang(Bt, 'L', 1).lerp(point_hand, point)
        Pt = dict(P0t)
        Pt.update({'hands': {'L': hand_L, 'R': hand_R},
                   'elbow_pole': {'L': Vector((0, 0, -1)), 'R': -Bt['s'] * 1.0 + Vector((0, 0, -0.2))},
                   'head': (-8 * point + 6 * (1 - point), -6 * point + 5 * nod_talk - 4 * (1 - point), 3),
                   'gaze': (-0.05, -0.04),
                   'brows': {'tilts': {'L': -6 * point + 4 * (1 - point), 'R': -14 * point + 4 * (1 - point)},
                             'raises': {'L': 0.05 * point, 'R': 0.0}}})
        tom.pose(Pt)
        # ---------------- the kid: walks up nervously, takes the shovel, then stares at the pile
        wu = ramp(t, 0.15, 2.1)
        w = walk(KID_START, walk_dir, walk_len * wu, stride=0.28)
        settle = ramp(t, 2.0, 2.5)
        feet = {s_: w['feet'][s_].lerp(KID_FEET[s_], settle) for s_ in 'LR'}
        feet['L'] = feet['L'] + Vector((0, 0, 0.04 * math.sin(math.pi * ramp(t, 2.0, 2.25))))
        feet['R'] = feet['R'] + Vector((0, 0, 0.04 * math.sin(math.pi * ramp(t, 2.25, 2.5))))
        pos = w['pos'].lerp(KID_POS, settle)
        yaw_walk = yaw_of(walk_dir)
        yaw_face = _yaw_to(KID_POS, TOM_POS) - 40
        kyaw = yaw_walk + (yaw_face - yaw_walk) * ramp(t, 1.8, 2.4)
        kyaw = kyaw + (-58 - kyaw) * k_end
        breath = 0.012 * math.sin((t - T_END) * 2.4)
        bob = w['bob'] * (1 - settle)
        P0k = {'pos': (pos.x, pos.y), 'yaw': kyaw, 'lean': 2 + 2 * k_end, 'pel_off': (0, 0, bob + breath * k_end),
               'feet': feet, 'foot_yaw': {'L': -12 * k_end, 'R': 18 * k_end}}
        Bk = kid.pose(P0k)
        clasp = Bk['pel'] + Bk['f'] * 0.16 + Bk['u'] * 0.12
        hands = swing_hands(Bk, w) if wu < 1 else {'L': clasp + Bk['s'] * 0.03, 'R': clasp - Bk['s'] * 0.03}
        if 1.7 < t < 2.4:
            sw = swing_hands(Bk, w)
            c = ramp(t, 1.7, 2.4)
            hands = {s_: sw[s_].lerp({'L': clasp + Bk['s'] * 0.03, 'R': clasp - Bk['s'] * 0.03}[s_], c)
                     for s_ in 'LR'}
        reach = ramp(t, 2.9, 3.3)
        on_sh = {'R': _along(loc, q, 1.30), 'L': _along(loc, q, 1.10)}
        hands = {s_: hands[s_].lerp(on_sh[s_], reach) for s_ in 'LR'}
        pole_walk = {'L': Bk['s'] * 0.6 - Bk['u'] * 0.6, 'R': -Bk['s'] * 0.6 - Bk['u'] * 0.6}
        pole_s1 = {'R': Vector((0.3, 1.0, -0.6)), 'L': Vector((0.4, -1.0, -0.5))}
        poles = {s_: pole_walk[s_].lerp(pole_s1[s_], reach) for s_ in 'LR'}
        look_tom = 1 - k_end
        blink = 0.9 * max(0.0, 1 - abs(t - 1.2) / 0.08) + 0.9 * max(0.0, 1 - abs(t - 3.9) / 0.08)
        Pk = dict(P0k)
        Pk.update({'hands': hands, 'elbow_pole': poles,
                   'head': (10 * look_tom + 28 * k_end, 8 * look_tom * ramp(t, 1.8, 2.4) + 3 * k_end,
                            -3 * k_end + 4 * math.sin(t * 3) * (1 - k_end) * settle),
                   'gaze': (0.08 * look_tom - 0.15 * k_end, 0.08),
                   'blink': blink,
                   'brows': {'tilt': 22 * (1 - k_end) + 16 * k_end, 'raise': 0.06 * (1 - k_end) + 0.03 * k_end}})
        kid.pose(Pk)
        tom.key(f)
        kid.key(f)
        # ---------------- camera: slow move that ends exactly on scene 1's first frame
        e = smooth(t / T_END)
        a0, a1 = Vector((-0.55, 0.0, 0.98)), Vector((-0.22, 0.15, 0.98))
        kit.aim_camera(cam, a0.lerp(a1, e), 8.2 + (7.25 - 8.2) * e, 25.0, -9.0 + 7.0 * e)
        # focus: the kid's head (the new 'Tom'), like scene 1
        focus.location = Bk['head'] + Vector((0, 0, -0.25))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


SHOTS = {'A': (N, build_A)}

if __name__ == '__main__':
    shot.main(SHOTS, 's06')
