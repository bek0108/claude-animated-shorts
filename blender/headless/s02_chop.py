"""Scene 2 (4-14 s) THE CHOP: September 10, 1945. Dinner guests are coming.

  A (105 f)  Clara points at the flock; Lloyd strolls over to Mike (still with his head), who pecks grain,
             looks up and cocks his head. Lloyd points: that one.
  B (105 f)  The chopping block: Mike stands on it, blinking, clueless, looking around; Lloyd, behind the
             block, holds him with one hand and slowly raises the axe. Slow push-in.
  C (90 f)   The chop: the axe falls, a burst of feathers and wood chips hides the moment (no gore, the head
             is never shown), the axe sticks in the block, and headless Mike leaps off and runs off flapping.
             Lloyd jumps back, hands up.

  python s02_chop.py <A|B|C> still <frame> <out.png> [scale%]
  python s02_chop.py <A|B|C> frames <f1,f2,..> <outdir> [scale%]
  python s02_chop.py <A|B|C> anim <outdir> [scale%]
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'lib'), HERE]

import bpy  # noqa: E402
import bmesh

import common
import farm as FM
import kit
import motion as MO
import shot
from cast import CLARA, HEN_A, HEN_B, LLOYD, MIKE, MIKE_HEAD
from chicken import Chicken, _feather
from kit import bm_box, mat_flat, mesh_obj
from mathutils import Euler, Quaternion, Vector
from stickman import Stickman



BLOCK = FM.BLOCK
TOP = 0.53                     # chopping block top height


# ------------------------------------------------------------------ helpers
def set_visible(bird, vis, frame):
    for ob in list(bird.coll.all_objects):
        ob.hide_render = not vis
        ob.hide_viewport = not vis
        ob.keyframe_insert('hide_render', frame=frame)
        ob.keyframe_insert('hide_viewport', frame=frame)
    for fc in _fcurves(list(bird.coll.all_objects)):
        for kp in fc.keyframe_points:
            kp.interpolation = 'CONSTANT'


def _fcurves(objs):
    for ob in objs:
        ad = ob.animation_data
        if not ad or not ad.action:
            continue
        for fc in _action_fcurves(ad):
            if fc.data_path.startswith('hide'):
                yield fc


def _action_fcurves(ad):
    act = ad.action
    if hasattr(act, 'fcurves') and len(getattr(act, 'fcurves', [])):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, 'layers', []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


def hand_hold(R, side, target):
    return target


SWING_N = Vector((1, 0, 0))     # swing-plane normal (Lloyd faces the camera, -Y)
GRIP = 0.07                     # right hand, from the knob
GRIP_L = 0.26                   # left hand, from the knob
HEAD_AT = 0.76                  # axe head centre along the handle


def blade_dir(d):
    """Leading edge of the blade: perpendicular to the handle, in the swing plane."""
    return SWING_N.cross(d).normalized()


def axe_set(axe, loc, d):
    d = d.normalized()
    axe.location = loc
    axe.rotation_quaternion = kit.look_quat(blade_dir(d), up=d)


def axe_pose(axe, grip, d, fwd=None):
    """Place the axe: right-hand grip point, handle direction d (knob -> head)."""
    d = d.normalized()
    axe_set(axe, grip - d * GRIP, d)


# the axe stuck in the block: edge 4 cm into the top where Mike's neck was
STUCK_D = Vector((0.04, -0.55, -0.83)).normalized()
_EDGE = Vector((BLOCK.x + 0.01, BLOCK.y - 0.03, TOP - 0.04))
_HEAD_C = _EDGE - blade_dir(STUCK_D) * 0.10
STUCK_LOC = _HEAD_C - STUCK_D * HEAD_AT
GRIP_IMPACT = STUCK_LOC + STUCK_D * GRIP
CONTACT = Vector((_EDGE.x, _EDGE.y, TOP))


def lloyd_idle(t):
    return 0.01 * math.sin(t * 2.6)


# ------------------------------------------------------------------ shot A
A_FRAMES = 105
MIKE_A = Vector((0.85, 1.65, 0))


def build_A(samples=48):
    sc, M, L = common.farm(samples)
    lloyd = Stickman(LLOYD)
    clara = Stickman(CLARA)
    mike = Chicken(MIKE_HEAD, 'BIRD_MikeHead')
    hens = [Chicken(HEN_A), Chicken(HEN_B)]
    FM.feed_pan(M, bpy.data.collections['SET'], Vector((-0.9, -1.7, 0)), random.Random(3))
    common.finish()
    cam, focus = common.camera(fstop=2.0, lens=35)

    start = Vector((2.25, 3.2, 0))
    stop = Vector((1.55, 2.4, 0))
    wdir = (stop - start).normalized()
    wlen = (stop - start).length
    clara_pos = Vector((2.4, 3.75, 0))
    for f in range(1, A_FRAMES + 1):
        sc.frame_set(f)
        t = (f - 1) / 30.0
        u = (f - 1) / (A_FRAMES - 1)
        e = MO.smooth(u)
        # ---- Lloyd: walks from Clara toward Mike (f 8-62), stops, leans, points at Mike (f 66-)
        wk = MO.smooth(min(1.0, max(0.0, (f - 8) / 54.0)))
        w = MO.walk(start, wdir, wlen * wk, stride=0.32, lift=0.07)
        moving = 1.0 if 8 < f < 62 else 0.0
        to_mike = MIKE_A - w['pos']
        yaw = MO.yaw_of(wdir) * (1 - MO.ramp(f, 56, 70)) + MO.yaw_of(to_mike) * MO.ramp(f, 56, 70)
        point = MO.ramp(f, 66, 76)
        P = {'pos': (w['pos'].x, w['pos'].y), 'yaw': yaw, 'lean': 3 * moving + 10 * point,
             'pel_off': (0, 0, w['bob'] * moving + lloyd_idle(t)),
             'head': (0, -14 - 10 * point, 0), 'gaze': (0, -0.12),
             'blink': common.blink_at(t, [0.9, 2.6]),
             'brows': {'tilt': -4 + 2 * point, 'raise': 0.02},
             'feet': w['feet'] if f > 8 else None}
        if P['feet'] is None:
            del P['feet']
        R0 = lloyd.pose(P)
        if moving:
            hands = MO.swing_hands(R0, w, amp=0.18)
        else:
            hands = {'L': R0['shoulder_L'] - R0['u'] * 0.55 + R0['s'] * 0.06 + R0['f'] * 0.03,
                     'R': R0['shoulder_R'] - R0['u'] * 0.55 - R0['s'] * 0.06 + R0['f'] * 0.03}
        tgt = Vector((MIKE_A.x, MIKE_A.y, 0.5))
        pt = R0['shoulder_R'] + (tgt - R0['shoulder_R']).normalized() * 0.58
        hands['R'] = hands['R'].lerp(pt, point)
        hands['L'] = hands['L'].lerp(R0['pel'] + R0['s'] * 0.2 + R0['f'] * 0.03 + R0['u'] * 0.05, point)
        P['hands'] = hands
        P['elbow_pole'] = {'L': R0['s'] * 1.0 - R0['f'] * 0.3, 'R': -R0['s'] * 0.6 - R0['u'] * 0.6}
        lloyd.pose(P)
        lloyd.key(f)
        # ---- Clara: by the coop, points at the flock first (f 1-40), then hands on hips, nods
        cyaw = MO.yaw_of(MIKE_A - clara_pos) + 10
        cp = {'pos': (clara_pos.x, clara_pos.y), 'yaw': cyaw, 'lean': 2,
              'pel_off': (0, 0, 0.008 * math.sin(t * 2.2 + 1)),
              'head': (-8 + 6 * math.sin(t * 1.4), -10 + 4 * math.sin(t * 3.0) * MO.ramp(f, 40, 70), 4),
              'blink': common.blink_at(t, [1.4, 3.1]),
              'brows': {'tilt': -6, 'raise': 0.03}}
        C0 = clara.pose(cp)
        cpoint = 1 - MO.ramp(f, 38, 50)
        pt = C0['shoulder_R'] + ((Vector((MIKE_A.x, MIKE_A.y, 0.3)) - C0['shoulder_R']).normalized() * 0.55)
        hipR = C0['pel'] - C0['s'] * 0.2 + C0['f'] * 0.03 + C0['u'] * 0.08
        hipL = C0['pel'] + C0['s'] * 0.2 + C0['f'] * 0.03 + C0['u'] * 0.08
        cp['hands'] = {'R': hipR.lerp(pt, cpoint), 'L': hipL}
        cp['elbow_pole'] = {'L': C0['s'] * 1.0, 'R': -C0['s'] * (1 - cpoint) - C0['u'] * 0.6 * cpoint}
        clara.pose(cp)
        clara.key(f)
        # ---- Mike: pecks, looks up when Lloyd arrives, cocks his head at him (still has a head)
        pk = max(0.0, math.sin(t * 6.0)) ** 3 * (1 - MO.ramp(f, 50, 60))
        look = MO.ramp(f, 58, 70)
        myaw = 35 + 4 * math.sin(t * 0.8)
        mike.pose({'pos': (MIKE_A.x + 0.03 * math.sin(t * 0.7), MIKE_A.y), 'yaw': myaw,
                   'pitch': -28 * pk + 6 * look, 'neck': 34 * pk - 6 * look,
                   'head_turn': 30 * look + 8 * math.sin(t * 5) * look * (1 - MO.ramp(f, 80, 90)),
                   'tail': 3 * pk, 'blink': common.blink_at(t, [1.0, 2.7, 3.3])})
        mike.key(f)
        _hens(hens, t, f)
        common.spin_windmill(f)
        # ---- camera: follows Lloyd's walk with a slow push
        mid = ((start.lerp(stop, u) + MIKE_A) / 2).lerp(clara_pos, 0.2)
        tgt = Vector((mid.x + 0.0025 * f, mid.y - 0.55, 0.45))
        kit.aim_camera(cam, tgt, common.push_dist(f, 5.5, 5.2, 4.7, A_FRAMES, tau=14), 25.0, 6.0 - 7.0 * u)
        focus.location = Vector((w['pos'].x, w['pos'].y, 1.6)).lerp(Vector((MIKE_A.x, MIKE_A.y, 0.6)),
                                                                     MO.ramp(f, 62, 80))
        common.key_cam(cam, focus, f)
    return sc


def _hens(hens, t, f):
    for i, (hen, base, yaw0) in enumerate(((hens[0], Vector((1.05, 3.55, 0)), 125),
                                            (hens[1], Vector((-1.75, 3.65, 0)), -140))):
        pk = max(0.0, math.sin(t * (5.2 + i) + i * 1.7)) ** 3
        hp = base + Vector((0.06 * math.sin(t * 0.9 + i), 0.02 * math.sin(t * 0.7 + i), 0))
        hen.pose({'pos': (hp.x, hp.y), 'yaw': yaw0 + 12 * math.sin(t * 0.8 + i), 'pitch': -30 * pk,
                  'neck': 35 * pk, 'tail': 4 * pk, 'blink': common.blink_at(t, [1.1 + i, 2.9])})
        hen.key(f)


# ------------------------------------------------------------------ shots B + C: at the block
B_FRAMES = 105
C_FRAMES = 90
LLOYD_B = BLOCK + Vector((0.12, 0.62, 0))
MIKE_B = BLOCK + Vector((0.02, -0.04, 0))
MIKE_YAW = 62                  # Mike on the block faces camera-left
IMPACT = 17                    # shot C impact frame


def block_rig(samples, with_headless=False):
    sc, M, L = common.farm(samples)
    lloyd = Stickman(LLOYD)
    mike = Chicken(MIKE_HEAD, 'BIRD_MikeHead')
    mike2 = Chicken(MIKE, 'BIRD_Mike') if with_headless else None
    hens = [Chicken(HEN_A), Chicken(HEN_B)]
    axe = FM.axe(M, lloyd.coll, 'lloyd_axe')
    # foreground depth: a pail and a feed sack, soft in the lower third
    SET = bpy.data.collections['SET']
    FM.pail(M, SET, BLOCK + Vector((-0.55, -1.3, 0)))
    FM.feed_sack(M, SET, BLOCK + Vector((0.62, -1.15, 0)), 0.5)
    return sc, M, L, lloyd, mike, mike2, hens, axe


def lloyd_at_block(lloyd, t, raise_, hold, brows, extra=None):
    """Lloyd behind the block, left hand on Mike's back, right hand lifting the axe. raise_ 0..1."""
    yaw = -8
    P = {'pos': (LLOYD_B.x, LLOYD_B.y), 'yaw': yaw, 'lean': 8 - 6 * raise_, 'side_lean': -3 * raise_,
         'pel_off': (0, 0, lloyd_idle(t)), 'twist': -8 * raise_,
         'head': (6, -22 + 6 * raise_, 0), 'gaze': (0.05, -0.15),
         'blink': common.blink_at(t, [0.7, 2.4]), 'brows': brows,
         'feet': {'L': LLOYD_B + Vector((0.17, 0.02, 0)), 'R': LLOYD_B + Vector((-0.17, 0.08, 0))},
         'foot_yaw': {'L': 12, 'R': -12}}
    if extra:
        P.update(extra)
    R0 = lloyd.pose(P)
    return P, R0


def raised_grip(R0, raise_):
    """Right hand from hanging at the side to high over the right shoulder."""
    low = R0['shoulder_R'] - R0['u'] * 0.55 - R0['s'] * 0.08 + R0['f'] * 0.05
    high = R0['shoulder_R'] + R0['u'] * 0.36 - R0['s'] * 0.20 - R0['f'] * 0.04
    mid = R0['shoulder_R'] - R0['s'] * 0.30 + R0['f'] * 0.15
    if raise_ < 0.5:
        return low.lerp(mid, MO.smooth(raise_ * 2))
    return mid.lerp(high, MO.smooth(raise_ * 2 - 1))


def axe_dir_raised(R0, raise_):
    down = -R0['u'] * 1.0 + R0['f'] * 0.12
    up = R0['u'] * 0.8 - R0['f'] * 0.3 - R0['s'] * 0.55
    return down.lerp(up, MO.smooth(raise_)).normalized()


def build_B(samples=48):
    sc, M, L, lloyd, mike, _, hens, axe = block_rig(samples)
    common.finish()
    cam, focus = common.camera(fstop=1.9, lens=35)
    for f in range(1, B_FRAMES + 1):
        sc.frame_set(f)
        t = (f - 1) / 30.0
        u = (f - 1) / (B_FRAMES - 1)
        e = MO.smooth(u)
        raise_ = MO.smooth(MO.ramp(f, 20, 92))
        # Mike: clueless, looks around, blinks, glances at camera
        look = math.sin(t * 1.9) * 40 * (1 - MO.ramp(f, 60, 72)) - 35 * MO.ramp(f, 60, 72)
        tilt = 10 * math.sin(t * 2.7)
        mp = mike.pose({'pos': (MIKE_B.x, MIKE_B.y), 'z0': TOP, 'yaw': MIKE_YAW, 'pitch': 4,
                        'neck': -4 + 3 * math.sin(t * 3.1), 'head_turn': look, 'roll': 0,
                        'blink': common.blink_at(t, [0.6, 1.9, 2.75, 3.2]), 'tail': 2 * math.sin(t * 2),
                        'feet': {'L': MIKE_B + Vector((0.04, 0.05, TOP)), 'R': MIKE_B + Vector((-0.05, -0.04, TOP))}})
        mike.key(f)
        brows = {'tilts': {'L': -14 - 6 * raise_, 'R': -10 - 6 * raise_}, 'raise': -0.01}
        P, R0 = lloyd_at_block(lloyd, t, raise_, 1.0, brows)
        hand_L = mp['body'] + Vector((0, 0.02, 0.15)) - R0['f'] * 0.02
        grip = raised_grip(R0, raise_)
        P['hands'] = {'L': hand_L, 'R': grip}
        P['elbow_pole'] = {'L': R0['s'] * 0.8 - R0['u'] * 0.4, 'R': -R0['s'] * 1.0 - R0['f'] * 0.3}
        R = lloyd.pose(P)
        lloyd.key(f)
        axe_pose(axe, R['hand_R'], axe_dir_raised(R, raise_), R['f'] * -1 + R['u'] * 0.0)
        axe.keyframe_insert('location', frame=f)
        axe.keyframe_insert('rotation_quaternion', frame=f)
        _hens(hens, t, f)
        common.spin_windmill(f)
        tgt = BLOCK + Vector((0.05, 0.15, 0.95 + 0.1 * e))
        kit.aim_camera(cam, tgt, common.push_dist(f, 4.7, 4.5, 3.95, B_FRAMES, tau=14), 25.0, -12 + 4 * e)
        focus.location = mp['body'] + Vector((0, 0, 0.12))
        common.key_cam(cam, focus, f)
    return sc


def feather_lib(M, coll, n, seed):
    """Loose white laced feathers (one object each) for the burst."""
    rng = random.Random(seed)
    mat = bpy.data.materials.get('Mike_feather') or mat_flat('loose_feather', '#f6f3ea')
    obs = []
    for i in range(n):
        bm = bmesh.new()
        L = rng.uniform(0.07, 0.12)
        _feather(bm, (0, -L / 2, 0), (0, 0, 0.015), (0, L / 2, 0.005), rng.uniform(0.016, 0.026), 0.004,
                 (1, 0, 0), n=8)
        ob = mesh_obj(f'burst_feather_{i:02d}', bm, coll, mat, smooth=True)
        ob.rotation_mode = 'XYZ'
        obs.append(ob)
    return obs


def chip_lib(M, coll, n, seed):
    rng = random.Random(seed)
    obs = []
    for i in range(n):
        bm = bmesh.new()
        bm_box(bm, (0, 0, 0), (rng.uniform(0.03, 0.07), rng.uniform(0.015, 0.03), 0.01))
        ob = mesh_obj(f'burst_chip_{i:02d}', bm, coll, M.chip)
        ob.rotation_mode = 'XYZ'
        obs.append(ob)
    return obs


def build_C(samples=48):
    sc, M, L, lloyd, mike, mike2, hens, axe = block_rig(samples, with_headless=True)
    feathers = feather_lib(M, lloyd.coll, 44, 11)
    chips = chip_lib(M, lloyd.coll, 22, 12)
    common.finish()
    cam, focus = common.camera(fstop=2.2, lens=35)
    rng = random.Random(21)
    origin = BLOCK + Vector((0.02, -0.04, TOP + 0.55))
    fdat = []
    for ob in feathers:
        a = rng.uniform(0, math.tau)
        sp = rng.uniform(0.6, 2.2)
        fdat.append((Vector((math.cos(a) * sp, math.sin(a) * sp * 0.8, rng.uniform(0.8, 2.6))),
                     Vector((rng.uniform(-9, 9), rng.uniform(-9, 9), rng.uniform(-6, 6))),
                     rng.uniform(0.18, 0.32), rng.uniform(0.25, 0.45), origin + Vector((rng.uniform(-0.12, 0.12),
                                                                                         rng.uniform(-0.12, 0.12),
                                                                                         rng.uniform(-0.14, 0.1)))))
    cdat = []
    for ob in chips:
        a = rng.uniform(0, math.tau)
        sp = rng.uniform(0.8, 2.0)
        cdat.append((Vector((math.cos(a) * sp, math.sin(a) * sp, rng.uniform(1.2, 2.6))),
                     Vector((rng.uniform(-18, 18), rng.uniform(-18, 18), rng.uniform(-18, 18))),
                     BLOCK + Vector((rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), TOP + 0.02))))
    # Mike after the chop: jump off the block, then a frantic run to the right
    land = BLOCK + Vector((0.5, 0.62, 0))
    run_dir = Vector((0.45, 1.0, 0)).normalized()
    for f in range(1, C_FRAMES + 1):
        sc.frame_set(f)
        t = (f - 1) / 30.0
        u = (f - 1) / (C_FRAMES - 1)
        # ---------------- the strike in five phases
        #   wind-up 1-9 (creep higher, left hand joins the handle), blow 9-IMPACT,
        #   hold IMPACT..IMPACT+1 (hands still on the handle), rebound (lets go, jumps back), settle
        HOLD_END = IMPACT + 2
        swing = MO.smooth(MO.ramp(f, 9, IMPACT)) ** 1.6
        creep = 0.06 * MO.smooth(MO.ramp(f, 1, 9))
        after = f >= HOLD_END
        recoil = MO.ramp(f, HOLD_END, HOLD_END + 10)
        brows = {'tilts': {'L': -20 + 46 * recoil, 'R': -16 + 46 * recoil}, 'raise': 0.07 * recoil}
        extra = None
        if after:
            back = MO.smooth(recoil)
            extra = {'pos': (LLOYD_B.x + 0.05 * back, LLOYD_B.y + 0.28 * back), 'lean': -10 * back,
                     'head': (35 * MO.ramp(f, IMPACT + 14, IMPACT + 30), -18 + 12 * back, 0),
                     'feet': {'L': LLOYD_B + Vector((0.17, 0.02 + 0.3 * MO.ramp(f, HOLD_END, HOLD_END + 7), 0)),
                              'R': LLOYD_B + Vector((-0.17, 0.08 + 0.3 * MO.ramp(f, HOLD_END + 3, HOLD_END + 10), 0))}}
        elif f >= 9:
            extra = {'lean': 8 + 10 * swing, 'head': (4, -26 - 10 * swing, 0)}
        P, R0 = lloyd_at_block(lloyd, t, 1.0 - swing if not after else 0.0, 1.0, brows, extra)
        if not after:
            # handle: raised (with a slow creep) -> stuck pose
            d_up = axe_dir_raised(R0, 1.0)
            g_up = raised_grip(R0, 1.0) + R0['u'] * creep
            if f >= IMPACT:
                d, grip = STUCK_D, GRIP_IMPACT
            else:
                d = d_up.lerp(STUCK_D, swing).normalized()
                # arc: the hands travel forward over the top, not straight through the hat
                grip = g_up.lerp(GRIP_IMPACT, swing) + R0['f'] * 0.18 * math.sin(math.pi * swing)
            loc = grip - d * GRIP
            hold_mike = 1 - MO.smooth(MO.ramp(f, 2, 8))
            on_mike = Vector((MIKE_B.x, MIKE_B.y, TOP + 0.55)) + Vector((0.02, 0.1, 0.12))
            hand_L = on_mike.lerp(loc + d * GRIP_L, 1 - hold_mike)
            P['hands'] = {'L': hand_L, 'R': grip}
            P['elbow_pole'] = {'L': R0['s'] * 0.8 - R0['u'] * 0.4, 'R': -R0['s'] * 1.0 - R0['f'] * 0.3}
            lloyd.pose(P)
            if f >= IMPACT:
                axe_set(axe, STUCK_LOC, STUCK_D)
            else:
                axe_set(axe, loc, d)
        else:
            # rebound: both hands fly up in shock, then settle at chest height
            up = MO.smooth(recoil)
            settle = MO.ramp(f, IMPACT + 30, IMPACT + 50)
            hL = R0['shoulder_L'] + R0['u'] * (0.25 - 0.3 * settle) + R0['s'] * 0.18 + R0['f'] * 0.2
            hR = R0['shoulder_R'] + R0['u'] * (0.25 - 0.3 * settle) - R0['s'] * 0.18 + R0['f'] * 0.2
            from_axe = {'L': STUCK_LOC + STUCK_D * GRIP_L, 'R': GRIP_IMPACT}
            P['hands'] = {'L': from_axe['L'].lerp(hL, up), 'R': from_axe['R'].lerp(hR, up)}
            P['elbow_pole'] = {'L': R0['s'] * 1.0 - R0['u'] * 0.5, 'R': -R0['s'] * 1.0 - R0['u'] * 0.5}
            lloyd.pose(P)
            # axe stays stuck in the block; the handle wobbles from the blow
            k = f - HOLD_END
            wob = 5 * math.exp(-k / 6) * math.sin(k * 1.9)
            q = Quaternion(SWING_N, math.radians(wob))
            axe.rotation_quaternion = q @ kit.look_quat(blade_dir(STUCK_D), up=STUCK_D)
            axe.location = _HEAD_C + q @ (STUCK_LOC - _HEAD_C)
        lloyd.key(f)
        axe.keyframe_insert('location', frame=f)
        axe.keyframe_insert('rotation_quaternion', frame=f)
        # ---------------- Mike before (with head) / after (headless): swap hidden by the burst
        if f < IMPACT:
            mike.pose({'pos': (MIKE_B.x, MIKE_B.y), 'z0': TOP, 'yaw': MIKE_YAW, 'pitch': 4, 'neck': -4,
                       'head_turn': -35, 'blink': 0.0,
                       'feet': {'L': MIKE_B + Vector((0.04, 0.05, TOP)), 'R': MIKE_B + Vector((-0.05, -0.04, TOP))}})
            mike.key(f)
            mike2.pose({'pos': (MIKE_B.x, MIKE_B.y), 'z0': TOP, 'yaw': MIKE_YAW})
            mike2.key(f)
        else:
            k = f - IMPACT
            mike.key(f)
            jump = MO.ramp(f, IMPACT + 6, IMPACT + 16)
            if f < IMPACT + 16:
                hop = math.sin(math.pi * jump)
                pos = MIKE_B.lerp(land, MO.smooth(jump))
                z0 = TOP * (1 - MO.smooth(jump)) + 0.45 * hop
                crouch = 0.05 * (1 - MO.ramp(f, IMPACT + 2, IMPACT + 6)) * (f < IMPACT + 6)
                flap = 0.5 + 0.5 * math.sin(k * 1.6)
                mike2.pose({'pos': (pos.x, pos.y), 'z0': z0, 'yaw': MO.yaw_of(land - MIKE_B) * jump + MIKE_YAW * (1 - jump),
                            'pitch': 10 + 10 * hop, 'wing': flap * (0.4 + 0.6 * MO.ramp(f, IMPACT, IMPACT + 4)),
                            'neck': 10 * math.sin(k * 1.3), 'crouch': crouch, 'tail': 8,
                            'feet': {'L': pos + Vector((0.04, 0.03, z0 + 0.04 * hop)),
                                     'R': pos + Vector((-0.04, -0.03, z0 + 0.04 * hop))}})
            else:
                dist = 0.32 * (f - IMPACT - 16) / 10 * min(1.0, (f - IMPACT - 16) / 6 + 0.3)
                wobble = Vector((0, 0.12 * math.sin(dist * 3.2), 0))
                w = MO.walk(land, run_dir, dist, stride=0.12, lift=0.06, hip_w=0.06)
                ph = dist / 0.24 * math.tau
                mike2.pose({'pos': (w['pos'].x + wobble.x, w['pos'].y + wobble.y), 'yaw': MO.yaw_of(run_dir) + 25 * math.sin(dist * 3.2),
                            'pitch': 12, 'bob': 0.02 * abs(math.sin(ph)),
                            'feet': {s: p + wobble for s, p in w['feet'].items()},
                            'wing': 0.55 + 0.45 * math.sin(f * 1.7), 'neck': 14 * math.sin(ph * 2),
                            'tail': 6, 'roll': 6 * math.sin(ph)})
            mike2.key(f)
        if f in (1, IMPACT):
            set_visible(mike, f < IMPACT, f)
            set_visible(mike2, f >= IMPACT, f)
        # ---------------- burst: feathers drift, chips fly and land
        tt = max(0.0, (f - IMPACT + 1.5) / 30.0)
        for ob, (v, spin, tau, vterm, p0) in zip(feathers, fdat):
            if f < IMPACT:
                ob.location = p0
                ob.scale = (0, 0, 0)
            else:
                ex = 1 - math.exp(-tt / tau)
                p = p0 + Vector((v.x, v.y, 0)) * tau * ex
                z = p0.z + v.z * tau * ex - vterm * (tt - tau * ex)
                if z < 0.006:
                    z = 0.006
                    p = ob.location.copy()
                ob.location = Vector((p.x, p.y, z))
                landed = z <= 0.006
                ob.rotation_euler = (0.0, 0.0, spin.z * 0.05) if landed else (spin.x * tt * 0.6, spin.y * tt * 0.6,
                                                                               spin.z * tt)
                ob.scale = (1, 1, 1)
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('rotation_euler', frame=f)
            ob.keyframe_insert('scale', frame=f)
        for ob, (v, spin, p0) in zip(chips, cdat):
            if f < IMPACT:
                ob.location = p0
                ob.scale = (0, 0, 0)
            else:
                z = p0.z + v.z * tt - 4.9 * tt * tt
                xy = Vector((p0.x, p0.y)) + Vector((v.x, v.y)) * tt
                if z < 0.006:
                    t_land = (v.z + math.sqrt(v.z * v.z + 2 * 9.8 * (p0.z - 0.006))) / 9.8
                    xy = Vector((p0.x, p0.y)) + Vector((v.x, v.y)) * t_land
                    z = 0.006
                    ob.rotation_euler = (0, 0, spin.z * t_land)
                else:
                    ob.rotation_euler = spin * tt
                ob.location = (xy.x, xy.y, z)
                ob.scale = (1, 1, 1)
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('rotation_euler', frame=f)
            ob.keyframe_insert('scale', frame=f)
        _hens(hens, t, f)
        common.spin_windmill(f)
        # ---------------- camera: hold on the raised axe, impact flip-shake, pan right after Mike
        lin = (f - 1) / (C_FRAMES - 1)
        e = 0.75 * MO.smooth(MO.ramp(f, IMPACT + 8, C_FRAMES)) + 0.25 * lin
        tgt = BLOCK + Vector((0.05 + 0.5 * e, 0.1 + 0.8 * e, 0.95 - 0.35 * e))
        kick = {IMPACT: 0.012, IMPACT + 1: -0.012}.get(f, 0.0)
        kit.aim_camera(cam, tgt + Vector((kick, 0, kick * 0.6)),
                       4.15 + 0.15 * e - 0.15 * MO.ramp(f, 1, IMPACT) - 0.004 * f,
                       25.0, -8 + 10 * e)
        face = lloyd.head.location.copy()
        mb = mike2.body.location
        if f < 9:
            fp = BLOCK + Vector((0, 0, TOP + 0.5))
        elif f < IMPACT + 6:
            fp = CONTACT
        else:
            fp = CONTACT.lerp(face, MO.smooth(MO.ramp(f, IMPACT + 6, IMPACT + 13)))
            fp = fp.lerp(Vector((mb.x, mb.y, mb.z)), MO.smooth(MO.ramp(f, IMPACT + 24, IMPACT + 34)))
        focus.location = fp
        common.key_cam(cam, focus, f)
    return sc


SHOTS = {'A': (A_FRAMES, build_A), 'B': (B_FRAMES, build_B), 'C': (C_FRAMES, build_C)}

if __name__ == '__main__':
    shot.main(SHOTS, 's02')
