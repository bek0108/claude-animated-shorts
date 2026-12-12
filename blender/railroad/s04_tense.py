"""Scene 4 (24-44 s) THE TENSE MOMENT.
  A (120 f): July heat. Heat lines rise off the glowing rails, the rails push sideways, ties hold. Tom sweats.
  B ( 90 f): Tom shades his eyes: a train is coming in the distance.
  C (120 f): cutaway under the track: the sharp rocks lock together and glow as they grip.
  D ( 60 f): a storm hits the yard; Tom holds his hat in the rain.
  E ( 90 f): cutaway in the rain: water trickles down between the rocks and soaks into the ground.
  F (120 f): the train thunders past safely behind Tom; Tom exhales.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402

import bmesh
import bpy
from mathutils import Quaternion, Vector

import diorama
import fx
import kit
import railyard as RY
import shot
import train as TR
from cast import TOM
from motion import ramp, smooth
from stickman import Stickman

TOM_T = 2.0        # Tom stands by the track, at track position t, on the near side
TOM_OFF = -2.0


def tom_spot():
    p = RY.tp(TOM_T, TOM_OFF)
    return Vector((p.x, p.y, 0))


def _hang(P, side, sg, fwd=0.04):
    return P[f'shoulder_{side}'] - P['u'] * 0.56 + P['s'] * sg * 0.06 + P['f'] * fwd


def _feet(pos, yaw):
    a = math.radians(yaw)
    s = Vector((math.cos(a), math.sin(a), 0))
    f = Vector((math.sin(a), -math.cos(a), 0))
    return {'L': pos + s * 0.11 + f * 0.03, 'R': pos - s * 0.11 - f * 0.04}


def hot_rails(M, f, u):
    """Warm the rail steel toward a dull orange glow."""
    for m in (M.rail, M.steel):
        b = kit._bsdf(m)
        b.inputs['Emission Color'].default_value = kit.srgb('#ff6a2a')
        b.inputs['Emission Strength'].default_value = 0.9 * u
        b.inputs['Emission Strength'].keyframe_insert('default_value', frame=f)


def summer_yard(samples):
    sc, M, L = common.yard(samples, season=1.0)
    common.summer_light(L, 1.0)
    return sc, M, L


# ------------------------------------------------------------------ A: heat
def build_A(samples):
    N = 120
    sc, M, L = summer_yard(samples)
    tom = Stickman(TOM)
    rails = bpy.data.objects['rails']
    bend = fx.rail_bend(rails, 0.0, 7.5)
    bases = []
    rng = random.Random(4)
    for k in range(34):
        t = rng.uniform(-3.5, 9.0)
        sg = rng.choice((-1, 1))
        bases.append(RY.tp(t, sg * (RY.GAUGE / 2 + 0.036), RY.RAIL_BASE + 0.19))
    heat = fx.HeatLines(bases, seed=5, height=0.75)
    cam, focus = common.camera(fstop=2.0)
    pos = tom_spot()
    yaw = -25
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        u = ramp(t, 0.0, 2.0)
        hot_rails(M, f, 0.35 + 0.65 * u)
        heat.key(f, t, 0.6 + 0.4 * u)
        # the rails strain sideways in little shudders (the ties do not move)
        push = 0.12 * ramp(t, 0.6, 3.2) * (1 + 0.25 * math.sin(t * 23) * ramp(t, 1.0, 1.4))
        bend(f, push)
        # Tom: hot, sweating, fanning his face with his hat brim hand, looking at the rails
        fan = math.sin(t * 9.0)
        P0 = {'pos': (pos.x, pos.y), 'yaw': yaw, 'lean': 6, 'feet': _feet(pos, yaw)}
        base = tom.pose(P0)
        fan_c = base['head'] + base['f'] * 0.26 - base['s'] * 0.20 - base['u'] * 0.05
        hands = {'L': _hang(base, 'L', 1) + base['f'] * 0.05,
                 'R': fan_c + base['s'] * 0.05 * fan + base['u'] * 0.03 * fan}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 0.6 - base['u'] * 0.5,
                                 'R': -base['s'] * 1.0 - base['u'] * 0.3},
                  'head': (40, -10, 4 * math.sin(t * 1.3)),
                  'gaze': (0.12, -0.10),
                  'blink': 0.35,
                  'brows': {'tilt': 18, 'raise': 0.03}})
        tom.pose(P)
        tom.key(f)
        e = smooth(t / 4.0)
        tgt = pos.lerp(RY.tp(2.0, 0), 0.45) + Vector((0, 0, 0.75))
        kit.aim_camera(cam, tgt, 7.6 - 0.6 * e, 25.0, 28 - 4 * e)
        focus.location = pos.lerp(RY.tp(2.0, 0), 0.3) + Vector((0, 0, 1.0))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ B: train coming
def build_B(samples):
    N = 90
    sc, M, L = summer_yard(samples)
    tom = Stickman(TOM)
    tr = TR.build_train(M)
    cam, focus = common.camera(fstop=2.0)
    pos = tom_spot()
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        TR.place(tr, 27.0 - 2.6 * t, f)
        alert = ramp(t, 0.25, 0.45)          # hears the horn
        turn = ramp(t, 0.55, 1.15)           # turns to look up the track
        shade = ramp(t, 0.9, 1.35)
        yaw = -35 - 105 * turn
        ft = _feet(pos, -35 - 75 * ramp(t, 0.6, 1.0))
        ft['L'] = ft['L'] + Vector((0, 0, 0.05 * math.sin(math.pi * ramp(t, 0.6, 0.8))))
        ft['R'] = ft['R'] + Vector((0, 0, 0.05 * math.sin(math.pi * ramp(t, 0.8, 1.0))))
        P0 = {'pos': (pos.x, pos.y), 'yaw': yaw, 'lean': -3 * alert + 3 * shade, 'feet': ft}
        base = tom.pose(P0)
        visor = base['head'] + base['f'] * 0.22 + base['u'] * 0.13 + base['s'] * 0.05
        hands = {'L': _hang(base, 'L', 1).lerp(visor, shade), 'R': _hang(base, 'R', -1)}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 1.0 + base['u'] * 0.2, 'R': -base['s'] * 0.6 - base['u'] * 0.5},
                  'head': (-25 * alert * (1 - turn), 8 * alert, 0),
                  'gaze': (-0.15 * alert * (1 - turn), 0.04),
                  'brows': {'tilt': 14 * alert, 'raise': 0.08 * alert}})
        tom.pose(P)
        tom.key(f)
        e = smooth(t / 3.0)
        c = -11 + 2 * e
        left = Vector((-math.cos(math.radians(c)), math.sin(math.radians(c)), 0))
        kit.aim_camera(cam, pos + left * 0.45 + Vector((0, 0, 1.75)), 6.8 - 0.5 * e, 25.0, c)
        focus.location = pos + Vector((0, 0, 1.55))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ cutaway stage
def cut_stage(samples, sky=('#93b9d8', '#e3e7df'), sky_strength=1.0):
    kit.reset()
    sc = bpy.context.scene
    kit.setup_render(sc, samples=samples)
    w = kit.world_sky(sc, top=sky[0], horizon=sky[1], strength=sky_strength)
    L = common.Light()
    L.world = w
    L.key = kit.sun('Key', (-1.0, -0.55, 1.25), 4.0, '#ffe2b8', 10.0)
    L.fill = kit.sun('Fill', (-1.0, 0.9, 0.45), 1.7, '#d2e0ff', 35, shadow=False)
    M = RY.Mats()
    kit.rock_library('ROCKS', M.rock, count=12, seed=7)
    bm = bmesh.new()
    kit.bm_box(bm, (6, 0, -0.05), (40, 40, 0.1))
    kit.mesh_obj('dio_floor', bm, None, M.grass)
    D = diorama.build(M)
    return sc, M, L, D


def cut_camera(D, t, fstop=4.0):
    cam, focus = common.camera(fstop=fstop, lens=50)
    return cam, focus


# ------------------------------------------------------------------ C: grip glow
def build_C(samples):
    N = 120
    sc, M, L, D = cut_stage(samples)
    cam, focus = common.camera(fstop=5.6)
    top = D['top'] + diorama.BALLAST
    bottom = D['top']
    rails = D['rails']
    r0 = [r.location.copy() for r in rails]
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        # the 'grip' wave runs down from under the tie to the soil, then the whole bed holds and pulses
        front = top + 0.05 - (diorama.BALLAST + 0.15) * ramp(t, 0.5, 2.2)
        hold = 0.55 + 0.2 * math.sin(t * 5.0)
        for ob in D['rocks']:
            z = ob.location.z
            lit = smooth((z - front) / 0.08 + 0.5)
            flash = math.exp(-((z - front) / 0.05) ** 2)
            a = lit * hold * ramp(t, 0.5, 0.8) + 0.6 * flash * (1 - ramp(t, 2.2, 2.6))
            a *= 1 - 0.6 * ramp(t, 3.4, 4.0)
            ob.color = (1, 1, 1, a)
            ob.keyframe_insert('color', frame=f)
        # rails push sideways a little, then stop: the bed holds
        push = 0.03 * ramp(t, 0.2, 1.0) * (1 - 0.7 * ramp(t, 1.4, 2.4))
        for r, p in zip(rails, r0):
            r.location = p + Vector((0, push, 0))
            r.keyframe_insert('location', frame=f)
        e = smooth(t / 4.0)
        tgt = Vector((D['x0'] + 0.3, 0.2, D['top'] + 0.2))
        kit.aim_camera(cam, tgt, 3.3 - 0.35 * e, 25.0, 72 + 5 * e)
        focus.location = Vector((D['x0'], 0.0, D['top'] + 0.25))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


# ------------------------------------------------------------------ D: storm in the yard
def storm_look(L, M):
    L.key.data.energy = 1.4
    L.key.data.color = kit.srgb('#dfe6f0')[:3]
    L.key.data.angle = math.radians(25)
    L.fill.data.energy = 1.6
    bg = next(n for n in L.world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Strength'].default_value = 0.85
    ramp_ = next(n for n in L.world.node_tree.nodes if n.type == 'VALTORGB')
    ramp_.color_ramp.elements[1].color = kit.srgb('#6d7c8e')
    ramp_.color_ramp.elements[0].color = kit.srgb('#a9b3bb')
    for m in bpy.data.materials:
        if m.node_tree is None:
            continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b is not None and m.name.startswith(('ground', 'rock', 'tie', 'rail', 'crate', 'roof', 'shed')):
            b.inputs['Roughness'].default_value *= 0.5   # wet sheen


def build_D(samples):
    N = 60
    sc, M, L = common.yard(samples, season=1.0, sky=('#6d7c8e', '#a9b3bb'), sky_strength=0.85)
    tom = Stickman(TOM)
    pos = tom_spot()
    fx.rain(pos + Vector((0, 4, 0)), size=(22, 26), height=7.0, density=30, speed=12.0, seed=2, radius=0.004,
            streak=0.3, alpha=0.35)
    cam, focus = common.camera(fstop=2.0)
    yaw = -30
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        P0 = {'pos': (pos.x, pos.y), 'yaw': yaw, 'lean': 8, 'side_lean': 2 * math.sin(t * 3),
              'feet': _feet(pos, yaw)}
        base = tom.pose(P0)
        hat = base['head'] + base['u'] * 0.22 + base['f'] * 0.04 + base['s'] * 0.08
        palm = base['shoulder_R'] + base['f'] * 0.42 - base['s'] * 0.18 - base['u'] * 0.05
        hands = {'L': hat, 'R': palm + Vector((0, 0, 0.02 * math.sin(t * 7)))}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 1.0 + base['u'] * 0.3, 'R': -base['s'] * 0.6 - base['u'] * 0.6},
                  'head': (-6, 28 - 10 * ramp(t, 0.9, 1.6), 0),
                  'gaze': (0.0, 0.12),
                  'brows': {'tilt': 14, 'raise': 0.06}})
        tom.pose(P)
        tom.key(f)
        e = smooth(t / 2.0)
        kit.aim_camera(cam, pos + Vector((0.2, 0.4, 1.0)), 6.9 - 0.4 * e, 25.0, 18 + 3 * e)
        focus.location = pos + Vector((0, 0, 1.5))
        common.key_cam(cam, focus, f)
    common.finish()
    storm_look(L, M)
    return sc


# ------------------------------------------------------------------ E: water drains through
def _drip_path(D, y0, rng):
    """Step down from the top of the bed, sliding round rocks, to well into the soil."""
    rocks = [(Vector((D['x0'] + p.x, p.y, D['top'] + p.z)), r) for p, r in D['pts'] if p.x < 0.12]
    x = D['x0'] - 0.035
    y, z = y0, D['top'] + diorama.BALLAST + 0.12
    pts = []
    dirn = rng.choice((-1, 1))
    while z > D['top'] - 0.55:
        for c, r in rocks:
            d = Vector((0, y - c.y, z - c.z))
            if d.length < r * 1.05 and z > D['top']:
                y = c.y + (r * 1.05 if y >= c.y else -r * 1.05) * (1 if abs(d.y) > 1e-3 else dirn)
        pts.append(Vector((x, y, z)))
        z -= 0.012
    return pts


def build_E(samples):
    N = 90
    sc, M, L, D = cut_stage(samples, sky=('#6d7c8e', '#a9b3bb'), sky_strength=0.8)
    L.key.data.energy = 1.6
    L.key.data.color = kit.srgb('#dfe6f0')[:3]
    for ob in D['rocks']:
        ob.color = (1, 1, 1, 0)
    fx.rain(Vector((D['x0'] + 1.5, 0, D['top'])), size=(6, 7), height=4.0, density=60, speed=9.0, seed=6,
            radius=0.0022, streak=0.16, alpha=0.3)
    wm = fx.water_mat()
    rng = random.Random(9)
    drops = []
    for i in range(30):
        path = _drip_path(D, rng.uniform(-1.3, 1.3), rng)
        bm = bmesh.new()
        kit.bm_sphere(bm, (0, 0, 0), 1.0, scale=(1, 1, 1.35), seg=12, rings=8)
        ob = kit.mesh_obj(f'drip_{i}', bm, D['C'], wm, smooth=True)
        drops.append((ob, path, rng.uniform(0.0, 1.0), rng.uniform(0.9, 1.3)))
    # a dark wet band spreading down into the soil
    wet = kit.mat_flat('soil_wet', '#35271c', rough=0.25, coat=0.5)
    bm = bmesh.new()
    kit.bm_box(bm, (0, 0, -0.5), (0.01, diorama.W + 0.6, 1.0))
    wet_ob = kit.mesh_obj('wet_band', bm, D['C'], wet)
    wet_ob.location = (D['x0'] - 0.004, 0, D['top'])
    cam, focus = common.camera(fstop=5.6)
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        for ob, path, ph, sp in drops:
            life = (t * 0.45 * sp + ph) % 1.0
            k = min(len(path) - 1, int(life * (len(path) - 1)))
            p = path[k]
            ob.location = p
            under = p.z < D['top']
            sz = 0.019 * (1 - smooth((D['top'] - p.z) / 0.35)) if under else 0.019
            ob.scale = (sz, sz, sz * (1.5 if not under else 1.0))
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('scale', frame=f)
        wet_ob.scale = (1, 1, 0.02 + 0.45 * ramp(t, 0.3, 3.0))
        wet_ob.keyframe_insert('scale', frame=f)
        e = smooth(t / 3.0)
        tgt = Vector((D['x0'], 0.1, D['top'] + 0.05 - 0.15 * e))
        kit.aim_camera(cam, tgt, 3.0 - 0.3 * e, 25.0, 74 + 4 * e)
        focus.location = Vector((D['x0'], 0.0, D['top']))
        common.key_cam(cam, focus, f)
    common.finish()
    # keep the wet band and water as set (not glossed by the look pass beyond what it already is)
    return sc


# ------------------------------------------------------------------ F: the train thunders past
def build_F(samples):
    N = 120
    sc, M, L = summer_yard(samples)
    tom = Stickman(TOM)
    tr = TR.build_train(M)
    length = tr['length']
    cam, focus = common.camera(fstop=2.2)
    pos = tom_spot() + Vector((-0.4, -0.25, 0))
    yaw = -10
    t_start, t_end = 30.0, -length - 12.0
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        # fast at first, the last cars clear by ~3.2 s
        TR.place(tr, t_start + (t_end - t_start) * ramp(t, 0.0, 3.2) ** 1.0 if t < 3.2 else t_end, f)
        rush = math.exp(-((t - 1.6) / 1.0) ** 2)
        relief = ramp(t, 2.8, 3.4)
        P0 = {'pos': (pos.x, pos.y), 'yaw': yaw + 10 * rush, 'lean': -4 * rush + 6 * relief,
              'side_lean': 2.5 * math.sin(t * 31) * rush,
              'pel_off': (0, 0, -0.035 * relief), 'feet': _feet(pos, yaw)}
        base = tom.pose(P0)
        chest = base['neck'] - base['u'] * 0.16 + base['f'] * 0.14 + base['s'] * 0.03
        hat = base['head'] + base['u'] * 0.22 + base['f'] * 0.03 - base['s'] * 0.08
        hands = {'L': _hang(base, 'L', 1, 0.08).lerp(chest, relief),
                 'R': hat.lerp(_hang(base, 'R', -1), relief)}
        P = dict(P0)
        P.update({'hands': hands,
                  'elbow_pole': {'L': base['s'] * 0.8 - base['u'] * 0.5, 'R': -base['s'] * 1.0 + base['u'] * 0.1},
                  'head': (25 * rush * (1 - relief), -8 * relief, 0),
                  'gaze': (0.15 * rush * (1 - relief), 0.0),
                  'blink': 0.92 * ramp(t, 3.0, 3.25) * (1 - ramp(t, 3.75, 3.95)),
                  'brows': {'tilt': 16 * rush + 12 * relief, 'raise': 0.07 * rush}})
        tom.pose(P)
        tom.key(f)
        e = smooth(t / 4.0)
        kit.aim_camera(cam, pos + Vector((0.55, 0.8, 1.05)), 6.6 - 0.6 * e, 25.0, 20 - 3 * e)
        focus.location = pos + Vector((0, 0, 1.5))
        common.key_cam(cam, focus, f)
    common.finish()
    return sc


SHOTS = {'A': (120, build_A), 'B': (90, build_B), 'C': (120, build_C), 'D': (60, build_D),
         'E': (90, build_E), 'F': (120, build_F)}

if __name__ == '__main__':
    shot.main(SHOTS, 's04')
