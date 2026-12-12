"""Scene 5 (44-52 s) THE PAYOFF: a quick three-way split, same tie, same heavy wheel each time.
  A (80 f): round pebbles - the wheel rolls on, the pebbles roll away and the tie sinks.
  B (80 f): concrete - the slab cracks in two under the load.
  C (80 f): sharp rocks - the tie barely moves; the rocks grip (warm glow) and hold.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402

import bmesh
import bpy
from mathutils import Matrix, Vector

import diorama
import kit
import railyard as RY
import shot
from motion import ramp, smooth

BED_TOP = 0.30
HALF_X = 1.25       # flat top half-length (along the rails)
SLOPE = 0.45        # berm slope run
HALF_Y = 1.75
RAIL_Y = RY.GAUGE / 2 + 0.036
TIE_Z = BED_TOP     # tie bottom
WHEEL_R = 0.42


def bed_z(x, y):
    """Height of the berm surface."""
    dx = max(0.0, abs(x) - HALF_X)
    dy = max(0.0, abs(y) - HALF_Y)
    d = max(dx, dy)
    return max(0.0, BED_TOP * (1 - d / SLOPE))


def stage(samples):
    kit.reset()
    sc = bpy.context.scene
    kit.setup_render(sc, samples=samples)
    w = kit.world_sky(sc, top='#93b9d8', horizon='#e3e7df', strength=1.05)
    kit.sun('Key', (-1.0, -0.55, 1.25), 4.2, '#ffe2b8', 10.0)
    kit.sun('Fill', (1.0, -1.0, 0.45), 1.7, '#d2e0ff', 35, shadow=False)
    M = RY.Mats()
    kit.rock_library('ROCKS', M.rock, count=12, seed=7)
    bm = bmesh.new()
    kit.bm_box(bm, (0, 0, -0.05), (40, 40, 0.1))
    kit.mesh_obj('ground_dirt_plane', bm, None, M.dirt)
    bm = bmesh.new()
    for sg in (-1, 1):
        kit.bm_box(bm, (0, sg * 11.5, 0.005), (40, 14, 0.01))
    kit.mesh_obj('ground_grass_plane', bm, None, M.grass)
    return sc, M


def berm_mesh(name, mat):
    bm = bmesh.new()
    top = [(-HALF_X, -HALF_Y), (HALF_X, -HALF_Y), (HALF_X, HALF_Y), (-HALF_X, HALF_Y)]
    bot = [(-HALF_X - SLOPE, -HALF_Y - SLOPE), (HALF_X + SLOPE, -HALF_Y - SLOPE),
           (HALF_X + SLOPE, HALF_Y + SLOPE), (-HALF_X - SLOPE, HALF_Y + SLOPE)]
    vt = [bm.verts.new((x, y, BED_TOP)) for x, y in top]
    vb = [bm.verts.new((x, y, 0.0)) for x, y in bot]
    bm.faces.new(vt)
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return kit.mesh_obj(name, bm, None, mat)


def track_piece(M):
    """One tie with plates, a short pair of rails, and a heavy wheelset with a slice of the loco above."""
    bm = bmesh.new()
    kit.bm_box(bm, (0, 0, 0.09), (0.26, 2.6, 0.18), mat_index=0)
    for sg in (-1, 1):
        kit.bm_box(bm, (0, sg * RAIL_Y, 0.19), (0.22, 0.36, 0.02), mat_index=1)
    tie = kit.mesh_obj('tie', bm, None, [M.tie, M.iron])
    pr = [(-0.075, 0), (0.075, 0), (0.075, 0.012), (0.014, 0.03), (0.010, 0.112), (0.035, 0.122), (0.035, 0.168),
          (-0.035, 0.168), (-0.035, 0.122), (-0.010, 0.112), (-0.014, 0.03), (-0.075, 0.012)]
    bm = bmesh.new()
    for sg in (-1, 1):
        kit.bm_extrude_profile(bm, [(sg * RAIL_Y + y, 0.2 + z) for y, z in pr], -2.6, 2.6, mat_index=0)
        kit.bm_box(bm, (0, sg * RAIL_Y, 0.2 + 0.169), (5.2, 0.064, 0.004), mat_index=1)
    rails = kit.mesh_obj('rails', bm, None, [M.rail, M.steel])
    rails.parent = tie
    # wheelset
    red = kit.mat_flat('loco_red', '#c4472f', rough=0.4, coat=0.3)
    yel = kit.mat_flat('loco_yellow', '#e9c03a', rough=0.45)
    bm = bmesh.new()
    for sg in (-1, 1):
        y = sg * RAIL_Y
        kit.bm_cyl(bm, (0, y - 0.07, 0), (0, y + 0.07, 0), WHEEL_R, seg=32, mat_index=0)
        kit.bm_cyl(bm, (0, y - sg * 0.07, 0), (0, y - sg * 0.1, 0), WHEEL_R + 0.04, seg=32, mat_index=0)
        kit.bm_cyl(bm, (0, y + sg * 0.072, 0), (0, y + sg * 0.08, 0), WHEEL_R * 0.55, seg=20, mat_index=1)
    kit.bm_cyl(bm, (0, -RAIL_Y, 0), (0, RAIL_Y, 0), 0.08, seg=16, mat_index=0)
    wheel = kit.mesh_obj('wheelset', bm, None, [M.iron, yel], smooth=False)
    wheel.rotation_mode = 'XYZ'
    # bogie frame + a slice of loco body riding above (does not rotate)
    bm = bmesh.new()
    for sg in (-1, 1):
        kit.bm_box(bm, (0, sg * (RAIL_Y + 0.17), 0.05), (1.9, 0.12, 0.34), mat_index=0)
    kit.bm_box(bm, (0, 0, 0.5), (2.4, 2.9, 0.16), mat_index=1)
    kit.bm_box(bm, (0, 0, 1.15), (2.6, 3.0, 1.15), mat_index=2)
    body = kit.mesh_obj('loco_slice', bm, None, [M.iron, yel, red])
    return tie, rails, wheel, body


def drive(tie, wheel, body, f, t, sink=0.0, tilt=0.0, x_end=0.0):
    """Wheel rolls in from the left, stops over the tie. Tie sinks/tilts by the given amounts."""
    roll = ramp(t, 0.0, 1.1)
    x = -2.6 + (x_end + 2.6) * roll
    tie.location = (0, 0, TIE_Z - sink)
    tie.rotation_euler = (math.radians(tilt), 0, 0)
    tie.keyframe_insert('location', frame=f)
    tie.keyframe_insert('rotation_euler', frame=f)
    zr = TIE_Z - sink + 0.2 + 0.17 + WHEEL_R
    wheel.location = (x, 0, zr)
    wheel.rotation_euler = (0, x / WHEEL_R, 0)
    wheel.keyframe_insert('location', frame=f)
    wheel.keyframe_insert('rotation_euler', frame=f)
    body.location = (x, 0, zr + 0.02 * math.sin(t * 20) * (1 - roll))
    body.keyframe_insert('location', frame=f)


def cam_keys(cam, focus, f, t, yaw=32.0):
    e = smooth(t / 2.7)
    kit.aim_camera(cam, Vector((0.1, 0.05, 0.55)), 5.4 - 0.5 * e, 25.0, yaw + 3 * e)
    focus.location = Vector((0, -0.6, 0.45))
    common.key_cam(cam, focus, f)


# ------------------------------------------------------------------ A: round pebbles
def build_A(samples):
    N = 80
    sc, M = stage(samples)
    rng = random.Random(3)
    peb = kit.mat_noise('pebble', [(0.2, '#a39886'), (0.5, '#c2b7a1'), (0.85, '#d9cfbb')], scale=3, rough=0.35,
                        per_object=True)
    berm_mesh('rock_base_berm', kit.mat_flat('rock_base_peb', '#8f8676', rough=0.9))
    static = bmesh.new()
    movers = []
    step = 0.115
    nx, ny = int((HALF_X + SLOPE) * 2 / step), int((HALF_Y + SLOPE) * 2 / step)
    for i in range(nx):
        for j in range(ny):
            x = -HALF_X - SLOPE + (i + rng.random()) * step
            y = -HALF_Y - SLOPE + (j + rng.random()) * step
            z0 = bed_z(x, y)
            if z0 <= 0.005 and rng.random() < 0.7:
                continue
            r = rng.uniform(0.045, 0.065)
            if abs(x) < 0.85 and abs(y) < HALF_Y + 0.1 and z0 > 0.1:
                movers.append((Vector((x, y, z0 + r * 0.6)), r))
            else:
                kit.bm_sphere(static, (x, y, z0 + r * 0.5), r, scale=(1, rng.uniform(0.8, 1), 0.8), seg=10, rings=6)
    kit.mesh_obj('pebbles_static', static, None, peb, smooth=True)
    objs = []
    for k, (p, r) in enumerate(movers):
        bm = bmesh.new()
        kit.bm_sphere(bm, (0, 0, 0), r, scale=(1, 0.9, 0.85), seg=12, rings=8)
        ob = kit.mesh_obj(f'pebble_{k:03d}', bm, None, peb, smooth=True)
        ob.rotation_mode = 'XYZ'
        # outward roll target: away from the tie line (x = 0)
        sx = 1 if p.x >= 0 else -1
        near = max(0.0, 1 - abs(p.x) / 0.85)
        dist = (0.35 + 0.9 * rng.random()) * near ** 0.7
        delay = 1.2 + 0.35 * (abs(p.x) / 0.85) + 0.1 * rng.random()
        objs.append((ob, p, r, sx, dist, delay, rng.uniform(-0.25, 0.25)))
    tie, rails, wheel, body = track_piece(M)
    cam, focus = common.camera(fstop=3.2)
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        load = ramp(t, 1.05, 1.25)
        sink = 0.16 * ramp(t, 1.15, 2.1)
        tilt = 5.0 * ramp(t, 1.3, 2.2)
        drive(tie, wheel, body, f, t, sink, tilt)
        for ob, p, r, sx, dist, delay, dy in objs:
            u = smooth((t - delay) / 0.9) if t > delay else 0.0
            d = dist * (1 - (1 - u) ** 2) if u > 0 else 0.0
            x = p.x + sx * d
            y = p.y + dy * d
            z = bed_z(x, y) + r * 0.6
            ob.location = (x, y, z)
            ob.rotation_euler = (dy * d / r, sx * d / r, 0)
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('rotation_euler', frame=f)
        cam_keys(cam, focus, f, t)
    common.finish()
    return sc


# ------------------------------------------------------------------ B: concrete cracks
def _prism(name, poly, h, mat):
    bm = bmesh.new()
    vb = [bm.verts.new((x, y, 0)) for x, y in poly]
    vt = [bm.verts.new((x, y, h)) for x, y in poly]
    bm.faces.new(vt)
    bm.faces.new(list(reversed(vb)))
    n = len(poly)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return kit.mesh_obj(name, bm, None, mat)


def build_B(samples):
    N = 80
    sc, M = stage(samples)
    rng = random.Random(8)
    conc = kit.mat_noise('concrete', [(0.2, '#a9a8a2'), (0.6, '#c3c1b9'), (0.9, '#d4d1c8')], scale=7, rough=0.8,
                         bump=0.2, bump_scale=40)
    inner = kit.mat_flat('concrete_inner', '#77746c', rough=0.95)
    hx, hy, h = HALF_X + 0.25, HALF_Y + 0.15, BED_TOP
    ys = [-hy + 2 * hy * k / 14 for k in range(15)]
    crack = [(0.03 * math.sin(k * 2.1) + rng.uniform(-0.06, 0.06) + 0.16, y) for k, y in enumerate(ys)]
    polyL = [(-hx, -hy)] + crack + [(-hx, hy)]
    polyR = [(hx, hy)] + list(reversed(crack)) + [(hx, -hy)]
    halves = []
    for name, poly, piv in (('slab_L', polyL, -hx), ('slab_R', polyR, hx)):
        ob = _prism(name, [(x - piv, y) for x, y in poly], h, [conc, inner])
        ob.location = (piv, 0, 0)
        ob.rotation_mode = 'XYZ'
        halves.append((ob, 1 if piv < 0 else -1))
    # hairline cracks that race across the top first
    cd = bpy.data.curves.new('crack_line', 'CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = 0.008
    sp = cd.splines.new('POLY')
    sp.points.add(len(crack) - 1)
    for k, (x, y) in enumerate(crack):
        sp.points[k].co = (x, y, h + 0.003, 1)
    cd.materials.append(kit.mat_flat('crack_dark', '#2a2724', rough=1.0))
    cl = bpy.data.objects.new('crack_line', cd)
    bpy.context.scene.collection.objects.link(cl)
    # small chips that pop out of the crack
    chips = []
    for k in range(10):
        bm = kit.make_rock_bm(rng, n=9, squash=(1, 0.7, 0.5))
        ob = kit.mesh_obj(f'chip_{k}', bm, None, conc)
        c = crack[rng.randint(2, len(crack) - 3)]
        chips.append((ob, Vector((c[0], c[1], h)), Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.3, 0.3),
                                                           rng.uniform(0.8, 1.4))), rng.uniform(0.02, 0.035)))
    tie, rails, wheel, body = track_piece(M)
    cam, focus = common.camera(fstop=3.2)
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        hair = ramp(t, 1.1, 1.4)
        cd.bevel_factor_end = max(0.001, hair)
        cd.keyframe_insert('bevel_factor_end', frame=f)
        split = ramp(t, 1.4, 1.75)
        ang = math.radians(3.2) * split + math.radians(0.5) * math.sin(t * 30) * split * (1 - ramp(t, 1.8, 2.2))
        for ob, sg in halves:
            ob.rotation_euler = (0, sg * ang, 0)
            ob.keyframe_insert('rotation_euler', frame=f)
        cl.hide_render = split > 0.15
        cl.keyframe_insert('hide_render', frame=f)
        drive(tie, wheel, body, f, t, sink=0.09 * split, tilt=-3 * split, x_end=0.0)
        for ob, p0, v, s in chips:
            tt = max(0.0, t - 1.42)
            pos = p0 + v * tt + Vector((0, 0, -4.9 * tt * tt))
            pos.z = max(pos.z, bed_z(pos.x, pos.y) * 0 + 0.31 - 0.3 * (abs(pos.x) > hx))
            ob.location = pos
            ob.scale = (s if tt > 0 else 0.0001,) * 3
            ob.rotation_euler = (tt * 9, tt * 7, 0)
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('scale', frame=f)
            ob.keyframe_insert('rotation_euler', frame=f)
        cam_keys(cam, focus, f, t)
    common.finish()
    return sc


# ------------------------------------------------------------------ C: sharp rocks hold
def build_C(samples):
    N = 80
    sc, M = stage(samples)
    rng = random.Random(12)
    core = berm_mesh('rock_base_berm', M.rock_base)
    kit.scatter(core, bpy.data.collections['ROCKS'], 420, 0.05, 0.085, seed=4)
    # a ring of individual rocks hugging the tie, so they can glow as they grip
    gm = diorama.grip_material()
    grips = []
    for k in range(70):
        y = rng.uniform(-1.4, 1.4)
        x = rng.choice((-1, 1)) * rng.uniform(0.15, 0.42)
        bm = kit.make_rock_bm(rng, n=rng.randint(10, 14), squash=(1, rng.uniform(0.6, 0.9), rng.uniform(0.5, 0.7)))
        ob = kit.mesh_obj(f'grip_{k:02d}', bm, None, gm)
        s = rng.uniform(0.06, 0.085)
        ob.scale = (s,) * 3
        ob.location = (x, y, BED_TOP + 0.02)
        ob.rotation_euler = (rng.uniform(0, 6.3), rng.uniform(0, 6.3), rng.uniform(0, 6.3))
        ob.color = (1, 1, 1, 0)
        grips.append((ob, abs(x)))
    tie, rails, wheel, body = track_piece(M)
    cam, focus = common.camera(fstop=3.2)
    for f in range(1, N + 1):
        t = (f - 1) / 30.0
        hit = ramp(t, 1.05, 1.15) * (1 - ramp(t, 1.15, 1.4))
        drive(tie, wheel, body, f, t, sink=0.012 * hit, tilt=0)
        for ob, dx in grips:
            wave = ramp(t, 1.1 + dx * 0.8, 1.3 + dx * 0.8)
            a = wave * (0.75 + 0.2 * math.sin(t * 6 + dx * 10))
            ob.color = (1, 1, 1, a)
            ob.keyframe_insert('color', frame=f)
        cam_keys(cam, focus, f, t)
    common.finish()
    return sc


SHOTS = {'A': (80, build_A), 'B': (80, build_B), 'C': (80, build_C)}

if __name__ == '__main__':
    shot.main(SHOTS, 's05')
