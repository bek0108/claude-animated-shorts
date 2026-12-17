"""Scene 1 (0-4 s) HOOK: Fruita, Colorado, 1945. Mike, already headless, struts across the farmyard as if
nothing happened, stops, puffs up and flaps. Behind him Lloyd stands frozen by the chopping block, the axe
dangling from his hand, jaw-dropped (eyes wide, brows up), and staggers half a step back.

  python s01_hook.py A still <frame> <out.png> [scale%]
  python s01_hook.py A frames <f1,f2,..> <outdir> [scale%]
  python s01_hook.py A anim <outdir> [scale%]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'lib'), HERE]

import bpy  # noqa: E402
import common
import farm as FM
import kit
import motion as MO
import shot
from cast import HEN_A, HEN_B, LLOYD, MIKE
from chicken import Chicken
from mathutils import Quaternion, Vector
from stickman import Stickman

FRAMES = 120  # 4 s @ 30 fps

MIKE_A = Vector((1.05, 0.05, 0))
MIKE_DIR = Vector((-0.72, -0.69, 0)).normalized()
WALK_END = 66              # Mike stops here
STRIDE = 0.085
LLOYD_POS = Vector((-0.45, 1.75, 0))


def build_A(samples=48):
    sc, M, L = common.farm(samples)
    lloyd = Stickman(LLOYD)
    mike = Chicken(MIKE)
    hens = [Chicken(HEN_A), Chicken(HEN_B)]
    axe = FM.axe(M, lloyd.coll, 'lloyd_axe')
    import random
    FM.feed_pan(M, bpy.data.collections['SET'], Vector((-0.8, -2.0, 0)), random.Random(3))
    FM.weeds(M, bpy.data.collections['SET'], [Vector(v) for v in ((0.75, -1.65, 0), (-1.45, -1.0, 0), (1.25, -0.5, 0),
                                                 (-1.7, -0.1, 0), (0.95, 0.9, 0))],
             random.Random(4))
    common.finish()
    cam, focus = common.camera(fstop=1.8, lens=35)

    walk_len = 1.8
    for f in range(1, FRAMES + 1):
        sc.frame_set(f)
        t = (f - 1) / 30.0
        u = (f - 1) / (FRAMES - 1)
        e = MO.smooth(u)
        # ---------------- Mike: strut (eased in/out), then stop, puff up, flap twice
        dist = walk_len * MO.smooth(min(1.0, (f - 1) / (WALK_END - 1)) ** 0.85)
        w = MO.walk(MIKE_A, MIKE_DIR, dist, stride=STRIDE, lift=0.045, hip_w=0.055)
        phase = dist / (2 * STRIDE) * math.tau
        moving = 1.0 - MO.ramp(f, WALK_END - 8, WALK_END + 2)
        # the chicken head-bob, done by the neck: pumps forward, then snaps back, once per step
        pump = (12 * math.sin(phase * 2 - 0.6)) * moving
        puff = MO.ramp(f, WALK_END, WALK_END + 12) * (1 - MO.ramp(f, 112, 120) * 0.4)
        flap = 0.0
        for c in (80.0, 98.0):
            flap = max(flap, math.sin(math.pi * min(1.0, max(0.0, (f - c) / 12.0))))
        stretch = puff * (0.75 + 0.25 * math.sin(t * 9.0))
        P = mike.pose({'pos': (w['pos'].x, w['pos'].y), 'yaw': MO.yaw_of(MIKE_DIR) + 6 * math.sin(phase) * moving,
                       'pitch': 4 * moving + 16 * puff, 'bob': 0.012 * abs(math.sin(phase)) * moving + 0.03 * puff,
                       'feet': w['feet'], 'neck': pump - 6 * puff, 'neck_up': stretch, 'wing': 0.95 * flap,
                       'tail': 6 * puff + 4 * flap, 'roll': 3 * math.sin(phase) * moving})
        mike.key(f)
        # ---------------- Lloyd: frozen, follows Mike with his head, staggers half a step back
        back = MO.ramp(f, 22, 40)
        jolt = math.sin(math.pi * MO.ramp(f, 20, 34)) * 4
        look = Vector((P['body'].x, P['body'].y, 0)) - LLOYD_POS
        look_yaw = MO.yaw_of(look)
        body_yaw = -18 + 0.35 * (look_yaw + 18)
        lp = LLOYD_POS + Vector((0.04, 0.10, 0)) * back
        lean = -2 - 7 * back - jolt
        breath = 0.01 * math.sin(t * 2.6)
        # left hand creeps up to scratch under the hat brim near the end
        scratch = MO.ramp(f, 76, 96)
        sl = Vector((math.cos(math.radians(body_yaw)), math.sin(math.radians(body_yaw)), 0))
        fl = Vector((math.sin(math.radians(body_yaw)), -math.cos(math.radians(body_yaw)), 0))
        Lp = {'pos': (lp.x, lp.y), 'yaw': body_yaw, 'lean': lean, 'pel_off': (0, 0, breath),
              'head': (look_yaw - body_yaw, -10 + 5 * back, -4 + 3 * math.sin(t * 1.3)),
              'gaze': (0.0, -0.1),
              'blink': common.blink_at(t, [0.35, 3.3]),
              'brows': {'tilt': 18 + 6 * back, 'raise': 0.03 + 0.05 * back},
              'feet': {'L': LLOYD_POS + sl * 0.13 + fl * 0.02,
                       'R': LLOYD_POS - sl * 0.12 + Vector((0.08, 0.22, 0)) * MO.ramp(f, 24, 34) - fl * 0.04},
              'foot_yaw': {'L': 10, 'R': -14}}
        R0 = lloyd.pose(Lp)
        # right hand: axe dangling at his side, swaying a little after the stagger
        sway = 0.04 * math.sin(math.pi * MO.ramp(f, 24, 60)) * (1 - MO.ramp(f, 60, 90))
        hand_R = R0['shoulder_R'] - R0['u'] * 0.56 - R0['s'] * 0.06 + R0['f'] * (0.06 + sway)
        head_c = R0['head']
        scratch_pt = head_c + R0['s'] * 0.20 + R0['u'] * 0.12 - R0['f'] * 0.07
        rest_L = R0['shoulder_L'] - R0['u'] * 0.56 + R0['s'] * 0.07 + R0['f'] * 0.03
        wig = 0.015 * math.sin(t * 22) * MO.ramp(f, 92, 98)
        hand_L = rest_L.lerp(scratch_pt + R0['f'] * wig, MO.smooth(scratch))
        Lp['hands'] = {'R': hand_R, 'L': hand_L}
        Lp['elbow_pole'] = {'L': R0['s'] * 1.0 - R0['u'] * (0.3 - 0.9 * scratch), 'R': -R0['f'] - R0['s'] * 0.4}
        R = lloyd.pose(Lp)
        lloyd.key(f)
        d = (Vector((0, 0, -1)) + R['f'] * (0.12 + sway * 2)).normalized()
        axe.location = R['hand_R'] - d * 0.05
        axe.rotation_quaternion = kit.look_quat(R['f'] - d * R['f'].dot(d), up=d)
        axe.keyframe_insert('location', frame=f)
        axe.keyframe_insert('rotation_quaternion', frame=f)
        # ---------------- hens pecking by the coop
        for i, (hen, base, yaw0) in enumerate(((hens[0], Vector((1.05, 3.55, 0)), 125),
                                                (hens[1], Vector((-1.75, 3.65, 0)), -140))):
            pk = max(0.0, math.sin(t * (5.2 + i) + i * 1.7)) ** 3
            step = 0.06 * math.sin(t * 0.9 + i)
            hp = base + Vector((step, 0.02 * math.sin(t * 0.7 + i), 0))
            hen.pose({'pos': (hp.x, hp.y), 'yaw': yaw0 + 12 * math.sin(t * 0.8 + i), 'pitch': -30 * pk,
                      'neck': 35 * pk, 'tail': 4 * pk, 'blink': common.blink_at(t, [1.1 + i, 2.9])})
            hen.key(f)
        common.spin_windmill(f)
        # ---------------- camera: 3/4 view 25 deg down, slow push-in drifting left with Mike
        tgt = Vector((0.12 - 0.25 * e, -0.5 - 0.2 * e, 0.42))
        kit.aim_camera(cam, tgt, common.push_dist(f, 5.0, 4.45, 3.8, FRAMES), 25.0, 4.0 - 4.0 * e)
        focus.location = P['body'] + Vector((0, 0, 0.08))
        common.key_cam(cam, focus, f)
    return sc


SHOTS = {'A': (FRAMES, build_A)}

if __name__ == '__main__':
    shot.main(SHOTS, 's01')
